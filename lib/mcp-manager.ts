import { createMCPClient } from "@ai-sdk/mcp";
import { Experimental_StdioMCPTransport } from "@ai-sdk/mcp/mcp-stdio";
import Smithery from "@smithery/api";
import {
	createConnection,
	SmitheryAuthorizationError,
} from "@smithery/api/mcp";
import { type McpServerConfig, mcpServers } from "./mcp-servers";

// The SDK still defaults connectBaseURL to https://smithery.run, where every
// Connect REST call (create/get/set connection) 404s with "Server not found".
// Connect now lives under https://api.smithery.ai/connect — which is also the
// host createConnection derives the MCP endpoint from, so the two agree.
const CONNECT_BASE_URL =
	process.env.SMITHERY_CONNECT_BASE_URL ?? "https://api.smithery.ai/connect";

// Constructed lazily: the Smithery constructor throws when SMITHERY_API_KEY is
// unset, which at module scope would take down every route that imports this.
let smitheryClient: Smithery | undefined;
function getSmitheryClient() {
	smitheryClient ??= new Smithery({ connectBaseURL: CONNECT_BASE_URL });
	return smitheryClient;
}

// Live MCP connections are process state, but a module-level Map isn't: in dev,
// editing a route makes Turbopack hand that route a fresh copy of this module,
// so /api/mcp would enable a server into one Map while /api/chat read tools from
// another — the chat route seeing no tools for a server the UI shows as on.
// Hanging the maps off globalThis gives every copy the same store.
const globalState = globalThis as typeof globalThis & {
	__mcpActiveClients?: Map<string, any>;
	__mcpActiveTools?: Map<string, any>;
	__mcpPendingEnables?: Map<string, Promise<EnableResult>>;
};

globalState.__mcpActiveClients ??= new Map<string, any>();
globalState.__mcpActiveTools ??= new Map<string, any>();
globalState.__mcpPendingEnables ??= new Map<string, Promise<EnableResult>>();

const activeClients = globalState.__mcpActiveClients;
const activeTools = globalState.__mcpActiveTools;
const pendingEnables = globalState.__mcpPendingEnables;

export type MissingInputField = {
	name: string;
	label: string;
	description?: string;
};

export type EnableResult =
	| { status: "ok" }
	| { status: "auth_required"; setupUrl: string }
	| { status: "input_required"; message: string; fields: MissingInputField[] };

// The upstream MCP server can defer errors like "authorization required" or
// "input required" (missing config, e.g. an API key) until the first real
// request (e.g. tools/list) instead of surfacing them during connection setup.
// In that case they arrive as a JSON-RPC error embedded in the transport
// error's message rather than as a typed error we can catch directly.
function parseJsonRpcError(
	error: unknown,
): { code?: number; message?: string; data?: any } | undefined {
	if (!(error instanceof Error)) return undefined;
	const jsonStart = error.message.indexOf("{");
	if (jsonStart === -1) return undefined;
	try {
		return JSON.parse(error.message.slice(jsonStart))?.error;
	} catch {
		return undefined;
	}
}

function extractMissingInputs(
	rpcError: { data?: any } | undefined,
): MissingInputField[] | undefined {
	const data = rpcError?.data;
	const names: string[] = [
		...(data?.missing?.query ?? []),
		...(data?.missing?.headers ?? []),
	];
	if (names.length === 0) return undefined;

	return names.map((name) => {
		const spec = data?.http?.query?.[name] ?? data?.http?.headers?.[name];
		return { name, label: spec?.label ?? name, description: spec?.description };
	});
}

// @ai-sdk/mcp's client assigns `transport.protocolVersion = ...` directly after the
// initialize handshake, but @modelcontextprotocol/sdk's StreamableHTTPClientTransport
// only exposes `protocolVersion` as a read-only getter (it must be set via
// `setProtocolVersion()`). Proxy that one assignment through to the real setter.
function withWritableProtocolVersion(transport: any) {
	if (typeof transport?.setProtocolVersion !== "function") return transport;
	return new Proxy(transport, {
		set(target, prop, value) {
			if (prop === "protocolVersion") {
				target.setProtocolVersion(value);
				return true;
			}
			target[prop] = value;
			return true;
		},
	});
}

