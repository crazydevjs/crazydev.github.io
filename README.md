# Deepak Deodatt Mishra: portfolio

Personal site of a full stack and GenAI developer in Bengaluru. Live at
[crazydev-github-io.vercel.app](https://crazydev-github-io.vercel.app).

Built with Next.js 16 (App Router, TypeScript), Tailwind CSS 4 and Motion.
Sections: hero, Experience, AI engineering (with a replayable example agent
run), Projects, Stack, About and Contact. Press Ctrl K (⌘K on a Mac) for the
command menu. An AI agent answers visitors' questions about Deepak, with
sources (see [AI agent](#ai-agent)).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

## Update the content

Every word on the page lives in [`src/content/profile.ts`](src/content/profile.ts):
summary, experience, the AI section, projects, skills, education and links.
Edit that file; the components read from it.

- **Tech logos:** a tech name gets a logo when it is mapped in
  `src/components/tech-logo.tsx`. Brand marks come from Simple Icons
  (`src/components/brand-icons.ts`); unmapped names show a generic icon.

- **Résumé download:** replace `public/Deepak_Mishra_Resume.pdf`.
- **Project screenshots:** `public/images/projects/*.webp` (16:10, about 1440×900).
  A project without an `image` shows its built-in illustration.
- **Hero card portrait:** `src/assets/portrait.png` (transparent PNG).
  `src/assets/og-portrait.png` is the smaller copy used in the link preview image.
- **About photo:** `src/assets/hoodie.png` (transparent PNG).
- **Certificates:** `public/images/` (linked from the About section).

## Contact form

The form posts to `/api/contact`, which sends the message through
[Resend](https://resend.com). Copy `.env.example` to `.env.local` (or add the
variables in Vercel → Project → Settings → Environment Variables):

| Variable             | Purpose                                                        |
| -------------------- | -------------------------------------------------------------- |
| `RESEND_API_KEY`     | Enables sending. Without it the form opens the visitor's email app. |
| `CONTACT_TO_EMAIL`   | Inbox that receives messages. Defaults to the email in `profile.ts`. |
| `CONTACT_FROM_EMAIL` | Sender address on a domain verified in Resend. The default test sender only delivers to your own Resend account email. |

## AI agent

A chat panel (the "Ask my AI agent" buttons, the floating launcher and the
command menu) where visitors ask about Deepak's work. It is an agent rather
than a chatbot: Claude decides which tools to call, often several searches at
once, answers only from what it retrieved, and cites a numbered source for
each claim.

```
Build time
  résumé PDF + src/content/profile.ts + knowledge/*.md (GitHub, LinkedIn, …)
    ├─ npm run knowledge ─► src/lib/agent/corpus.json  short passages, each with a source and link
    └─ npm run ingest    ─► src/lib/agent/vectors.json one embedding per passage (Gemini), synced to Chroma if configured

Request time
  POST /api/agent ─► Claude agent loop (src/lib/agent/agent.ts, up to 6 model calls)
    ├─ search_knowledge_base    vector search (embedded Orama index, or Chroma) + BM25 keyword search, fused (RRF)
    ├─ show_portfolio_section   scrolls the page to a section
    ├─ show_contact_card        email, phone, links, résumé
    └─ draft_message_to_deepak  an editable draft the visitor sends through /api/contact
  ◄─ NDJSON stream: text, tool steps, citations, cards
```

- **Grounding:** the system prompt (`src/lib/agent/prompt.ts`) tells the agent
  to present Deepak at his best through specific evidence, never invent or
  round up facts, and say so when the knowledge base doesn't cover something.
  Search results go back to Claude as `search_result` blocks with citations on.
- **Vector database:** at request time the vectors in `vectors.json` load into
  [Orama](https://github.com/oramasearch/orama), an open-source vector database
  that runs inside the server function, so semantic search needs no server or
  account. With Chroma configured, ingest syncs the same vectors there and the
  agent queries Chroma first, falling back to the embedded index. Without an
  embedding key, keyword search (BM25) answers alone.
- **Guardrails:** 8 questions a minute and 60 an hour per IP address (kept in
  memory, so per server instance), same-origin requests only, input limits and
  a step cap. Set a monthly spend limit in the Anthropic Console too.
- **Refusals:** with `fallbacks: "default"`, a question Claude's safety
  classifiers decline is re-run on another model by the API instead of failing.

### Turn it on

1. Copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY`
   ([platform.claude.com/settings/keys](https://platform.claude.com/settings/keys)).
2. For semantic search, set `GEMINI_API_KEY` (free tier at
   [aistudio.google.com](https://aistudio.google.com)).
3. Run `npm run ingest` and commit `src/lib/agent/vectors.json`.
4. Add `ANTHROPIC_API_KEY` and `GEMINI_API_KEY` in Vercel and redeploy. The
   agent's buttons only appear in builds made with `ANTHROPIC_API_KEY` set.

Optional, Chroma: set `CHROMA_API_KEY` for Chroma Cloud
([trychroma.com](https://trychroma.com); a key scoped to one database needs
nothing else) or `CHROMA_URL` for a self-hosted server, then run `npm run ingest` again.

### Update what it knows

| Source | Update with |
| --- | --- |
| Portfolio | edit `src/content/profile.ts` |
| Résumé | replace `public/Deepak_Mishra_Resume.pdf` |
| GitHub | `npm run knowledge:github`, then review `knowledge/github.md` (`exclude:` in its front matter drops repos) |
| LinkedIn | paste into `knowledge/linkedin.md`, or `npm run knowledge:linkedin -- <unzipped data export folder>` |
| Anything else | add a Markdown file to `knowledge/` (format in `knowledge/README.md`) |

Then run `npm run ingest` (or `npm run knowledge` to refresh keyword search
only) and commit `src/lib/agent/corpus.json` and `src/lib/agent/vectors.json`.

## Deploy

The repo deploys on Vercel. `vercel.json` sets the framework to Next.js, so a
project that previously served the old static HTML builds correctly without
changing settings in the dashboard.
