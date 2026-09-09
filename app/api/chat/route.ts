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
  apiKey: process.env.API_KEY
});

// Steps are one model call each, so this is both the tool-loop budget and the
// worst-case latency. The last one is reserved for the final answer.
const MAX_STEPS = 12;

// How many times the model may re-issue a call it has already made before we
// take the tools away. A couple of repeats is ordinary flailing; more than that
// and it's stuck re-fetching a result it already has.
const MAX_REPEATED_TOOL_CALLS = 3;

// Key a call by name + arguments, with object keys sorted so that the same call
// written `{a, b}` one step and `{b, a}` the next still counts as a repeat.
function toolCallKey(toolName: string, input: unknown): string {
  const stable = (value: any): any =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, stable(value[k])]),
        )
      : value;
  return `${toolName}:${JSON.stringify(stable(input ?? {}))}`;
}

type StepLike = { toolCalls?: readonly { toolName: string; input?: unknown }[] };

function countRepeatedToolCalls(steps: readonly StepLike[]): number {
  const seen = new Set<string>();
  let repeats = 0;
  for (const step of steps) {
    for (const call of step.toolCalls ?? []) {
      const key = toolCallKey(call.toolName, call.input);
      if (seen.has(key)) repeats++;
      else seen.add(key);
    }
  }
  return repeats;
}

// Swapped in for the step where we withhold the tools. Without it the model has
// been seen to "answer" by printing a JSON tool call as prose, having been given
// no hint about why its tools just disappeared.
const ANSWER_NOW_SYSTEM = [
  "You already have every tool result you need.",
  "Do not request another tool, and do not output JSON or any tool-call syntax.",
  "Write the final answer for the user in plain prose, using the tool results above.",
  "If the results are incomplete, say what you found and what is missing.",
].join("\n");

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  console.log("[chat] Incoming messages:", messages.length);

  const mcpTools = await getActiveTools();
  const toolNames = Object.keys(mcpTools);
  const hasTools = toolNames.length > 0;

  console.log("[chat] Active tools:", toolNames);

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
    ].join("\n"),

    messages: await convertToModelMessages(messages),

    tools: hasTools ? mcpTools : undefined,

    // Allows: tool call → tool result → final answer (and repeat)
    // NOTE: in ai@6.x, maxSteps was replaced by stopWhen + stepCountIs
    stopWhen: stepCountIs(MAX_STEPS),

    // Without this the run can end on a tool call and stream no answer at all:
    // the model keeps calling tools until the step budget runs out, and the last
    // thing the user sees is a tool result. Take the tools away when the model is
    // either out of steps or visibly spinning, which forces it to write the reply.
    prepareStep({ stepNumber, steps }) {
      const repeats = countRepeatedToolCalls(steps);
      const outOfSteps = stepNumber >= MAX_STEPS - 1;
      if (!outOfSteps && repeats < MAX_REPEATED_TOOL_CALLS) return {};

      console.log(
        `[chat] Forcing a text answer (${outOfSteps ? "step budget reached" : `${repeats} repeated tool calls`}).`,
      );
      return { toolChoice: "none", system: ANSWER_NOW_SYSTEM };
    },

    onStepFinish({ toolCalls, toolResults, text, finishReason }) {
      console.log(
        `[chat] Step finished: finishReason=${finishReason} toolCalls=${toolCalls?.length ?? 0} toolResults=${toolResults?.length ?? 0} textLength=${text?.length ?? 0}`,
      );
    },

    onFinish({ steps, text, finishReason }) {
      console.log(
        `[chat] Done: totalSteps=${steps.length} finishReason=${finishReason} finalTextLength=${text?.length ?? 0}`,
      );
      if (!text?.length) {
        console.warn("[chat] ⚠️  Finished with no text — the user sees no answer.");
      }
    },

    onError({ error }) {
      console.error("[chat] Stream error:", error);
    },
  });

  return result.toUIMessageStreamResponse();
}
