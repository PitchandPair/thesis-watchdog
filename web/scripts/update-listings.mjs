// Rebuilds data/listings.json, the list behind the Add a stock search box.
// Source: Nasdaq's public stock screener (Nasdaq, NYSE and NYSE American listings),
// as mirrored daily at https://github.com/rreichel3/US-Stock-Symbols
// Run from the web folder:  node scripts/update-listings.mjs
// To build from files you already downloaded:  node scripts/update-listings.mjs nasdaq.json nyse.json amex.json
import { readFile, writeFile } from "node:fs/promises";

const BASE = "https://raw.githubusercontent.com/rreichel3/US-Stock-Symbols/main";
const EXCHANGES = ["nasdaq", "nyse", "amex"];

// "Micron Technology Inc. Common Stock" -> "Micron Technology Inc."
const SHARE_WORDS =
  /\s+(?:(?:Class|Series) [A-Z0-9-]+ )?(?:Common Stock|Common Shares?|Ordinary Shares?|Capital Stock|Common Units?|American Depositary (?:Shares?|Receipts?)|Depositary Shares?|Shares? of Beneficial Interest|Subordinate Voting Shares?|Registry Shares?)\b.*$/i;
export const cleanName = (raw) =>
  raw.replace(/\s+/g, " ").trim().replace(SHARE_WORDS, "").replace(/\s*\((?:DE|NV|MD|The|New)\)\s*$/i, "").replace(/[,\s]+$/, "") || raw.trim();

const files = process.argv.slice(2);
const load = async (i) =>
  files.length ? JSON.parse(await readFile(files[i], "utf8")) : (await fetch(`${BASE}/${EXCHANGES[i]}/${EXCHANGES[i]}_full_tickers.json`)).json();

const rows = (await Promise.all(EXCHANGES.map((_, i) => load(i)))).flat();
const best = new Map();
for (const r of rows) {
  const ticker = String(r.symbol ?? "").trim().toUpperCase().replace(/\//g, ".");
  const name = cleanName(String(r.name ?? ""));
  // Skip preferred shares, warrants, rights and units: symbols with ^ or other marks.
  if (!/^[A-Z]{1,5}(?:\.[A-Z])?$/.test(ticker) || !name) continue;
  if (/\b(?:Warrants?|Rights?|Units?|Preferred|Notes? due|Debentures?)\b/i.test(String(r.name))) continue;
  const cap = Number(r.marketCap) || 0;
  if (!best.has(ticker) || cap > best.get(ticker).cap)
    best.set(ticker, { cap, row: [ticker, name, String(r.sector ?? "").trim(), String(r.industry ?? "").trim()] });
}
// Largest company first, so the best-known match is the first guess.
const list = [...best.values()].sort((a, b) => b.cap - a.cap || a.row[0].localeCompare(b.row[0])).map((x) => x.row);
if (list.length < 3000) throw new Error(`Only ${list.length} listings found; not overwriting.`);
await writeFile(new URL("../data/listings.json", import.meta.url), JSON.stringify(list) + "\n");
console.log(`Wrote ${list.length} listings.`);
