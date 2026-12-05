// The wire format between /api/agent and the chat panel: one JSON event per line.
// Imported by the browser and the server, so keep it free of server-only code.

export type SourceKind = "resume" | "linkedin" | "github" | "portfolio";

export const sourceKinds: SourceKind[] = ["resume", "linkedin", "github", "portfolio"];

export const sourceLabels: Record<SourceKind, string> = {
  resume: "Résumé",
  linkedin: "LinkedIn",
  github: "GitHub",
  portfolio: "Portfolio",
};

/** Section ids on the home page that the agent can scroll to. */
export const sectionIds = ["work", "ai", "projects", "stack", "about", "contact"] as const;
export type SectionId = (typeof sectionIds)[number];

export const sectionLabels: Record<SectionId, string> = {
  work: "Experience",
  ai: "AI engineering",
  projects: "Projects",
  stack: "Stack",
  about: "About",
  contact: "Contact",
};

export type ToolName =
  | "search_knowledge_base"
  | "show_portfolio_section"
  | "show_contact_card"
  | "draft_message_to_deepak";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type SourceRef = { id: string; source: SourceKind; title: string; url?: string };

export type Draft = { name: string; email: string; message: string };

export type AgentAction =
  | { kind: "section"; section: SectionId }
  | { kind: "contact" }
  | { kind: "draft"; draft: Draft };

export type AgentEvent =
  /** A piece of the reply text. */
  | { t: "text"; v: string }
  /** Replaces the reply text so far, e.g. with a refusal notice. */
  | { t: "replace"; v: string }
  /** A tool call started. */
  | { t: "tool"; id: string; name: ToolName; label: string }
  /** A tool call finished. */
  | { t: "tool_done"; id: string; ok: boolean; note?: string }
  /** The text just streamed cites these passages: the panel adds numbered source links. */
  | { t: "cite"; refs: SourceRef[] }
  /** Something to show or do on the page. */
  | { t: "action"; action: AgentAction }
  | { t: "done" }
  | { t: "error"; message: string };

/**
 * Citation markers inside reply text: CITE_OPEN + "1,3" + CITE_CLOSE. Private-use
 * characters never occur in real text; the panel renders them as links and strips
 * them from the history it sends back.
 */
export const CITE_OPEN = "";
export const CITE_CLOSE = "";
export const stripCitations = (text: string) => text.replace(/[\d,]*/g, "");

export const chatLimits = {
  /** Characters in one visitor message. */
  message: 1000,
  /** Earlier turns sent with each request. */
  turns: 12,
  /** Characters of one earlier reply kept as history. */
  reply: 4000,
};
