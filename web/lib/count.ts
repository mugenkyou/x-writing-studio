// Copied from extension/utils.js so the site stands alone; keep the weighting in step with it.
const URL_REGEX = /https?:\/\/[^\s<>"')\]}]+/gi;

export function countWeightedChars(text: string) {
  let weight = 0;
  const rest = text.replace(/\r\n/g, "\n").replace(URL_REGEX, () => ((weight += 23), ""));
  for (const ch of rest) {
    const cp = ch.codePointAt(0)!;
    const single = cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);
    weight += single ? 1 : 2;
  }
  return weight;
}

export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

export function deriveTitle(text: string) {
  const line = text.split("\n").map((l) => l.trim()).find(Boolean) ?? "Untitled draft";
  return line.length > 64 ? line.slice(0, 61).trimEnd() + "…" : line;
}
