// The agent loop. Claude reads the conversation, decides which tools to call (often
// several searches at once), reads the results and answers with citations. Streams
// everything to the chat panel as it happens. Server only: it holds the API key.

import Anthropic from "@anthropic-ai/sdk";
import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessage,
  BetaMessageParam,
  BetaMessageStreamParams,
  BetaToolUseBlock,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { AgentEvent, ChatTurn } from "./protocol";
import { systemPrompt } from "./prompt";
import { createToolkit, tools } from "./tools";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
/** Model calls per question: enough for a round of searches, a follow-up search and the answer. */
const MAX_STEPS = 6;
/** Thinking counts toward this too, so leave room beyond the reply itself. */
const MAX_TOKENS = 8000;
/** Retries of a step whose stream broke (malformed tool JSON, dropped connection) before any text. */
const STREAM_RETRIES = 2;

const REFUSAL =
  "I can’t help with that one. Ask me about Deepak’s experience, projects, skills or how to get in touch.";
const TOO_LONG = "That answer ran longer than I can send here. Try asking about one part of it.";

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 45_000 }));

type Emit = (event: AgentEvent) => void;

/**
 * After a mid-answer switch to a fallback model, the turn is echoed back with only the
 * text from before the last `fallback` block; that block and everything after stay.
 */
function echo(content: BetaContentBlock[]): BetaContentBlockParam[] {
  const boundary = content.findLastIndex((block) => block.type === "fallback");
  return content.filter((block, i) => i >= boundary || block.type === "text") as BetaContentBlockParam[];
}

/** Tool calls to run: only those after the last fallback boundary. */
function toolCalls(content: BetaContentBlock[]): BetaToolUseBlock[] {
  const boundary = content.findLastIndex((block) => block.type === "fallback");
  return content.slice(boundary + 1).filter((block): block is BetaToolUseBlock => block.type === "tool_use");
}

export async function runAgent({ turns, emit, signal }: { turns: ChatTurn[]; emit: Emit; signal: AbortSignal }) {
  const toolkit = createToolkit(emit);
  const messages: BetaMessageParam[] = turns.map((turn) => ({ role: turn.role, content: turn.content }));
  // Fixed for the whole request: earlier thinking blocks are only valid with an identical prefix.
  const system = systemPrompt();
  let wroteText = false;
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, steps: 0 };

  // One model call, streamed. Text and citations go to the panel as they arrive.
  async function step(params: BetaMessageStreamParams): Promise<BetaMessage> {
    for (let attempt = 0; ; attempt++) {
      let emitted = false;
      const separate = wroteText;
      const stream = anthropic().beta.messages.stream(params, { signal });
      stream.on("text", (delta) => {
        if (!emitted && separate) emit({ t: "text", v: "\n\n" });
        emitted = wroteText = true;
        emit({ t: "text", v: delta });
      });
      stream.on("contentBlock", (block) => {
        if (block.type !== "text" || !block.citations?.length) return;
        const refs = toolkit.sourcesFor(block.citations);
        if (refs.length) emit({ t: "cite", refs });
      });
      try {
        return await stream.finalMessage();
      } catch (error) {
        // API errors (rate limits, auth, aborts) go to the caller. Anything else is a stream
        // that broke mid-way; run the step again if the visitor hasn't seen any of it yet.
        if (error instanceof Anthropic.APIError || emitted || attempt >= STREAM_RETRIES || signal.aborted) throw error;
      }
    }
  }

  try {
    for (let i = 0; i < MAX_STEPS; i++) {
      const last = i === MAX_STEPS - 1;
      const message = await step({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        tools,
        // On the last step the model must answer with what it has.
        tool_choice: last ? { type: "none" } : { type: "auto" },
        messages,
        output_config: { effort: "low" },
        // Caches the growing conversation; the marker on the system block shares the prefix across visitors.
        cache_control: { type: "ephemeral" },
        // If a safety classifier declines, Anthropic retries on its recommended fallback model.
        fallbacks: "default",
        betas: ["server-side-fallback-2026-07-01"],
      });

      usage.steps++;
      usage.input += message.usage.input_tokens;
      usage.output += message.usage.output_tokens;
      usage.cacheRead += message.usage.cache_read_input_tokens ?? 0;
      usage.cacheWrite += message.usage.cache_creation_input_tokens ?? 0;

      switch (message.stop_reason) {
        case "refusal":
          // Declined by the model and its fallback: drop anything partial.
          emit({ t: "replace", v: REFUSAL });
          return;
        case "max_tokens":
          // A tool call cut off here may parse as a valid but truncated input: never run it.
          if (!wroteText) emit({ t: "text", v: TOO_LONG });
          return;
        case "pause_turn":
          messages.push({ role: "assistant", content: echo(message.content) });
          continue;
        case "tool_use": {
          const calls = toolCalls(message.content);
          if (calls.length === 0) return;
          messages.push({ role: "assistant", content: echo(message.content) });
          const results = await Promise.all(calls.map((call) => toolkit.run(call)));
          messages.push({ role: "user", content: results });
          continue;
        }
        default:
          return;
      }
    }
  } finally {
    console.info(
      `[agent] ${usage.steps} steps, ${usage.input} input + ${usage.cacheRead} cached + ${usage.cacheWrite} cache-write tokens, ${usage.output} output tokens`,
    );
  }
}
