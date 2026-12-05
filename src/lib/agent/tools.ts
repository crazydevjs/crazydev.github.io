// The agent's tools: what Claude can call, how each call is checked and run, and what
// the chat panel is told about it. Inputs stream eagerly, so every input is validated
// here before anything runs.

import type {
  BetaSearchResultBlockParam,
  BetaTextCitation,
  BetaTool,
  BetaToolResultBlockParam,
  BetaToolUseBlock,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { profile } from "@/content/profile";
import { limits } from "@/lib/contact";
import {
  sectionIds,
  sectionLabels,
  sourceKinds,
  sourceLabels,
  type AgentAction,
  type AgentEvent,
  type SectionId,
  type SourceKind,
  type SourceRef,
  type ToolName,
} from "./protocol";
import { searchKnowledge } from "./retrieval";
import type { Hit } from "./types";

export const tools: BetaTool[] = [
  {
    name: "search_knowledge_base",
    description:
      "Search Deepak's knowledge base: his résumé, LinkedIn profile, GitHub repositories and READMEs, and this portfolio's content. Returns the most relevant passages, each with its source, title and link, for you to cite. Use it before stating any fact about Deepak that isn't in <profile_basics>. Write the query in English as specific keywords or a short question (for example 'Order Tracking agent courier integrations'), even when the visitor writes in another language. Several calls with different wording work better than one vague query.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to look for, in English." },
        sources: {
          type: "array",
          items: { type: "string", enum: sourceKinds },
          description: "Only search these sources. Leave out to search everything.",
        },
      },
      required: ["query"],
    },
    eager_input_streaming: true,
  },
  {
    name: "show_portfolio_section",
    description:
      "Show the visitor a section of this portfolio page: scrolls the page there and adds a link to it in the chat. Sections: work (experience), ai (GenAI engineering), projects, stack (skills), about (bio, education, achievements), contact.",
    input_schema: {
      type: "object",
      properties: { section: { type: "string", enum: [...sectionIds] } },
      required: ["section"],
    },
    eager_input_streaming: true,
  },
  {
    name: "show_contact_card",
    description:
      "Show the visitor a card with Deepak's email, phone, LinkedIn, GitHub and a résumé download.",
    input_schema: { type: "object", properties: {} },
    eager_input_streaming: true,
  },
  {
    name: "draft_message_to_deepak",
    description:
      "Prepare a message from the visitor to Deepak. The visitor sees an editable draft and sends it themselves, or doesn't; this tool sends nothing. Write the message in the visitor's voice, in first person, from what they told you. Leave name and email empty unless the visitor gave them.",
    input_schema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The message body, in the visitor's voice." },
        name: { type: "string", description: "The visitor's name, if they gave it." },
        email: { type: "string", description: "The visitor's email address, if they gave it." },
      },
      required: ["message"],
    },
    eager_input_streaming: true,
  },
];

type Check<T> = { ok: true; value: T } | { ok: false; error: string };
type Input = Record<string, unknown>;

const optionalText = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function checkSearch(input: Input): Check<{ query: string; sources?: SourceKind[] }> {
  const query = typeof input.query === "string" ? input.query.trim() : "";
  if (!query) return { ok: false, error: "`query` must be a non-empty string." };
  if (query.length > 300) return { ok: false, error: "`query` must be under 300 characters." };
  if (input.sources === undefined || input.sources === null) return { ok: true, value: { query } };
  if (!Array.isArray(input.sources) || !input.sources.every((s) => (sourceKinds as unknown[]).includes(s))) {
    return { ok: false, error: `\`sources\` must be a list drawn from: ${sourceKinds.join(", ")}.` };
  }
  const sources = [...new Set(input.sources as SourceKind[])];
  return { ok: true, value: { query, sources: sources.length ? sources : undefined } };
}

function checkSection(input: Input): Check<SectionId> {
  return (sectionIds as readonly unknown[]).includes(input.section)
    ? { ok: true, value: input.section as SectionId }
    : { ok: false, error: `\`section\` must be one of: ${sectionIds.join(", ")}.` };
}

function checkDraft(input: Input): Check<{ name: string; email: string; message: string }> {
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (!message) return { ok: false, error: "`message` must be a non-empty string." };
  const email = optionalText(input.email, limits.email);
  return {
    ok: true,
    value: {
      message: message.slice(0, limits.message),
      name: optionalText(input.name, limits.name),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "",
    },
  };
}

