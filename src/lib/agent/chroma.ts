// Chroma, the vector database behind the agent's semantic search.
//   Chroma Cloud:   CHROMA_API_KEY, CHROMA_TENANT, CHROMA_DATABASE
//   Self-hosted:    CHROMA_URL (e.g. http://localhost:8000), optional CHROMA_TOKEN
//   CHROMA_COLLECTION overrides the collection name.

import { ChromaClient, CloudClient, type Collection, type EmbeddingFunction } from "chromadb";
import type { Embedder } from "./embeddings";

export const collectionName = () => process.env.CHROMA_COLLECTION || "deepak-profile";

export const chromaConfigured = () => Boolean(process.env.CHROMA_API_KEY || process.env.CHROMA_URL);

export function createChromaClient(): ChromaClient {
  if (process.env.CHROMA_API_KEY) {
    // Tenant and database are optional: with a key scoped to one database, Chroma looks them up.
    return new CloudClient({
      apiKey: process.env.CHROMA_API_KEY,
      tenant: process.env.CHROMA_TENANT || undefined,
      database: process.env.CHROMA_DATABASE || undefined,
    });
  }
  const url = new URL(process.env.CHROMA_URL || "http://localhost:8000");
  const ssl = url.protocol === "https:";
  return new ChromaClient({
    host: url.hostname,
    port: Number(url.port) || (ssl ? 443 : 8000),
    ssl,
    headers: process.env.CHROMA_TOKEN ? { "x-chroma-token": process.env.CHROMA_TOKEN } : undefined,
  });
}

/**
 * Lets Chroma embed documents and queries with our provider, so ingest can pass plain
 * text and search can pass the question. Vectors are unit length, so Chroma's default
 * squared-L2 distance ranks exactly like cosine similarity (d = 2 − 2·cos).
 */
export class ProviderEmbeddingFunction implements EmbeddingFunction {
  readonly #embedder: Embedder;

  constructor(embedder: Embedder) {
    this.#embedder = embedder;
  }

  generate(texts: string[]) {
    return this.#embedder.embed(texts, "document");
  }

  generateForQueries(texts: string[]) {
    return this.#embedder.embed(texts, "query");
  }
}

let cached: { collection: Collection; embedderId: string; at: number } | null = null;

/** The ingested collection, checked against the configured embedder and kept for five minutes. */
export async function getKnowledgeCollection(embedder: Embedder): Promise<Collection> {
  if (cached && cached.embedderId === embedder.id && Date.now() - cached.at < 5 * 60_000) return cached.collection;
  const collection = await createChromaClient().getCollection({
    name: collectionName(),
    embeddingFunction: new ProviderEmbeddingFunction(embedder),
  });
  const builtWith = collection.metadata?.embedding;
  if (builtWith && builtWith !== embedder.id) {
    throw new Error(
      `The Chroma collection was embedded with ${String(builtWith)}, but this server embeds questions with ${embedder.id}. Run \`npm run ingest -- --reset\`.`,
    );
  }
  cached = { collection, embedderId: embedder.id, at: Date.now() };
  return collection;
}
