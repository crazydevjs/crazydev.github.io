import Anthropic from "@anthropic-ai/sdk";
import { runAgent } from "@/lib/agent/agent";
import type { AgentEvent } from "@/lib/agent/protocol";
import { rateLimit } from "@/lib/agent/rate-limit";
import { readChat } from "@/lib/agent/request";

// A question can take several model calls and searches.
export const maxDuration = 60;

const json = (status: number, error: string, headers?: HeadersInit) => Response.json({ error }, { status, headers });

/** Browsers send Origin on POST; only this site's own pages may use the agent. */
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  try {
    const { host } = new URL(origin);
    return [request.headers.get("x-forwarded-host"), request.headers.get("host"), new URL(request.url).host].includes(host);
  } catch {
    return false;
  }
}

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/** What visitors see when something fails. Details stay in the server log. */
function publicError(error: unknown) {
  if (error instanceof Anthropic.RateLimitError) return "The agent is getting a lot of questions right now. Try again in a minute.";
  if (error instanceof Anthropic.APIConnectionError) return "Couldn’t reach the AI service. Try again in a moment.";
  if (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503)) {
    return "The AI service is overloaded right now. Try again shortly.";
  }
  return "Something went wrong while answering. Try again, or use the contact form.";
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, "The AI agent isn’t switched on yet.");
  if (!sameOrigin(request)) return json(403, "This endpoint only answers the portfolio site itself.");

  const limit = rateLimit(clientKey(request));
  if (!limit.ok) {
    return json(429, `That’s a lot of questions. Try again in ${limit.retryAfter} seconds.`, {
      "Retry-After": String(limit.retryAfter),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, "Send JSON.");
  }
  const chat = readChat(body);
  if (!chat.ok) return json(400, chat.error);

  const controller = new AbortController();
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(sink) {
      const emit = (event: AgentEvent) => {
        if (!controller.signal.aborted) sink.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await runAgent({ turns: chat.turns, emit, signal: controller.signal });
        emit({ t: "done" });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("[agent] Request failed:", error);
          emit({ t: "error", message: publicError(error) });
        }
      } finally {
        try {
          sink.close();
        } catch {
          // Already closed because the visitor left.
        }
      }
    },
    cancel() {
      controller.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
