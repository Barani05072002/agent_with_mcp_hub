"use client";

import {
	AlertCircle,
	BadgeCheck,
	CheckCircle2,
	ChevronLeft,
	Globe,
	Loader2,
	Plug,
	PlusCircle,
	Search,
	Settings2,
	Trash2,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useMcpStore } from "@/lib/mcp-store";
import { cn } from "@/lib/utils";

// ── Smithery registry types ───────────────────────────────────────────────────

type SmitheryResult = {
	qualifiedName: string;
	id: string;
	displayName: string;
	description: string;
	iconUrl?: string;
	verified: boolean;
	isAlreadyAdded: boolean;
	adding?: boolean;
	addError?: string;
};

const POPULAR_SEARCHES = [
	"Gmail",
	"GitHub",
	"Slack",
	"Notion",
	"Google Drive",
	"Google Calendar",
];

// ── Component ─────────────────────────────────────────────────────────────────

export function McpPanel() {
	const {
		servers,
		isOpen,
		setIsOpen,
		fetchServers,
		toggleServer,
		addServer,
		deleteServer,
	} = useMcpStore();

	// ── Add-server dialog state ─────────────────────────────────────────────
	const [openAdd, setOpenAdd] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [results, setResults] = useState<SmitheryResult[]>([]);
	const [searching, setSearching] = useState(false);
	const [searchError, setSearchError] = useState<string | null>(null);
	const [hasSearched, setHasSearched] = useState(false);
	const searchInputRef = useRef<HTMLInputElement>(null);

	// ── Load servers on mount ───────────────────────────────────────────────
	useEffect(() => {
		fetchServers();
	}, [fetchServers]);

	// ── Smithery registry search ────────────────────────────────────────────
	const doSearch = async (q: string) => {
		setSearching(true);
		setSearchError(null);
		setResults([]);
		setHasSearched(true);

		try {
			const url = `/api/mcp/search?q=${encodeURIComponent(q.trim() || "mcp")}`;
			const res = await fetch(url);
			if (!res.ok) throw new Error(`Smithery registry returned ${res.status}`);

			const data = await res.json();
			const addedIds = new Set(servers.map((s) => s.id));

			const items: SmitheryResult[] = (data.servers ?? [])
				.filter((s: any) => s.isDeployed)
				.map((s: any) => {
					const id = `registry-${(s.qualifiedName as string)
						.replace(/[^a-zA-Z0-9\-_]/g, "-")
						.toLowerCase()}`;
					return {
						qualifiedName: s.qualifiedName as string,
						id,
						displayName: s.displayName ?? s.qualifiedName,
						description: s.description ?? "",
						iconUrl: s.iconUrl,
						verified: !!s.verified,
						isAlreadyAdded: addedIds.has(id),
					};
				});

			setResults(items);
		} catch (e: any) {
			const message = e?.message ?? "Search failed. Check your connection.";
			setSearchError(message);
			toast.error("Registry search failed", { description: message });
		} finally {
			setSearching(false);
		}
	};

	const handleAddFromRegistry = async (r: SmitheryResult) => {
		setResults((prev) =>
			prev.map((x) =>
				x.id === r.id ? { ...x, adding: true, addError: undefined } : x,
			),
		);

		try {
			const detailRes = await fetch(
				`/api/mcp/search?qualifiedName=${encodeURIComponent(r.qualifiedName)}`,
			);
			if (!detailRes.ok) throw new Error("Failed to fetch server details");
			const detail = await detailRes.json();

			const httpConn = (detail.connections ?? []).find(
				(c: any) =>
					c.type === "http" || c.type === "streamable-http" || c.type === "sse",
			);
			const mcpUrl: string | undefined = httpConn?.deploymentUrl;

			if (!mcpUrl)
				throw new Error("No HTTP endpoint available for this server");

			addServer({
				id: r.id,
				name: r.displayName,
				description: r.description,
				icon: "Globe",
				iconUrl: r.iconUrl,
				category: "Registry",
				mcpUrl,
				smitheryQualifiedName: r.qualifiedName,
			});

			setResults((prev) =>
				prev.map((x) =>
					x.id === r.id ? { ...x, isAlreadyAdded: true, adding: false } : x,
				),
			);
		} catch (e: any) {
			const message = e?.message ?? "Failed to add";
			setResults((prev) =>
				prev.map((x) =>
					x.id === r.id ? { ...x, adding: false, addError: message } : x,
				),
			);
			toast.error(`Failed to add ${r.displayName}`, { description: message });
		}
	};

	const resetAddDialog = () => {
		setSearchQuery("");
		setResults([]);
		setHasSearched(false);
		setSearchError(null);
	};

	// ── Collapsed sidebar ───────────────────────────────────────────────────
	if (!isOpen) {
		return (
			<div className="h-full border-r border-border/40 bg-background/50 backdrop-blur-xl flex flex-col items-center py-4 px-2 w-16 transition-all duration-300">
				<Button
					variant="ghost"
					size="icon"
					onClick={() => setIsOpen(true)}
					className="mb-6 hover:bg-accent/50"
				>
					<Settings2 className="w-5 h-5 text-muted-foreground" />
				</Button>
				<div className="flex flex-col gap-4">
					{servers
						.filter((s) => s.local && s.enabled)
						.map((server) => (
							<div
								key={server.id}
								className="relative group cursor-pointer"
								onClick={() => setIsOpen(true)}
							>
								{server.iconUrl ? (
									<img
										src={server.iconUrl}
										alt=""
										className="w-5 h-5 rounded-sm object-cover"
									/>
								) : (
									<Globe className="w-5 h-5 text-blue-500" />
								)}
								<span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background" />
							</div>
						))}
				</div>
			</div>
		);
	}

	// ── Main panel ──────────────────────────────────────────────────────────
	return (
		<div className="h-full w-80 border-r border-border/40 bg-background/50 backdrop-blur-xl flex flex-col transition-all duration-300 flex-shrink-0">
			{/* Header */}
			<div className="p-4 border-b border-border/40 flex items-center justify-between">
				<div className="flex items-center gap-2">
					<Settings2 className="w-5 h-5 text-primary" />
					<h2 className="font-semibold text-lg bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
						MCP Tools
					</h2>
				</div>
				<Button
					variant="ghost"
					size="icon"
					onClick={() => setIsOpen(false)}
					className="hover:bg-accent/50 rounded-full h-8 w-8"
				>
					<ChevronLeft className="w-4 h-4" />
				</Button>
			</div>

			{/* Server list */}
			<div className="flex-1 overflow-y-auto p-4 space-y-4">
				<p className="text-xs text-muted-foreground">
					Added MCP servers. Web Search and Filesystem are toggled directly in
					the chat input.
				</p>

				<Button
					size="sm"
					className="w-full gap-1.5"
					onClick={() => {
						resetAddDialog();
						setOpenAdd(true);
					}}
				>
					<PlusCircle className="w-4 h-4" />
					Add MCP Server
				</Button>

				<div className="space-y-3">
					{servers.filter((s) => s.local).length === 0 && (
						<div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
							<PlusCircle className="w-8 h-8 opacity-20" />
							<p className="text-xs text-center">
								No servers added yet. Search the registry above to add one.
							</p>
						</div>
					)}
					{servers
						.filter((s) => s.local)
						.map((server) => (
							<div
								key={server.id}
								className={cn(
									"p-3 rounded-xl border transition-all duration-200 relative overflow-hidden",
									server.enabled
										? "bg-accent/20 border-primary/30 shadow-[0_0_12px_rgba(var(--primary-rgb),0.08)]"
										: "bg-card/50 border-border/50 hover:border-border",
								)}
							>
								<div className="flex items-start gap-2.5 relative z-10">
									<div className="p-1.5 bg-background/80 rounded-lg shadow-sm border border-border/50 shrink-0">
										{server.iconUrl ? (
											<img
												src={server.iconUrl}
												alt=""
												className="w-5 h-5 rounded-sm object-cover"
											/>
										) : (
											<Globe className="w-5 h-5 text-blue-500" />
										)}
									</div>
									<div className="flex-1 min-w-0">
										<div className="flex items-center justify-between mb-0.5">
											<h3 className="font-medium text-sm truncate pr-1">
												{server.name}
											</h3>
											<div className="flex items-center gap-1 shrink-0">
												{server.loading && (
													<Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
												)}
												<Switch
													checked={server.enabled}
													onCheckedChange={(checked) =>
														toggleServer(server.id, checked)
													}
													disabled={server.loading}
													className="data-[state=checked]:bg-primary scale-90"
												/>
												{server.local && (
													<Button
														size="icon"
														variant="ghost"
														className="h-6 w-6 text-rose-500 hover:text-rose-600"
														title={`Delete '${server.name}'`}
														onClick={async () => {
															if (
																!confirm(
																	`Delete '${server.name}'? This will remove it from local storage.`,
																)
															)
																return;
															if (server.enabled) {
																try {
																	await toggleServer(server.id, false);
																} catch {}
															}
															deleteServer(server.id);
														}}
													>
														<Trash2 className="w-3 h-3" />
													</Button>
												)}
											</div>
										</div>
										<p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
											{server.description}
										</p>
									</div>
								</div>
								{server.enabled && (
									<div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
								)}
							</div>
						))}
				</div>
			</div>

			{/* ── Add Server Dialog ─────────────────────────────────────────────── */}
			<Dialog
				open={openAdd}
				onOpenChange={(o) => {
					setOpenAdd(o);
					if (!o) resetAddDialog();
				}}
			>
				<DialogContent className="max-w-2xl flex flex-col gap-0 p-0 overflow-hidden max-h-[85vh]">
					<DialogHeader className="px-5 pt-5 pb-4 border-b border-border/40 flex-row items-start gap-3 space-y-0">
						<div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
							<Plug className="w-5 h-5" />
						</div>
						<div className="space-y-1">
							<DialogTitle>Add MCP Server</DialogTitle>
							<DialogDescription>
								Search the Smithery registry and connect a server.
								Authentication (if required) is handled automatically when you
								enable it.
							</DialogDescription>
						</div>
					</DialogHeader>

					{/* Search bar */}
					<div className="px-5 py-3 border-b border-border/40 space-y-2.5">
						<div className="flex gap-2">
							<div className="relative flex-1">
								<Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
								<input
									ref={searchInputRef}
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									onKeyDown={(e) => e.key === "Enter" && doSearch(searchQuery)}
									placeholder="Search servers — e.g. github, gmail, slack, notion …"
									className="w-full h-9 pl-9 pr-8 rounded-lg border border-border/60 bg-background text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring/60 focus:ring-2 focus:ring-ring/20"
									autoFocus
								/>
								{searchQuery && (
									<button
										type="button"
										onClick={() => {
											setSearchQuery("");
											searchInputRef.current?.focus();
										}}
										className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
									>
										<X className="w-3.5 h-3.5" />
									</button>
								)}
							</div>
							<Button
								onClick={() => doSearch(searchQuery)}
								disabled={searching}
								className="shrink-0 gap-1.5"
							>
								{searching ? (
									<Loader2 className="w-4 h-4 animate-spin" />
								) : (
									<Search className="w-4 h-4" />
								)}
								{searching ? "Searching…" : "Search"}
							</Button>
						</div>

						{!hasSearched && (
							<div className="flex flex-wrap items-center gap-1.5">
								<span className="text-[11px] text-muted-foreground/70 mr-0.5">
									Popular:
								</span>
								{POPULAR_SEARCHES.map((term) => (
									<button
										key={term}
										type="button"
										onClick={() => {
											setSearchQuery(term);
											doSearch(term);
										}}
										className="text-xs px-2.5 py-1 rounded-full border border-border/60 bg-card/60 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
									>
										{term}
									</button>
								))}
							</div>
						)}
					</div>

					{/* Results */}
					<div className="flex-1 overflow-y-auto px-5 py-3 space-y-2 min-h-0">
						{!hasSearched && (
							<div className="flex flex-col items-center justify-center py-14 text-muted-foreground gap-3">
								<div className="p-3 rounded-full bg-muted/50">
									<Search className="w-6 h-6 opacity-40" />
								</div>
								<span className="text-sm">
									Type a keyword or pick a popular search above
								</span>
							</div>
						)}

						{hasSearched && searchError && (
							<div className="flex items-center gap-2 text-sm text-rose-500 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
								<AlertCircle className="w-4 h-4 shrink-0" />
								{searchError}
							</div>
						)}

						{hasSearched &&
							!searching &&
							!searchError &&
							results.length === 0 && (
								<div className="flex flex-col items-center justify-center py-14 text-muted-foreground gap-3">
									<div className="p-3 rounded-full bg-muted/50">
										<AlertCircle className="w-6 h-6 opacity-40" />
									</div>
									<span className="text-sm text-center">
										No deployed servers found for &ldquo;{searchQuery}&rdquo;
									</span>
								</div>
							)}

						{hasSearched &&
							!searching &&
							!searchError &&
							results.length > 0 && (
								<p className="text-[11px] text-muted-foreground/70 px-0.5">
									{results.length} server{results.length === 1 ? "" : "s"} found
								</p>
							)}

						{results.map((r, i) => (
							<div
								key={r.id}
								style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
								className={cn(
									"fade-in slide-in-from-bottom-1 animate-in fill-mode-both rounded-xl border p-3 flex flex-col gap-2 transition-colors duration-150",
									r.isAlreadyAdded
										? "bg-primary/5 border-primary/25"
										: "bg-card/60 border-border/60 hover:border-border hover:bg-card",
								)}
							>
								<div className="flex items-start gap-3">
									<div className="p-1.5 rounded-lg bg-background border border-border/50 shrink-0 mt-0.5">
										{r.iconUrl ? (
											// biome-ignore lint/performance/noImgElement: registry icon
											<img
												src={r.iconUrl}
												alt=""
												className="w-4 h-4 rounded-sm object-cover"
											/>
										) : (
											<Globe className="w-4 h-4 text-blue-500" />
										)}
									</div>

									<div className="flex-1 min-w-0">
										<div className="flex items-center flex-wrap gap-1.5 mb-0.5">
											<span className="font-medium text-sm">
												{r.displayName}
											</span>
											{r.verified && (
												<span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
													<BadgeCheck className="w-2.5 h-2.5" />
													Verified
												</span>
											)}
											<span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400">
												HTTP
											</span>
											{r.isAlreadyAdded && (
												<span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary flex items-center gap-0.5">
													<CheckCircle2 className="w-2.5 h-2.5" />
													Added
												</span>
											)}
										</div>
										<p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
											{r.description}
										</p>
										<p className="text-[11px] font-mono text-muted-foreground/60 mt-0.5 truncate">
											smithery.ai/servers/{r.qualifiedName}
										</p>
										{r.addError && (
											<p className="text-[11px] text-rose-500 mt-0.5">
												{r.addError}
											</p>
										)}
									</div>

									<Button
										size="sm"
										variant={r.isAlreadyAdded ? "outline" : "default"}
										disabled={r.isAlreadyAdded || r.adding}
										className="shrink-0 self-start"
										onClick={() => handleAddFromRegistry(r)}
									>
										{r.adding ? (
											<Loader2 className="w-3.5 h-3.5 animate-spin" />
										) : r.isAlreadyAdded ? (
											"Added"
										) : (
											"Add"
										)}
									</Button>
								</div>
							</div>
						))}
					</div>

					<DialogFooter className="px-5 py-3 border-t border-border/40 sm:justify-between items-center">
						<p className="text-[11px] text-muted-foreground/70">
							Powered by the Smithery registry
						</p>
						<Button variant="ghost" onClick={() => setOpenAdd(false)}>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
