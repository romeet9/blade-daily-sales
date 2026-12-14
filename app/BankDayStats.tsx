"use client";

import { useState } from "react";
import { money } from "./bankRecData";
import { dayTitle } from "./BankCalendar";
import { plural, type GroupKey, type Row } from "./bankRecParts";

/* The whole month's reconciliation at a glance, at the top of the day panel: squares sized by money, coloured
   by step, each step's squares in day order. The picked day's squares light up and the rest fade, so you see
   where that day stands inside the month. Clicking a square opens its day. */

const PARTS: { key: GroupKey | "done"; label: string; short: string; color: string }[] = [
  { key: "done", label: "Matched", short: "Matched", color: "#bfe672" }, { key: "ready", label: "To confirm", short: "Confirm", color: "#5e6ad2" },
  { key: "post", label: "To post", short: "Post", color: "#0f9b8e" }, { key: "account", label: "Needs an account", short: "Account", color: "#d9622b" },
  { key: "decide", label: "To decide", short: "Decide", color: "#a3a3a8" },
];
const BASE = 200; // squares for the month: 8 rows of 25, the same every month
const partOf = (r: Row) => (r.n.kind === "done" ? "done" : r.n.group);
const abs = (xs: Row[]) => xs.reduce((t, r) => t + Math.abs(r.l.amount), 0);

const keep = { open: true }; // folded or not, kept while moving between days

type Cell = { part: (typeof PARTS)[number]; day: number; lines: number; size: number };

export function DayStats({ rows, day, title, onDay }: { rows: Row[]; day?: number; title: string; onDay?: (d: number) => void }) {
  const [open, setOpen] = useState(keep.open);
  const total = abs(rows) || 1;
  const parts = PARTS.map((p) => { const own = rows.filter((r) => partOf(r) === p.key); return { ...p, rows: own, size: abs(own) }; }).filter((p) => p.rows.length);
  // Per step, per day: whole squares with rounding carried over; a pair with any lines gets at least one.
  const pairs: (Omit<Cell, "lines"> & { lines: number; k: number })[] = []; let carry = 0;
  for (const p of parts) {
    const days = new Map<number, Row[]>();
    p.rows.forEach((r) => days.set(r.l.day, [...(days.get(r.l.day) ?? []), r]));
    [...days.entries()].sort((a, b) => a[0] - b[0]).forEach(([d, rs]) => {
      const size = abs(rs), exact = (size / total) * BASE + carry, k = Math.max(1, Math.round(exact)); carry = exact - k;
      pairs.push({ part: p, day: d, lines: rs.length, size, k });
    });
  }
  // Always exactly BASE squares: the one-square minimums push the count over, so the biggest runs give squares back
  // (or take the odd missing one). Only if there are more pairs than BASE does it stay over, one square each.
  let count = pairs.reduce((t, x) => t + x.k, 0);
  const biggest = () => pairs.reduce((m, x) => (x.k > m.k ? x : m), pairs[0]);
  while (count > BASE && pairs.length && biggest().k > 1) { biggest().k--; count--; }
  while (count < BASE && pairs.length) { biggest().k++; count++; }
  const cells: Cell[] = pairs.flatMap((x) => Array.from({ length: x.k }, () => ({ part: x.part, day: x.day, lines: x.lines, size: x.size })));
  const lit = day !== undefined && cells.some((c) => c.day === day);
  const mine = (key: string) => (lit ? rows.filter((r) => r.l.day === day && partOf(r) === key).length : 0);
  const pct = (v: number) => { const x = (v / total) * 100; return x > 0 && x < 1 ? "<1" : String(Math.round(x)); };
  return (
    <div className="ds">
      <button className="ds-head" aria-expanded={open} onClick={() => { keep.open = !open; setOpen(!open); }}>Progress<span className="ds-of">{title}</span><span className={`ds-caret${open ? "" : " shut"}`}>▾</span></button>
      {open && <>
        <div className={`dv-waffle${lit ? " lit" : ""}`} role="group" aria-label={`${title}: ${parts.map((p) => `${p.label} ${pct(p.size)}%`).join(", ")}`}>
          {cells.map((c, i) => (
            <button key={i} type="button" tabIndex={-1} className={c.day === day ? "on" : undefined} style={{ "--c": c.part.color } as React.CSSProperties}
              title={`${dayTitle(c.day)} · ${c.part.label}: ${plural(c.lines, "line")} · ${money(c.size)}`} onClick={() => onDay?.(c.day)} />
          ))}
        </div>
        <ul className="dv-keys inline">{parts.map((p) => (
          <li key={p.key} className={lit && !mine(p.key) ? "off" : undefined} title={`${title}: ${plural(p.rows.length, "line")} · ${money(p.size)}${lit ? ` · ${dayTitle(day!)}: ${plural(mine(p.key), "line")}` : ""}`}>
            <i style={{ background: p.color }} />{p.short}<b>{pct(p.size)}%</b>{lit && mine(p.key) > 0 && <em>{mine(p.key).toLocaleString("en-US")}</em>}
          </li>
        ))}</ul>
      </>}
    </div>
  );
}
