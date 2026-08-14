import { toast } from "sonner";
import { create } from "zustand";

type MissingInputField = {
	name: string;
	label: string;
	description?: string;
};

// Field descriptions can contain a markdown link, e.g.
// "Get one at [api-dashboard.search.brave.com](https://...)". Pull the URL out
// for a toast action button and drop the markdown syntax from the shown text.
function stripMarkdownLink(text?: string): { text?: string; url?: string } {
	if (!text) return {};
	const match = text.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
	if (!match) return { text };
	return { text: text.replace(match[0], match[1]), url: match[2] };
}

// Polls the auth popup and fires a callback once the user closes it, so we can
// automatically retry enabling the server instead of leaving the toggle off
// until the user remembers to come back and click it again.
function watchAuthWindow(win: Window | null, onClosed: () => void) {
	if (!win) return;
	const interval = setInterval(() => {
		if (win.closed) {
			clearInterval(interval);
			onClosed();
		}
	}, 1000);
}

export interface McpServerState {
	id: string;
	name: string;
	description: string;
	icon: string;
	category: string;
	mcpUrl?: string;
	headers?: Record<string, string>;
	npmPackage?: string;
	args?: string[];
	smitheryQualifiedName?: string;
	iconUrl?: string;
	enabled: boolean;
	loading: boolean;
	local?: boolean;
}

interface McpStore {
	servers: McpServerState[];
	isOpen: boolean;
	setIsOpen: (isOpen: boolean) => void;
	fetchServers: () => Promise<void>;
	toggleServer: (id: string, enabled: boolean) => Promise<void>;
	addServer: (
		server: Omit<McpServerState, "loading" | "enabled" | "local">,
	) => void;
	deleteServer: (id: string) => void;
}

export const useMcpStore = create<McpStore>((set, get) => ({
	servers: [],
	isOpen: true,
	setIsOpen: (isOpen) => set({ isOpen }),

	fetchServers: async () => {
		try {
			const response = await fetch("/api/mcp");
			if (response.ok) {
				const servers = await response.json();
				let userServers: McpServerState[] = [];
				try {
					const raw =
						typeof window !== "undefined"
							? localStorage.getItem("mcp_user_servers")
							: null;
					if (raw) {
						const parsed = JSON.parse(raw) as McpServerState[];
						userServers = parsed.map((s) => ({ ...s, loading: false }));
					}
				} catch (e) {
					console.warn("Failed to read user MCP servers from localStorage", e);
				}
				set({ servers: [...servers, ...userServers] });
			}
		} catch (error) {
			console.error("Failed to fetch MCP servers:", error);
		}
	},

	toggleServer: async (id: string, enabled: boolean) => {
		set((state) => ({
			servers: state.servers.map((s) =>
				s.id === id ? { ...s, loading: true } : s,
			),
		}));

		try {
			const state = get();
			const target = state.servers.find((s) => s.id === id);
			const payload: any = { serverId: id, enabled };
			if (target?.local) {
				payload.server = target;
			}

			const response = await fetch("/api/mcp", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			});

			if (response.ok) {
				const data = await response.json();

				if (data.authRequired && data.setupUrl) {
					// Server needs OAuth — open the Smithery auth URL and leave the toggle
					// off. Once the auth tab is closed, automatically retry enabling so the
					// toggle flips on its own instead of requiring another manual click.
					const retry = () => get().toggleServer(id, true);
					const authWindow =
						typeof window !== "undefined"
							? window.open(data.setupUrl, "_blank", "noopener,noreferrer")
							: null;
					watchAuthWindow(authWindow, retry);

					toast.info(`${target?.name ?? "This server"} needs authorization`, {
						description: authWindow
							? "Complete sign-in in the new tab — the server will enable automatically."
							: "Your browser blocked the popup — click below to authorize.",
						action: {
							label: "Authorize",
							onClick: () => {
								const win = window.open(
									data.setupUrl,
									"_blank",
									"noopener,noreferrer",
								);
								watchAuthWindow(win, retry);
							},
						},
						duration: 10000,
					});

					set((state) => ({
						servers: state.servers.map((s) =>
							s.id === id ? { ...s, loading: false } : s,
						),
					}));
					return;
				}

				if (data.inputRequired) {
					const fields: MissingInputField[] = data.fields ?? [];
					const links = fields
						.map((f) => stripMarkdownLink(f.description))
						.filter((d) => d.url);

					toast.warning(
						`${target?.name ?? "This server"} needs configuration`,
						{
							description: fields.length
								? `Missing: ${fields.map((f) => f.label).join(", ")}`
								: data.message,
							action: links[0]?.url
								? {
										label: "Get API key",
										onClick: () =>
											window.open(
												links[0].url,
												"_blank",
												"noopener,noreferrer",
											),
									}
								: undefined,
							duration: 10000,
						},
					);

					set((state) => ({
						servers: state.servers.map((s) =>
							s.id === id ? { ...s, loading: false } : s,
						),
					}));
					return;
				}

				set((state) => ({
					servers: state.servers.map((s) =>
						s.id === id ? { ...s, enabled, loading: false } : s,
					),
				}));

				if (target?.local) {
					try {
						const raw = localStorage.getItem("mcp_user_servers");
						const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
						const updated = parsed.map((s) =>
							s.id === id ? { ...s, enabled } : s,
						);
						localStorage.setItem("mcp_user_servers", JSON.stringify(updated));
					} catch (e) {
						console.warn("Failed to persist user MCP server enabled flag", e);
					}
				}
			} else {
				const data = await response.json().catch(() => null);
				toast.error(
					enabled
						? `Failed to connect to ${target?.name ?? "server"}`
						: "Failed to disable server",
					{ description: data?.error ?? "Unknown error" },
				);
				set((state) => ({
					servers: state.servers.map((s) =>
						s.id === id ? { ...s, loading: false } : s,
					),
				}));
			}
		} catch (error: any) {
			console.error("Failed to toggle MCP server:", error);
			toast.error("Failed to reach the server", {
				description: error?.message ?? "Check your connection and try again.",
			});
			set((state) => ({
				servers: state.servers.map((s) =>
					s.id === id ? { ...s, loading: false } : s,
				),
			}));
		}
	},

	addServer: (server) => {
		const userServer: McpServerState = {
			...server,
			loading: false,
			enabled: false,
			local: true,
		};
		set((state) => ({ servers: [...state.servers, userServer] }));

		try {
			const raw = localStorage.getItem("mcp_user_servers");
			const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
			parsed.push(userServer);
			localStorage.setItem("mcp_user_servers", JSON.stringify(parsed));
		} catch (e) {
			console.warn("Failed to persist new MCP server to localStorage", e);
		}
	},

	deleteServer: (id) => {
		set((state) => {
			const remaining = state.servers.filter((s) => s.id !== id);
			try {
				const raw = localStorage.getItem("mcp_user_servers");
				const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
				const updated = parsed.filter((s) => s.id !== id);
				localStorage.setItem("mcp_user_servers", JSON.stringify(updated));
			} catch (e) {
				console.warn(
					"Failed to persist deletion of MCP server to localStorage",
					e,
				);
			}
			return { servers: remaining };
		});
	},
}));
