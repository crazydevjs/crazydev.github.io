"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type KeyboardEvent } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Bot,
  Briefcase,
  Check,
  Copy,
  CornerDownLeft,
  Download,
  Folder,
  Layers,
  Mail,
  Phone,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { profile } from "@/content/profile";
import { openAgent } from "./agent/agent-events";
import { GitHubIcon, LinkedInIcon } from "./icons";

const OPEN_EVENT = "command-menu:open";

export function openCommandMenu() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const noSubscribe = () => () => {};

/** "⌘K" on Apple devices, "Ctrl K" elsewhere (and during server render). */
export function useShortcutLabel() {
  const isApple = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad|iPod/.test(navigator.userAgent),
    () => false,
  );
  return isApple ? "⌘K" : "Ctrl K";
}

export function CommandHint({ className = "" }: { className?: string }) {
  const label = useShortcutLabel();
  return (
    <button type="button" onClick={openCommandMenu} className={`inline-flex items-center gap-2 text-sm text-dim transition-colors hover:text-fg ${className}`}>
      Press <kbd className="kbd">{label}</kbd> to jump anywhere
    </button>
  );
}

type Icon = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
type Item = { id: string; group: string; label: string; hint?: string; keywords?: string; icon: Icon; run: () => "keep" | void };

const groupOrder = ["Go to", "Actions", "Links", "AI agent"];

/** Opens the agent once the menu has closed, so focus returns to the page first. */
const askAgent = (prompt?: string) => () => {
  requestAnimationFrame(() => openAgent(prompt));
};

