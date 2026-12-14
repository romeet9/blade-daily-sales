"use client";

import { useEffect, useState } from "react";
import { ACCOUNT, dayLabel, findBook, money, type Book, type Run } from "./bankRecData";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { useSize } from "./BankCharts";
import { dateOf, matchTo, oneStep, plural, status, subOf, type Row } from "./bankRecParts";

/* Reconcile: the bank statement on the left, the books on the right, and what ties them together in between.
   A matched pair is one solid bar. A suggested pair is joined by a dashed line with its button on it. A line the
   other side doesn't have faces an empty slot. Amounts face each other so they can be compared at a glance. */

const ROW = 42;
export type RecRow = { key: string; day: number; row?: Row; book?: Book };
type Side = { key: string; amount: number | null; title: string; sub: string; ghost: boolean; pick?: string };

/** The books side of a bank line: one entry, several that add up, the ones to choose from, or an empty slot. */
function booksSide({ l, n }: Row): Side[] {
  const find = (ref: string) => l.candidates.find((c) => c.ref === ref) ?? findBook(ref);
  if (n.kind === "manual") return [{ key: "none", amount: null, title: "Not in the books", sub: "No entry with this amount", ghost: true }];
  if (n.kind === "close") return [{ key: "none", amount: null, title: "Not in the books", sub: `Book it to ${n.refs[0]}`, ghost: true }];
  return n.refs.map((ref) => {
    const c = find(ref), waiting = c?.state === "unposted" || c?.state === "blocked";
    const about = !c ? (l.how === "closed" ? "Booked to this account" : "Matched by hand") : waiting ? (c.state === "blocked" ? "Journal needs an account" : "Journal not posted yet") : `${c.desc.replace(/ (on )?(Dec|Nov|Oct) \d+$/, "")} · ${dateOf(c)}${c.note ? ` · ${c.note}` : ""}`;
    return { key: ref, amount: n.kind === "done" && n.refs.length === 1 ? l.amount : c?.amount ?? l.amount, title: ref, sub: about, ghost: waiting, pick: n.kind === "choose" ? ref : undefined };
  });
}
const sizeOf = (r: RecRow) => (r.row && r.row.n.refs.length > 1 ? r.row.n.refs.length : 1);

/** Bank lines by day, with the book entries the bank hasn't cleared slotted in on their own day. */
export function recRows(rows: Row[], loose: Book[]): RecRow[] {
  return [...rows.map((row) => ({ key: row.l.id, day: row.l.day, row })), ...loose.map((book) => ({ key: book.ref, day: book.day, book }))].sort((a, b) => a.day - b.day);
}

