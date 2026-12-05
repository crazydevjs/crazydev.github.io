import type { SourceKind } from "./protocol";

/** One retrievable passage of the knowledge base. */
export type Chunk = {
  /** Stable across rebuilds, so re-ingesting updates passages in place. */
  id: string;
  source: SourceKind;
  title: string;
  /** Where a visitor can see the original: a page anchor, a file or a URL. */
  url?: string;
  text: string;
};

/** The built knowledge base, written to corpus.json by `npm run knowledge`. */
export type Corpus = {
  version: 1;
  /** Hash of the chunks, recorded in Chroma by `npm run ingest`. */
  hash: string;
  chunks: Chunk[];
};

export type Hit = Chunk & { score: number };
