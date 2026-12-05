// Builds the agent's knowledge base from three places:
//   1. src/content/profile.ts         the portfolio's own content
//   2. public/<résumé>.pdf            the résumé, parsed from the PDF
//   3. knowledge/*.md                 GitHub, LinkedIn and anything else you add
// Each becomes a list of short passages ("chunks") with a source, title and link.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import {
  about,
  achievements,
  ai,
  certificates,
  currentRole,
  dailyStack,
  earlierRoles,
  education,
  heroStats,
  moreBuilds,
  profile,
  projects,
  skills,
} from "@/content/profile";
import { sourceKinds, type SourceKind } from "@/lib/agent/protocol";
import type { Chunk, Corpus } from "@/lib/agent/types";

const MAX_CHARS = 1400;

const plain = (text: string) => text.replace(/\*\*/g, "");
const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const lines = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n");

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function sentenceCase(text: string) {
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/**
 * Splits long text on paragraph, then line, boundaries into pieces of about MAX_CHARS.
 * Text a little over the limit stays whole, and a short tail joins the piece before it.
 */
export function splitText(text: string, max = MAX_CHARS): string[] {
  if (text.length <= max * 1.3) return [text];
  const pieces: string[] = [];
  let current = "";
  const units = text.split(/\n{2,}/).flatMap((para) => (para.length > max ? para.split("\n") : [para]));
  for (const unit of units) {
    if (current && current.length + unit.length + 2 > max) {
      pieces.push(current);
      current = unit;
    } else {
      current = current ? `${current}\n\n${unit}` : unit;
    }
  }
  if (current && pieces.length > 0 && current.length < max * 0.3) pieces[pieces.length - 1] += `\n\n${current}`;
  else if (current) pieces.push(current);
  return pieces;
}

// 1. Portfolio content ----------------------------------------------------------

export function profileChunks(): Chunk[] {
  const chunk = (id: string, title: string, url: string | undefined, text: string): Chunk => ({
    id: `portfolio:${id}`,
    source: "portfolio",
    title,
    url,
    text: text.trim(),
  });
  const role = `${currentRole.title} at ${currentRole.company}, ${currentRole.place} (${currentRole.period})`;

  return [
    chunk(
      "overview",
      `${profile.shortName}: overview`,
      "#top",
      lines(
        `${profile.name} (${profile.shortName}) is a ${profile.title} based in ${profile.location}.`,
        `Current role: ${role}. ${profile.status}.`,
        `In his words: ${profile.lede}`,
        profile.description,
        `Highlights: ${heroStats.map((s) => `${s.value} ${s.label}`).join("; ")}.`,
        `Contact: email ${profile.email}; LinkedIn ${profile.linkedin.href}; GitHub ${profile.github.href}; portfolio ${profile.siteUrl}; résumé (PDF) ${profile.resumeHref}.`,
      ),
    ),
    chunk(
      "role-cxo",
      `${currentRole.title}, ${currentRole.company}`,
      "#work",
      lines(
        `${role}.`,
        currentRole.intro,
        `Products he works on: ${currentRole.products.map((p) => `${p.name} (${p.kind})`).join("; ")}.`,
      ),
    ),
    ...currentRole.products.map((p) =>
      chunk(
        `cxo-${p.id}`,
        `${currentRole.company}: ${p.name}`,
        "#work",
        lines(
          `${p.name}: ${p.kind}. Deepak's work as ${role}.`,
          `Stack: ${p.stack.join(", ")}.`,
          "What he built:",
          bullets(p.points.map(plain)),
        ),
      ),
    ),
    ...earlierRoles.map((r) =>
      chunk(
        `role-${slugify(`${r.title} ${r.org}`)}`,
        `${r.title}, ${r.org} (${r.period})`,
        "#work",
        lines(
          `${r.title}, ${r.org}, ${r.period}.`,
          r.text,
          r.links.length > 0 && `Links: ${r.links.map((l) => `${l.label} ${l.href}`).join("; ")}.`,
        ),
      ),
    ),
    chunk(
      "ai-capabilities",
      "GenAI engineering: what he builds",
      "#ai",
      lines(ai.intro, bullets(ai.capabilities.map((c) => `${c.title}: ${c.text}`))),
    ),
    chunk(
      "ai-shipped",
      "GenAI work shipped at CXO Enterprises, and AI tools",
      "#ai",
      lines(
        `AI features shipped at ${currentRole.company}:`,
        bullets(ai.shipped.map((s) => `${s.product}: ${s.text}`)),
        `Models and frameworks he uses: ${ai.tools.join(", ")}.`,
      ),
    ),
    ...projects.map((p) =>
      chunk(
        `project-${p.slug}`,
        `Project: ${p.title}`,
        p.links[0]?.href ?? "#projects",
        lines(
          `${p.title}: ${p.kind}.`,
          `Stack: ${p.stack.join(", ")}.`,
          p.text,
          `Links: ${p.links.map((l) => `${l.label} ${l.href}`).join("; ")}.`,
        ),
      ),
    ),
    chunk(
      "more-builds",
      "More builds: smaller sites and apps",
      "#projects",
      bullets(moreBuilds.map((b) => `${b.label} (${b.href}): ${b.text}`)),
    ),
    chunk(
      "skills",
      "Skills and tech stack",
      "#stack",
      lines(...skills.map((g) => `${g.group}: ${g.items.join(", ")}.`), `Uses every day: ${[...dailyStack].join(", ")}.`),
    ),
    chunk("about", "About Deepak, in his words", "#about", about.join("\n\n")),
    chunk(
      "education",
      "Education and certifications",
      "#about",
      lines(
        `${education.degree}, ${education.school}, ${education.period}.`,
        `Certificates: ${certificates.map((c) => c.label).join("; ")}.`,
      ),
    ),
    chunk("achievements", "Achievements and leadership", "#about", bullets(achievements.map((a) => `${a.title}: ${a.text}`))),
  ];
}

// 2. Résumé PDF -------------------------------------------------------------------

const SECTION_HEADING = /^[A-Z][A-Z &/]{4,40}$/;
/** A line that ends in a date or date range, like "Jul 2026 – Present" or "2023 – 2026". */
const DATED = /(?:\b[A-Z][a-z]{2} )?\d{4}(?:\s*[–-]\s*(?:Present|(?:[A-Z][a-z]{2} )?\d{4}))?$/;
const isEntryHead = (line: string) => / — | \| /.test(line) || DATED.test(line);

type Entry = { head: string; body: string[]; context?: string };

/** Splits a long résumé section into its entries (a role, a product, a project). */
function resumeEntries(sectionLines: string[]): Entry[] {
  const entries: Entry[] = [];
  let context: string | undefined;
  for (const line of sectionLines) {
    if (isEntryHead(line)) {
      const dated = DATED.test(line);
      if (dated) context = line;
      entries.push({ head: line, body: [], context: dated ? undefined : context });
    } else if (entries.length > 0) {
      entries[entries.length - 1].body.push(line);
    } else {
      entries.push({ head: "", body: [line] });
    }
  }
  // A role line with nothing under it ("Full Stack Developer — CXO… Jul 2026 – Present")
  // is kept as context for the product entries that follow it.
  return entries.filter((e) => e.body.length > 0);
}

export async function resumeChunks(file: string, href: string): Promise<Chunk[]> {
  if (!existsSync(file)) {
    console.warn(`Résumé not found at ${file}; skipping it.`);
    return [];
  }
  const pdf = await getDocumentProxy(new Uint8Array(await readFile(file)), { verbosity: 0 });
  const { text } = await extractText(pdf, { mergePages: true });
  const all = text
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const sections: { title: string; lines: string[] }[] = [{ title: "Name and contact details", lines: [] }];
  for (const line of all) {
    const current = sections[sections.length - 1];
    if (SECTION_HEADING.test(line) && current.lines.length > 0) sections.push({ title: sentenceCase(line), lines: [] });
    else current.lines.push(line);
  }

  const chunks: Chunk[] = [];
  for (const section of sections) {
    const body = section.lines.join("\n");
    if (!body) continue;
    const base = `resume:${slugify(section.title)}`;
    if (body.length <= MAX_CHARS) {
      chunks.push({ id: base, source: "resume", title: `Résumé: ${section.title}`, url: href, text: body });
      continue;
    }
    for (const entry of resumeEntries(section.lines)) {
      const name = entry.head.split(/ — | \| | – /)[0].replace(DATED, "").trim() || section.title;
      const entryText = lines(entry.context, entry.head, ...entry.body);
      splitText(entryText).forEach((piece, i) =>
        chunks.push({
          id: `${base}:${slugify(name)}${i ? `-${i + 1}` : ""}`,
          source: "resume",
          title: `Résumé: ${section.title}, ${name}`,
          url: href,
          text: piece,
        }),
      );
    }
  }
  return chunks;
}

// 3. Markdown knowledge files ----------------------------------------------------

/**
 * Front matter sets the source and title:
 *   ---
 *   source: github        (resume | linkedin | github | portfolio)
 *   title: GitHub
 *   url: https://github.com/…
 *   ---
 * Each "## " section becomes a passage; a "url: …" line at the top of a section
 * links that passage. HTML comments are notes for you and never reach the agent.
 */
export function markdownChunks(fileName: string, raw: string): Chunk[] {
  const src = raw.replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  const frontMatter = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  const meta: Record<string, string> = {};
  for (const line of frontMatter?.[1].split("\n") ?? []) {
    const m = /^(\w+):\s*(.*)$/.exec(line);
    if (m) meta[m[1]] = m[2].replace(/\s+#.*$/, "").trim();
  }
  if (meta.draft === "true") return [];

  let body = frontMatter ? src.slice(frontMatter[0].length) : src;
  const h1 = /^# (.+)$/m.exec(body);
  if (h1) body = body.replace(h1[0], "");
  const source = (sourceKinds as string[]).includes(meta.source) ? (meta.source as SourceKind) : "portfolio";
  const docTitle = meta.title || h1?.[1].trim() || path.basename(fileName, ".md");
  const fileSlug = slugify(path.basename(fileName, ".md"));
  const prefix = fileSlug === source ? source : `${source}:${fileSlug}`;

  const [intro, ...rest] = body.split(/^## /m);
  const sections = [
    { heading: "", text: intro.trim() },
    ...rest.map((part) => {
      const nl = part.indexOf("\n");
      return { heading: (nl < 0 ? part : part.slice(0, nl)).trim(), text: nl < 0 ? "" : part.slice(nl + 1).trim() };
    }),
  ];

  const chunks: Chunk[] = [];
  for (const { heading, text } of sections) {
    const urlLine = /^url:\s*(\S+)\s*(?:\n|$)/.exec(text);
    const content = (urlLine ? text.slice(urlLine[0].length) : text).trim();
    if (!content) continue;
    const id = `${prefix}:${slugify(heading || "intro")}`;
    splitText(content).forEach((piece, i) =>
      chunks.push({
        id: i ? `${id}-${i + 1}` : id,
        source,
        title: heading ? `${docTitle}: ${heading}` : docTitle,
        url: urlLine?.[1] ?? (meta.url || undefined),
        text: piece,
      }),
    );
  }
  return chunks;
}

async function knowledgeDirChunks(dir: string): Promise<Chunk[]> {
  if (!existsSync(dir)) return [];
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md").sort();
  const chunks: Chunk[] = [];
  for (const file of files) chunks.push(...markdownChunks(file, await readFile(path.join(dir, file), "utf8")));
  return chunks;
}

// Corpus ----------------------------------------------------------------------------

export const corpusPath = (root = process.cwd()) => path.join(root, "src", "lib", "agent", "corpus.json");

export async function buildCorpus(root = process.cwd()): Promise<Corpus> {
  const chunks = [
    ...profileChunks(),
    ...(await resumeChunks(path.join(root, "public", profile.resumeHref), profile.resumeHref)),
    ...(await knowledgeDirChunks(path.join(root, "knowledge"))),
  ];

  const seen = new Map<string, number>();
  for (const chunk of chunks) {
    const n = seen.get(chunk.id) ?? 0;
    seen.set(chunk.id, n + 1);
    if (n > 0) chunk.id = `${chunk.id}-${n + 1}`;
  }

  const hash = createHash("sha256").update(JSON.stringify(chunks)).digest("hex").slice(0, 16);
  return { version: 1, hash, chunks };
}

export async function writeCorpus(corpus: Corpus, root = process.cwd()) {
  await writeFile(corpusPath(root), `${JSON.stringify(corpus, null, 2)}\n`);
}

export function describeCorpus(corpus: Corpus) {
  const bySource = new Map<string, number>();
  for (const c of corpus.chunks) bySource.set(c.source, (bySource.get(c.source) ?? 0) + 1);
  const counts = [...bySource].map(([source, n]) => `${source} ${n}`).join(", ");
  const chars = corpus.chunks.reduce((sum, c) => sum + c.text.length, 0);
  return `${corpus.chunks.length} passages (${counts}), ${Math.round(chars / 1000)}k characters, hash ${corpus.hash}`;
}

/** Loads .env.local and .env the way `next dev` does, for scripts run outside Next. */
export function loadEnv(root = process.cwd()) {
  for (const file of [".env.local", ".env"]) {
    const full = path.join(root, file);
    if (existsSync(full)) process.loadEnvFile(full);
  }
}
