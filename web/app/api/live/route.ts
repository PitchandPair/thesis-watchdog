// Latest values from the Results tab of the Google Sheet, read fresh on every visit.
// Needs SHEET_RESULTS_CSV_URL: the Results tab published to the web as CSV
// (File > Share > Publish to web > Results > Comma-separated values). Without it the site shows its snapshot.

export const dynamic = "force-dynamic";

const COLS = { price: 2, iv: 3, aggregate: 5, confidence: 6, buffett: 7, graham: 8, scenarios: 9, news: 11, congress: 13, feedback: 15, moat: 16, competition: 17, flags: 19 } as const;
const SCORE_KEYS = ["buffett", "graham", "scenarios", "news", "congress", "feedback", "moat", "competition", "flags"] as const;

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const num = (v?: string) => { const n = Number(String(v ?? "").replace(/[$,%\s]/g, "")); return v && /\d/.test(v) && Number.isFinite(n) ? n : null; };

export async function GET() {
  const url = process.env.SHEET_RESULTS_CSV_URL;
  if (!url) return Response.json({ live: false, reason: "SHEET_RESULTS_CSV_URL is not set" }, { headers: { "Cache-Control": "no-store" } });
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`Sheet returned ${r.status}`);
    const rows = parseCsv(await r.text());
    const stocks: Record<string, unknown> = {};
    for (const row of rows.slice(1)) {
      const t = (row[1] || "").trim().toUpperCase();
      if (!t) continue;
      stocks[t] = {
        price: num(row[COLS.price]),
        intrinsicValue: num(row[COLS.iv]),
        aggregate: num(row[COLS.aggregate]),
        confidence: row[COLS.confidence] || "",
        scores: Object.fromEntries(SCORE_KEYS.map((k) => [k, num(row[COLS[k]])])),
      };
    }
    return Response.json({ live: true, asOf: new Date().toISOString(), stocks }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ live: false, reason: e instanceof Error ? e.message : "Could not read the Sheet" }, { headers: { "Cache-Control": "no-store" } });
  }
}
