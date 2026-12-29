import { NextRequest } from "next/server";
import rows from "@/data/listings.json";
import { searchListings, toListings } from "@/lib/tickers";

// Ticker and company-name lookup for the Add a stock box.
// Answers from the list bundled with the app, so it needs no outside service while someone is typing.
const LISTINGS = toListings(rows as string[][]);

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  if (!q) return Response.json({ results: [] });
  return Response.json(
    { results: searchListings(LISTINGS, q, 8), source: "Nasdaq stock screener list" },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
