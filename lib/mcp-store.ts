import { create } from 'zustand';

export interface McpServerState {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  enabled: boolean;
  loading: boolean;
}

interface McpStore {
  servers: McpServerState[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  fetchServers: () => Promise<void>;
  toggleServer: (id: string, enabled: boolean) => Promise<void>;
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
        set({ servers });
      }
    } catch (error) {
      console.error('Failed to fetch MCP servers:', error);
    }
  },

  toggleServer: async (id: string, enabled: boolean) => {
    // Set loading state immediately
    set((state) => ({
      servers: state.servers.map((s) =>
        s.id === id ? { ...s, loading: true } : s
      ),
    }));

    try {
      const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ serverId: id, enabled }),
      });

      if (response.ok) {
        // Success: set to new state, remove loading
        set((state) => ({
          servers: state.servers.map((s) =>
            s.id === id ? { ...s, enabled, loading: false } : s
          ),
        }));
      } else {
        // Failure: revert, remove loading
        set((state) => ({
          servers: state.servers.map((s) =>
            s.id === id ? { ...s, loading: false } : s
          ),
        }));
      }
    } catch (error) {
      console.error('Failed to toggle MCP server:', error);
      // Failure: revert, remove loading
      set((state) => ({
        servers: state.servers.map((s) =>
          s.id === id ? { ...s, loading: false } : s
        ),
      }));
    }
  },
}));
