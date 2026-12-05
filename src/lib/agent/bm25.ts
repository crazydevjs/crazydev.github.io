// Keyword search (Okapi BM25) over the bundled corpus: the fallback when Chroma or the
// embedding provider isn't available, so the agent can always find its facts.

import { corpus } from "./corpus";
import type { SourceKind } from "./protocol";
import { tokenize } from "./text";
import type { Chunk, Hit } from "./types";

const K1 = 1.2;
const B = 0.75;

type Doc = { chunk: Chunk; tf: Map<string, number>; length: number };
type Index = { docs: Doc[]; df: Map<string, number>; avgLength: number };

let index: Index | null = null;

function buildIndex(chunks: Chunk[]): Index {
  const df = new Map<string, number>();
  const docs = chunks.map((chunk) => {
    // The title counts twice: it names what the passage is about.
    const tokens = [...tokenize(chunk.title), ...tokenize(chunk.title), ...tokenize(chunk.text)];
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return { chunk, tf, length: tokens.length };
  });
  const avgLength = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(docs.length, 1);
  return { docs, df, avgLength };
}

export function keywordSearch(query: string, sources: SourceKind[] | undefined, k: number): Hit[] {
  index ??= buildIndex(corpus.chunks);
  const { docs, df, avgLength } = index;
  const terms = [...new Set(tokenize(query))];
  const n = docs.length;

  const scored: Hit[] = [];
  for (const doc of docs) {
    if (sources?.length && !sources.includes(doc.chunk.source)) continue;
    let score = 0;
    for (const term of terms) {
      const tf = doc.tf.get(term);
      if (!tf) continue;
      const docFreq = df.get(term) ?? 0;
      const idf = Math.log(1 + (n - docFreq + 0.5) / (docFreq + 0.5));
      score += (idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * doc.length) / avgLength));
    }
    if (score > 0) scored.push({ ...doc.chunk, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, k);
}
