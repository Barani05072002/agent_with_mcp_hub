"use client";

import { useEffect } from "react";
import { useMcpStore } from "@/lib/mcp-store";
import { Switch } from "@/components/ui/switch";
import { 
  Globe, Cloud, Calculator, Brain, Lightbulb, FolderOpen, 
  Settings2, ChevronLeft, ChevronRight, Loader2,
  Database, Terminal, Search, Monitor
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const iconMap: Record<string, React.ReactNode> = {
  Globe: <Globe className="w-5 h-5 text-blue-500" />,
  Cloud: <Cloud className="w-5 h-5 text-sky-400" />,
  Calculator: <Calculator className="w-5 h-5 text-green-500" />,
  Brain: <Brain className="w-5 h-5 text-purple-500" />,
  Lightbulb: <Lightbulb className="w-5 h-5 text-yellow-500" />,
  FolderOpen: <FolderOpen className="w-5 h-5 text-orange-500" />,
  Database: <Database className="w-5 h-5 text-slate-500" />,
  Github: <Terminal className="w-5 h-5 text-gray-800 dark:text-gray-200" />,
  Search: <Search className="w-5 h-5 text-indigo-500" />,
  Monitor: <Monitor className="w-5 h-5 text-teal-500" />
};

export function McpPanel() {
  const { servers, isOpen, setIsOpen, fetchServers, toggleServer } = useMcpStore();

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  if (!isOpen) {
    return (
      <div className="h-full border-r border-border/40 bg-background/50 backdrop-blur-xl flex flex-col items-center py-4 px-2 w-16 transition-all duration-300">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setIsOpen(true)}
          className="mb-6 hover:bg-accent/50"
        >
          <Settings2 className="w-5 h-5 text-muted-foreground" />
        </Button>
        <div className="flex flex-col gap-4">
          {servers.filter(s => s.enabled).map(server => (
            <div key={server.id} className="relative group cursor-pointer" onClick={() => setIsOpen(true)}>
              {iconMap[server.icon]}
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-80 border-r border-border/40 bg-background/50 backdrop-blur-xl flex flex-col transition-all duration-300 flex-shrink-0">
      <div className="p-4 border-b border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-lg bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">MCP Tools</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="hover:bg-accent/50 rounded-full h-8 w-8">
          <ChevronLeft className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="text-sm text-muted-foreground">
          Enable external tools for the AI model to use during the conversation.
        </div>

        <div className="space-y-4">
          {servers.map((server) => (
            <div 
              key={server.id} 
              className={cn(
                "p-4 rounded-xl border transition-all duration-200 relative overflow-hidden",
                server.enabled 
                  ? "bg-accent/20 border-primary/30 shadow-[0_0_15px_rgba(var(--primary-rgb),0.1)]" 
                  : "bg-card/50 border-border/50 hover:border-border"
              )}
            >
              <div className="flex items-start justify-between gap-3 relative z-10">
                <div className="p-2 bg-background/80 rounded-lg shadow-sm border border-border/50">
                  {iconMap[server.icon]}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-medium text-sm truncate pr-2">{server.name}</h3>
                    <div className="flex items-center gap-2">
                      {server.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                      <Switch 
                        checked={server.enabled}
                        onCheckedChange={(checked) => toggleServer(server.id, checked)}
                        disabled={server.loading}
                        className="data-[state=checked]:bg-primary"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {server.description}
                  </p>
                </div>
              </div>
              
              {/* Optional: Add a subtle animated background glow when enabled */}
              {server.enabled && (
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
