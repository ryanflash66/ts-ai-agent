import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { createToolCallingAgent, AgentExecutor } from "langchain/agents";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { calculatorTool, datetimeTool, knowledgeTool } from "./tools.js";
import type { BaseMessage } from "@langchain/core/messages";

// ── Types ────────────────────────────────────────────────────────────────────

interface AgentStep {
  action: { tool: string; toolInput: unknown; log: string };
  observation: string;
}

interface StreamEvent {
  event: string;
  name?: string;
  data?: {
    input?: { input: string };
    output?: { output: string };
    chunk?: BaseMessage;
  };
}

// ── Agent setup ──────────────────────────────────────────────────────────────

const tools = [calculatorTool, datetimeTool, knowledgeTool];

const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a concise technical assistant with access to tools.
Use tools when they provide accurate information.
Always show your reasoning before calling a tool.
Keep final answers under 3 sentences unless detail is specifically requested.`,
  ],
  ["human", "{input}"],
  new MessagesPlaceholder("agent_scratchpad"),
]);

async function buildExecutor(): Promise<AgentExecutor> {
  const llm = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0,
    streaming: true,
  });

  const agent = await createToolCallingAgent({ llm, tools, prompt });

  return new AgentExecutor({
    agent,
    tools,
    verbose: false,
    returnIntermediateSteps: true,
  });
}

// ── Runner ───────────────────────────────────────────────────────────────────

async function run(query: string): Promise<void> {
  console.log(`\nQuery: ${query}\n${"─".repeat(60)}`);

  const executor = await buildExecutor();

  // Stream events to show tool calls as they happen
  const eventStream = executor.streamEvents({ input: query }, { version: "v2" });

  let toolCallActive = false;

  for await (const event of eventStream as AsyncIterable<StreamEvent>) {
    if (event.event === "on_tool_start") {
      toolCallActive = true;
      process.stdout.write(`\n[tool: ${event.name}] `);
    } else if (event.event === "on_tool_end") {
      toolCallActive = false;
      process.stdout.write("\n");
    } else if (event.event === "on_chat_model_stream" && !toolCallActive) {
      const chunk = event.data?.chunk;
      if (chunk && "content" in chunk && typeof chunk.content === "string") {
        process.stdout.write(chunk.content);
      }
    }
  }

  console.log("\n");
}

// ── Entry point ──────────────────────────────────────────────────────────────

const DEMO_QUERIES = [
  "What is RAG and how does it differ from tool use?",
  "What is today's date, and how many days until January 1st 2027? (use the calculator)",
  "Explain react agents, then calculate 365 * 24 * 60 to show how many minutes are in a year.",
];

const query = process.argv[2] ?? DEMO_QUERIES[0];

if (!process.env.OPENAI_API_KEY) {
  console.error("Error: OPENAI_API_KEY is not set. Copy .env.example to .env and add your key.");
  process.exit(1);
}

run(query).catch((err: Error) => {
  console.error("Agent error:", err.message);
  process.exit(1);
});
