"use client";

import { useEffect, useState } from "react";
import { dateOfDay, dayLabel, money, sumOf, type BankLine, type Run } from "./bankRecData";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { useSize } from "./BankCharts";
import { GROUPS, oneStep, plural, status, subOf, type GroupKey, type Row } from "./bankRecParts";

/* The views made of plain rows: Table, Statement, Timeline and Largest. They show as many rows as fit and turn pages
   instead of scrolling. Left and right turn the page, J / K move through the lines and take the page along. */

export type SortKey = "day" | "party" | "id" | "type" | "step" | "entry" | "amount";
export type Sort = { by: SortKey; desc: boolean };
export type RowLayout = "table" | "statement" | "timeline" | "largest";

const STEP_ORDER = Object.keys(GROUPS) as GroupKey[];
const entryOf = ({ l, n }: Row) => l.candidates.find((c) => n.refs.includes(c.ref));
/** Days between the bank date and the entry's date; null when there's no entry to compare with. */
const apart = (r: Row) => { const e = entryOf(r); return e ? e.day - r.l.day : null; };

/** The order each view shows its lines in. The page uses it too, so J / K follow what's on screen. */
export function orderRows(rows: Row[], layout: RowLayout, sort: Sort): Row[] {
  const by: Record<SortKey, (a: Row, b: Row) => number> = {
    day: (a, b) => a.l.day - b.l.day, party: (a, b) => a.l.party.localeCompare(b.l.party), id: (a, b) => a.l.id.localeCompare(b.l.id, "en", { numeric: true }),
    type: (a, b) => subOf(a.l).localeCompare(subOf(b.l)), step: (a, b) => STEP_ORDER.indexOf(a.n.group) - STEP_ORDER.indexOf(b.n.group),
    entry: (a, b) => a.n.pill.localeCompare(b.n.pill), amount: (a, b) => a.l.amount - b.l.amount,
  };
  const day = (a: Row, b: Row) => a.l.day - b.l.day || Math.abs(b.l.amount) - Math.abs(a.l.amount);
  const xs = [...rows];
  if (layout === "table") return xs.sort((a, b) => by[sort.by](a, b) * (sort.desc ? -1 : 1) || day(a, b));
  if (layout === "largest") return xs.sort((a, b) => Math.abs(b.l.amount) - Math.abs(a.l.amount));
  if (layout === "timeline") return xs.sort((a, b) => Math.abs(apart(b) ?? 0) - Math.abs(apart(a) ?? 0) || day(a, b));
  return xs.sort(day);
}

type Common = {
  run: Run; rows: Row[]; busy: boolean; cursor: string | null; picked: string[];
  onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void;
};

function Paged({ kind, head, note, act = true, cells, run, rows, busy, cursor, picked, onCursor, onOpen, onAct }: Common & { kind: RowLayout; head: React.ReactNode; note?: React.ReactNode; act?: boolean; cells: (r: Row, i: number) => React.ReactNode }) {
  const [ref, size] = useSize();
  const [pagePref, setPage] = useState(0);
  const fit = Math.max(5, Math.floor(size.h / 36));
  const pages = Math.max(1, Math.ceil(rows.length / fit));
  const page = Math.min(pagePref, pages - 1);
  const at = rows.findIndex((r) => r.l.id === cursor);
  useEffect(() => { if (at >= 0 && size.h) setPage(Math.floor(at / fit)); }, [cursor, fit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === "INPUT") return;
      const d = e.key === "ArrowRight" || e.key === "PageDown" ? 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? -1 : 0;
      if (d) { e.preventDefault(); setPage(Math.max(0, Math.min(pages - 1, page + d))); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className={`bt ${kind}${act ? "" : " plain"}`}>
      <div className="bt-head">{head}{act && <span />}</div>
      <div className="bt-body" ref={ref}>
        {rows.slice(page * fit, (page + 1) * fit).map((r, i) => {
          const { l, n } = r;
          return (
            <div key={l.id} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id} className={`bt-row${l.id === cursor ? " cur" : ""}${picked.includes(l.id) ? " picked" : ""}`}
              onMouseMove={() => { if (cursor !== l.id) onCursor(l.id); }} onClick={(e) => onOpen(l.id, e.metaKey || e.ctrlKey)}>
              {cells(r, page * fit + i)}
              {act && <span className="bt-act">{!run.closed && n.kind !== "done" && <button className={`btn sm${oneStep(n) ? " primary" : ""}`} onClick={(e) => { e.stopPropagation(); onAct(r); }} title={`${n.verb} (M)`}>{n.verb}</button>}</span>}
            </div>
          );
        })}
      </div>
      <div className="bt-foot">
        <span>{note}</span>
        <span className="bt-pages">{page * fit + 1}–{Math.min(rows.length, (page + 1) * fit)} of {rows.length}</span>
        <button className="icon-btn" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page">{Icon.chevU}</button>
        <button className="icon-btn" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Next page">{Icon.chevD}</button>
      </div>
    </div>
  );
}

