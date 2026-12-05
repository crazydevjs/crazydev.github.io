// The format of src/lib/agent/vectors.json: one embedding per passage, written by `npm run ingest`
// and loaded into the embedded Orama vector database at request time (see vector-store.ts).

import { createHash } from "node:crypto";
import type { Chunk } from "./types";

export type StoredVector = {
  id: string;
  /** passageHash() of the text the vector was made from. */
  hash: string;
  v: number[];
};

export type VectorIndexFile = {
  /** The Embedder.id that made the vectors. A query has to be embedded by the same model. */
  embedding: string | null;
  dims: number;
  corpus_hash: string | null;
  vectors: StoredVector[];
};

/** What gets embedded for a passage. The title goes in so a passage is found by its subject too. */
export const embeddingText = (chunk: Pick<Chunk, "title" | "text">) => `${chunk.title}\n\n${chunk.text}`;

/** Fingerprint of a passage's embedded text, so a vector made from older text is never used. */
export const passageHash = (chunk: Pick<Chunk, "title" | "text">) =>
  createHash("sha256").update(embeddingText(chunk)).digest("hex").slice(0, 16);
