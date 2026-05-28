import { NextResponse } from 'next/server';
import { enableServer, disableServer, getEnabledServerIds } from '@/lib/mcp-manager';
import { mcpServers, type McpServerConfig } from '@/lib/mcp-servers';

export async function GET() {
  const enabledIds = getEnabledServerIds();

  const serversState = mcpServers.map((server) => ({
    ...server,
    enabled: enabledIds.includes(server.id),
    loading: false,
  }));

  return NextResponse.json(serversState);
}

export async function POST(req: Request) {
  try {
    const { serverId, enabled, server } = (await req.json()) as {
      serverId: string;
      enabled: boolean;
      server?: McpServerConfig;
    };

    if (enabled) {
      await enableServer(serverId, server);
    } else {
      await disableServer(serverId);
    }

    return NextResponse.json({ success: true, serverId, enabled });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message ?? 'Unknown error' },
      { status: 500 },
    );
  }
}
