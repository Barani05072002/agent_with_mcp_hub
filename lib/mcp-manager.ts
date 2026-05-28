import { createMCPClient } from '@ai-sdk/mcp';
import { Experimental_StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { createConnection, SmitheryAuthorizationError } from '@smithery/api/mcp';
import { mcpServers, type McpServerConfig } from './mcp-servers';

const activeClients = new Map<string, any>();
const activeTools = new Map<string, any>();

export type EnableResult = { status: 'ok' } | { status: 'auth_required'; setupUrl: string };

export async function enableServer(
  serverId: string,
  serverOverride?: McpServerConfig,
): Promise<EnableResult> {
  if (activeClients.has(serverId)) return { status: 'ok' };

  const serverConfig = serverOverride ?? mcpServers.find((s) => s.id === serverId);
  if (!serverConfig) throw new Error(`Server ${serverId} not found`);

  try {
    let mcpClient: any;

    if (serverConfig.smitheryQualifiedName && serverConfig.mcpUrl) {
      // Smithery-hosted server: route through Smithery Connect for OAuth management
      try {
        const connection = await createConnection({
          connectionId: serverId,
          mcpUrl: serverConfig.mcpUrl,
        });
        mcpClient = await createMCPClient({
          transport: {
            type: 'http',
            url: connection.url,
            headers: {
              Authorization: `Bearer ${process.env.SMITHERY_API_KEY}`,
            },
          } as any,
        });
      } catch (error: any) {
        if (error instanceof SmitheryAuthorizationError) {
          return { status: 'auth_required', setupUrl: error.authorizationUrl };
        }
        throw error;
      }
    } else if (serverConfig.mcpUrl) {
      mcpClient = await createMCPClient({
        transport: {
          type: 'http',
          url: serverConfig.mcpUrl,
          ...(serverConfig.headers ? { headers: serverConfig.headers } : {}),
        } as any,
      });
    } else if (serverConfig.npmPackage) {
      const isWindows = process.platform === 'win32';
      const command = isWindows ? 'cmd.exe' : 'npx';
      const serverArgs = Array.isArray(serverConfig.args) ? [...serverConfig.args] : [];
      const args = isWindows
        ? ['/c', 'npx', '-y', serverConfig.npmPackage, ...serverArgs]
        : ['-y', serverConfig.npmPackage, ...serverArgs];

      const childEnv = Object.fromEntries(
        Object.entries(process.env).filter(([, v]) => v !== undefined),
      ) as Record<string, string>;

      const transport = new Experimental_StdioMCPTransport({ command, args, env: childEnv });
      mcpClient = await createMCPClient({ transport });
    } else {
      throw new Error(`Server ${serverId} has no transport configuration.`);
    }

    const tools = await mcpClient.tools();
    activeClients.set(serverId, mcpClient);
    activeTools.set(serverId, tools);
    return { status: 'ok' };
  } catch (error: any) {
    console.error(`Failed to enable MCP server ${serverId}:`, error);
    throw error;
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
