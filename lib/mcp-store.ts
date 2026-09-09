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

// Stop watching an abandoned authorization after this long, so a forgotten tab
// doesn't leave a poll and a listener running for the rest of the session.
const AUTH_WATCH_TIMEOUT_MS = 10 * 60 * 1000;

// `window.open` returns null whenever "noopener" (or "noreferrer", which implies
// it) is passed — and without a handle we can't tell when the auth tab closes.
// Open with a handle instead; the target is Smithery's own origin, which already
// holds our API key, so the usual cross-origin opener concern doesn't apply.
function openAuthWindow(url: string): Window | null {
	if (typeof window === "undefined") return null;
	return window.open(url, "_blank");
}

// Fires once the user is plausibly done authorizing: either the auth tab closed,
// or this tab came back to the foreground after having been hidden. The second
// signal is what covers the popup-blocked case, where we never get a handle.
function watchAuthCompletion(win: Window | null, onDone: () => void) {
	if (typeof window === "undefined") return;

	let settled = false;
	// The auth tab usually steals focus immediately, but if it was blocked (or
	// opened in a background tab) we're still visible — only count a return to
	// the foreground once we've actually been away.
	let wasHidden = document.visibilityState === "hidden";

	const stop = (run: boolean) => {
		if (settled) return;
		settled = true;
		clearInterval(interval);
		clearTimeout(timeout);
		document.removeEventListener("visibilitychange", onVisibility);
		if (run) onDone();
	};

	const onVisibility = () => {
		if (document.visibilityState === "hidden") wasHidden = true;
		else if (wasHidden) stop(true);
	};

	const interval = setInterval(() => {
		if (win?.closed) stop(true);
	}, 1000);
	const timeout = setTimeout(() => stop(false), AUTH_WATCH_TIMEOUT_MS);

	document.addEventListener("visibilitychange", onVisibility);
}

// Mirror an enabled/disabled change into the persisted copy of a user-added
// server, so a reload doesn't resurrect a state we've since moved on from.
function persistEnabled(id: string, enabled: boolean) {
	if (typeof window === "undefined") return;
	try {
		const raw = localStorage.getItem("mcp_user_servers");
		const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
		localStorage.setItem(
			"mcp_user_servers",
			JSON.stringify(parsed.map((s) => (s.id === id ? { ...s, enabled } : s))),
		);
	} catch (e) {
		console.warn("Failed to persist user MCP server enabled flag", e);
	}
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

type ToggleOptions = {
	/** Suppress opening an auth tab — set on retries and on reconnect. */
	openAuthWindow?: boolean;
	/** Toast on success. Only wanted when the enable wasn't user-initiated. */
	notifyOnSuccess?: boolean;
	/** Suppress failure toasts, for best-effort background reconnects. */
	quiet?: boolean;
};

interface McpStore {
	servers: McpServerState[];
	isOpen: boolean;
	setIsOpen: (isOpen: boolean) => void;
	fetchServers: () => Promise<void>;
	toggleServer: (
		id: string,
		enabled: boolean,
		opts?: ToggleOptions,
	) => Promise<void>;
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
				// A user-added server's enabled flag lives in localStorage, but its MCP
				// connection lives in a Map on the server, which a restart wipes. Show
				// the persisted state as reconnecting, then actually re-open those
				// connections — otherwise the nav shows live toggles for servers the
				// chat route has no tools for. Built-in servers read their state
				// straight off the server above, so they need none of this.
				const reconnecting = userServers.filter((s) => s.enabled);
				set({
					servers: [
						...servers,
						...userServers.map((s) =>
							s.enabled ? { ...s, loading: true } : s,
						),
					],
				});

				// enableServer() is idempotent for an already-connected server, so this
				// is safe to run on every mount (React strict mode included).
				await Promise.all(
					reconnecting.map((s) =>
						get().toggleServer(s.id, true, {
							openAuthWindow: false,
							quiet: true,
						}),
					),
				);
			}
		} catch (error) {
			console.error("Failed to fetch MCP servers:", error);
		}
	},

	toggleServer: async (id: string, enabled: boolean, opts?: ToggleOptions) => {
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
					//
					// The retry opens no window of its own: if authorization didn't take,
					// we just re-arm the watcher, rather than spawning a fresh tab (and a
					// fresh toast) every time the user tabs back here.
					const retry = () =>
						get().toggleServer(id, true, {
							openAuthWindow: false,
							notifyOnSuccess: true,
						});
					const authWindow =
						opts?.openAuthWindow === false
							? null
							: openAuthWindow(data.setupUrl);
					watchAuthCompletion(authWindow, retry);

					if (opts?.openAuthWindow !== false && !opts?.quiet) {
						toast.info(`${target?.name ?? "This server"} needs authorization`, {
							description: authWindow
								? "Complete sign-in in the new tab — the server will enable automatically."
								: "Your browser blocked the popup — click below to authorize.",
							action: {
								label: "Authorize",
								onClick: () =>
									watchAuthCompletion(openAuthWindow(data.setupUrl), retry),
							},
							duration: 10000,
						});
					}

					set((state) => ({
						servers: state.servers.map((s) =>
							s.id === id ? { ...s, enabled: false, loading: false } : s,
						),
					}));
					if (target?.local) persistEnabled(id, false);
					return;
				}

				if (data.inputRequired) {
					const fields: MissingInputField[] = data.fields ?? [];
					const links = fields
						.map((f) => stripMarkdownLink(f.description))
						.filter((d) => d.url);

					if (!opts?.quiet)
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
							s.id === id ? { ...s, enabled: false, loading: false } : s,
						),
					}));
					if (target?.local) persistEnabled(id, false);
					return;
				}

				set((state) => ({
					servers: state.servers.map((s) =>
						s.id === id ? { ...s, enabled, loading: false } : s,
					),
				}));

				// This enable ran on its own after the user finished authorizing, so
				// say so — otherwise the toggle just flips with no explanation.
				if (enabled && opts?.notifyOnSuccess) {
					toast.success(`${target?.name ?? "Server"} connected`);
				}

				if (target?.local) persistEnabled(id, enabled);
			} else {
				const data = await response.json().catch(() => null);
				if (!opts?.quiet)
					toast.error(
						enabled
							? `Failed to connect to ${target?.name ?? "server"}`
							: "Failed to disable server",
						{ description: data?.error ?? "Unknown error" },
					);
				set((state) => ({
					servers: state.servers.map((s) =>
						s.id === id ? { ...s, enabled: false, loading: false } : s,
					),
				}));
				if (enabled && target?.local) persistEnabled(id, false);
			}
		} catch (error: any) {
			console.error("Failed to toggle MCP server:", error);
			if (!opts?.quiet)
				toast.error("Failed to reach the server", {
					description: error?.message ?? "Check your connection and try again.",
				});
			set((state) => ({
				servers: state.servers.map((s) =>
					s.id === id ? { ...s, enabled: false, loading: false } : s,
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
		// Removing the card doesn't close the MCP connection, so without this the
		// server keeps handing its tools to the chat route until the next restart —
		// the same nav/active-tools mismatch, in the other direction.
		if (get().servers.find((s) => s.id === id)?.enabled) {
			fetch("/api/mcp", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ serverId: id, enabled: false }),
			}).catch((e) => console.warn("Failed to disconnect deleted server", e));
		}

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
