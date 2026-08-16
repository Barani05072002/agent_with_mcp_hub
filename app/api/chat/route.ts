import { createOpenAI } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, stepCountIs } from "ai";
import type { UIMessage } from "ai";
import { getActiveTools, getEnabledServerIds } from "@/lib/mcp-manager";

// Must be Node.js runtime — Edge runtime isolates module state,
// so getActiveTools() would always return {} from a separate Map instance.
// Stdio MCP transport also requires Node.js child_process.
export const maxDuration = 60;

const openrouter = createOpenAI({
  baseURL: process.env.BASE_URL,
  apiKey: process.env.API_KEY
});

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  console.log("[chat] Incoming messages:", messages.length);

  const mcpTools = await getActiveTools();
  const toolNames = Object.keys(mcpTools);
  const hasTools = toolNames.length > 0;
  const hasSkills = toolNames.includes("list_skills");
  const hasExec = toolNames.includes("execute_command");

  console.log("[chat] Active servers:", getEnabledServerIds());
  console.log("[chat] Active tools:", toolNames);
  console.log("[chat] Skills enabled:", hasSkills, "| Code exec enabled:", hasExec);

  const result = streamText({
    model: openrouter(process.env.MODEL_MOONSHOT!),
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
      ...(hasSkills
        ? [
            "",
            "You also have access to Skills — expert guides for specific file-format tasks.",
            "Call list_skills to see what's installed. When a task matches a skill's description",
            "(e.g. the user mentions a .docx/.pdf/.pptx file, or asks for a report/deck/document),",
            "call read_skill to load its SKILL.md instructions before doing the task, and follow them.",
            "read_skill can also load referenced files (e.g. reference.md) or list/read files under scripts/.",
            ...(hasExec
              ? [
                  "Use execute_command to run any Python/Node/CLI commands the skill instructs — it runs",
                  "in the user's Documents folder, so write output files there (relative paths).",
                ]
              : [
                  "Note: no code-execution tool is enabled, so you can follow a skill's guidance but cannot",
                  "run its scripts — say so if the task requires actually producing a file.",
                ]),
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
