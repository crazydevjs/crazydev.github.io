---
source: portfolio
title: About this AI agent
url: #ai
---

## How the agent works

Deepak designed and built this AI agent into his portfolio. It answers questions about his work by retrieving facts from a knowledge base rather than relying on a language model's memory: retrieval-augmented generation (RAG) with an agent on top.

- Knowledge base: his résumé (parsed from the PDF), his LinkedIn profile, his GitHub repositories and READMEs, and the portfolio's own content, split into short passages that each keep their source and a link.
- Hybrid search: every passage is embedded with Google's gemini-embedding-001 model and stored in Orama, an open-source vector database that runs embedded inside the site's server function, so searching by meaning needs no separate database server. Keyword search (BM25) runs alongside it, and the two rankings are merged with reciprocal rank fusion, so a question matches passages by exact terms and by paraphrase. The agent can also use a Chroma vector database when one is configured, and if vector search fails it keeps answering with keyword search alone.
- Reasoning: Anthropic's Claude runs the agent loop. It decides what to look up, can run several searches for one question, and answers only from what it found.
- Tools: besides search, it can scroll the page to a section, show Deepak's contact details, and draft a message to him that the visitor reviews and sends themselves.
- Delivery: a Next.js route handler runs the loop with the official Anthropic TypeScript SDK and streams text, tool calls and sources to the chat panel as newline-delimited JSON.
- Guardrails: sources shown with every answer, no invented facts, per-visitor rate limits, input limits and a cap on steps per question.

## Why it exists

The agent is a working example of the GenAI skills listed on this site (RAG, tool calling and prompt engineering) applied to a real product: the portfolio itself. Visitors can ask specific questions and get grounded answers with sources instead of skimming a résumé.
