export type McpServerConfig = {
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
};

const appUrl =
  process.env.APP_URL ??
  process.env.NEXTAUTH_URL ??
  `http://localhost:${process.env.PORT ?? 3000}`;

export const mcpServers: McpServerConfig[] = [
  {
    id: 'web-tools',
    name: 'Web Search & Fetch',
    description: 'Search the web with DuckDuckGo and fetch any URL. No API key required.',
    icon: 'Search',
    mcpUrl: `${appUrl}/api/mcp-builtin`,
    category: 'Search',
  },
  {
    id: 'filesystem',
    name: 'Filesystem',
    description: 'Read and write files in your Documents directory.',
    icon: 'FolderOpen',
    npmPackage: '@modelcontextprotocol/server-filesystem',
    args: ['C:/Users/AbiVarshini.DESKTOP-JLQ51K5/Documents'],
    category: 'System',
  },
];
