import type { ComponentType } from "react";
import { Database, SlidersHorizontal, WandSparkles, Workflow, type LucideProps } from "lucide-react";
import { ai, type Capability } from "@/content/profile";
import { AgentAvatar } from "./agent/agent-avatar";
import { AskAgentButton } from "./agent/ask-agent-button";
import { AgentConsole } from "./agent-console";
import { SectionHeader } from "./section-header";
import { TechChip } from "./tech-logo";

const icons: Record<Capability["id"], ComponentType<LucideProps>> = {
  rag: Database,
  agents: Workflow,
  prompts: WandSparkles,
  tuning: SlidersHorizontal,
};

const agentQuestions = ["How does this AI agent work?", "What AI features has he shipped?"];

export function AiSection({ agent = false }: { agent?: boolean }) {
  return (
    <section id="ai" aria-labelledby="ai-title" className="section">
      <div aria-hidden="true" className="ai-glow" />
      <div className="container-page">
        <SectionHeader id="ai-title" title="AI engineering" text={ai.intro} />

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {ai.capabilities.map((c) => {
              const Icon = icons[c.id];
              return (
                <li key={c.id} className="surface spotlight reveal flex gap-4 rounded-[1.25rem] p-5" data-light>
                  <span className="node">
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-semibold tracking-tight text-fg">{c.title}</h3>
                    <p className="mt-1 text-[0.9375rem] leading-relaxed">{c.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="reveal lg:col-span-7">
            <AgentConsole />
          </div>
        </div>

        {agent && (
          <div className="surface spotlight reveal mt-5 flex flex-col gap-6 rounded-[1.5rem] p-6 sm:p-8 lg:flex-row lg:items-center" data-light>
            <AgentAvatar size={56} live />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold tracking-tight text-fg">I built an AI agent into this site</h3>
              <p className="mt-1.5 max-w-[44rem] text-[0.9375rem] leading-relaxed">
                Ask it about my work. It pulls facts from my résumé, LinkedIn and GitHub through RAG (semantic vector search fused
                with BM25 keyword search), uses Claude’s tool calling to search, open sections of this page and draft messages to
                me, and cites a source for every answer.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {agentQuestions.map((q) => (
                  <li key={q}>
                    <AskAgentButton prompt={q} className="chip hover:text-fg">
                      {q}
                    </AskAgentButton>
                  </li>
                ))}
              </ul>
            </div>
            <AskAgentButton className="btn btn-primary shrink-0 self-start lg:self-center">Ask the agent</AskAgentButton>
          </div>
        )}

        <div className="surface reveal mt-5 grid gap-10 rounded-[1.5rem] p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="font-semibold tracking-tight text-fg">Shipped at CXO Enterprises</h3>
            <ul className="mt-5 space-y-4">
              {ai.shipped.map((s) => (
                <li key={s.text} className="flex items-start gap-3">
                  <span className="product-tag mt-0.5">{s.product}</span>
                  <span className="text-[0.9375rem] leading-relaxed">{s.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5">
            <h3 className="font-semibold tracking-tight text-fg">Models and frameworks</h3>
            <ul className="mt-5 flex flex-wrap gap-2">
              {ai.tools.map((name) => (
                <li key={name}>
                  <TechChip name={name} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
