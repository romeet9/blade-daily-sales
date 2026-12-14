"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { dayLabel, money, openBooks, sumOf, type BankLine, type Run } from "./bankRecData";

/* Match manually: tick bank lines on the left and NetSuite entries on the right until the difference is 0.
   A leftover difference can be kept as a partial settlement. */

type Row = { id: string; sub: string; day: number; amount: number; locked?: boolean };

function Side({ title, rows, picked, onToggle, placeholder, unit }: {
  title: string; rows: Row[]; picked: string[]; onToggle: (id: string) => void; placeholder: string; unit: string;
}) {
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase();
  const shown = rows.filter((r) => !s || `${r.id} ${r.sub} ${r.amount.toFixed(2)} ${money(r.amount)}`.toLowerCase().includes(s));
  return (
    <section className="mm-side" aria-label={title}>
      <div className="mm-side-head"><b>{title}</b><span>{rows.length} {unit} · {picked.length} ticked</span></div>
      <div className="od-search br-search">{Icon.search}<input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
      <div className="mm-rows">
        {shown.length === 0 && <div className="br-none">{s ? `Nothing matches “${q}”.` : "Nothing open in this direction."}</div>}
        {shown.map((r) => {
          const on = picked.includes(r.id);
          return (
            <label key={r.id} className={`mm-row${on ? " on" : ""}${r.locked ? " locked" : ""}`}>
              <input type="checkbox" checked={on} disabled={r.locked} onChange={() => onToggle(r.id)} />
              <span className="mm-row-text"><b>{r.id}</b><small>{r.sub}</small></span>
              <span className="mm-row-day">{dayLabel(r.day)}</span>
              <span className="mm-row-amt">{money(r.amount)}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

export function ManualMatch({ run, line, active, onClose, onConfirm }: {
  run: Run; line: BankLine; active: boolean; onClose: () => void; onConfirm: (bankIds: string[], refs: string[]) => void;
}) {
  const [bank, setBank] = useState<string[]>([line.id]);
  const [books, setBooks] = useState<string[]>([]);
  const [partial, setPartial] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose]);

  // Payout deposits aren't offered: each one belongs to its own payout journal.
  const bankLines = run.lines.filter((l) => l.status !== "matched" && l.kind !== "payout" && l.amount > 0 === line.amount > 0)
    .sort((x, y) => Number(y.id === line.id) - Number(x.id === line.id));
  const bookRows = openBooks(run, line);
  const bankSum = sumOf(bankLines.filter((l) => bank.includes(l.id)));
  const bookSum = sumOf(bookRows.filter((x) => books.includes(x.ref)));
  const gap = Math.round((Math.abs(bankSum) - Math.abs(bookSum)) * 100) / 100;
  const exact = gap === 0 && books.length > 0;
  const can = exact || (partial && books.length > 0);
  const flip = (xs: string[], id: string) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]);

  return (
    <div className="mm-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mm" role="dialog" aria-modal="true" aria-label="Match manually" ref={box} tabIndex={-1}>
        <header className="mm-head">
          <div><h2>Match manually</h2><p>Opened from {line.id} · {line.party}</p></div>
          <button className="st-close mm-x" onClick={onClose} aria-label="Close manual match">{Icon.x}</button>
        </header>

        <div className="mm-balance">
          <div><span>Bank lines · {bank.length}</span><b>{money(bankSum)}</b></div>
          <div className={`mm-gap${exact ? " ok" : ""}`} aria-live="polite">
            <span>Difference</span><b>{money(Math.abs(gap))}</b>
            <small>{exact ? "Both sides agree" : !books.length ? "Tick the entries that make up this line" : gap > 0 ? "NetSuite is short" : "NetSuite is over"}</small>
          </div>
          <div className="r"><span>NetSuite entries · {books.length}</span><b>{money(bookSum)}</b></div>
        </div>

        <div className="mm-sides">
          <Side title="Bank lines" unit="open" placeholder="Search bank lines" picked={bank} onToggle={(id) => setBank((x) => flip(x, id))}
            rows={bankLines.map((l) => ({ id: l.id, sub: `${l.party} · ${l.desc}`, day: l.day, amount: l.amount, locked: l.id === line.id }))} />
          <Side title="NetSuite entries" unit="open" placeholder="Search NetSuite entries" picked={books} onToggle={(id) => setBooks((x) => flip(x, id))}
            rows={bookRows.map((x) => ({ id: x.ref, sub: `${x.party} · ${x.desc}`, day: x.day, amount: x.amount }))} />
        </div>

        <footer className="mm-foot">
          <label className={`mm-partial${exact || !books.length ? " off" : ""}`}>
            <input type="checkbox" checked={partial && !exact} disabled={exact || !books.length} onChange={(e) => setPartial(e.target.checked)} />
            Record as partial settlement
          </label>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={!can} onClick={() => onConfirm(bank, books)}>Match {bank.length} to {books.length}</button>
        </footer>
      </div>
    </div>
  );
}
