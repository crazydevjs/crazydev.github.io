// Finds the passages that answer a question: semantic (vector) search fused with keyword search
// (BM25) over the same passages, i.e. hybrid retrieval. The vectors live in Chroma when it is
// configured, otherwise in the embedded Orama index that ships with the site, which also steps in
// if Chroma fails. Without an embedding provider or stored vectors, keyword search answers alone.

import { keywordSearch } from "./bm25";
import { chromaConfigured, getKnowledgeCollection } from "./chroma";
import { type Embedder, getEmbedder } from "./embeddings";
import type { SourceKind } from "./protocol";
import type { Hit } from "./types";
import { embeddedIndexReady, embeddedSearch } from "./vector-store";

export type SearchMode = "hybrid" | "keyword";
export type VectorStore = "chroma" | "orama";
export type SearchResult = { mode: SearchMode; store?: VectorStore; hits: Hit[] };

const VECTOR_TIMEOUT_MS = 6000;
/** Reciprocal rank fusion constant: dampens the gap between rank 1 and rank 2. */
const RRF_K = 60;

let lastWarning = 0;

function warn(message: string, error: unknown) {
  if (Date.now() - lastWarning < 60_000) return;
  lastWarning = Date.now();
  console.error(`[agent] ${message}:`, error instanceof Error ? error.message : error);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function chromaSearch(embedder: Embedder, query: string, sources: SourceKind[] | undefined, k: number): Promise<Hit[]> {
  const collection = await getKnowledgeCollection(embedder);
  const result = await collection.query({
    queryTexts: [query],
    nResults: k,
    where: !sources?.length ? undefined : sources.length === 1 ? { source: sources[0] } : { source: { $in: sources } },
    include: ["documents", "metadatas", "distances"],
  });
  return (result.rows()[0] ?? []).map((row) => {
    const meta = row.metadata ?? {};
    const title = String(meta.title ?? "");
    const doc = row.document ?? "";
    return {
      id: row.id,
      source: String(meta.source ?? "portfolio") as SourceKind,
      title,
      url: meta.url ? String(meta.url) : undefined,
      // Ingest embeds "title\n\ntext"; hand back the text alone.
      text: title && doc.startsWith(`${title}\n\n`) ? doc.slice(title.length + 2) : doc,
      // Unit vectors: squared L2 distance d = 2 − 2·cos, so this is cosine similarity.
      score: 1 - (row.distance ?? 2) / 2,
    };
  });
}

async function vectorSearch(
  query: string,
  sources: SourceKind[] | undefined,
  k: number,
): Promise<{ store: VectorStore; hits: Hit[] } | null> {
  const embedder = getEmbedder();
  if (!embedder) return null;
  const embedded = embeddedIndexReady(embedder);
  if (chromaConfigured()) {
    try {
      return { store: "chroma", hits: await withTimeout(chromaSearch(embedder, query, sources, k), VECTOR_TIMEOUT_MS) };
    } catch (error) {
      if (!embedded) throw error;
      warn("Chroma search failed, using the embedded index", error);
    }
  }
  if (!embedded) return null;
  return { store: "orama", hits: await withTimeout(embeddedSearch(embedder, query, sources, k), VECTOR_TIMEOUT_MS) };
}

/** Merges ranked lists; a passage found by both searches rises to the top. The first list's copy wins. */
function fuse(lists: Hit[][], k: number): Hit[] {
  const fused = new Map<string, Hit>();
  for (const list of lists) {
    list.forEach((hit, rank) => {
      const add = 1 / (RRF_K + rank + 1);
      const seen = fused.get(hit.id);
      if (seen) seen.score += add;
      else fused.set(hit.id, { ...hit, score: add });
    });
  }
  return [...fused.values()].sort((a, b) => b.score - a.score).slice(0, k);
}

export async function searchKnowledge(
  query: string,
  { sources, k = 6 }: { sources?: SourceKind[]; k?: number } = {},
): Promise<SearchResult> {
  const keyword = keywordSearch(query, sources, k * 2);
  try {
    const vector = await vectorSearch(query, sources, k * 2);
    if (vector) return { mode: "hybrid", store: vector.store, hits: fuse([vector.hits, keyword], k) };
  } catch (error) {
    warn("Vector search failed, using keyword search", error);
  }
  return { mode: "keyword", hits: keyword.slice(0, k) };
}
