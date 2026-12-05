"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CircleExclamationPoint,
  Copy,
  Download,
  FileText,
  Globe,
  LoaderCircle,
  Mail,
  PanelTop,
  PenLine,
  Phone,
  RotateCcw,
  Search,
  Send,
  Square,
  X,
} from "lucide-react";
import { profile } from "@/content/profile";
import {
  CITE_CLOSE,
  CITE_OPEN,
  chatLimits,
  sectionLabels,
  stripCitations,
  type AgentAction,
  type AgentEvent,
  type ChatTurn,
  type Draft,
  type SectionId,
  type SourceKind,
  type SourceRef,
  type ToolName,
} from "@/lib/agent/protocol";
import { limits, mailtoHref, readContact, validateContact, type ContactErrors } from "@/lib/contact";
import { GitHubIcon, LinkedInIcon } from "../icons";
import { AgentAvatar } from "./agent-avatar";
import { AgentMarkdown } from "./agent-markdown";
import type { PendingQuestion } from "./agent-root";

type Step = { id: string; name: ToolName; label: string; state: "running" | "done" | "failed"; note?: string };
type UserMessage = { id: string; role: "user"; text: string };
type AgentMessage = {
  id: string;
  role: "assistant";
  text: string;
  steps: Step[];
  sources: SourceRef[];
  actions: AgentAction[];
  status: "streaming" | "done" | "stopped" | "error";
  error?: string;
};
type Message = UserMessage | AgentMessage;
type Icon = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;

const STORAGE_KEY = "deepak-agent:v1";

const suggestions = [
  "What has he built with AI?",
  "Walk me through his work at CXO Enterprises",
  "Would he fit a full stack Next.js role?",
  "How can I get in touch with him?",
];

const NOT_ON = "The AI agent isn’t switched on right now. You can still reach Deepak through the contact form.";
const OFFLINE = "Couldn’t reach the agent. Check your connection and try again.";
const CUT_OFF = "The answer was cut off before it finished. Try asking again.";

const toolIcons: Record<ToolName, Icon> = {
  search_knowledge_base: Search,
  show_portfolio_section: PanelTop,
  show_contact_card: Mail,
  draft_message_to_deepak: PenLine,
};

const sourceIcons: Record<SourceKind, Icon> = {
  resume: FileText,
  linkedin: LinkedInIcon,
  github: GitHubIcon,
  portfolio: Globe,
};

const uid = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
const smallScreen = () => window.matchMedia("(width < 40rem)").matches;

function loadMessages(): Message[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return (saved as Message[]).map((m) => (m.role === "assistant" && m.status === "streaming" ? { ...m, status: "stopped" } : m));
  } catch {
    return [];
  }
}

