import type { ReactNode } from "react";
import { CITE_CLOSE, CITE_OPEN } from "@/lib/agent/protocol";

// A small, safe renderer for the subset of Markdown the agent is asked to use:
// paragraphs, bullet and numbered lists, bold, italics, inline code, links, plus
// citation markers. No raw HTML is ever rendered.

type Renderers = {
  cite: (numbers: number[], key: string) => ReactNode;
  link: (href: string, children: ReactNode, key: string) => ReactNode;
};

type Block =
  | { type: "p" | "h" | "code"; text: string }
  | { type: "ul" | "ol"; items: string[]; start: number };

const INLINE = new RegExp(
  [
    `${CITE_OPEN}([\\d,]+)${CITE_CLOSE}`, // 1 citation marker
    "`([^`\\n]+)`", // 2 code
    "\\*\\*([^\\n]+?)\\*\\*", // 3 bold
    "\\[([^\\]\\n]+)\\]\\(([^)\\s]+)\\)", // 4, 5 link
    "(?<![\\w*])\\*(?![\\s*])([^*\\n]+?)\\*(?![\\w*])", // 6 italic
    "(?<![\\w_])_(?![\\s_])([^_\\n]+?)_(?!\\w)", // 7 italic
    "(https?:\\/\\/[^\\s<>()\\]]+[^\\s<>()\\].,;:!?'\"])", // 8 bare link
  ].join("|"),
  "g",
);

function inline(text: string, r: Renderers, prefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const key = `${prefix}.${n++}`;
    if (m[1] !== undefined) out.push(r.cite(m[1].split(",").map(Number).filter(Boolean), key));
    else if (m[2] !== undefined) out.push(<code key={key}>{m[2]}</code>);
    else if (m[3] !== undefined) out.push(<strong key={key}>{inline(m[3], r, key)}</strong>);
    else if (m[4] !== undefined) out.push(r.link(m[5], inline(m[4], r, key), key));
    else if (m[6] !== undefined || m[7] !== undefined) out.push(<em key={key}>{inline(m[6] ?? m[7], r, key)}</em>);
    else if (m[8] !== undefined) out.push(r.link(m[8], m[8].replace(/^https?:\/\/(www\.)?/, ""), key));
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Lines joined by <br>, each with inline formatting. */
function lines(text: string, r: Renderers, prefix: string): ReactNode[] {
  return text.split("\n").flatMap((line, i) => [...(i > 0 ? [<br key={`${prefix}.br${i}`} />] : []), ...inline(line, r, `${prefix}.${i}`)]);
}

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  // Assigned inside the helpers below, so typed without narrowing to null.
  let list = null as Extract<Block, { items: string[] }> | null;
  let code: string[] | null = null;
  const flushPara = () => {
    if (para.length) blocks.push({ type: "p", text: para.join("\n") });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    if (code) {
      if (line.trim().startsWith("```")) {
        blocks.push({ type: "code", text: code.join("\n") });
        code = null;
      } else code.push(line);
      continue;
    }
    if (line.trim().startsWith("```")) {
      flushPara();
      flushList();
      code = [];
      continue;
    }
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      flushPara();
      const type = numbered ? "ol" : "ul";
      if (list?.type !== type) {
        flushList();
        list = { type, items: [], start: numbered ? Number(numbered[1]) : 1 };
      }
      list.items.push(numbered ? numbered[2] : bullet![1]);
      continue;
    }
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1] += `\n${line.trim()}`;
      continue;
    }
    flushList();
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      blocks.push({ type: "h", text: heading[1] });
    } else para.push(line);
  }
  if (code) blocks.push({ type: "code", text: code.join("\n") });
  flushPara();
  flushList();
  return blocks;
}

export function AgentMarkdown({
  text,
  cite,
  link,
  trailing,
}: Renderers & {
  text: string;
  /** Placed at the end of the last block, e.g. the streaming caret. */
  trailing?: ReactNode;
}) {
  const r = { cite, link };
  const blocks = parse(text);
  return (
    <div className="agent-prose">
      {blocks.map((block, b) => {
        const end = b === blocks.length - 1 ? trailing : null;
        const key = `b${b}`;
        switch (block.type) {
          case "p":
            return (
              <p key={key}>
                {lines(block.text, r, key)}
                {end}
              </p>
            );
          case "h":
            return (
              <p key={key}>
                <strong>{inline(block.text, r, key)}</strong>
                {end}
              </p>
            );
          case "code":
            return (
              <pre key={key}>
                <code>{block.text}</code>
                {end}
              </pre>
            );
          default: {
            const List = block.type;
            return (
              <List key={key} start={block.type === "ol" && block.start !== 1 ? block.start : undefined}>
                {block.items.map((item, i) => (
                  <li key={i}>
                    {lines(item, r, `${key}.${i}`)}
                    {i === block.items.length - 1 && end}
                  </li>
                ))}
              </List>
            );
          }
        }
      })}
      {blocks.length === 0 && trailing}
    </div>
  );
}
