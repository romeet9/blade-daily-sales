"use client";

import { useState } from "react";
import { ACCOUNT, dayLabel, money, sumOf, type Run } from "./bankRecData";
import { short } from "./BankGrid";
import { plural, type Group } from "./bankRecParts";

/* Balance: how the NetSuite balance gets to the Chase balance (a waterfall). One step per group of open lines, so the
   steps add up to the Difference. Picking a step shows its lines beside the chart. */

export function BankBalance({ run, groups, at, onAt }: { run: Run; groups: Group[]; at: string; onAt: (k: string) => void }) {
  const [tip, setTip] = useState<string | null>(null);
  const cents = (v: number) => Math.round(v * 100) / 100;
  const steps = groups.map((g) => ({ key: g.key, label: g.label, v: sumOf(g.rows.map((r) => r.l)), n: g.rows.length }));
  // With a search or filter on, the rest of the difference still has to show or the chart wouldn't reach the bank balance.
  const rest = cents(run.diff - sumOf(steps.map((s) => ({ amount: s.v }))));
  let level = run.cleared;
  const bars = [
    { key: "from", label: "NetSuite", sub: "Cleared", v: run.cleared, a: 0, b: run.cleared, kind: "end", pick: false },
    ...[...steps.map((s) => ({ ...s, sub: plural(s.n, "line"), kind: s.v < 0 ? "out" : "in", pick: true })), ...(rest ? [{ key: "rest", label: "Everything else", sub: "Filtered out", v: rest, kind: "rest", pick: false }] : [])]
      .map((s) => { const a = level; level = cents(level + s.v); return { ...s, a, b: level }; }),
    { key: "to", label: ACCOUNT.bank, sub: dayLabel(run.month.to), v: run.statement, a: 0, b: run.statement, kind: "end", pick: false },
  ];
  const hi = Math.max(0, ...bars.flatMap((x) => [x.a, x.b])), lo = Math.min(0, ...bars.flatMap((x) => [x.a, x.b]));
  const y = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;

  return (
    <div className="bv">
      <div className="bv-plot">
        {bars.map((x, i) => {
          const bottom = y(Math.min(x.a, x.b)), height = y(Math.max(x.a, x.b)) - bottom;
          const inside = (
            <>
              <span className="bv-area">
                {i < bars.length - 1 && <i className="bv-link" style={{ bottom: `${y(x.b)}%` }} />}
                <i className={`bv-bar ${x.kind}`} style={{ bottom: `${bottom}%`, height: `max(3px, ${height}%)` }} />
                <b style={{ bottom: `calc(${bottom + height}% + 5px)` }}>{x.kind === "end" || x.v < 0 ? "" : "+"}{short(x.v)}</b>
                {tip === x.key && <span className={`bm-tip bv-tip${i > bars.length / 2 ? " left" : ""}`} style={{ bottom: `${Math.min(70, bottom + height / 2)}%` }}><b>{money(x.v)}</b><span>{x.label} · {x.sub}</span>{x.kind !== "end" && <span>Balance after: {money(x.b)}</span>}</span>}
              </span>
              <span className="bv-label"><b title={x.label}>{x.label}</b><small>{x.sub}</small></span>
            </>
          );
          const hover = { onMouseEnter: () => setTip(x.key), onMouseLeave: () => setTip(null) };
          return x.pick
            ? <button key={x.key} data-step={x.key} className={`bv-col${at === x.key ? " on" : ""}`} aria-pressed={at === x.key} aria-label={`${x.label}, ${x.sub}, ${money(x.v)}`} onClick={() => onAt(x.key)} {...hover}>{inside}</button>
            : <div key={x.key} data-step={x.key} className="bv-col" {...hover}>{inside}</div>;
        })}
      </div>
      <ul className="bm-key bv-key"><li><i className="bv-bar in" />Money in, still open</li><li><i className="bv-bar out" />Money out, still open</li><li><i className="bv-bar end" />Balance</li></ul>
    </div>
  );
}
