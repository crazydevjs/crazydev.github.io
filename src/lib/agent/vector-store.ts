// The embedded vector database: an in-memory Orama index of the passage embeddings that
// `npm run ingest` saves to vectors.json. It ships with the site, so semantic search needs no
// database server or account. Chroma takes over when it is configured (see retrieval.ts).

import { create, insertMultiple, search, type Vector } from "@orama/orama";
import { corpus } from "./corpus";
import type { Embedder } from "./embeddings";
import type { SourceKind } from "./protocol";
import type { Hit } from "./types";
import { passageHash, type VectorIndexFile } from "./vector-index";
import data from "./vectors.json";

const stored = data as VectorIndexFile;

/** Whether vectors.json holds vectors from this embedder: queries must be embedded by the same model. */
export const embeddedIndexReady = (embedder: Embedder) => stored.embedding === embedder.id && stored.vectors.length > 0;

async function load() {
  const chunks = new Map(corpus.chunks.map((chunk) => [chunk.id, chunk]));
  // A vector counts only if its passage still exists with the same text.
  const docs = stored.vectors.flatMap(({ id, hash, v }) => {
    const chunk = chunks.get(id);
    return chunk && passageHash(chunk) === hash ? [{ id, source: chunk.source, embedding: v }] : [];
  });
  const missing = corpus.chunks.length - docs.length;
  if (missing > 0) console.warn(`[agent] ${missing} passages have no up-to-date vector. Run \`npm run ingest\`.`);

  const db = create({ schema: { source: "enum", embedding: `vector[${stored.dims}]` as Vector } });
  await insertMultiple(db, docs);
  return { db, chunks };
}

let index: ReturnType<typeof load> | null = null;

/** The k passages closest in meaning to the query, optionally from some sources only. */
export async function embeddedSearch(
  embedder: Embedder,
  query: string,
  sources: SourceKind[] | undefined,
  k: number,
): Promise<Hit[]> {
  index ??= load().catch((error: unknown) => {
    index = null;
    throw error;
  });
  const [{ db, chunks }, [vector]] = await Promise.all([index, embedder.embed([query], "query")]);
  const result = await search(db, {
    mode: "vector",
    vector: { value: vector, property: "embedding" },
    // Rank every passage; fusion with keyword search decides what is relevant.
    similarity: 0,
    limit: k,
    includeVectors: false,
    ...(sources?.length ? { where: { source: { in: sources } } } : {}),
  });
  return result.hits.flatMap((hit) => {
    const chunk = chunks.get(hit.id);
    return chunk ? [{ ...chunk, score: hit.score }] : [];
  });
}