export function CommandMenu({ agent = false }: { agent?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);

  const items = useMemo<Item[]>(() => {
    const go = (id: string) => () => {
      setOpen(false);
      requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
      });
    };
    const external = (href: string) => () => {
      window.open(href, "_blank", "noopener,noreferrer");
    };
    const agentItems: Item[] = agent
      ? [{ id: "agent", group: "Actions", label: "Ask my AI agent", hint: "Résumé, LinkedIn and GitHub", keywords: "ai chat question bot assistant", icon: Sparkles, run: askAgent() }]
      : [];
    return [
      ...agentItems,
      { id: "work", group: "Go to", label: "Experience", keywords: "work cxo ayurloka menoti jobs", icon: Briefcase, run: go("work") },
      { id: "ai", group: "Go to", label: "AI engineering", keywords: "genai llm rag agents langchain openai claude", icon: Bot, run: go("ai") },
      { id: "projects", group: "Go to", label: "Projects", keywords: "portfolio apps builds", icon: Folder, run: go("projects") },
      { id: "stack", group: "Go to", label: "Stack", keywords: "skills tools tech", icon: Layers, run: go("stack") },
      { id: "about", group: "Go to", label: "About", keywords: "education certificates achievements", icon: User, run: go("about") },
      { id: "contact", group: "Go to", label: "Contact", keywords: "hire message", icon: Mail, run: go("contact") },
      { id: "top", group: "Go to", label: "Back to top", keywords: "home start", icon: ArrowUp, run: go("top") },
      {
        id: "copy-email",
        group: "Actions",
        label: copied ? "Email address copied" : "Copy email address",
        hint: profile.email,
        keywords: "mail contact",
        icon: copied ? Check : Copy,
        run: () => {
          navigator.clipboard.writeText(profile.email).then(
            () => {
              setCopied(true);
              setTimeout(() => setOpen(false), 900);
            },
            () => {
              window.location.href = `mailto:${profile.email}`;
            },
          );
          return "keep";
        },
      },
      {
        id: "resume",
        group: "Actions",
        label: "Download résumé",
        hint: "PDF",
        keywords: "resume cv",
        icon: Download,
        run: () => {
          const a = document.createElement("a");
          a.href = profile.resumeHref;
          a.download = "";
          a.click();
        },
      },
      {
        id: "email",
        group: "Actions",
        label: "Write an email",
        keywords: "mail contact",
        icon: Mail,
        run: () => {
          window.location.href = `mailto:${profile.email}`;
        },
      },
      {
        id: "call",
        group: "Actions",
        label: "Call",
        hint: profile.phone,
        keywords: "phone",
        icon: Phone,
        run: () => {
          window.location.href = profile.phoneHref;
        },
      },
      { id: "github", group: "Links", label: "GitHub", hint: profile.github.label, keywords: "code repos", icon: GitHubIcon, run: external(profile.github.href) },
      { id: "linkedin", group: "Links", label: "LinkedIn", hint: profile.linkedin.label, keywords: "social", icon: LinkedInIcon, run: external(profile.linkedin.href) },
    ];
  }, [copied, agent]);

  const filtered = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const matches = items.filter((i) => `${i.label} ${i.keywords ?? ""} ${i.group}`.toLowerCase().includes(q));
    if (!agent || q.length < 3) return matches;
    // Anything else becomes a question for the agent.
    const question = query.trim();
    return [
      ...matches,
      { id: "ask", group: "AI agent", label: `Ask my AI agent: “${question}”`, keywords: "", icon: Sparkles, run: askAgent(question) },
    ];
  }, [items, query, agent]);

  const groups = groupOrder
    .map((name) => ({ name, items: filtered.filter((i) => i.group === name) }))
    .filter((g) => g.items.length > 0);

  // Global shortcut, plus the open event fired by the header and footer buttons.
  useEffect(() => {
    const show = () => {
      setQuery("");
      setActive(0);
      setCopied(false);
      setOpen(true);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) setOpen(false);
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      inputRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const run = (item: Item) => {
    if (item.run() !== "keep") setOpen(false);
  };

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = filtered.length;
    if (!n) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % n);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + n) % n);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(n - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[Math.min(active, n - 1)];
      if (item) run(item);
    }
  };

  const activeItem = filtered[Math.min(active, filtered.length - 1)];

  return (
    <dialog
      ref={dialogRef}
      className="cmdk"
      aria-label="Command menu"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="cmdk-panel">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
          <Search size={17} className="shrink-0 text-dim" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-autocomplete="list"
            aria-activedescendant={activeItem ? `cmdk-${activeItem.id}` : undefined}
            aria-label="Search sections, links and actions"
            placeholder="Search sections, links and actions"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            className="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-fg placeholder:text-dim focus:outline-none"
          />
          <kbd className="kbd">Esc</kbd>
        </div>

        <div ref={listRef} id="cmdk-list" role="listbox" aria-label="Results" className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group.name} role="group" aria-labelledby={`cmdk-g-${group.name}`}>
              <div id={`cmdk-g-${group.name}`} className="px-3 pt-3 pb-1.5 text-xs font-medium text-dim">
                {group.name}
              </div>
              {group.items.map((item) => {
                const index = filtered.indexOf(item);
                const selected = item === activeItem;
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    id={`cmdk-${item.id}`}
                    role="option"
                    aria-selected={selected}
                    className="cmdk-item"
                    onMouseMove={() => {
                      if (!selected) setActive(index);
                    }}
                    onClick={() => run(item)}
                  >
                    <Icon size={16} strokeWidth={1.9} className={selected ? "text-azure" : "text-dim"} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                    {item.hint && <span className="ml-auto hidden truncate pl-4 text-xs text-dim sm:block">{item.hint}</span>}
                    {item.group === "Links" && <ArrowUpRight size={14} className="shrink-0 text-dim" aria-hidden="true" />}
                    {selected && <CornerDownLeft size={14} className={`${item.hint ? "" : "ml-auto"} shrink-0 text-dim`} aria-hidden="true" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {filtered.length === 0 && (
          <p className="px-4 pb-10 pt-6 text-center text-sm text-dim">
            Nothing matches “{query}”. Try “projects”, “AI” or “email”.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.07] px-4 py-2.5 text-xs text-dim">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd> to move
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd">↵</kbd> to select
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd">Esc</kbd> to close
          </span>
        </div>
      </div>
    </dialog>
  );
}
