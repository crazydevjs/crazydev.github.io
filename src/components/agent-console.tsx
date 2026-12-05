"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { agentRun, type AgentStep } from "@/content/profile";

const FIRST = 350; // ms before the first step
const GAP = 760; // ms between steps
const CHAR = 17; // ms per character of the typed reply

const steps = agentRun.steps;
const last = steps.length - 1;
const reply = steps[last].text;
const replyAt = FIRST + last * GAP;
const total = replyAt + reply.length * CHAR;

const tone: Record<AgentStep["kind"], string> = {
  user: "text-fg",
  plan: "text-iris",
  tool: "text-azure",
  result: "text-mint",
  context: "text-amber",
  reply: "text-fg",
};

/**
 * Plays the example agent run once when it scrolls into view; Replay runs it again.
 * Screen readers get the whole transcript at once; reduced motion shows it finished.
 */
export function AgentConsole() {
  const ref = useRef<HTMLElement>(null);
  const [elapsed, setElapsed] = useState(-1); // -1: waiting to start
  const [run, setRun] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setElapsed(total);
        else setRun((r) => r + 1);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (run === 0) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now() - start;
      setElapsed(Math.min(t, total));
      if (t >= total) window.clearInterval(id);
    }, 40);
    return () => window.clearInterval(id);
  }, [run]);

  const replay = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setElapsed(total);
      return;
    }
    setElapsed(0);
    setRun((r) => r + 1);
  };

  const shown = elapsed < 0 ? 0 : steps.filter((_, i) => elapsed >= FIRST + i * GAP).length;
  const typed = elapsed < replyAt ? 0 : Math.min(reply.length, Math.floor((elapsed - replyAt) / CHAR));
  const done = elapsed >= total;
  const running = elapsed >= 0 && !done;

  return (
    <figure ref={ref} className="console">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <span className="dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="truncate font-mono text-xs text-soft">{agentRun.name}</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-dim" aria-hidden="true">
          {running ? (
            <>
              <LoaderCircle size={13} className="animate-spin text-azure" />
              Running
            </>
          ) : done ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              Done
            </>
          ) : null}
        </span>
        <button type="button" onClick={replay} className="btn btn-glass h-8 gap-1.5 px-3 text-xs">
          <RotateCcw size={13} aria-hidden="true" />
          Replay
        </button>
      </div>

      <ol aria-hidden="true" className="space-y-4 p-4 font-mono text-[0.8125rem] leading-relaxed sm:p-6">
        {steps.map((step, i) => {
          const prose = step.kind === "user" || step.kind === "reply";
          return (
            <li key={step.label} className="console-step grid gap-1 sm:grid-cols-[5.75rem_minmax(0,1fr)] sm:gap-4" data-on={i < shown}>
              <span className={`pt-px text-xs ${tone[step.kind]}`}>{step.label}</span>
              {step.kind === "reply" ? (
                <span className="relative block font-sans text-[0.9375rem] text-fg">
                  <span className="invisible">{reply}</span>
                  <span className="absolute inset-0">
                    {reply.slice(0, typed)}
                    {i < shown && !done && <span className="caret" />}
                  </span>
                </span>
              ) : (
                <span
                  className={
                    prose
                      ? "font-sans text-[0.9375rem] text-fg"
                      : `break-words ${step.kind === "tool" || step.kind === "result" ? "rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-soft shadow-[inset_0_0_0_1px_rgb(176_196_255/0.08)]" : "text-soft"}`
                  }
                >
                  {step.text}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <ol className="sr-only">
        {steps.map((step) => (
          <li key={step.label}>
            {step.label}: {step.text}
          </li>
        ))}
      </ol>

      <figcaption className="border-t border-white/[0.07] px-4 py-3 text-xs text-dim sm:px-6">{agentRun.caption}</figcaption>
      <noscript>
        <style>{`.console-step{opacity:1;transform:none}`}</style>
      </noscript>
    </figure>
  );
}
