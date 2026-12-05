export const AGENT_OPEN_EVENT = "agent:open";

export type AgentOpenDetail = { prompt?: string };

/** Opens the AI agent panel, and asks `prompt` straight away if given. */
export function openAgent(prompt?: string) {
  window.dispatchEvent(new CustomEvent<AgentOpenDetail>(AGENT_OPEN_EVENT, { detail: { prompt } }));
}
