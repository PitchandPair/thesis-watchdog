// Search behind the Add a stock box. The list is data/listings.json: US-listed stocks from Nasdaq's public
// screener (Nasdaq, NYSE and NYSE American), largest company first. Rebuild it with scripts/update-listings.mjs.

export type Listing = { ticker: string; name: string; sector: string; industry: string };

export const toListings = (rows: string[][]): Listing[] =>
  rows.map(([ticker, name, sector = "", industry = ""]) => ({ ticker, name, sector, industry }));

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// Best guess first: exact ticker, then company names that start with the text, then tickers that start with it,
// then a word inside the name, then anywhere in the name. Inside each group the larger company comes first.
export function searchListings(list: Listing[], query: string, limit = 8): Listing[] {
  const q = norm(query);
  if (!q) return [];
  const qt = query.trim().toUpperCase().replace(/[-/ ]/g, ".");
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
