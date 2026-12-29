import { NextRequest } from "next/server";

// Fresh numbers for the cards: stock price (Yahoo Finance) and Buffett intrinsic value
// (the Sift backend, computed from the latest SEC annual report). Works for any ticker.
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const BACKEND = (process.env.ANALYST_URL ?? "https://stock-scorecard-nine.vercel.app/api/chat").replace(/\/api\/chat$/, "");
const ivCache = new Map<string, { at: number; v: IV }>();
const IV_TTL = 6 * 60 * 60 * 1000; // values change only when a new annual report is filed

type IV = { iv: number | null; note?: string; secUrl?: string; fy?: string };
type Out = { price: number | null; priceAt?: string; name?: string; iv: number | null; ivNote?: string; secUrl?: string; fy?: string; error?: string };

async function price(t: string): Promise<{ price: number | null; at?: string; name?: string }> {
  try {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(t)}?range=1d&interval=1d`, {
      headers: { "User-Agent": "Mozilla/5.0 (Sift stock scorecard)" }, cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    const m = (await r.json())?.chart?.result?.[0]?.meta;
    if (!m || typeof m.regularMarketPrice !== "number") return { price: null };
    return { price: m.regularMarketPrice, at: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : undefined, name: m.longName || m.shortName };
  } catch { return { price: null }; }
}

// Ordinary shares per US-listed ADR.
const ADR_RATIO: Record<string, number> = { TSM: 5 };

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function values(tickers: string[]): Promise<Record<string, IV>> {
  const out: Record<string, IV> = {}, need: string[] = [];
  for (const t of tickers) { const h = ivCache.get(t); if (h && Date.now() - h.at < IV_TTL) out[t] = h.v; else need.push(t); }
  if (!need.length) return out;
  try {
    const r = await fetch(`${BACKEND}/api/sheet?tab=buffett&tickers=${need.map(encodeURIComponent).join(",")}`, { cache: "no-store", signal: AbortSignal.timeout(100000) });
    const [head, ...rows] = parseCsv(await r.text());
    const col = (n: string) => head.indexOf(n);
    // Foreign filers (ASML in EUR, for example): convert at today's exchange rate.
    const curs = [...new Set(rows.map((x) => (x[col("currency")] || "USD").toUpperCase()).filter((c) => /^[A-Z]{3}$/.test(c) && c !== "USD"))];
    const fx: Record<string, number | null> = { USD: 1 };
    await Promise.all(curs.map(async (c) => { fx[c] = (await price(`${c}USD=X`)).price; }));
    for (const row of rows) {
      const t = row[col("ticker")]; if (!t) continue;
      // SEC values are per ordinary share in the filing currency. Convert to one US-listed share.
      const ratio = ADR_RATIO[t] ?? 1, cur = (row[col("currency")] || "USD").toUpperCase();
      const rate = fx[cur] ?? null;
      const n = Number(row[col("intrinsic_value_per_share")]) * ratio * (rate ?? NaN);
      const v: IV = rate === null
        ? { iv: null, note: `Filed in ${cur}. Could not get the exchange rate. Try Refresh again.`, secUrl: row[col("source_url")] || undefined }
        : row[col("status")] === "ok" && row[col("intrinsic_value_per_share")] !== "" && Number.isFinite(n)
        ? { iv: Math.round(n * 100) / 100, ...(cur !== "USD" ? { note: `Converted from ${cur} at ${rate!.toFixed(4)}` } : {}), secUrl: row[col("source_url")] || undefined, fy: row[col("fiscal_year_end")] || undefined }
        : { iv: null, note: /not found in the SEC/i.test(row[col("data_gap")] || "") ? "Buffett value not available yet" : row[col("data_gap")] || "No Buffett value", secUrl: row[col("source_url")] || undefined };
      out[t] = v;
      if (!/Could not reach|Could not get/.test(v.note ?? "")) ivCache.set(t, { at: Date.now(), v }); // never keep a failed pull
    }
  } catch { for (const t of need) out[t] ??= { iv: null, note: "Could not reach the Sift backend. Try Refresh again." }; }
  return out;
}

export async function GET(req: NextRequest) {
  const tickers = [...new Set((req.nextUrl.searchParams.get("tickers") || "").toUpperCase().split(",").map((t) => t.trim().replace(/[^A-Z.\-]/g, "")).filter(Boolean))].slice(0, 40);
  if (!tickers.length) return Response.json({ error: "No tickers" }, { status: 400 });
  const [prices, ivs] = await Promise.all([Promise.all(tickers.map(price)), values(tickers)]);
  const stocks: Record<string, Out> = {};
  tickers.forEach((t, i) => {
    const p = prices[i], v = ivs[t] ?? { iv: null, note: "No Buffett value" };
    stocks[t] = { price: p.price, priceAt: p.at, name: p.name, iv: v.iv, ivNote: v.note, secUrl: v.secUrl, fy: v.fy, ...(p.price === null ? { error: "No price found" } : {}) };
  });
  return Response.json({ asOf: new Date().toISOString(), stocks }, { headers: { "Cache-Control": "no-store" } });
}
