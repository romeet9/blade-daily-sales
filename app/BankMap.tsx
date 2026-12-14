"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { money, sumOf, type Run } from "./bankRecData";
import { short } from "./BankGrid";
import { GROUPS, oneStep, status, subOf, type Group, type GroupKey, type Row } from "./bankRecParts";

/* What the difference is made of: every line is a block, sized by its amount and grouped like the list.
   Colour is the line's status, always with its icon. Clicking a block picks it; its details and button sit on top. */

type Box = { x: number; y: number; w: number; h: number };

/** Squarified treemap: fills the box with one rectangle per weight (largest first), as close to square as it can. */
function squarify(weights: number[], box: Box): Box[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (!total || box.w <= 0 || box.h <= 0) return weights.map(() => ({ x: box.x, y: box.y, w: 0, h: 0 }));
  const areas = weights.map((v) => (v / total) * box.w * box.h);
  const out: Box[] = [];
  let { x, y, w, h } = box;
  const worst = (row: number[], side: number) => { const s = row.reduce((a, b) => a + b, 0); return Math.max((side * side * row[0]) / (s * s), (s * s) / (side * side * row[row.length - 1])); };
  for (let i = 0; i < areas.length;) {
    const side = Math.min(w, h);
    const row = [areas[i]];
    let j = i + 1;
    while (j < areas.length && worst([...row, areas[j]], side) <= worst(row, side)) row.push(areas[j++]);
    const s = row.reduce((a, b) => a + b, 0), thick = side > 0 ? s / side : 0;
    let at = 0;
    for (const a of row) {
      const len = thick > 0 ? a / thick : 0;
      out.push(w >= h ? { x, y: y + at, w: thick, h: len } : { x: x + at, y, w: len, h: thick });
      at += len;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    i = j;
  }
  return out;
}

const HEAD = 24;

/** The picked line with its button, above Map and Scatter. */
export function AtBar({ run, at, onOpen, onAct }: { run: Run; at: Row; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void }) {
  return (
    <div className="bm-at">
      {status(at.n.group)}
      <b>{at.l.party}</b><span className="bm-sub">{at.l.id} · {subOf(at.l)}</span>
      <span className="br-pill" title={at.n.pill}>{at.n.pill}</span>
      <span className="bm-amt">{money(at.l.amount)}</span>
      {!run.closed && at.n.kind !== "done" && <button className={`btn${oneStep(at.n) ? " primary" : ""}`} onClick={() => onAct(at)}>{at.n.verb}</button>}
      <button className="btn" onClick={(e) => onOpen(at.l.id, e.metaKey || e.ctrlKey)}>Open line</button>
    </div>
  );
}

export function BankMap({ run, groups, at, picked, onAt, onOpen, onAct }: {
  run: Run; groups: Group[]; at?: Row; picked: string[]; onAt: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [tip, setTip] = useState<{ r: Row; x: number; y: number; flip: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const regions = useMemo(() => {
    const rows = groups.flatMap((g) => g.rows);
    const total = rows.reduce((s, r) => s + Math.abs(r.l.amount), 0);
    // A $45 fee next to a $48,000 payout would be invisible, so every block gets a small minimum size.
    const floor = total * Math.min(0.008, 0.3 / Math.max(1, rows.length));
    const weigh = (r: Row) => Math.max(floor, Math.abs(r.l.amount));
    const gs = groups.map((g) => { const own = [...g.rows].sort((a, b) => weigh(b) - weigh(a)); return { g, own, w: own.reduce((s, r) => s + weigh(r), 0) }; }).sort((a, b) => b.w - a.w);
    const boxes = squarify(gs.map((x) => x.w), { x: 0, y: 0, ...size });
    return gs.map(({ g, own }, i) => {
      const b = boxes[i], head = b.w > 72 && b.h > 64 ? HEAD : 0;
      return { g, own, box: b, head, cells: squarify(own.map(weigh), { x: 0, y: 0, w: Math.max(0, b.w - 6), h: Math.max(0, b.h - head - 6) }) };
    });
  }, [groups, size]);

  const steps = (Object.keys(GROUPS) as GroupKey[]).map((g) => ({ g, n: groups.flatMap((x) => x.rows).filter((r) => r.n.group === g).length })).filter((x) => x.n);

  return (
    <div className="bm">
      {at && <AtBar run={run} at={at} onOpen={onOpen} onAct={onAct} />}
      <div className="bm-area" ref={ref} onMouseLeave={() => setTip(null)}>
        {regions.map(({ g, own, box, head, cells }) => (
          <section key={g.key} className="bm-region" aria-label={g.label} style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
            {head > 0 && <header><b>{g.label}</b>{box.w > 190 && <span>{money(sumOf(g.rows.map((r) => r.l)))}</span>}</header>}
            <div className="bm-cells" style={{ top: head + 3 }}>
              {own.map((r, i) => {
                const c = cells[i], { l, n } = r, on = at?.l.id === l.id;
                return (
                  <button key={l.id} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id} tabIndex={on ? 0 : -1} aria-pressed={on}
                    className={`bm-cell ${n.group}${on ? " on" : ""}${picked.includes(l.id) ? " picked" : ""}`} style={{ left: c.x, top: c.y, width: Math.max(0, c.w - 2), height: Math.max(0, c.h - 2) }}
                    aria-label={`${l.party}, ${l.id}, ${money(l.amount)}, ${GROUPS[n.group].label}`}
                    onMouseMove={(e) => { const a = ref.current!.getBoundingClientRect(), x = e.clientX - a.left; setTip({ r, x, y: e.clientY - a.top, flip: x > a.width - 240 }); }}
                    onClick={(e) => { if (e.metaKey || e.ctrlKey) onOpen(l.id, true); else onAt(l.id); }} onDoubleClick={() => onOpen(l.id, false)}>
                    {c.w > 20 && c.h > 20 && status(n.group)}
                    {/* Inside a processor's own region the name is already on top, so its blocks show the payout instead. */}
                    {c.w > 84 && c.h > 22 && <b>{g.key === l.processor ? l.id : l.party}</b>}
                    {c.w > 58 && c.h > 46 && <span>{c.w > 104 ? money(l.amount) : short(l.amount)}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {tip && <div className={`bm-tip${tip.flip ? " flip" : ""}`} style={{ left: tip.x, top: Math.min(tip.y, size.h - 70) }}><b>{money(tip.r.l.amount)}</b><span>{tip.r.l.party} · {tip.r.l.id}</span><span>{status(tip.r.n.group)}{GROUPS[tip.r.n.group].label}</span></div>}
      </div>
      <ul className="bm-key">{steps.map(({ g, n }) => <li key={g}>{status(g)}{GROUPS[g].label}<span>{n}</span></li>)}</ul>
    </div>
  );
}
