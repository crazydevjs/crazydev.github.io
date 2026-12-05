// Per-visitor limits for the agent, kept in memory: 8 questions a minute, 60 an hour.
// On serverless hosting each instance counts on its own, which is enough to stop casual
// abuse of the API key. Set a monthly spend limit in the Anthropic Console as well.

const WINDOWS = [
  { ms: 60_000, max: 8 },
  { ms: 3_600_000, max: 60 },
];
const LONGEST = Math.max(...WINDOWS.map((w) => w.ms));

const hits = new Map<string, number[]>();

export function rateLimit(key: string, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < LONGEST);
  for (const { ms, max } of WINDOWS) {
    const inWindow = recent.filter((t) => now - t < ms);
    if (inWindow.length >= max) return { ok: false, retryAfter: Math.max(1, Math.ceil((inWindow[0] + ms - now) / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (now - times[times.length - 1] >= LONGEST) hits.delete(k);
  }
  return { ok: true };
}