export function BankReconcile({ run, items, busy, cursor, picked, onCursor, onOpen, onAct, onUndo }: {
  run: Run; items: RecRow[]; busy: boolean; cursor: string | null; picked: string[];
  onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void; onUndo: (r: Row) => void;
}) {
  const [ref, size] = useSize();
  const [pagePref, setPage] = useState(0);
  // Pages instead of scrolling. A line with several entries takes that many rows.
  const room = Math.max(5, Math.floor(size.h / ROW)), pages: RecRow[][] = [[]];
  let used = 0;
  for (const r of items) { const s = sizeOf(r); if (used + s > room && used) { pages.push([]); used = 0; } pages[pages.length - 1].push(r); used += s; }
  const page = Math.min(pagePref, pages.length - 1);
  const at = pages.findIndex((p) => p.some((r) => r.key === cursor));
  useEffect(() => { if (at >= 0 && size.h) setPage(at); }, [cursor, room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === "INPUT") return;
      const d = e.key === "ArrowRight" || e.key === "PageDown" ? 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 0;
      if (d) { e.preventDefault(); setPage(Math.max(0, Math.min(pages.length - 1, page + d))); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const done = run.lines.filter((l) => l.status === "matched").length, total = run.lines.length, even = run.diff === 0 && done === total;
  const before = pages.slice(0, page).reduce((t, p) => t + p.length, 0);

  return (
    <div className="rc">
      <header className="rc-top">
        <div className="rc-led"><span><b>{Icon.bank}Bank statement</b><small>{ACCOUNT.bank} •• {ACCOUNT.mask} · balance on {dayLabel(run.month.to)}</small></span><strong>{money(run.statement)}</strong></div>
        <div className={`rc-diff${even ? " even" : ""}`}>
          <small>{even ? "Reconciled" : "Difference"}</small><strong>{even && status("fixed")}{money(run.diff)}</strong>
          <span className="bf-track" role="progressbar" aria-label="Bank lines matched" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><i style={{ width: `${(done / total) * 100}%` }} /></span>
        </div>
        <div className="rc-led books"><strong>{money(run.cleared)}</strong><span><b>Books{Icon.journal}</b><small>Matched so far · NetSuite {ACCOUNT.gl.split(" · ")[0]}</small></span></div>
      </header>

      <div className="rc-body" ref={ref}>
        {pages[page].map(({ key, row, book }) => {
          if (book) return (
            <div key={key} className="rc-row only" data-book={key}>
              <div className="rc-cell bank ghost"><span className="rc-what"><b>Not on the bank statement</b><small>Hasn't cleared yet</small></span></div>
              <div className="rc-mid" />
              <div className="rc-books"><div className="rc-cell"><i>{money(book.amount)}</i><span className="rc-what"><b>{book.ref}</b><small>{book.party} · {book.desc.replace(/ Dec \d+$/, "")}</small></span><time>{dateOf(book)}</time></div></div>
            </div>
          );
          const r = row!, { l, n } = r, side = booksSide(r), matched = n.kind === "done", k = side.length, none = side[0].amount === null;
          const off = n.kind === "short" || n.kind === "choose" || n.kind === "account" || n.kind === "manual";
          return (
            <div key={key} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id} style={{ height: k * ROW }}
              className={`rc-row${matched ? " matched" : ""}${off ? " off" : ""}${l.id === cursor ? " cur" : ""}${picked.includes(l.id) ? " picked" : ""}`}
              onMouseMove={() => { if (cursor !== l.id) onCursor(l.id); }} onClick={(e) => onOpen(l.id, e.metaKey || e.ctrlKey)}>
              <div className="rc-cell bank">
                <time>{dayLabel(l.day)}</time><span className="bt-src">{l.processor ? PLogo[l.processor] : l.kind === "fee" ? Icon.bank : l.amount > 0 ? Icon.arrowIn : Icon.arrowOut}</span>
                <button className="rc-what" onClick={(e) => { e.stopPropagation(); onOpen(l.id, e.metaKey || e.ctrlKey); }}><b>{l.party}</b><small>{l.id} · {subOf(l)}</small></button>
                <i>{money(l.amount)}</i>
              </div>
              <div className="rc-mid">
                <span className="rc-fill" />
                {!matched && !none && <svg viewBox={`0 0 100 ${k * ROW}`} preserveAspectRatio="none" aria-hidden="true">{side.map((s, i) => <path key={s.key} d={`M0 ${(k * ROW) / 2}C50 ${(k * ROW) / 2} 50 ${(i + 0.5) * ROW} 100 ${(i + 0.5) * ROW}`} vectorEffect="non-scaling-stroke" />)}</svg>}
                {matched ? (
                  <span className="rc-node">{status("fixed")}<span>Matched</span>{!run.closed && l.kind !== "payout" && <button className="btn sm" onClick={(e) => { e.stopPropagation(); onUndo(r); }}>Unmatch</button>}</span>
                ) : run.closed ? null : n.kind === "choose" ? side.map((s, i) => (
                  <span key={s.key} className="rc-node" style={{ top: (i + 0.5) * ROW }}><button className="btn sm" aria-label={`Match ${l.id} to ${s.key}`} onClick={(e) => { e.stopPropagation(); matchTo(l, [s.pick!]); }}>Match</button></span>
                )) : (
                  <span className="rc-node"><button className={`btn sm${oneStep(n) ? " primary" : ""}`} onClick={(e) => { e.stopPropagation(); onAct(r); }} title={`${n.verb} (M)`}>{n.kind === "short" ? n.pill : n.verb}</button></span>
                )}
              </div>
              <div className="rc-books">
                {side.map((s) => (
                  <div key={s.key} className={`rc-cell${s.ghost ? " ghost" : ""}`}>
                    {s.amount !== null && <i className={Math.round(s.amount * 100) !== Math.round(l.amount * 100) && k === 1 ? "diff" : ""}>{money(s.amount)}</i>}
                    <span className="rc-what"><b>{s.title}</b><small>{s.sub}</small></span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bt-foot rc-foot">
        <ul aria-label="Key"><li><i className="k-match" />Matched</li><li><i className="k-sugg" />Suggested match</li><li><i className="k-none" />Missing on one side</li></ul>
        <span className="bt-pages">{before + 1}–{before + pages[page].length} of {plural(items.length, "row")}</span>
        <button className="icon-btn" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page">{Icon.chevU}</button>
        <button className="icon-btn" disabled={page >= pages.length - 1} onClick={() => setPage(page + 1)} aria-label="Next page">{Icon.chevD}</button>
      </div>
    </div>
  );
}
