// Embedding providers for the knowledge base. The same provider must embed the
// passages (npm run ingest) and the questions (at runtime): each provider has an id
// that ingest records on the Chroma collection and search checks before querying.
//
// Picked from the environment:
//   EMBEDDING_PROVIDER=gemini | openai | local   (optional; otherwise the first key found)
//   GEMINI_API_KEY   gemini-embedding-001, 768 dimensions (has a free tier)
//   OPENAI_API_KEY   text-embedding-3-small, 1536 dimensions
//   local            an offline hashing embedder: no key, keyword-level quality; for development

import { tokenize } from "./text";

export type EmbedTask = "document" | "query";

export type Embedder = {
  /** provider:model:dimensions */
  id: string;
  embed(texts: string[], task: EmbedTask): Promise<number[][]>;
};

function normalize(vector: number[]) {
  const norm = Math.hypot(...vector) || 1;
  return vector.map((x) => x / norm);
}

async function postJson<T>(url: string, headers: Record<string, string>, body: unknown, what: string): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`${what} embeddings failed with ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

async function inBatches(texts: string[], size: number, run: (batch: string[]) => Promise<number[][]>) {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += size) out.push(...(await run(texts.slice(i, i + size))));
  return out;
}

function gemini(apiKey: string): Embedder {
  const model = "gemini-embedding-001";
  const dimensions = 768;
  return {
    id: `gemini:${model}:${dimensions}`,
    embed: (texts, task) =>
      inBatches(texts, 100, async (batch) => {
        const data = await postJson<{ embeddings: { values: number[] }[] }>(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`,
          { "x-goog-api-key": apiKey },
          {
            requests: batch.map((text) => ({
              model: `models/${model}`,
              content: { parts: [{ text }] },
              taskType: task === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
              outputDimensionality: dimensions,
            })),
          },
          "Gemini",
        );
        // Below 3072 dimensions Gemini vectors aren't normalized; Chroma's distances assume they are.
        return data.embeddings.map((e) => normalize(e.values));
      }),
  };
}

function openai(apiKey: string): Embedder {
  const model = "text-embedding-3-small";
  return {
    id: `openai:${model}:1536`,
    embed: (texts) =>
      inBatches(texts, 256, async (batch) => {
        const data = await postJson<{ data: { index: number; embedding: number[] }[] }>(
          "https://api.openai.com/v1/embeddings",
          { Authorization: `Bearer ${apiKey}` },
          { model, input: batch },
          "OpenAI",
        );
        return data.data.sort((a, b) => a.index - b.index).map((d) => normalize(d.embedding));
      }),
  };
}

/** FNV-1a, for the hashing embedder. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Feature hashing over words and word pairs. No network, no key, keyword-level matching. */
const local: Embedder = {
  id: "local:hash-v1:512",
  embed: async (texts) =>
    texts.map((text) => {
      const dims = 512;
      const vector = new Array<number>(dims).fill(0);
      const tokens = tokenize(text);
      const counts = new Map<string, number>();
      tokens.forEach((t, i) => {
        counts.set(t, (counts.get(t) ?? 0) + 1);
        if (i > 0) counts.set(`${tokens[i - 1]} ${t}`, (counts.get(`${tokens[i - 1]} ${t}`) ?? 0) + 0.5);
      });
      for (const [feature, n] of counts) {
        const h = hash(feature);
        vector[h % dims] += (h & 0x80000000 ? -1 : 1) * (1 + Math.log(n + 1));
      }
      return normalize(vector);
    }),
};

export function getEmbedder(env: NodeJS.ProcessEnv = process.env): Embedder | null {
  const provider = (env.EMBEDDING_PROVIDER || (env.GEMINI_API_KEY ? "gemini" : env.OPENAI_API_KEY ? "openai" : ""))
    .trim()
    .toLowerCase();
  if (provider === "gemini" && env.GEMINI_API_KEY) return gemini(env.GEMINI_API_KEY);
  if (provider === "openai" && env.OPENAI_API_KEY) return openai(env.OPENAI_API_KEY);
  if (provider === "local") return local;
  return null;
}
