import data from "./corpus.json";
import type { Corpus } from "./types";

/** The knowledge base as built by `npm run knowledge` / `npm run ingest`, bundled with the server. */
export const corpus = data as Corpus;
