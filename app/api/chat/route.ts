import { createOpenAI } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, stepCountIs } from "ai";
import type { UIMessage } from "ai";
import { getActiveTools } from "@/lib/mcp-manager";

// Must be Node.js runtime — Edge runtime isolates module state,
// so getActiveTools() would always return {} from a separate Map instance.
// Stdio MCP transport also requires Node.js child_process.
export const maxDuration = 60;

const openrouter = createOpenAI({
  baseURL: process.env.BASE_URL,
  apiKey: process.env.API_KEY,
  compatibility: "compatible",
});

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  console.log("[chat] Incoming messages:", messages.length);

  const mcpTools = await getActiveTools();
  const toolNames = Object.keys(mcpTools);
  const hasTools = toolNames.length > 0;

  console.log("[chat] Active tools:", toolNames);

  const result = streamText({
    model: openrouter(process.env.MODEL_QWEN!, {
      structuredOutputs: false,
    }),

    system: [
      "You are a helpful assistant.",
      ...(hasTools
        ? [
            "You have access to tools. When you call a tool:",
            "1. Wait for the tool result before responding.",
            "2. Always follow up with a natural-language answer based on the result.",
            "3. Never stop after a tool call — always produce a final text response.",
          ]
        : []),
    ].join("\n"),

    messages: await convertToModelMessages(messages),

    tools: hasTools ? mcpTools : undefined,

    // Allows: tool call → tool result → final answer (and repeat up to 20x)
    // NOTE: in ai@6.x, maxSteps was replaced by stopWhen + stepCountIs
    stopWhen: stepCountIs(20),

    onStepFinish({ stepType, toolCalls, toolResults, text, finishReason }) {
      console.log("[chat] Step finished:", {
        stepType,
        finishReason,
        toolCallCount: toolCalls?.length ?? 0,
        toolResultsCount: toolResults?.length ?? 0,
        textLength: text?.length ?? 0,
      });

      if (finishReason === "tool-calls") {
        console.log("[chat] ⚠️  Model finished with tool-calls — should continue to next step.");
      }
    },

    onFinish({ steps, text, finishReason }) {
      console.log("[chat] Done:", {
        totalSteps: steps.length,
        finishReason,
        finalTextLength: text?.length ?? 0,
      });
    },

    onError({ error }) {
      console.error("[chat] Stream error:", error);
    },
  });

  return result.toUIMessageStreamResponse();
}
