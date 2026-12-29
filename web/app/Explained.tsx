"use client";

import { useState } from "react";

type Tone = "good" | "bad" | "neutral" | "none";
const ROWS: { term: string; plain: string; tone: Tone; badge: string }[] = [
  { term: "Net income", plain: "Profit left over", tone: "good", badge: "Higher is better" },
  { term: "Depreciation", plain: "Things you can touch, wearing out", tone: "neutral", badge: "Neutral" },
  { term: "Amortization", plain: "Things you can't touch, running out", tone: "neutral", badge: "Neutral" },
  { term: "Maintenance capital expenditures", plain: "Replacing things to stay open", tone: "bad", badge: "Higher is worse" },
  { term: "Increase in working capital", plain: "More cash stuck in the business", tone: "bad", badge: "Higher is worse" },
  { term: "Discount rate", plain: "Yearly return you want", tone: "bad", badge: "Higher = lower value" },
  { term: "Perpetual growth rate", plain: "Yearly growth, forever", tone: "good", badge: "Higher = higher value" },
  { term: "Shares outstanding", plain: "Number of slices", tone: "good", badge: "Fewer is better" },
  { term: "Watch out for", plain: "Where the formula can fool you", tone: "none", badge: "" },
];

const EXAMPLES: { id: string; label: string; heading: string; cells: string[][] }[] = [
  { id: "pizza", label: "Pizza shop", heading: "Pizza shop example", cells: [
    ["Pizza sales minus food, wages, rent, taxes"],
    ["Oven, fridge, delivery car, tables"],
    ["Franchise license, purchased software, purchased customer list"],
    ["New oven when the old one dies, new roof, replacement car"],
    ["Extra cheese in the fridge, a catering customer who hasn't paid"],
    ["10%: put in $100, want $110 next year"],
    ["4%: make $100 this year, $104 next year"],
    ["Shop cut into 10 slices, you own 1"],
    ["Simple, steady business, so the formula fits well"],
  ] },
  { id: "ai", label: "AI companies", heading: "AI company example", cells: [
    ["Hardware: NVIDIA chip sales minus chip making, engineers, taxes", "Software: AI subscriptions minus computing costs, engineers, taxes"],
    ["Hardware: TSMC factories and the ASML machines inside them", "Software: servers and data centers"],
    ["Hardware: chip technology AMD got by buying Xilinx", "Software: patents and technology from buying a startup"],
    ["Hardware: TSMC replacing worn-out chipmaking machines", "Software: swapping old AI servers for new ones"],
    ["Hardware: unsold chips, big cloud customers who haven't paid", "Software: business customers who haven't paid"],
    ["Changes fast, so you might want 12% instead of 10%"],
    ["Booming now, but no boom lasts forever: still 2% to 4%"],
    ["NVIDIA buying back stock = fewer slices", "Paying workers in stock = more slices"],
    ["Boom-year profits may not last. Try an average of several years."],
  ] },
  { id: "metal", label: "Metal fabrication", heading: "Metal fabrication example", cells: [
    ["Finished metal parts sold minus steel, welders, power, taxes"],
    ["Laser cutter, press brake, welding robots, forklifts, building"],
    ["Purchased design software, customer contracts from buying another shop"],
    ["Replacing a worn-out laser cutter, press brake or forklift"],
    ["Extra sheet steel, half-finished jobs, customers who take 60 days to pay"],
    ["Orders rise and fall with the economy, so 10% or a bit more"],
    ["Grows about as fast as the economy: 2% to 3%"],
    ["Owner sells part of the shop to raise cash = more slices"],
    ["Machines wear out, so maintenance spending matters most here"],
  ] },
  { id: "data", label: "Data software", heading: "Data software example (like Snowflake)", cells: [
    ["Data usage fees minus rented cloud computing, engineers, sales team, taxes"],
    ["Office equipment and computers. Small, because it rents its cloud from Amazon, Microsoft and Google"],
    ["Technology from buying startups, software it built for itself"],
    ["New laptops, office upgrades. Usually small"],
    ["Big customers who haven't paid yet", "Customers who pay a year upfront help: cash comes in early"],
    ["Less proven profits, so you might want 12% instead of 10%"],
    ["Fast now, but forever is still 2% to 4%"],
    ["Paying workers in stock = more slices, so you own less each year"],
    ["Net income can be negative. Then this formula gives no useful answer."],
  ] },
];

function Item({ label, value, op }: { label: string; value: string; op?: string }) {
  return (
    <div className="bx-item-row">
      <span className="bx-op">{op ?? ""}</span>
      <div className="bx-item"><span>{label}</span><b className="mono">{value}</b></div>
    </div>
  );
}

export default function Explained() {
  const [ex, setEx] = useState(EXAMPLES[0].id);
  const e = EXAMPLES.find((x) => x.id === ex)!;
  return (
    <section className="explained">
      <h2 className="bx-title">Buffett intrinsic value explained</h2>
      <p className="bx-sub">What one share of a business is worth, based on the cash it makes for its owners.</p>

      <div className="bx-formula" role="img" aria-label="Owner earnings of $90, divided by return minus growth of 6%, divided by 10 shares, equals an intrinsic value of $150 per share">
        <div className="bx-box">
          <div className="bx-head">Owner earnings</div>
          <Item label="Net income" value="$100" />
          <Item label="Depreciation and amortization" value="$20" op="+" />
          <Item label="Maintenance capital expenditures" value="$25" op="−" />
          <Item label="Increase in working capital" value="$5" op="−" />
          <div className="bx-total">= $90</div>
        </div>
        <div className="bx-sign">÷</div>
        <div className="bx-box">
          <div className="bx-head">Return minus growth</div>
          <div className="bx-mid">
            <Item label="Discount rate" value="10%" />
            <Item label="Perpetual growth rate" value="4%" op="−" />
          </div>
          <div className="bx-total">= 6%</div>
        </div>
        <div className="bx-sign">÷</div>
        <div className="bx-box bx-narrow">
          <div className="bx-head">Shares</div>
          <div className="bx-mid"><div className="bx-item bx-stack"><span>Shares outstanding</span><b className="mono">10</b></div></div>
          <div className="bx-total">= 10</div>
        </div>
        <div className="bx-sign">=</div>
        <div className="bx-box bx-result">
          <div>Intrinsic value per share</div>
          <b className="mono">$150</b>
        </div>
      </div>
      <p className="bx-math mono">$90 ÷ 6% = $1,500 for the whole business ÷ 10 shares = $150 a share</p>

      <div className="bx-tabs" role="tablist">
        {EXAMPLES.map((x) => (
          <button key={x.id} role="tab" aria-selected={ex === x.id} className={ex === x.id ? "on" : ""} onClick={() => setEx(x.id)}>{x.label}</button>
        ))}
      </div>

      <div className="scroll">
        <table className="bx-table">
          <thead><tr><th>What it is</th><th>{e.heading}</th><th>Good or bad</th></tr></thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={r.term}>
                <td><b>{r.term}</b><div className="muted">{r.plain}</div></td>
                <td className="bx-ex">{e.cells[i].map((c) => <div key={c}>{c}</div>)}</td>
                <td>{r.badge && <span className={`bx-badge ${r.tone}`}>{r.badge}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small bx-foot">Sift's Buffett values use the same idea, with 10 years of 8% growth first, a 10% discount rate and 3% growth after that. Information only, not investment advice.</p>
    </section>
  );
}
