import { LucideIcon, Globe, Cloud, Calculator, Brain, Lightbulb, FolderOpen } from 'lucide-react';

export type McpServerConfig = {
  id: string;
  name: string;
  description: string;
  icon: string; // We'll map this to a Lucide icon in the component
  npmPackage: string;
  args: string[];
  category: string;
};

export const mcpServers: McpServerConfig[] = [
  {
    id: 'weather',
    name: 'Weather',
    description: 'Current weather, forecasts, and air quality via Open-Meteo.',
    icon: 'Cloud',
    npmPackage: 'open-meteo-mcp-server',
    args: [],
    category: 'Data',
  },
  {
    id: 'calculator',
    name: 'Calculator',
    description: 'Perform accurate mathematical calculations.',
    icon: 'Calculator',
    npmPackage: 'calculator-mcp',
    args: [],
    category: 'Utilities',
  },
  {
    id: 'memory',
    name: 'Memory',
    description: 'Knowledge graph for persistent memory across chats.',
    icon: 'Brain',
    npmPackage: '@modelcontextprotocol/server-memory',
    args: [],
    category: 'Storage',
  },
  {
    id: 'sequential-thinking',
    name: 'Sequential Thinking',
    description: 'Step-by-step structured reasoning for complex problems.',
    icon: 'Lightbulb',
    npmPackage: '@modelcontextprotocol/server-sequential-thinking',
    args: [],
    category: 'Reasoning',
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
  {
    id: 'sqlite',
    name: 'SQLite Database',
    description: 'Interact with SQLite databases. Can run queries and analyze schema.',
    icon: 'Database',
    npmPackage: '@pollinations/mcp-server-sqlite',
    args: [],
    category: 'Database',
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'Manage repositories, issues, and PRs (Requires GITHUB_PERSONAL_ACCESS_TOKEN).',
    icon: 'Github',
    npmPackage: '@modelcontextprotocol/server-github',
    args: [],
    category: 'Development',
  },
  {
    id: 'brave-search',
    name: 'Brave Search',
    description: 'Web and local search via Brave (Requires BRAVE_API_KEY).',
    icon: 'Search',
    npmPackage: '@modelcontextprotocol/server-brave-search',
    args: [],
    category: 'Search',
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    description: 'Read-only database access to Postgres servers.',
    icon: 'Database',
    npmPackage: '@modelcontextprotocol/server-postgres',
    args: [], // expects postgres:// url
    category: 'Database',
  },
  {
    id: 'puppeteer',
    name: 'Puppeteer',
    description: 'Browser automation for scraping and interacting with web pages.',
    icon: 'Monitor',
    npmPackage: '@modelcontextprotocol/server-puppeteer',
    args: [],
    category: 'Web',
  }
];