function scrollToSection(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

/** Link attributes for a URL from the agent: page anchors scroll, everything else opens in a new tab. */
function linkProps(raw: string, goTo: (id: string) => void) {
  const url = raw.startsWith(profile.siteUrl) ? raw.slice(profile.siteUrl.length) || "/" : raw;
  const anchor = /^\/?#([\w-]+)$/.exec(url);
  if (anchor) {
    return {
      href: `#${anchor[1]}`,
      onClick: (e: MouseEvent) => {
        e.preventDefault();
        goTo(anchor[1]);
      },
    };
  }
  if (/^(mailto|tel):/.test(url)) return { href: url };
  if (/^https?:\/\//.test(url) || url.startsWith("/")) return { href: url, target: "_blank", rel: "noreferrer" };
  return null;
}

const shortTitle = (title: string) => title.replace(/^(Résumé|LinkedIn|GitHub|Portfolio): /, "");

export default function AgentPanel({
  open,
  onClose,
  pending,
  onPendingTaken,
}: {
  open: boolean;
  onClose: () => void;
  pending: PendingQuestion | null;
  onPendingTaken: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>(loadMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);

  /** Scrolls the page to a section; on phones the panel covers the page, so it closes first. */
  const goTo = (id: string) => {
    if (smallScreen()) onClose();
    requestAnimationFrame(() => scrollToSection(id));
  };

  async function ask(raw: string, base: Message[] = messages) {
    const question = raw.trim().slice(0, chatLimits.message);
    if (!question || abortRef.current) return;
    const controller = new AbortController();
    abortRef.current = controller;

    const history: ChatTurn[] = [];
    for (const m of base) {
      if (m.role === "user") history.push({ role: "user", content: m.text });
      else if (m.status !== "error" && stripCitations(m.text).trim()) history.push({ role: "assistant", content: stripCitations(m.text) });
    }
    history.push({ role: "user", content: question });

    const reply: AgentMessage = { id: uid(), role: "assistant", text: "", steps: [], sources: [], actions: [], status: "streaming" };
    setMessages([...base, { id: uid(), role: "user", text: question }, reply]);
    setBusy(true);
    setAnnouncement("");
    stick.current = true;

    const update = (change: (m: AgentMessage) => AgentMessage) =>
      setMessages((list) => list.map((m) => (m.id === reply.id && m.role === "assistant" ? change(m) : m)));

    const apply = (event: AgentEvent) => {
      switch (event.t) {
        case "text":
          update((m) => ({ ...m, text: m.text + event.v }));
          break;
        case "replace":
          update((m) => ({ ...m, text: event.v, sources: [] }));
          break;
        case "tool":
          update((m) => ({ ...m, steps: [...m.steps, { id: event.id, name: event.name, label: event.label, state: "running" }] }));
          break;
        case "tool_done":
          update((m) => ({
            ...m,
            steps: m.steps.map((s) => (s.id === event.id ? { ...s, state: event.ok ? "done" : "failed", note: event.note } : s)),
          }));
          break;
        case "cite":
          update((m) => {
            const sources = [...m.sources];
            const numbers = event.refs.map((ref) => {
              let i = sources.findIndex((s) => s.id === ref.id);
              if (i < 0) i = sources.push(ref) - 1;
              return i + 1;
            });
            return { ...m, sources, text: `${m.text}${CITE_OPEN}${[...new Set(numbers)].join(",")}${CITE_CLOSE}` };
          });
          break;
        case "action":
          update((m) => ({ ...m, actions: [...m.actions, event.action] }));
          // On wide screens the page stays visible beside the panel, so the agent can take you there.
          if (event.action.kind === "section" && !smallScreen()) scrollToSection(event.action.section);
          break;
      }
    };

    const finish = (status: AgentMessage["status"], error?: string) => {
      update((m) => ({ ...m, status, error, steps: m.steps.map((s) => (s.state === "running" ? { ...s, state: "failed" } : s)) }));
      setAnnouncement(error ?? (status === "done" ? "Answer ready." : "Stopped."));
    };

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        finish("error", res.status === 503 ? NOT_ON : body.error || OFFLINE);
        return;
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let done = false;
      let failure: string | undefined;
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += chunk.value;
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          let event: AgentEvent;
          try {
            event = JSON.parse(line) as AgentEvent;
          } catch {
            continue;
          }
          if (event.t === "done") done = true;
          else if (event.t === "error") failure = event.message;
          else apply(event);
        }
      }
      if (failure) finish("error", failure);
      else if (done) finish("done");
      else finish("error", CUT_OFF);
    } catch {
      finish(controller.signal.aborted ? "stopped" : "error", controller.signal.aborted ? undefined : OFFLINE);
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  // A question sent from elsewhere on the page (hero button, command menu).
  const takePending = useEffectEvent((question: PendingQuestion) => {
    onPendingTaken();
    if (abortRef.current) setInput(question.text);
    else void ask(question.text);
  });
  useEffect(() => {
    if (pending) takePending(pending);
  }, [pending]);

  useEffect(() => {
    if (!open) return;
    stick.current = true;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    const frame = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Keep the conversation for this browser session; skip the writes while an answer streams.
  useEffect(() => {
    if (busy) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Storage full or blocked: the conversation just won't survive a reload.
    }
  }, [messages, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Follow the answer as it streams, unless the visitor has scrolled up to read.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };

  const resize = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || !input.trim()) return;
    void ask(input);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "";
  };

  const onInputKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setAnnouncement("Started a new conversation.");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing stored.
    }
    inputRef.current?.focus();
  };

  const retry = (replyId: string) => {
    const index = messages.findIndex((m) => m.id === replyId);
    const question = messages[index - 1];
    if (index >= 1 && question.role === "user") void ask(question.text, messages.slice(0, index - 1));
  };

  return (
    <section
      id="agent-panel"
      className="agent-panel"
      data-open={open}
      inert={!open}
      role="dialog"
      aria-modal="false"
      aria-labelledby="agent-title"
      aria-describedby="agent-subtitle"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <header className="agent-head">
        <AgentAvatar size={40} live />
        <div className="min-w-0 flex-1">
          <h2 id="agent-title" className="truncate text-[0.9375rem] font-semibold tracking-tight text-fg">
            Deepak’s AI agent
          </h2>
          <p id="agent-subtitle" className="truncate text-xs text-dim">
            Reads his résumé, LinkedIn, GitHub
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="agent-icon-btn" onClick={reset} aria-label="Start a new conversation" title="New conversation">
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="agent-icon-btn" onClick={onClose} aria-label="Close the AI agent" title="Close (Esc)">
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div ref={scrollRef} className="agent-scroll" onScroll={onScroll}>
        {messages.length === 0 ? (
          <Welcome onAsk={(q) => void ask(q)} />
        ) : (
          <ol className="flex flex-col gap-6" aria-label="Conversation">
            {messages.map((m) =>
              m.role === "user" ? (
                <li key={m.id} className="agent-msg flex justify-end">
                  <p className="agent-user">{m.text}</p>
                </li>
              ) : (
                <li key={m.id} className="agent-msg">
                  <Reply message={m} goTo={goTo} onRetry={() => retry(m.id)} />
                </li>
              ),
            )}
          </ol>
        )}
      </div>

      <form className="agent-composer" onSubmit={submit}>
        <div className="agent-input">
          <label htmlFor="agent-input" className="sr-only">
            Ask about Deepak
          </label>
          <textarea
            id="agent-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={chatLimits.message}
            placeholder="Ask about his projects, stack or experience"
            onChange={(e) => {
              setInput(e.target.value);
              resize();
            }}
            onKeyDown={onInputKey}
          />
          {busy ? (
            <button type="button" className="agent-send" onClick={() => abortRef.current?.abort()} aria-label="Stop the answer">
              <Square size={13} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="agent-send" disabled={!input.trim()} aria-label="Send">
              <ArrowUp size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-2 flex justify-between gap-3 px-1 text-[0.6875rem] leading-snug text-dim">
          <span>AI answers can contain mistakes. Check the linked sources.</span>
          {input.length > chatLimits.message * 0.8 && (
            <span className="shrink-0 tabular-nums">
              {input.length}/{chatLimits.message}
            </span>
          )}
        </p>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  );
}

function Welcome({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="flex min-h-full flex-col justify-end">
      <AgentAvatar size={60} live />
      <h3 className="mt-4 text-lg font-semibold tracking-tight text-fg">Ask me about Deepak</h3>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed">
        I’m his AI agent. I search his résumé, LinkedIn and GitHub before I answer, and link my sources so you can check them.
      </p>
      <ul className="mt-5 flex flex-col gap-2" aria-label="Suggested questions">
        {suggestions.map((q) => (
          <li key={q}>
            <button type="button" className="agent-suggestion" onClick={() => onAsk(q)}>
              <span>{q}</span>
              <ArrowUpRight size={15} className="shrink-0 text-dim" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Reply({ message, goTo, onRetry }: { message: AgentMessage; goTo: (id: string) => void; onRetry: () => void }) {
  const streaming = message.status === "streaming";
  const thinking = streaming && !message.text && !message.steps.some((s) => s.state === "running");

  const source = (ref: SourceRef, className: string, children: ReactNode, key?: string | number) => {
    const props = linkProps(ref.url ?? "", goTo);
    return props ? (
      <a key={key} {...props} className={className} title={ref.title}>
        {children}
      </a>
    ) : (
      <span key={key} className={className} title={ref.title}>
        {children}
      </span>
    );
  };

  return (
    <div>
      {message.steps.length > 0 && <Steps steps={message.steps} open={streaming} />}
      {thinking && <p className="agent-thinking">Thinking</p>}
      {message.text && (
        <AgentMarkdown
          text={message.text}
          trailing={streaming ? <span className="caret" aria-hidden="true" /> : null}
          cite={(numbers, key) => (
            <span key={key} className="agent-cites">
              {numbers.map((n) => {
                const ref = message.sources[n - 1];
                return ref ? source(ref, "agent-cite", <span aria-label={`Source ${n}: ${ref.title}`}>{n}</span>, n) : null;
              })}
            </span>
          )}
          link={(href, children, key) => {
            const props = linkProps(href, goTo);
            return props ? (
              <a key={key} {...props}>
                {children}
              </a>
            ) : (
              <span key={key}>{children}</span>
            );
          }}
        />
      )}
      {message.actions.map((action, i) => (
        <ActionCard key={i} action={action} goTo={goTo} />
      ))}
      {message.sources.length > 0 && (
        <div className="mt-4">
          <p className="text-[0.6875rem] font-medium text-dim">Sources</p>
          <ol className="mt-1.5 flex flex-col gap-1">
            {message.sources.map((ref, i) => {
              const KindIcon = sourceIcons[ref.source];
              return (
                <li key={ref.id}>
                  {source(
                    ref,
                    "agent-source",
                    <>
                      <span className="agent-source-n">{i + 1}</span>
                      <KindIcon size={13} className="shrink-0 text-dim" aria-hidden="true" />
                      <span className="truncate">{shortTitle(ref.title)}</span>
                    </>,
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {message.status === "stopped" && <p className="mt-2 text-xs text-dim">Stopped.</p>}
      {message.status === "error" && (
        <div className="agent-error" role="alert">
          <CircleExclamationPoint size={16} className="mt-0.5 shrink-0 text-rose" aria-hidden="true" />
          <div>
            <p>{message.error}</p>
            <button type="button" className="mt-1.5 font-medium text-fg underline underline-offset-4" onClick={onRetry}>
              Try again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Steps({ steps, open }: { steps: Step[]; open: boolean }) {
  const list = (
    <ul className="agent-steps">
      {steps.map((s) => {
        const ToolIcon = toolIcons[s.name];
        return (
          <li key={s.id} className="agent-step" data-state={s.state}>
            {s.state === "running" ? (
              <LoaderCircle size={14} className="mt-[3px] shrink-0 animate-spin text-azure" aria-hidden="true" />
            ) : s.state === "failed" ? (
              <CircleExclamationPoint size={14} className="mt-[3px] shrink-0 text-rose" aria-hidden="true" />
            ) : (
              <ToolIcon size={14} className="mt-[3px] shrink-0 text-azure" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2">{s.label}</span>
              {s.note && <span className="block text-xs text-dim">{s.note}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
  if (open) return <div className="mb-3">{list}</div>;

  const searches = steps.filter((s) => s.name === "search_knowledge_base").length;
  const others = steps.length - searches;
  const summary = searches
    ? `Searched ${searches === 1 ? "once" : `${searches} times`}${others ? `, ${others} more ${others === 1 ? "step" : "steps"}` : ""}`
    : `${steps.length} ${steps.length === 1 ? "step" : "steps"}`;
  return (
    <details className="agent-steps-details mb-3">
      <summary>{summary}</summary>
      {list}
    </details>
  );
}

function ActionCard({ action, goTo }: { action: AgentAction; goTo: (id: string) => void }) {
  if (action.kind === "section") return <SectionCard section={action.section} goTo={goTo} />;
  if (action.kind === "contact") return <ContactCard />;
  return <DraftCard draft={action.draft} />;
}

function SectionCard({ section, goTo }: { section: SectionId; goTo: (id: string) => void }) {
  return (
    <div className="agent-card flex items-center gap-3">
      <span className="node">
        <PanelTop size={16} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{sectionLabels[section]}</p>
        <p className="text-xs text-dim">Section on this page</p>
      </div>
      <a
        href={`#${section}`}
        className="btn btn-glass btn-sm"
        onClick={(e) => {
          e.preventDefault();
          goTo(section);
        }}
      >
        Go there
        <ArrowDownRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

function ContactCard() {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(profile.email).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      },
      () => {
        window.location.href = `mailto:${profile.email}`;
      },
    );

  const rows: { icon: Icon; label: string; href: string; external?: boolean }[] = [
    { icon: Phone, label: profile.phone, href: profile.phoneHref },
    { icon: LinkedInIcon, label: profile.linkedin.label, href: profile.linkedin.href, external: true },
    { icon: GitHubIcon, label: profile.github.label, href: profile.github.href, external: true },
  ];

  return (
    <div className="agent-card">
      <div className="flex items-center gap-3">
        <AgentAvatar size={40} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{profile.shortName}</p>
          <p className="truncate text-xs text-dim">
            {profile.title}, {profile.city}
          </p>
        </div>
      </div>
      <ul className="mt-3 flex flex-col gap-1">
        <li className="agent-row">
          <Mail size={15} className="shrink-0 text-dim" aria-hidden="true" />
          <a href={`mailto:${profile.email}`} className="min-w-0 flex-1 truncate">
            {profile.email}
          </a>
          <button type="button" className="agent-icon-btn -my-1 !h-8 !w-8" onClick={copy} aria-label={copied ? "Email address copied" : "Copy email address"}>
            {copied ? <Check size={14} className="text-mint" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          </button>
        </li>
        {rows.map(({ icon: RowIcon, label, href, external }) => (
          <li key={href}>
            <a href={href} className="agent-row" {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
              <RowIcon size={15} className="shrink-0 text-dim" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {external && <ArrowUpRight size={14} className="shrink-0 text-dim" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
      <a href={profile.resumeHref} download className="btn btn-primary btn-sm mt-3 w-full">
        <Download size={15} aria-hidden="true" />
        Download résumé
      </a>
    </div>
  );
}

function DraftCard({ draft }: { draft: Draft }) {
  const id = useId();
  const [fields, setFields] = useState(draft);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "mailto">("idle");

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = readContact(fields);
    const found = validateContact(input);
    setErrors(found);
    const firstInvalid = (["name", "email", "message"] as const).find((k) => found[k]);
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setStatus("sending");
    const fallback = () => {
      window.location.href = mailtoHref(profile.email, input);
      setStatus("mailto");
    };
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, company: "" }),
      });
      if (res.ok) return setStatus("sent");
      if (res.status === 400) {
        const body = (await res.json().catch(() => ({}))) as { errors?: ContactErrors };
        setErrors(body.errors ?? {});
        return setStatus("idle");
      }
      fallback();
    } catch {
      fallback();
    }
  };

  if (status === "sent") {
    return (
      <p className="agent-card flex items-center gap-2 text-sm text-fg" role="status">
        <Check size={16} className="shrink-0 text-mint" aria-hidden="true" />
        Message sent. Replies will go to {fields.email}.
      </p>
    );
  }

  const field = (name: keyof Draft, label: string, props: Record<string, unknown>) => (
    <div className={name === "message" ? "col-span-2" : ""}>
      <label htmlFor={`${id}-${name}`} className="text-xs font-medium text-soft">
        {label}
      </label>
      {name === "message" ? (
        <textarea
          id={`${id}-${name}`}
          name={name}
          rows={5}
          value={fields.message}
          onChange={(e) => setFields((f) => ({ ...f, message: e.target.value }))}
          aria-invalid={errors.message ? true : undefined}
          className="agent-field resize-y"
          {...props}
        />
      ) : (
        <input
          id={`${id}-${name}`}
          name={name}
          value={fields[name]}
          onChange={(e) => setFields((f) => ({ ...f, [name]: e.target.value }))}
          aria-invalid={errors[name] ? true : undefined}
          className="agent-field"
          {...props}
        />
      )}
      {errors[name] && <p className="mt-1 text-xs text-rose">{errors[name]}</p>}
    </div>
  );

  return (
    <form className="agent-card" onSubmit={send} noValidate aria-label="Message to Deepak">
      <p className="flex items-center gap-2 text-sm font-medium text-fg">
        <PenLine size={15} className="text-azure" aria-hidden="true" />
        Draft message to Deepak
      </p>
      <p className="mt-1 text-xs text-dim">Edit anything, then send it yourself. Nothing is sent until you do.</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {field("name", "Your name", { type: "text", autoComplete: "name", maxLength: limits.name })}
        {field("email", "Your email", { type: "email", autoComplete: "email", maxLength: limits.email })}
        {field("message", "Message", { maxLength: limits.message })}
      </div>
      {status === "mailto" ? (
        <p className="mt-3 text-xs text-soft" role="status">
          Your email app should open with the message filled in. If it doesn’t, write to{" "}
          <a href={`mailto:${profile.email}`} className="text-azure underline underline-offset-4">
            {profile.email}
          </a>
          .
        </p>
      ) : (
        <button type="submit" className="btn btn-primary btn-sm mt-3 w-full" disabled={status === "sending"}>
          {status === "sending" ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
          {status === "sending" ? "Sending…" : "Send to Deepak"}
        </button>
      )}
    </form>
  );
}
