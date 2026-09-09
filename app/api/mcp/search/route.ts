import Smithery, { APIError } from "@smithery/api";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
	const apiKey = process.env.SMITHERY_API_KEY;

	if (!apiKey) {
		return NextResponse.json(
			{ error: "Smithery registry is not configured" },
			{ status: 500 },
		);
	}

	const client = new Smithery({ apiKey });

	const { searchParams } = new URL(req.url);
	const qualifiedName = searchParams.get("qualifiedName");

	try {
		if (qualifiedName) {
			const server = await client.servers.get(qualifiedName);
			return NextResponse.json(server);
		}

		const page = await client.servers.list({
			q: searchParams.get("q")?.trim() || "mcp",
			pageSize: 50,
		});

		return NextResponse.json({
			servers: page.servers,
			pagination: page.pagination,
		});
	} catch (err) {
		if (err instanceof APIError) {
			return NextResponse.json(
				{ error: err.message },
				{ status: err.status ?? 502 },
			);
		}
		throw err;
	}
}
