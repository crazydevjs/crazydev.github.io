import { chatLimits, stripCitations, type ChatTurn } from "./protocol";

type Parsed = { ok: true; turns: ChatTurn[] } | { ok: false; error: string };

/**
 * Checks the conversation the panel sent: `{ messages: [{ role, content }] }`, newest last.
 * Keeps the most recent turns, starts on a visitor turn and ends on one.
 */
export function readChat(body: unknown): Parsed {
  const raw = body && typeof body === "object" ? (body as { messages?: unknown }).messages : undefined;
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: "Send at least one message." };

  const turns: ChatTurn[] = [];
  for (const item of raw.slice(-chatLimits.turns)) {
    const { role, content } = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return { ok: false, error: "Each message needs a role and text." };
    }
    const text = stripCitations(content).trim();
    if (!text) continue;
    if (role === "user" && text.length > chatLimits.message) {
      return { ok: false, error: `Keep messages under ${chatLimits.message} characters.` };
    }
    const turn = { role, content: role === "assistant" ? text.slice(0, chatLimits.reply) : text } as ChatTurn;
    const previous = turns[turns.length - 1];
    if (previous?.role === turn.role) previous.content += `\n\n${turn.content}`;
    else if (turns.length > 0 || turn.role === "user") turns.push(turn);
  }

  if (turns.length === 0 || turns[turns.length - 1].role !== "user") {
    return { ok: false, error: "The last message must be a question." };
  }
  return { ok: true, turns };
}