const Name = ({ l, sub, onOpen }: { l: BankLine; sub?: string; onOpen: (id: string, newTab: boolean) => void }) => (
  <button className="bt-name" onClick={(e) => { e.stopPropagation(); onOpen(l.id, e.metaKey || e.ctrlKey); }}><b>{l.party}</b>{sub && <small>{sub}</small>}</button>
);
const srcIcon = (l: BankLine) => <span className="bt-src">{l.processor ? PLogo[l.processor] : l.kind === "fee" ? Icon.bank : l.amount > 0 ? Icon.arrowIn : Icon.arrowOut}</span>;

const COLS: [SortKey, string, string][] = [["day", "Date", ""], ["party", "Name", ""], ["id", "Reference", "x1"], ["type", "Type", "x1"], ["step", "Status", ""], ["entry", "NetSuite", "x2"], ["amount", "Amount", "num"]];
export function BankTable({ sort, onSort, ...p }: Common & { sort: Sort; onSort: (s: Sort) => void }) {
  return (
    <Paged kind="table" {...p} note={<>Total <b>{money(sumOf(p.rows.map((r) => r.l)))}</b></>}
      head={COLS.map(([k, label, cls]) => (
        <button key={k} className={`${cls}${sort.by === k ? " on" : ""}`} onClick={() => onSort({ by: k, desc: sort.by === k ? !sort.desc : k === "amount" })} aria-label={`Sort by ${label.toLowerCase()}${sort.by === k ? (sort.desc ? ", now high to low" : ", now low to high") : ""}`}>
          {label}{sort.by === k && <i className={sort.desc ? "desc" : ""}>{Icon.chevU}</i>}
        </button>
      ))}
      cells={({ l, n }) => (
        <>
          <span className="bt-dim">{dayLabel(l.day)}</span>
          <span className="bt-who">{srcIcon(l)}<Name l={l} onOpen={p.onOpen} /></span>
          <span className="bt-dim x1">{l.id}</span><span className="bt-dim x1">{subOf(l)}</span>
          <span className="bt-st">{status(n.group)}<span>{n.kind === "done" ? "Matched" : GROUPS[n.group].label}</span></span>
          <span className="bt-dim x2" title={n.pill}>{n.pill}</span>
          <span className="num">{money(l.amount)}</span>
        </>
      )} />
  );
}

/** The bank statement as the bank prints it. The balance always counts every line, whatever is filtered out. */
export function BankStatement(p: Common) {
  const opening = Math.round((p.run.statement - sumOf(p.run.lines)) * 100);
  let at = opening;
  const after = new Map(p.run.lines.map((l) => [l.id, (at += Math.round(l.amount * 100)) / 100]));
  const way = (d: 1 | -1) => sumOf(p.run.lines.filter((l) => l.amount * d > 0));
  return (
    <Paged kind="statement" {...p} act={false}
      note={<>Opening <b>{money(opening / 100)}</b> <span className="x1">in <b>{money(way(1))}</b> out <b>{money(-way(-1))}</b> </span>closing <b>{money(p.run.statement)}</b></>}
      head={<><span>Date</span><span>Description</span><span className="x1">Reference</span><span className="num">Money out</span><span className="num">Money in</span><span className="num">Balance</span><span>In NetSuite</span></>}
      cells={({ l, n }) => (
        <>
          <span className="bt-dim">{dayLabel(l.day)}</span>
          <Name l={l} sub={subOf(l)} onOpen={p.onOpen} />
          <span className="bt-dim x1">{l.id}</span>
          <span className="num">{l.amount < 0 ? money(-l.amount) : ""}</span><span className="num">{l.amount > 0 ? money(l.amount) : ""}</span>
          <span className="num bt-dim">{money(after.get(l.id) ?? 0)}</span>
          <span className="bt-st">{status(n.group)}<span>{n.kind === "done" ? "Matched" : GROUPS[n.group].label}</span></span>
        </>
      )} />
  );
}

