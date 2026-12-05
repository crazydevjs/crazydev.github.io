"use client";

import { useEffect, useState, type Ref } from "react";
import { AgentAvatar } from "./agent-avatar";

/**
 * The floating "Ask my AI agent" button. It stays out of the way while the hero's own
 * button is on screen and while the panel is open.
 */
export function AgentLauncher({
  ref,
  open,
  onOpen,
  onPreload,
}: {
  ref?: Ref<HTMLButtonElement>;
  open: boolean;
  onOpen: () => void;
  onPreload: () => void;
}) {
  const [heroButtonVisible, setHeroButtonVisible] = useState(true);

  useEffect(() => {
    const target = document.getElementById("agent-cta");
    if (!target) {
      const frame = requestAnimationFrame(() => setHeroButtonVisible(false));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => setHeroButtonVisible(entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const hidden = open || heroButtonVisible;

  return (
    <button
      ref={ref}
      type="button"
      className="agent-launcher"
      data-hidden={hidden}
      inert={hidden}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls="agent-panel"
      onClick={onOpen}
      onPointerEnter={onPreload}
      onFocus={onPreload}
    >
      <AgentAvatar size={36} live />
      <span>
        Ask my <span className="max-sm:hidden">AI </span>agent
      </span>
    </button>
  );
}
