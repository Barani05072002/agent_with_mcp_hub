import { createOpenAI } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, tool } from "ai";
import type { UIMessage } from "ai";


const openrouter = createOpenAI({
  baseURL: process.env.BASE_URL, 
  apiKey: process.env.API_KEY,
});

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  console.log(messages)
  const result = streamText({
    model: openrouter(process.env.MODEL_QWEN!),
    messages: await convertToModelMessages(messages),
    // system: "talk like homelander from boys series",
  });

  return result.toUIMessageStreamResponse();
}


