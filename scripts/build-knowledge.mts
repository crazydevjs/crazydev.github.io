// npm run knowledge
// Rebuilds src/lib/agent/corpus.json from profile.ts, the résumé PDF and knowledge/*.md.
// The agent's keyword search reads this file directly; `npm run ingest` also sends it to Chroma.

import { buildCorpus, describeCorpus, writeCorpus } from "./lib/corpus-builder.mjs";

const corpus = await buildCorpus();
await writeCorpus(corpus);
console.log(`Wrote src/lib/agent/corpus.json: ${describeCorpus(corpus)}`);
