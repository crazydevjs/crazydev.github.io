"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AGENT_OPEN_EVENT, type AgentOpenDetail } from "./agent-events";
import { AgentLauncher } from "./agent-launcher";

// The panel (chat, markdown, cards) loads on first use; hovering the launcher preloads it.
const loadPanel = () => import("./agent-panel");
const AgentPanel = lazy(loadPanel);

export type PendingQuestion = { text: string; id: number };

export function AgentRoot() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<PendingQuestion | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const show = useCallback((prompt?: string) => {
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      returnFocus.current = document.activeElement;
    }
    setLoaded(true);
    setOpen(true);
    const text = prompt?.trim();
    if (text) setPending({ text, id: Date.now() });
  }, []);

  useEffect(() => {
    const onOpen = (event: Event) => show((event as CustomEvent<AgentOpenDetail>).detail?.prompt);
    window.addEventListener(AGENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AGENT_OPEN_EVENT, onOpen);
  }, [show]);

  const close = useCallback(() => {
    setOpen(false);
    const target = returnFocus.current?.isConnected ? returnFocus.current : launcherRef.current;
    returnFocus.current = null;
    // After the panel turns inert, so focus can land outside it.
    requestAnimationFrame(() => target?.focus({ preventScroll: true }));
  }, []);

  return (
    <>
      <AgentLauncher ref={launcherRef} open={open} onOpen={() => show()} onPreload={() => void loadPanel()} />
      {loaded && (
        <Suspense fallback={null}>
          <AgentPanel open={open} onClose={close} pending={pending} onPendingTaken={() => setPending(null)} />
        </Suspense>
      )}
    </>
  );
}
