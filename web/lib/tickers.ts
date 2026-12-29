// Search over the SEC's list of listed companies. The SEC orders the list largest company first,
// so keeping that order inside each match group puts the best-known name on top.

export type Listing = { ticker: string; name: string; cik: number };

const SMALL = new Set(["of", "and", "the", "for", "in", "de", "la"]);

// The SEC files many names in capitals: "MICRON TECHNOLOGY INC" -> "Micron Technology Inc".
// Short first words stay as filed (IBM, KLA, AT&T). Mixed-case names are left alone. State tags like "/DE/" are dropped.
export function tidyName(raw: string): string {
  const name = raw.replace(/\s*\/[A-Z]{2,3}\/?\s*$/, "").trim().replace(/\s+/g, " ");
  if (name !== name.toUpperCase()) return name;
  return name
    .split(" ")
    .map((w, i) => {
      if (w.includes("&") || /\d/.test(w)) return w;
      if (i === 0 && w.replace(/[^A-Z]/g, "").length <= 3) return w;
      const lower = w.toLowerCase();
      if (i > 0 && SMALL.has(lower)) return lower;
      return lower.replace(/(^|[-/.(])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
    })
    .join(" ");
}

// Accepts the SEC file as published: { "0": { cik_str, ticker, title }, "1": ... }.
export function parseListings(json: unknown): Listing[] {
  if (!json || typeof json !== "object") return [];
  const out: Listing[] = [];
  const seen = new Set<string>();
  for (const v of Object.values(json as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const row = v as { ticker?: unknown; title?: unknown; cik_str?: unknown };
    if (typeof row.ticker !== "string" || typeof row.title !== "string") continue;
    const ticker = row.ticker.trim().toUpperCase();
    if (!ticker || seen.has(ticker)) continue;
    seen.add(ticker);
    out.push({ ticker, name: tidyName(row.title), cik: Number(row.cik_str) || 0 });
  }
  return out;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// Best guess first: exact ticker, then company names that start with the text, then tickers that start with it,
// then a word inside the name, then anywhere in the name.
export function searchListings(list: Listing[], query: string, limit = 8): Listing[] {
  const q = norm(query);
  if (!q) return [];
  const qt = query.trim().toUpperCase();
  const groups: Listing[][] = [[], [], [], [], []];
  for (const l of list) {
    const n = norm(l.name);
    if (l.ticker === qt) groups[0].push(l);
    else if (n.startsWith(q)) groups[1].push(l);
    else if (l.ticker.startsWith(qt)) groups[2].push(l);
    else if (n.includes(" " + q)) groups[3].push(l);
    else if (q.length >= 3 && n.includes(q)) groups[4].push(l);
  }
  return groups.flat().slice(0, limit);
}
