import { createMCPClient } from '@ai-sdk/mcp';
import { Experimental_StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { mcpServers } from './mcp-servers';

// Note: In Next.js App Router API routes, top-level variables can be preserved
// across requests in development, but in a real serverless deployment, this would
// be reset. Since Stdio Transport only works locally anyway, this is acceptable.
const activeClients = new Map<string, any>();
const activeTools = new Map<string, any>();

export async function enableServer(serverId: string) {
  if (activeClients.has(serverId)) {
    return true; // Already enabled
  }

  const serverConfig = mcpServers.find((s) => s.id === serverId);
  if (!serverConfig) {
    throw new Error(`Server ${serverId} not found`);
  }

  try {
    const isWindows = process.platform === 'win32';
    const command = isWindows ? 'cmd.exe' : 'npx';
    const args = isWindows 
      ? ['/c', 'npx', '-y', serverConfig.npmPackage, ...serverConfig.args]
      : ['-y', serverConfig.npmPackage, ...serverConfig.args];

    const transport = new Experimental_StdioMCPTransport({
      command,
      args,
    });

    const mcpClient = await createMCPClient({ transport });
    const tools = await mcpClient.tools();

    activeClients.set(serverId, mcpClient);
    activeTools.set(serverId, tools);
    return true;
  } catch (error) {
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
