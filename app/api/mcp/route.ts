import { NextResponse } from "next/server";
import {
	disableServer,
	enableServer,
	getEnabledServerIds,
} from "@/lib/mcp-manager";
import { type McpServerConfig, mcpServers } from "@/lib/mcp-servers";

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
			const result = await enableServer(serverId, server);
			if (result.status === "auth_required") {
				return NextResponse.json({
					success: true,
					serverId,
					enabled: false,
					authRequired: true,
					setupUrl: result.setupUrl,
				});
			}
			if (result.status === "input_required") {
				return NextResponse.json({
					success: true,
					serverId,
					enabled: false,
					inputRequired: true,
					message: result.message,
					fields: result.fields,
				});
			}
		} else {
			await disableServer(serverId);
		}

		return NextResponse.json({ success: true, serverId, enabled });
	} catch (error: any) {
		return NextResponse.json(
			{ success: false, error: error?.message ?? "Unknown error" },
			{ status: 500 },
		);
	}
}
