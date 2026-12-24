"use client";

import { useEffect, useRef, useState } from "react";
import { fmtVal, type ChartBlock } from "./reportsData";

/* Categorical slots (validated: adjacent CVD ΔE ≥ 11.8, normal-vision ≥ 23.8 on white).
   Three slots sit under 3:1 contrast, so every chart is shown above its table (the relief rule).
   Colour follows the entity: a channel keeps its slot even when a filter removes the others. */
const SLOTS = ["#257de0", "#f47230", "#00b894", "#f2a600"];
const BY_NAME: Record<string, number> = { "Shopify Payments": 0, Amazon: 1, Walmart: 2, Stripe: 3 };
export const seriesColor = (name: string, i: number) => SLOTS[BY_NAME[name] ?? i % SLOTS.length];

const short = (v: number, unit: ChartBlock["unit"]) => {
  if (unit === "pct") return `${Math.round(v * 100)}%`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (v >= 1_000) return `$${Math.round(v / 1_000)}k`;
  return `$${v}`;
};
function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export function ReportChart({ c, height = 220, compact = false }: { c: ChartBlock; height?: number; compact?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = w, H = height, L = 52, R = 8, T = 10, B = 26;
  const max = niceMax(Math.max(...c.series.flatMap((s) => s.values), 0));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const band = (W - L - R) / c.categories.length;
  const n = c.series.length;
  const gap = 2;
  const bw = Math.min(24, (band * 0.7 - gap * (n - 1)) / n);
  const groupW = bw * n + gap * (n - 1);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  // Rounded data end, square at the baseline.
  const bar = (x: number, v: number) => {
    const top = y(v), base = y(0), r = Math.min(4, (base - top) / 2, bw / 2);
    if (base - top < 0.5) return "";
    return `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${base}Z`;
  };

  return (
    <div className={`rp-chart${compact ? " compact" : ""}`}>
      {n > 1 && (
        <div className="rp-legend" aria-hidden="true">
          {c.series.map((s, i) => <span key={s.name}><i style={{ background: seriesColor(s.name, i) }} />{s.name}</span>)}
        </div>
      )}
      <div className="rp-plot" ref={box}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.title}. ${c.series.map((s) => s.name).join(", ")} by ${c.categories.join(", ")}. Values are in the table below.`} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#d4d4d8" : "#ececee"} />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" className="rp-axis">{short(t, c.unit)}</text>
            </g>
          ))}
          {c.categories.map((cat, ci) => {
            const x0 = L + band * ci + (band - groupW) / 2;
            return (
              <g key={cat}>
                {hover === ci && <rect x={L + band * ci + 2} y={T} width={band - 4} height={H - T - B} rx="6" fill="#f3f3f4" />}
                {c.series.map((s, si) => <path key={s.name} d={bar(x0 + si * (bw + gap), s.values[ci])} fill={seriesColor(s.name, si)} />)}
                <text x={L + band * ci + band / 2} y={H - 8} textAnchor="middle" className="rp-axis">{cat}</text>
                {/* Hit target: the whole band, larger than the bars. */}
                <rect x={L + band * ci} y={T} width={band} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(ci)} />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="rp-tip" style={{ left: `${((L + band * hover + band / 2) / W) * 100}%` }} role="status">
            <div className="rp-tip-h">{c.categories[hover]}</div>
            {c.series.map((s, si) => (
              <div key={s.name} className="rp-tip-r"><i style={{ background: seriesColor(s.name, si) }} /><span>{s.name}</span><b>{c.unit === "money" ? fmtVal(s.values[hover], "money") : fmtVal(s.values[hover], c.unit)}</b></div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
