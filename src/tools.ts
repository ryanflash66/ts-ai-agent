import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const calculatorTool = tool(
  async ({ expression }: { expression: string }): Promise<string> => {
    // Restrict to arithmetic — no arbitrary code execution
    if (!/^[\d+\-*/().\s]+$/.test(expression)) {
      return "Error: only numeric expressions are supported (digits and + - * / ( ) .)";
    }
    try {
      // eslint-disable-next-line no-new-func
      const result: unknown = new Function(`"use strict"; return (${expression})`)();
      return String(result);
    } catch {
      return "Error: could not evaluate expression";
    }
  },
  {
    name: "calculator",
    description:
      "Evaluate a mathematical expression. Input must contain only numbers and operators (+ - * / parentheses). Example: '(42 * 3) / 7'",
    schema: z.object({
      expression: z
        .string()
        .describe("Arithmetic expression to evaluate, e.g. '100 * 1.07'"),
    }),
  }
);

export const datetimeTool = tool(
  async (): Promise<string> => {
    const now = new Date();
    return now.toLocaleString("en-US", {
      timeZone: "UTC",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });
  },
  {
    name: "get_current_datetime",
    description: "Get the current date and time in UTC. Use this when the user asks about the current time or date.",
    schema: z.object({}),
  }
);

const KNOWLEDGE_BASE: Record<string, string> = {
  langchain: "LangChain is an open-source framework for building LLM-powered applications. It provides abstractions for chains, agents, memory, and tool use. The TypeScript version is maintained separately as LangChain.js.",
  langsmith: "LangSmith is LangChain's observability and evaluation platform. It logs every LLM call, chain step, and tool invocation, enabling teams to debug and evaluate agent behavior in production.",
  rag: "RAG (Retrieval-Augmented Generation) is a technique that grounds LLM outputs in external documents. A retriever fetches relevant chunks from a vector store; the LLM uses those chunks as context to generate accurate, citation-backed answers.",
  "react agent": "ReAct (Reason + Act) agents interleave reasoning steps with tool calls. The agent thinks, decides which tool to use, observes the result, then thinks again -- repeating until it reaches a final answer.",
  "tool use": "Tool use (also called function calling) lets an LLM invoke external functions defined by the developer. The model outputs a structured tool-call request; the runtime executes it and returns the result as an observation.",
  "vector store": "A vector store indexes embeddings (numeric representations of text) for fast similarity search. Common choices: Pinecone (managed), ChromaDB (local), pgvector (Postgres extension), FAISS (in-memory).",
  streaming: "Streaming returns LLM tokens as they are generated rather than waiting for the full response. LangChain.js supports streaming via the `streamEvents` API or by passing `streaming: true` to the ChatOpenAI constructor.",
};

export const knowledgeTool = tool(
  async ({ topic }: { topic: string }): Promise<string> => {
    const key = topic.toLowerCase().trim();
    const entry = KNOWLEDGE_BASE[key] ?? KNOWLEDGE_BASE[Object.keys(KNOWLEDGE_BASE).find(k => key.includes(k)) ?? ""];
    return entry ?? `No entry found for "${topic}". Try: ${Object.keys(KNOWLEDGE_BASE).join(", ")}.`;
  },
  {
    name: "lookup_ai_concept",
    description:
      "Look up a concise definition of an AI/ML concept from the internal knowledge base. Available topics: langchain, langsmith, rag, react agent, tool use, vector store, streaming.",
    schema: z.object({
      topic: z
        .string()
        .describe("The AI/ML concept to look up, e.g. 'rag' or 'react agent'"),
    }),
  }
);
