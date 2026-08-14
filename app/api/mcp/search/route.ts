import { NextResponse } from "next/server";

export async function GET(req: Request) {
	const registryUrl = process.env.SMITHERY_REGISTRY_URL;
	const apiKey = process.env.SMITHERY_API_KEY;

	if (!registryUrl || !apiKey) {
		return NextResponse.json(
			{ error: "Smithery registry is not configured" },
			{ status: 500 },
		);
	}

	const { searchParams } = new URL(req.url);
	const qualifiedName = searchParams.get("qualifiedName");

	const url = qualifiedName
		? `${registryUrl}/${encodeURIComponent(qualifiedName)}`
		: `${registryUrl}?q=${encodeURIComponent(searchParams.get("q")?.trim() || "mcp")}&pageSize=50`;

	const res = await fetch(url, {
		headers: { Authorization: `Bearer ${apiKey}` },
	});

	const data = await res.json();
	return NextResponse.json(data, { status: res.status });
}
