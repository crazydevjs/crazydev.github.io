// npm run ingest             rebuild the knowledge base, embed it and save the vector index
// npm run ingest -- --reset  re-embed every passage (and recreate the Chroma collection, if Chroma is used)
//
// Needs an embedding provider: GEMINI_API_KEY (free tier) or OPENAI_API_KEY, or EMBEDDING_PROVIDER=local
// for an offline test. Always writes src/lib/agent/vectors.json, the embedded Orama vector index that
// ships with the site. Also syncs Chroma when it is configured (CHROMA_API_KEY, or CHROMA_URL).
// Reads .env.local.

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromaConfigured, collectionName, createChromaClient, ProviderEmbeddingFunction } from "@/lib/agent/chroma";
import { type Embedder, getEmbedder } from "@/lib/agent/embeddings";
import type { Corpus } from "@/lib/agent/types";
import { embeddingText, passageHash, type StoredVector, type VectorIndexFile } from "@/lib/agent/vector-index";
import { buildCorpus, describeCorpus, loadEnv, writeCorpus } from "./lib/corpus-builder.mjs";

loadEnv();

const RESET = process.argv.includes("--reset");
const VECTORS = path.join(process.cwd(), "src", "lib", "agent", "vectors.json");
const DESCRIPTION = "Deepak Mishra's portfolio knowledge base";

function fail(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const round = (x: number) => Math.round(x * 1e6) / 1e6;

/** Embeds new and edited passages, reuses the vectors of unchanged ones, and writes vectors.json. */
async function writeVectorIndex(corpus: Corpus, embedder: Embedder): Promise<StoredVector[]> {
  const previous = new Map<string, StoredVector>();
  if (!RESET && existsSync(VECTORS)) {
    const file = JSON.parse(await readFile(VECTORS, "utf8")) as VectorIndexFile;
    if (file.embedding === embedder.id) for (const v of file.vectors) previous.set(v.id, v);
  }
  const hashes = corpus.chunks.map(passageHash);
  const todo = corpus.chunks.filter((chunk, i) => previous.get(chunk.id)?.hash !== hashes[i]);

  const started = Date.now();
  const fresh = todo.length > 0 ? await embedder.embed(todo.map(embeddingText), "document") : [];
  const made = new Map(todo.map((chunk, i) => [chunk.id, fresh[i]]));

  const vectors = corpus.chunks.map((chunk, i): StoredVector => {
    const v = made.get(chunk.id) ?? previous.get(chunk.id)?.v;
    if (!v) throw new Error(`No vector for passage ${chunk.id}`);
    return { id: chunk.id, hash: hashes[i], v: v.map(round) };
  });
  const header: Omit<VectorIndexFile, "vectors"> = {
    embedding: embedder.id,
    dims: vectors[0]?.v.length ?? 0,
    corpus_hash: corpus.hash,
  };
  // One passage per line keeps diffs readable.
  const json = `${JSON.stringify(header).slice(0, -1)},"vectors":[\n${vectors.map((v) => JSON.stringify(v)).join(",\n")}\n]}\n`;
  await writeFile(VECTORS, json);

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Embedded ${todo.length} new or changed passages with ${embedder.id} in ${seconds}s (${vectors.length - todo.length} reused).`);
  console.log(`Saved the embedded vector index: src/lib/agent/vectors.json, ${vectors.length} vectors, ${Math.round(json.length / 1024)} KB.`);
  return vectors;
}

/** Mirrors the passages and their vectors into a Chroma collection. */
async function syncChroma(corpus: Corpus, embedder: Embedder, vectors: StoredVector[]) {
  const client = createChromaClient();
  const name = collectionName();
  if (RESET) {
    await client.deleteCollection({ name }).catch(() => undefined);
    console.log(`Deleted Chroma collection "${name}".`);
  }

  const collection = await client.getOrCreateCollection({
    name,
    embeddingFunction: new ProviderEmbeddingFunction(embedder),
    metadata: { description: DESCRIPTION, embedding: embedder.id },
  });
  const builtWith = collection.metadata?.embedding;
  if (builtWith && builtWith !== embedder.id) {
    fail(`Chroma collection "${name}" holds ${String(builtWith)} vectors but the configured provider is ${embedder.id}. Re-run with --reset.`);
  }

  const BATCH = 50;
  for (let i = 0; i < corpus.chunks.length; i += BATCH) {
    const batch = corpus.chunks.slice(i, i + BATCH);
    await collection.upsert({
      ids: batch.map((c) => c.id),
      // The same vectors as the embedded index, so nothing is embedded twice.
      embeddings: vectors.slice(i, i + BATCH).map((v) => v.v),
      documents: batch.map(embeddingText),
      metadatas: batch.map((c) => ({ source: c.source, title: c.title, url: c.url ?? "" })),
    });
  }

  const current = new Set(corpus.chunks.map((c) => c.id));
  const stored = await collection.get({ include: [] });
  const stale = stored.ids.filter((id) => !current.has(id));
  if (stale.length > 0) await collection.delete({ ids: stale });

  await collection.modify({
    metadata: { description: DESCRIPTION, embedding: embedder.id, corpus_hash: corpus.hash, updated_at: new Date().toISOString() },
  });
  const removed = stale.length > 0 ? `, removed ${stale.length} stale` : "";
  console.log(`Synced Chroma collection "${name}": ${await collection.count()} passages${removed}.`);
}

const corpus = await buildCorpus();
await writeCorpus(corpus);
console.log(`Built the knowledge base: ${describeCorpus(corpus)}`);

const embedder = getEmbedder();
if (!embedder) {
  fail(
    "No embedding provider. Set GEMINI_API_KEY (free tier at aistudio.google.com) or OPENAI_API_KEY in .env.local, or EMBEDDING_PROVIDER=local for an offline test.",
  );
}

const vectors = await writeVectorIndex(corpus, embedder);

if (chromaConfigured()) {
  await syncChroma(corpus, embedder, vectors);
} else {
  console.log("Chroma isn't configured, so the site searches the embedded Orama index. To use Chroma as well, set CHROMA_API_KEY (or CHROMA_URL) and run this again.");
}
