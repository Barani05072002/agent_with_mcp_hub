import { create } from 'zustand';

export interface McpServerState {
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
  iconUrl?: string;
  enabled: boolean;
  loading: boolean;
  local?: boolean;
}

interface McpStore {
  servers: McpServerState[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  fetchServers: () => Promise<void>;
  toggleServer: (id: string, enabled: boolean) => Promise<void>;
  addServer: (server: Omit<McpServerState, 'loading' | 'enabled' | 'local'>) => void;
  deleteServer: (id: string) => void;
}

export const useMcpStore = create<McpStore>((set, get) => ({
  servers: [],
  isOpen: true,
  setIsOpen: (isOpen) => set({ isOpen }),

  fetchServers: async () => {
    try {
      const response = await fetch('/api/mcp');
      if (response.ok) {
        const servers = await response.json();
        let userServers: McpServerState[] = [];
        try {
          const raw =
            typeof window !== 'undefined' ? localStorage.getItem('mcp_user_servers') : null;
          if (raw) {
            const parsed = JSON.parse(raw) as McpServerState[];
            userServers = parsed.map((s) => ({ ...s, loading: false }));
          }
        } catch (e) {
          console.warn('Failed to read user MCP servers from localStorage', e);
        }
        set({ servers: [...servers, ...userServers] });
      }
    } catch (error) {
      console.error('Failed to fetch MCP servers:', error);
    }
  },

  toggleServer: async (id: string, enabled: boolean) => {
    set((state) => ({
      servers: state.servers.map((s) => (s.id === id ? { ...s, loading: true } : s)),
    }));

    try {
      const state = get();
      const target = state.servers.find((s) => s.id === id);
      const payload: any = { serverId: id, enabled };
      if (target?.local) {
        payload.server = target;
      }

      const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();

        if (data.authRequired && data.setupUrl) {
          // Server needs OAuth — open the Smithery auth URL and leave the toggle off
          if (typeof window !== 'undefined') {
            window.open(data.setupUrl, '_blank', 'noopener,noreferrer');
          }
          set((state) => ({
            servers: state.servers.map((s) => (s.id === id ? { ...s, loading: false } : s)),
          }));
          return;
        }

        set((state) => ({
          servers: state.servers.map((s) =>
            s.id === id ? { ...s, enabled, loading: false } : s,
          ),
        }));

        if (target?.local) {
          try {
            const raw = localStorage.getItem('mcp_user_servers');
            const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
            const updated = parsed.map((s) => (s.id === id ? { ...s, enabled } : s));
            localStorage.setItem('mcp_user_servers', JSON.stringify(updated));
          } catch (e) {
            console.warn('Failed to persist user MCP server enabled flag', e);
          }
        }
      } else {
        set((state) => ({
          servers: state.servers.map((s) => (s.id === id ? { ...s, loading: false } : s)),
        }));
      }
    } catch (error) {
      console.error('Failed to toggle MCP server:', error);
      set((state) => ({
        servers: state.servers.map((s) => (s.id === id ? { ...s, loading: false } : s)),
      }));
    }
  },

  addServer: (server) => {
    const userServer: McpServerState = {
      ...server,
      loading: false,
      enabled: false,
      local: true,
    };
    set((state) => ({ servers: [...state.servers, userServer] }));


    
    try {
      const raw = localStorage.getItem('mcp_user_servers');
      const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
      parsed.push(userServer);
      localStorage.setItem('mcp_user_servers', JSON.stringify(parsed));
    } catch (e) {
      console.warn('Failed to persist new MCP server to localStorage', e);
    }
  },

  deleteServer: (id) => {
    set((state) => {
      const remaining = state.servers.filter((s) => s.id !== id);
      try {
        const raw = localStorage.getItem('mcp_user_servers');
        const parsed: McpServerState[] = raw ? JSON.parse(raw) : [];
        const updated = parsed.filter((s) => s.id !== id);
        localStorage.setItem('mcp_user_servers', JSON.stringify(updated));
      } catch (e) {
        console.warn('Failed to persist deletion of MCP server to localStorage', e);
      }
      return { servers: remaining };
    });
  },
}));