/** Bank date against the entry's date, the widest gaps first. */
export function BankTimeline(p: Common) {
  const days = p.rows.flatMap((r) => [r.l.day, entryOf(r)?.day ?? r.l.day]);
  const from = Math.min(p.run.month.from, ...days), to = Math.max(p.run.month.to, ...days), n = to - from + 1;
  const x = (d: number) => `${((d - from + 0.5) / n) * 100}%`;
  return (
    <Paged kind="timeline" {...p}
      note={<span className="bt-legend"><i className="tl-bank" />Bank date<i className="tl-book" />NetSuite date</span>}
      head={<><span>Line</span><span className="tl-track">{Array.from({ length: n }, (_, i) => <small key={i} style={{ left: x(from + i) }}>{[1, 5, 10, 15, 20, 25, 30].includes(dateOfDay(from + i).getDate()) && !(i && dateOfDay(from + i).getDate() === 1 && i < 4) && from + i !== to ? dayLabel(from + i) : ""}</small>)}</span><span>Apart</span><span className="num">Amount</span></>}
      cells={(r) => {
        const e = entryOf(r), d = apart(r), a = Math.min(r.l.day, e?.day ?? r.l.day), b = Math.max(r.l.day, e?.day ?? r.l.day);
        return (
          <>
            <Name l={r.l} sub={r.l.id} onOpen={p.onOpen} />
            <span className="tl-track" title={e ? `Bank ${dayLabel(r.l.day)}, ${e.ref} ${dayLabel(e.day)}` : `Bank ${dayLabel(r.l.day)}`}>
              {Array.from({ length: n }, (_, i) => <u key={i} style={{ left: x(from + i) }} />)}
              {a !== b && <i className="tl-gap" style={{ left: x(a), width: `${((b - a) / n) * 100}%` }} />}
              {e && <i className="tl-book" style={{ left: x(e.day) }} />}<i className="tl-bank" style={{ left: x(r.l.day) }} />
            </span>
            <span className={`bt-dim${d && Math.abs(d) > 3 ? " off" : ""}`}>{d === null ? "No entry" : d === 0 ? "Same day" : plural(Math.abs(d), "day")}</span>
            <span className="num">{money(r.l.amount)}</span>
          </>
        );
      }} />
  );
}

/** Biggest first, with how much of the total is covered so far. */
export function BankLargest({ open, ...p }: Common & { open: boolean }) {
  const abs = p.rows.map((r) => Math.abs(r.l.amount)), total = abs.reduce((a, b) => a + b, 0) || 1;
  let run = 0;
  const share = abs.map((v) => (run += v) / total);
  const most = share.findIndex((s) => s >= 0.8) + 1;
  return (
    <Paged kind="largest" {...p} note={<><b>{most} of {plural(p.rows.length, "line")}</b> {most === 1 ? "makes" : "make"} up 80% of the money {open ? "still open" : "here"}</>}
      head={<><span>#</span><span>Line</span><span /><span className="num">Amount</span><span className="num">So far</span></>}
      cells={(r, i) => (
        <>
          <span className="bt-dim">{i + 1}</span>
          <span className="bt-who">{status(r.n.group)}<Name l={r.l} sub={r.l.id} onOpen={p.onOpen} /></span>
          <span className="lg-bar"><i className={i < most ? "top" : ""} style={{ width: `max(2px, ${(abs[i] / (abs[0] || 1)) * 100}%)` }} /></span>
          <span className="num">{money(r.l.amount)}</span><span className="num bt-dim">{Math.round(share[i] * 100)}%</span>
        </>
      )} />
  );
}
