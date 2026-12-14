"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";
import { type Run } from "./bankRecData";
import { plural, status, type Row } from "./bankRecParts";
import { LineWork } from "./BankLineWork";

/* Focus: the lines that need a person, one at a time (Linear's Triage). `rows` is the whole session, finished
   lines included, so "3 of 5" stays put. A finished line hands over to the next open one by itself; undoing it
   brings it back. */

export function BankFocus({ run, rows, at, busy, rest, narrowed, onAt, onManual, onOpen, onBack, onClear }: {
  run: Run; rows: Row[]; at: string | null; busy: boolean; rest: { ready: number; post: number }; narrowed: boolean;
  onAt: (id: string) => void; onManual: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onBack: () => void; onClear: () => void;
}) {
  const menu = useRef(false); // an account menu is open on the line

  const isOpen = (r: Row) => r.l.status !== "matched";
  const from = Math.max(0, rows.findIndex((r) => r.l.id === at));
  const step = (i: number, d: 1 | -1) => {
    for (let k = 1; k <= rows.length; k++) { const j = (i + d * k + rows.length * k) % rows.length; if (isOpen(rows[j])) return j; }
    return -1;
  };
  const i = rows.length === 0 ? -1 : isOpen(rows[from]) ? from : step(from, 1);
  const row = i >= 0 ? rows[i] : undefined;

  const left = rows.filter(isOpen).length;
  const go = (d: 1 | -1) => { const j = i < 0 ? -1 : step(i, d); if (j >= 0) onAt(rows[j].l.id); };

  useEffect(() => {
    if (busy) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT") return;
      const k = e.key.toLowerCase();
      if (menu.current) return;
      if (e.key === "Escape") onBack();
      else if (e.key === "ArrowDown" || k === "j" || k === "s") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowUp" || k === "k") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!row) {
    const more = [rest.ready && `${plural(rest.ready, "line")} ready to confirm`, rest.post && `${plural(rest.post, "journal")} to post`].filter(Boolean).join(" and ");
    return (
      <div className="bf">
        {narrowed && !rows.length
          ? <div className="br-empty"><b>No lines to decide here</b><span>Nothing that needs a decision fits this search or filter.</span><button className="btn" onClick={onClear}>Clear search and filters</button></div>
          : <div className="br-empty">{status("fixed")}<b>Nothing left to decide</b><span>{more ? `Still open: ${more}.` : "Every bank line is matched."}</span><button className="btn" onClick={onBack}>Back to all lines</button></div>}
      </div>
    );
  }

  return (
    <div className="bf">
      <div className="bf-in">
        <div className="bf-bar">
          <span className="bf-n">{i + 1} of {rows.length}</span>
          <span className="bf-track" role="progressbar" aria-label="Decided" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={rows.length - left}><i style={{ width: `${((rows.length - left) / rows.length) * 100}%` }} /></span>
          <span className="bf-left">{left} left</span>
          <button className="icon-btn" disabled={left < 2} onClick={() => go(-1)} aria-label="Previous line" data-tip="Previous line" data-kbd="K">{Icon.chevU}</button>
          <button className="icon-btn" disabled={left < 2} onClick={() => go(1)} aria-label="Next line" data-tip="Next line" data-kbd="J">{Icon.chevD}</button>
        </div>

        <LineWork key={row.l.id} run={run} row={row} busy={busy} onTouch={onAt} onManual={onManual} onOpen={onOpen} onMenu={(v) => { menu.current = v; }} onSkip={left > 1 ? () => go(1) : undefined} />
      </div>
    </div>
  );
}
