# Knowledge base for the portfolio's AI agent

The agent answers only from passages built out of:

| Source | Where it comes from | How to update |
| --- | --- | --- |
| Portfolio | `src/content/profile.ts` | Edit the file |
| Résumé | `public/Deepak_Mishra_Resume.pdf` | Replace the PDF (keep the file name in `profile.ts` in step) |
| GitHub | `knowledge/github.md` | `npm run knowledge:github`, then review the file |
| LinkedIn | `knowledge/linkedin.md` (written by hand) and `knowledge/linkedin-export.md` | Paste into `linkedin.md`, or `npm run knowledge:linkedin -- <export folder>` |
| Anything else | any other `knowledge/*.md` | Add a file |

After any change:

- `npm run ingest` rebuilds the passages and syncs them to Chroma (semantic search).
- `npm run knowledge` rebuilds them for keyword search only, without Chroma.

## Writing a knowledge file

```md
---
source: linkedin        # resume | linkedin | github | portfolio
title: LinkedIn
url: https://www.linkedin.com/in/…
---

## A topic
url: https://link-for-this-passage   (optional)

Plain facts, one topic per "## " section.
```

- HTML comments (`<!-- -->`) are notes for you; the agent never sees them.
- `draft: true` in the front matter leaves a file out.
- Everything else is fair game for the agent to repeat to visitors, so keep it factual and public.

This README itself is not ingested.
