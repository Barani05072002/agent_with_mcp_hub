import { NextRequest, NextResponse } from 'next/server';

const PROTOCOL_VERSION = '2024-11-05';

const TOOLS = [
  {
    name: 'web_search',
    description:
      'Search the web for current information using DuckDuckGo. Returns titles, URLs and snippets for the top results.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
      },
      required: ['query'],
    },
  },
  {
    name: 'web_fetch',
    description: 'Fetch the text content of any public URL (web page, article, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The full URL to fetch' },
      },
      required: ['url'],
    },
  },
];

async function webSearch(query: string): Promise<string> {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
  });

  if (!res.ok) throw new Error(`DuckDuckGo returned ${res.status}`);

  const html = await res.text();
  const results: Array<{ title: string; url: string; snippet: string }> = [];

  // result__a links contain the redirect href and title text
  const linkMatches = [
    ...html.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g),
  ];
  // result__snippet elements contain the description
  const snippetMatches = [
    ...html.matchAll(/<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g),
  ];

  for (let i = 0; i < Math.min(linkMatches.length, 8); i++) {
    const rawHref = linkMatches[i][1];
    const titleHtml = linkMatches[i][2];
    const title = titleHtml
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .trim();
    const snippet = snippetMatches[i]
      ? snippetMatches[i][1]
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&#x27;/g, "'")
          .trim()
      : '';

    // DuckDuckGo wraps real URLs in redirects: /l/?uddg=<encoded>
    const uddg = rawHref.match(/uddg=([^&"]+)/);
    const resolvedUrl = uddg ? decodeURIComponent(uddg[1]) : rawHref;

    if (title && resolvedUrl) results.push({ title, url: resolvedUrl, snippet });
  }

  if (results.length === 0) return `No results found for: "${query}"`;

  return results
    .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.snippet}`)
    .join('\n\n');
}

async function webFetch(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; WebFetch/1.0)',
      Accept: 'text/html,application/xhtml+xml,text/plain,*/*',
    },
    redirect: 'follow',
  });

  if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);

  const contentType = res.headers.get('content-type') ?? '';
  const text = await res.text();

  let content = text;
  if (contentType.includes('text/html')) {
    content = text
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#x27;/g, "'")
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  const MAX = 8000;
  return content.length > MAX ? content.slice(0, MAX) + '\n...[truncated]' : content;
}

function ok(id: string | number, result: unknown) {
  return NextResponse.json({ jsonrpc: '2.0', id, result });
}

function err(id: string | number | null, code: number, message: string) {
  return NextResponse.json({ jsonrpc: '2.0', id, error: { code, message } });
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return err(null, -32700, 'Parse error');
  }

  const { id, method, params } = body;

  switch (method) {
    case 'initialize':
      return ok(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'builtin-tools', version: '1.0.0' },
      });

    case 'ping':
      return ok(id, {});

    case 'tools/list':
      return ok(id, { tools: TOOLS });

    case 'tools/call': {
      const toolName: string = params?.name;
      const args: any = params?.arguments ?? {};
      try {
        let text: string;
        if (toolName === 'web_search') {
          if (!args.query) throw new Error('query is required');
          text = await webSearch(String(args.query));
        } else if (toolName === 'web_fetch') {
          if (!args.url) throw new Error('url is required');
          text = await webFetch(String(args.url));
        } else {
          throw new Error(`Unknown tool: ${toolName}`);
        }
        return ok(id, { content: [{ type: 'text', text }], isError: false });
      } catch (e: any) {
        return ok(id, {
          content: [{ type: 'text', text: `Error: ${e.message}` }],
          isError: true,
        });
      }
    }

    default:
      // Notifications have no id — return 204
      if (!id) return new NextResponse(null, { status: 204 });
      return err(id, -32601, `Method not found: ${method}`);
  }
}

// SSE endpoint for clients that prefer it
export async function GET() {
  return new NextResponse(null, { status: 405, statusText: 'Use POST for MCP requests' });
}
