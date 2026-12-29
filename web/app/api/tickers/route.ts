import { NextRequest } from "next/server";
import { Listing, parseListings, searchListings } from "@/lib/tickers";

// Ticker and company-name lookup for the Add stock box.
// Source: the SEC's public list of every company with a ticker (about 10,000 names, updated daily).
// https://www.sec.gov/files/company_tickers.json
const SEC_LIST = "https://www.sec.gov/files/company_tickers.json";
const UA = process.env.SEC_USER_AGENT || "StockScorecard/1.0 (hackathon research tool)";
const DAY = 24 * 60 * 60 * 1000;

let cache: { at: number; list: Listing[] } | null = null;

async function listings(): Promise<Listing[]> {
  if (cache && Date.now() - cache.at < DAY) return cache.list;
  const r = await fetch(SEC_LIST, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
    cache: "no-store", // the list is kept in memory below and answers are cached at the edge
  });
  if (!r.ok) throw new Error(`SEC list returned ${r.status}`);
  const list = parseListings(await r.json());
  if (!list.length) throw new Error("SEC list was empty");
  cache = { at: Date.now(), list };
  return list;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  if (!q) return Response.json({ results: [] });
  try {
    return Response.json(
      { results: searchListings(await listings(), q, 8), source: "SEC company tickers list" },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch (e) {
    console.error("tickers lookup failed:", e instanceof Error ? e.message : e);
    // Don't cache a failure: the next keystroke should try the SEC again.
    return Response.json({ results: [], error: "Company lookup is unavailable right now. You can still add a ticker by typing it." }, { status: 502 });
  }
}