/** Links the model can quote and the panel can open: anchors and paths become absolute. */
function absolute(url: string | undefined) {
  if (!url) return `${profile.siteUrl}/`;
  if (/^https?:\/\//.test(url)) return url;
  return `${profile.siteUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** "GitHub: AI-Trainer" stays; portfolio titles gain their source: "Portfolio: Skills and tech stack". */
export function sourceTitle(hit: Pick<Hit, "source" | "title">) {
  const label = sourceLabels[hit.source];
  return hit.title.startsWith(label) ? hit.title : `${label}: ${hit.title}`;
}

const label = (name: ToolName, input: Input) => {
  switch (name) {
    case "search_knowledge_base": {
      const sources = Array.isArray(input.sources) ? input.sources.filter((s): s is SourceKind => s in sourceLabels) : [];
      const where = sources.length ? sources.map((s) => sourceLabels[s]).join(", ") : "the knowledge base";
      return `Searching ${where} for “${String(input.query ?? "").trim().slice(0, 80)}”`;
    }
    case "show_portfolio_section":
      return `Opening ${sectionLabels[input.section as SectionId] ?? "a section"}`;
    case "show_contact_card":
      return "Showing Deepak’s contact details";
    case "draft_message_to_deepak":
      return "Drafting a message to Deepak";
  }
};

const isToolName = (name: string): name is ToolName => tools.some((t) => t.name === name);

/** Tools bound to one request: they report to the panel and remember what was retrieved, for citations. */
export function createToolkit(emit: (event: AgentEvent) => void) {
  const retrieved = new Map<string, SourceRef>();

  const result = (id: string, content: BetaToolResultBlockParam["content"], isError = false): BetaToolResultBlockParam => ({
    type: "tool_result",
    tool_use_id: id,
    content,
    ...(isError ? { is_error: true } : {}),
  });

  const act = (id: string, action: AgentAction, note: string) => {
    emit({ t: "action", action });
    emit({ t: "tool_done", id, ok: true });
    return result(id, note);
  };

  async function run(block: BetaToolUseBlock): Promise<BetaToolResultBlockParam> {
    const input: Input = block.input && typeof block.input === "object" && !Array.isArray(block.input) ? (block.input as Input) : {};
    if (!isToolName(block.name)) return result(block.id, `Unknown tool: ${block.name}`, true);
    emit({ t: "tool", id: block.id, name: block.name, label: label(block.name, input) });

    const fail = (error: string) => {
      emit({ t: "tool_done", id: block.id, ok: false });
      // Echo what arrived, JSON-encoded, so the model can see and fix a malformed input.
      return result(block.id, JSON.stringify({ error, received: block.input ?? null }), true);
    };

    switch (block.name) {
      case "search_knowledge_base": {
        const checked = checkSearch(input);
        if (!checked.ok) return fail(checked.error);
        const { mode, hits } = await searchKnowledge(checked.value.query, { sources: checked.value.sources });
        emit({
          t: "tool_done",
          id: block.id,
          ok: true,
          note: `Found ${hits.length} ${hits.length === 1 ? "passage" : "passages"} with ${mode === "hybrid" ? "vector + keyword search" : "keyword search"}`,
        });
        if (hits.length === 0) {
          return result(
            block.id,
            "No passages matched. Try other keywords; if nothing relevant turns up, tell the visitor this detail isn't in Deepak's knowledge base.",
          );
        }
        const blocks: BetaSearchResultBlockParam[] = hits.map((hit) => {
          const title = sourceTitle(hit);
          const source = absolute(hit.url);
          retrieved.set(`${source}\n${title}`, { id: hit.id, source: hit.source, title, url: hit.url });
          return {
            type: "search_result",
            source,
            title,
            content: [{ type: "text", text: hit.text }],
            citations: { enabled: true },
          };
        });
        return result(block.id, blocks);
      }
      case "show_portfolio_section": {
        const checked = checkSection(input);
        if (!checked.ok) return fail(checked.error);
        return act(
          block.id,
          { kind: "section", section: checked.value },
          `The ${sectionLabels[checked.value]} section is now in view, with a link to it in the chat.`,
        );
      }
      case "show_contact_card":
        return act(block.id, { kind: "contact" }, "The visitor now sees Deepak's contact card: email, phone, LinkedIn, GitHub and résumé.");
      case "draft_message_to_deepak": {
        const checked = checkDraft(input);
        if (!checked.ok) return fail(checked.error);
        return act(
          block.id,
          { kind: "draft", draft: checked.value },
          "The visitor now sees the editable draft with a Send button. It has not been sent: they review and send it themselves.",
        );
      }
    }
  }

  /** Sources behind a cited span of the reply, in citation order. */
  function sourcesFor(citations: BetaTextCitation[] | null | undefined): SourceRef[] {
    const refs: SourceRef[] = [];
    for (const c of citations ?? []) {
      if (c.type !== "search_result_location") continue;
      const ref = retrieved.get(`${c.source}\n${c.title ?? ""}`);
      if (ref && !refs.includes(ref)) refs.push(ref);
    }
    return refs;
  }

  return { run, sourcesFor };
}
