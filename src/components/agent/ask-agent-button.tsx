"use client";

import type { ReactNode } from "react";
import { openAgent } from "./agent-events";

/** A button anywhere on the page that opens the AI agent, optionally with a question. */
export function AskAgentButton({
  prompt,
  id,
  className = "",
  children,
}: {
  prompt?: string;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button id={id} type="button" className={className} aria-haspopup="dialog" onClick={() => openAgent(prompt)}>
      {children}
    </button>
  );
}
