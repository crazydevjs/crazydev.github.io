// Tokenizer shared by keyword search and the offline embedder.

const STOP_WORDS = new Set(
  (
    "a an and are as at be been but by can could did do does done for from had has have he her him his how i if in " +
    "into is it its me my of on or our she so than that the their them then there these they this to was we were " +
    "what when where which who whom why will with would you your about tell know any all also just"
  ).split(" "),
);

/** Very light stemming, enough to match "agents" with "agent" and "apis" with "api". */
function stem(token: string) {
  if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 3 && token.endsWith("s") && !/(ss|us|is)$/.test(token)) return token.slice(0, -1);
  return token;
}

/** Lowercase word tokens without stop words. Keeps "c++" and "c#" whole. */
export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  const normalized = text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  for (const [raw] of normalized.matchAll(/[a-z0-9]+(?:\+\+|#)?/g)) {
    if (raw.length < 2 && !/\d/.test(raw)) continue;
    if (STOP_WORDS.has(raw)) continue;
    tokens.push(stem(raw));
  }
  return tokens;
}
