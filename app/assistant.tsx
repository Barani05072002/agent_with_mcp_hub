"use client";

import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { useChatRuntime } from "@assistant-ui/react-ai-sdk";
import { Thread } from "@/components/assistant-ui/thread";
import { McpPanel } from "@/components/mcp-panel";

export const Assistant = () => {
  const runtime = useChatRuntime({
    api: "/api/chat",
  } as any);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className="h-dvh flex bg-background w-full">
        <McpPanel />
        <div className="flex-1">
          <Thread />
        </div>
      </div>
    </AssistantRuntimeProvider>
  );
};


