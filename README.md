# ts-ai-agent

A ReAct agent built with LangChain.js and TypeScript. Demonstrates tool orchestration, streaming output, and strict-mode TypeScript patterns for production AI applications.

## What it does

The agent reasons over a query, selects tools as needed, observes results, and streams the final answer token-by-token.

**Available tools:**
- `calculator` -- evaluates arithmetic expressions (safe, no eval)
- `get_current_datetime` -- returns current UTC date/time
- `lookup_ai_concept` -- retrieves definitions from an internal knowledge base (RAG, ReAct agents, tool use, LangChain, LangSmith, vector stores, streaming)

**Example query flow:**
```
Query: "What is RAG? Also, how many hours are in 365 days?"

[tool: lookup_ai_concept] → definition returned
[tool: calculator]        → 365 * 24 = 8760

RAG (Retrieval-Augmented Generation) grounds LLM outputs in external
documents by fetching relevant chunks from a vector store at query time.
There are 8,760 hours in 365 days.
```

## Stack

- **Runtime:** Node.js 20+ with ESM
- **Language:** TypeScript 5 (strict mode)
- **Agent framework:** LangChain.js 0.3 (`createToolCallingAgent` + `AgentExecutor`)
- **LLM:** OpenAI `gpt-4o-mini` (streaming enabled)
- **Schema validation:** Zod

## Setup

```bash
npm install
cp .env.example .env   # add your OPENAI_API_KEY
```

## Run

```bash
# Default demo query
npm start

# Custom query
npm start "What is a vector store? Calculate 512 * 1536."
```

## Project structure

```
src/
  tools.ts   -- tool definitions with Zod schemas
  agent.ts   -- agent setup, streaming event loop, entry point
```

## Extending

Add a new tool in `tools.ts` using the `tool()` helper from `@langchain/core/tools`:

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const myTool = tool(
  async ({ input }) => {
    return `result for ${input}`;
  },
  {
    name: "my_tool",
    description: "What this tool does and when the agent should use it.",
    schema: z.object({ input: z.string() }),
  }
);
```

Then add it to the `tools` array in `agent.ts`.
