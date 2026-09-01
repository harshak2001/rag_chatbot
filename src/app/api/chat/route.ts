import { createGroq } from "@ai-sdk/groq";
import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  InferUITools,
  UIDataTypes,
  stepCountIs,
} from "ai";
import { z } from "zod";
import { searchDocuments } from "@/lib/rag/search";
import { processUrl } from "@/actions/upload";

const tools = {
  fetchAndIndexUrl: tool({
    description:
      "Fetch a web page URL provided by the user, extract its text content, and index it into the knowledge base so follow-up questions can be answered. Call this whenever the user shares a URL and wants to discuss, summarise, or ask questions about the page.",
    inputSchema: z.object({
      url: z
        .string()
        .url()
        .describe("The full URL of the web page to fetch and index"),
    }),
    execute: async ({ url }) => {
      const result = await processUrl(url);
      if (!result.success) {
        return `Failed to index URL: ${result.error}`;
      }
      return result.message;
    },
  }),

  searchKnowledgeBase: tool({
    description:
      "Search the uploaded document knowledge base. Call this whenever the user asks about anything that could be in an uploaded document.",
    inputSchema: z.object({
      query: z.string().describe("The search query to find relevant documents"),
    }),
    execute: async ({ query }) => {
      try {
        // For broad requests (summarise / overview / all), fan out into
        // multiple focused sub-queries so all relevant chunks are captured.
        const lower = query.toLowerCase();
        const isBroad =
          lower.includes("summar") ||
          lower.includes("overview") ||
          lower.includes("all") ||
          lower.includes("everything") ||
          lower.includes("tell me about") ||
          lower.includes("what happened") ||
          lower.includes("key point") ||
          lower.includes("highlight") ||
          lower.includes("main") ||
          lower.includes("agenda") ||
          lower.includes("discuss") ||
          lower.includes("meeting");

        const extraQueries = isBroad
          ? [
              `${query} key points and highlights`,
              `${query} details and discussion`,
              `${query} agenda topics decisions`,
            ]
          : undefined;

        // No threshold for broad queries so nothing is filtered out.
        const threshold = isBroad ? undefined : 0.28;
        const limit = isBroad ? 20 : 12;
        const results = await searchDocuments(
          query,
          limit,
          threshold,
          extraQueries,
        );

        if (results.length === 0) {
          return "No relevant information found in the knowledge base.";
        }

        // Format results for the AI with similarity scores for context ranking.
        const formattedResults = results
          .map(
            (r, i) =>
              `[${i + 1}] (relevance: ${(r.similarity * 100).toFixed(0)}%)\n${r.content}`,
          )
          .join("\n\n---\n\n");

        return `Found ${results.length} relevant chunks:\n\n${formattedResults}`;
      } catch (error) {
        console.error("Search error:", error);
        return "Error searching the knowledge base.";
      }
    },
  }),
};

export type ChatTools = InferUITools<typeof tools>;
export type ChatMessage = UIMessage<never, UIDataTypes, ChatTools>;

// ── Model fallback chain ──────────────────────────────────────────────────────
// Each model has its own separate daily token quota on Groq's free tier.
// When one is exhausted the route automatically retries with the next.
const MODEL_CHAIN = [
  // { id: "llama-3.3-70b-versatile",                  label: "Llama 3.3 70B"   },
  {
    id: "meta-llama/llama-4-scout-17b-16e-instruct",
    label: "Llama 4 Scout 17B",
  },
  { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B" },
] as const;

function isRateLimitError(message: string) {
  return (
    message.toLowerCase().includes("rate limit") ||
    message.toLowerCase().includes("429") ||
    message.toLowerCase().includes("too many requests")
  );
}

function parseRetryAfter(message: string): number | null {
  const m = message.match(/try again in\s+(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
  if (!m) return null;
  const mins = m[1] ? parseInt(m[1], 10) : 0;
  const secs = Math.ceil(parseFloat(m[2]));
  return mins * 60 + secs;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return new Response("Missing GROQ_API_KEY in environment.", {
        status: 500,
      });
    }

    const groq = createGroq({ apiKey });

    const { messages }: { messages: ChatMessage[] } = await req.json();

    // llama3-8b-8192 is fast and free on Groq; swap to llama3-70b-8192 for more power
    const result = streamText({
      model: groq("openai/gpt-oss-20b"),
      messages: await convertToModelMessages(messages),
      tools,
      system: `You are a helpful assistant with access to uploaded documents and web pages.
For greetings or small talk, respond directly without using any tools.
When the user shares a URL (starting with http:// or https://), call fetchAndIndexUrl with that URL first, confirm indexing is done, then answer any follow-up questions using searchKnowledgeBase.
For any question about document or web page content, search the knowledge base first, then give a clear, well-structured answer based on the results.`,
      temperature: 0,
      stopWhen: stepCountIs(5),
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        // Groq occasionally rejects tool calls with malformed names (e.g. "searchKnowledgeBase[]").
        // Log and return a safe message so the stream closes cleanly.
        console.error("Stream error (handled):", error);
        return "Sorry, something went wrong while searching. Please try again.";
      },
    });
  } catch (error) {
    console.error("Error in chat route:", error);

    const message = error instanceof Error ? error.message : String(error);
    const isRateLimit =
      message.toLowerCase().includes("rate limit") ||
      message.toLowerCase().includes("429") ||
      message.toLowerCase().includes("too many requests");

    if (isRateLimit) {
      // Try to parse the exact wait time from Groq's error, e.g. "Please try again in 2m18.24s."
      let retryAfterSeconds: number | null = null;
      const timeMatch = message.match(
        /try again in\s+(?:(\d+)m)?(\d+(?:\.\d+)?)s/i,
      );
      if (timeMatch) {
        const mins = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
        const secs = Math.ceil(parseFloat(timeMatch[2]));
        retryAfterSeconds = mins * 60 + secs;
      }

      return new Response(
        JSON.stringify({
          error: "rate_limit",
          message: message, // forward the full Groq message
          retryAfterSeconds, // null if we couldn't parse it
        }),
        { status: 429, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response("Internal Server Error", { status: 500 });
  }
}