export async function enableServer(
	serverId: string,
	serverOverride?: McpServerConfig,
): Promise<EnableResult> {
	if (activeClients.has(serverId)) return { status: "ok" };

	// Guard against overlapping enable attempts for the same server (e.g. the
	// user retrying while the previous attempt is still connecting/tearing
	// down) — running two connections to the same Smithery connectionId at
	// once can cross-deliver responses between them.
	const inFlight = pendingEnables.get(serverId);
	if (inFlight) return inFlight;

	const promise = doEnableServer(serverId, serverOverride).finally(() => {
		pendingEnables.delete(serverId);
	});
	pendingEnables.set(serverId, promise);
	return promise;
}

async function doEnableServer(
	serverId: string,
	serverOverride?: McpServerConfig,
): Promise<EnableResult> {
	const serverConfig =
		serverOverride ?? mcpServers.find((s) => s.id === serverId);
	if (!serverConfig) throw new Error(`Server ${serverId} not found`);

	let mcpClient: any;

	try {
		if (serverConfig.smitheryQualifiedName && serverConfig.mcpUrl) {
			// Smithery-hosted server: route through Smithery Connect for OAuth management.
			// handshake:true makes each attempt get its own server-assigned session id —
			// the default skips the handshake by reusing a fixed literal session id
			// ('smithery-stateless'), a trick meant for the raw MCP SDK client, which
			// checks for an existing session to skip re-initializing. @ai-sdk/mcp's client
			// always initializes anyway, so that trick buys nothing here, while the shared
			// literal id lets a retried connection collide with a still-tearing-down one.
			const { transport } = await createConnection({
				client: getSmitheryClient(),
				connectionId: serverId,
				mcpUrl: serverConfig.mcpUrl,
				handshake: true,
			});
			mcpClient = await createMCPClient({
				transport: withWritableProtocolVersion(transport),
			});
		} else if (serverConfig.mcpUrl) {
			mcpClient = await createMCPClient({
				transport: {
					type: "http",
					url: serverConfig.mcpUrl,
					...(serverConfig.headers ? { headers: serverConfig.headers } : {}),
				} as any,
			});
		} else if (serverConfig.npmPackage) {
			const isWindows = process.platform === "win32";
			const command = isWindows ? "cmd.exe" : "npx";
			const serverArgs = Array.isArray(serverConfig.args)
				? [...serverConfig.args]
				: [];
			const args = isWindows
				? ["/c", "npx", "-y", serverConfig.npmPackage, ...serverArgs]
				: ["-y", serverConfig.npmPackage, ...serverArgs];

			const childEnv = Object.fromEntries(
				Object.entries(process.env).filter(([, v]) => v !== undefined),
			) as Record<string, string>;

			const transport = new Experimental_StdioMCPTransport({
				command,
				args,
				env: childEnv,
			});
			mcpClient = await createMCPClient({ transport });
		} else {
			throw new Error(`Server ${serverId} has no transport configuration.`);
		}

		const tools = await mcpClient.tools();
		activeClients.set(serverId, mcpClient);
		activeTools.set(serverId, tools);
		return { status: "ok" };
	} catch (error: any) {
		await mcpClient?.close?.().catch(() => {});

		if (error instanceof SmitheryAuthorizationError) {
			return { status: "auth_required", setupUrl: error.authorizationUrl };
		}

		const rpcError = parseJsonRpcError(error);

		if (rpcError?.data?.authorizationUrl) {
			return {
				status: "auth_required",
				setupUrl: rpcError.data.authorizationUrl,
			};
		}

		const missing = extractMissingInputs(rpcError);
		if (missing) {
			return {
				status: "input_required",
				message: rpcError?.message ?? "Additional configuration is required",
				fields: missing,
			};
		}

		console.error(`Failed to enable MCP server ${serverId}:`, error);
		throw new Error(
			rpcError?.message ?? error?.message ?? "Failed to enable server",
		);
	}
}

export async function disableServer(serverId: string) {
	const client = activeClients.get(serverId);
	if (client) {
		await client.close();
		activeClients.delete(serverId);
		activeTools.delete(serverId);
	}
	return true;
}

export function getEnabledServerIds(): string[] {
	return Array.from(activeClients.keys());
}

export async function getActiveTools(): Promise<any> {
	let allTools = {};
	for (const tools of activeTools.values()) {
		allTools = { ...allTools, ...tools };
	}
	return allTools;
}
