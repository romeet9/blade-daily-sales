"use client";

import { useEffect, useRef, useState } from "react";
import { dateOfDay, money, openBooks, type BankLine, type Book, type Run } from "./bankRecData";
import { SOURCES, bucketOf } from "./bankRecParts";
import { PColor, PMark } from "./logos";
import { Icon } from "./icons";
import { RiCheckLine } from "@remixicon/react";
import { Topbar } from "./chrome";

/* Match manually: a sheet that rises from the bottom over the page, copied from Greenloom's manual-match sheet
   (greenloom-app.vercel.app, Run #128 → "Find a match manually"): kicker, title and the line it was opened from;
   a summary band with the ticked bank lines, the difference with its balance bar, and the ticked book entries;
   then bank candidates and book candidates side by side, each with search, its window and a table; a footer with
   a note, partial settlement, Cancel and Confirm. Opening a bank line anywhere on the page opens this sheet. */

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dm = (day: number) => { const d = dateOfDay(day); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const num = (v: number) => Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (v: number) => Math.round(v * 100);
/** Whole part, then the cents in the muted ink. */
/** The short form Greenloom puts in a chip: the last part of the reference (INV/26-27/0611 → 0611). */
const WINDOW = 14;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const win = (days: number[]) => (days.length ? `${dm(Math.min(...days))} – ${dm(Math.max(...days))}` : "no window"); // days either side of the line Blade looks in before you widen

type Cand = { id: string; name: string; detail?: string; tag?: string; day: number; amount: number; tile: React.ReactNode; locked?: boolean };

/** The round source tile from the day panel: the processor's mark, or the customer / vendor / fee icon. */
const BankTile = ({ l }: { l: BankLine }) => {
  const src = SOURCES.find((x) => x.key === bucketOf(l, "source"));
  return <span className="ln-tile" style={src && PColor[src.key] ? { color: PColor[src.key] } : undefined}>{(src && PMark[src.key]) ?? src?.icon}</span>;
};
const BookTile = () => <span className="ln-tile">{Icon.journal}</span>;

const Check = () => <RiCheckLine size={11} color="#fff" aria-hidden="true" />;

type TRow = { id: string; name: string; detail?: string; tag?: string; day: number; amount: number; tile: React.ReactNode; locked?: boolean };

type Side = { key: string; icon: React.ReactNode; title: string; meta: string; side: "bank" | "books"; rows: TRow[]; picked: string[]; onToggle: (id: string) => void; onSetMany: (ids: string[], on: boolean) => void; wide: boolean; onWiden: () => void };

/** One side as a spanning list: a header row spanning every column (the source, its window, ticked count, Widen),
    the column headings under it, the rows, and the ticked total at the foot. Bank and books sit side by side. */
type View = "all" | "ticked" | "party";

/* The Order to cash table (Daily sales / Payouts): .jd-grid + .thead/.th (spanning header) + .td + .jd-row + .jd-total. */
function SpanList({ g, q, view, party }: { g: Side; q: string; view: View; party: string }) {
  const s = q.trim().toLowerCase();
  const rows = g.rows.filter((r) => (view === "all" || (view === "ticked" ? g.picked.includes(r.id) : r.name === party))
    && (!s || `${r.id} ${r.name} ${r.tag ?? ""} ${num(r.amount)} ${r.amount.toFixed(2)} ${dm(r.day)}`.toLowerCase().includes(s)));
  const ticked = g.rows.filter((r) => g.picked.includes(r.id));
  const sum = ticked.reduce((t, r) => t + Math.round(Math.abs(r.amount) * 100), 0) / 100;
  // Header checkbox: acts on the rows shown (search and view applied); the locked opened-from line never changes.
  const free = rows.filter((r) => !r.locked), nOn = free.filter((r) => g.picked.includes(r.id)).length;
  const all = free.length > 0 && nOn === free.length, some = nOn > 0 && !all;
  return (
    <div className={`ms ${g.side}`} role="group" aria-label={g.title}>
      <div className="ms-title">
        <span className="lg-ico">{g.icon}</span><b>{g.title}</b><span className="lg-n">{g.rows.length}</span><span className="lg-scope">{g.meta}</span>
        <span className="ms-gr">{g.picked.length} ticked<button type="button" className="lp-chip lp-btn" onClick={g.onWiden}>{g.wide ? "Narrow" : "Widen"}</button></span>
      </div>
      <div className="jd-grid mmg thead">
        <div className="th first"><button type="button" role="checkbox" aria-checked={all ? true : some ? "mixed" : false} aria-label={`Select all ${g.side === "bank" ? "bank lines" : "book entries"} shown`}
          className={`gm-cb ms-all${all ? " on" : some ? " mixed" : ""}`} disabled={!free.length} onClick={() => g.onSetMany(free.map((r) => r.id), !all)}>{all ? <Check /> : some ? <i /> : null}</button></div>
        <div className="th">{g.side === "bank" ? "Bank line" : "Book entry"}</div>
        <div className="th r grp last">Amount</div>
      </div>
      <div className="ms-body">
        {rows.map((r) => {
          const on = g.picked.includes(r.id);
          return (
            <button key={r.id} type="button" role="checkbox" aria-checked={on} aria-disabled={r.locked || undefined}
              className={`jd-grid mmg jd-row ms-row${on ? " on" : ""}${r.locked ? " locked" : ""}`} onClick={() => !r.locked && g.onToggle(r.id)}>
              <span className="td first"><span className={`gm-cb${on ? " on" : ""}`}>{on && <Check />}</span></span>
              {/* The day panel's row (.ln-row): round source tile, party over "reference · date", amount on the right. */}
              <span className="td ms-main">
                {r.tile}
                <span className="bc-name"><span className="ln-top"><b>{r.name}</b>{r.tag && <span className="ms-pin" title={r.tag} aria-label={r.tag} />}</span><small>{r.id} · {g.side === "bank" ? "Cleared" : "Due"} {dm(r.day)}</small></span>
              </span>
              <span className="td r grp last"><span className="bc-amt">{money(r.amount)}</span></span>
            </button>
          );
        })}
        {!rows.length && <p className="gm-end">{s ? <>Nothing matches “{q}”.</> : view === "all" ? <>Nothing in this window · </> : <>Nothing in this view.</>}{!s && view === "all" && <button type="button" className="gm-link" onClick={g.onWiden}>Widen</button>}</p>}
      </div>
      <div className="jd-grid mmg jd-total">
        <div className="td first bold" style={{ gridColumn: "span 2" }}>Ticked · {ticked.length} of {g.rows.length}</div>
        <div className="td r bold grp last"><span className="bc-amt">{money(sum)}</span></div>
      </div>
    </div>
  );
}

export function ManualMatch({ run, line, active, sidebarHidden, toggleSidebar, onClose, onConfirm, onUnmatch }: {
  run: Run; line: BankLine; active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onClose: () => void; onConfirm: (bankIds: string[], refs: string[], note: string) => void; onUnmatch?: () => void;
}) {
  const done = line.status === "matched";
  const [bank, setBank] = useState<string[]>([line.id]);
  const [books, setBooks] = useState<string[]>(done ? line.matchedTo : []);
  const [partial, setPartial] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [wideBank, setWideBank] = useState(false);
  const [wideBooks, setWideBooks] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
      // "/" jumps to the bank search, as the kbd hint in each search box says
      if (e.key === "/" && (e.target as HTMLElement).tagName !== "INPUT" && (e.target as HTMLElement).tagName !== "TEXTAREA") { e.preventDefault(); box.current?.querySelector<HTMLInputElement>(".gm-search input")?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose]);

  // Bank candidates: open lines going the same way (payout deposits belong to their own journals), in the window.
  const near = (day: number, wide: boolean) => wide || Math.abs(day - line.day) <= WINDOW;
  const bankAll = run.lines.filter((l) => (l.status !== "matched" || l.id === line.id) && l.kind !== "payout" && l.amount > 0 === line.amount > 0);
  const bankLines = bankAll.filter((l) => l.id === line.id || bank.includes(l.id) || near(l.day, wideBank))
    .sort((x, y) => Number(y.id === line.id) - Number(x.id === line.id) || x.day - y.day);
  const bookAll: Book[] = done ? [...line.candidates.filter((c) => line.matchedTo.includes(c.ref)), ...openBooks(run, line)] : openBooks(run, line);
  // Blade's own suggestions for this line first, then the closest amounts, as in Greenloom.
  const mine = (x: Book) => line.candidates.some((c) => c.ref === x.ref);
  const bookRows = bookAll.filter((x, i, a) => a.findIndex((y) => y.ref === x.ref) === i).filter((x) => books.includes(x.ref) || near(x.day, wideBooks))
    .sort((x, y) => Number(mine(y)) - Number(mine(x)) || Math.abs(Math.abs(x.amount) - Math.abs(line.amount)) - Math.abs(Math.abs(y.amount) - Math.abs(line.amount)));

  const bankSum = bankLines.filter((l) => bank.includes(l.id)).reduce((t, l) => t + cents(Math.abs(l.amount)), 0) / 100;
  const bookSum = bookRows.filter((x) => books.includes(x.ref)).reduce((t, x) => t + cents(Math.abs(x.amount)), 0) / 100;
  const gap = (cents(bankSum) - cents(bookSum)) / 100; // + books short, − books over
  const exact = gap === 0 && books.length > 0;
  const can = !done && (exact || (partial && books.length > 0));
  const flip = (xs: string[], id: string) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]);
  const records = bank.length + books.length;
  const confirm = `Confirm ${partial && !exact ? "partial " : ""}${bank.length}-${Math.max(books.length, 1)} match`;

  return (
    /* A page of its own, in place of the bank reconciliation list: the page Topbar (its crumbs lead back), then the
       toolbar, the two tables and the footer. Esc or Cancel also go back. */
    <div className="gm gm-page" role="region" aria-label={`Match manually: ${line.id}`} ref={box} tabIndex={-1}>
        <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar}
          crumbs={[{ icon: Icon.journal, label: "Books", cls: "je", onClick: onClose }, { icon: Icon.bank, label: "Bank reconciliation", cls: "po", onClick: onClose },
            { icon: <BankTile l={line} />, label: line.id, cls: "gm-crumb-line", onClick: onClose }, { icon: Icon.reconcile, label: "Match manually" }]}>
          <label className="search gm-search">
            {Icon.search}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reference, party, amount" aria-label="Search bank lines and book entries"
              onKeyDown={(e) => { if (e.key === "Escape" && q) { e.stopPropagation(); setQ(""); } }} />
            <kbd>/</kbd>
          </label>
        </Topbar>

        <div className="toolbar gm-toolbar">
          <div className="vtabs" role="tablist">
            {([["all", "All"], ["ticked", "Ticked"], ["party", line.party]] as [View, string][]).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={view === k} className={`vtab${view === k ? " on" : ""}`} onClick={() => setView(k)}>{label}</button>
            ))}
          </div>
          <div className="filters"><span className="gm-meta">USD · {records} {records === 1 ? "record" : "records"} ticked · opened from {line.id}</span></div>
        </div>

        <div className="gm-body">
          <div className="ms-panes">
            <SpanList q={q} view={view} party={line.party} g={{ key: "bank", side: "bank", icon: Icon.bank, title: "Bank candidates", meta: `${line.amount > 0 ? "credits" : "debits"} · ${win(bankLines.map((l) => l.day))}`,
              rows: bankLines.map((l) => ({ id: l.id, name: l.party, tag: l.id === line.id ? "Opened from" : undefined, day: l.day, amount: l.amount, tile: <BankTile l={l} />, locked: l.id === line.id })),
              picked: bank, onToggle: (id) => setBank((x) => flip(x, id)), onSetMany: (ids, on) => setBank((x) => on ? [...new Set([...x, ...ids])] : x.filter((i) => !ids.includes(i) || i === line.id)), wide: wideBank, onWiden: () => setWideBank((v) => !v) }} />
            <SpanList q={q} view={view} party={line.party} g={{ key: "books", side: "books", icon: Icon.journal, title: "Book candidates", meta: `${line.amount > 0 ? "debits" : "credits"} · ${win(bookRows.map((x) => x.day))}`,
              rows: bookRows.map((x) => ({ id: x.ref, name: x.party, day: x.day, amount: x.amount, tile: <BookTile /> })),
              picked: books, onToggle: (id) => { if (!done) setBooks((x) => flip(x, id)); }, onSetMany: (ids, on) => { if (!done) setBooks((x) => on ? [...new Set([...x, ...ids])] : x.filter((i) => !ids.includes(i))); }, wide: wideBooks, onWiden: () => setWideBooks((v) => !v) }} />
          </div>
        </div>

        <div className="gm-foot">
          {noteOpen && <textarea className="gm-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why do these belong together?" aria-label="Note" autoFocus />}
          <div className="gm-foot-row">
            <div className="gm-foot-l">
              <button type="button" className="gm-ghost" onClick={() => setNoteOpen((v) => !v)}>{noteOpen ? Icon.x : Icon.plus}{noteOpen ? "Hide note" : "Add note"}</button>
              <label className={`gm-partial${exact || !books.length || done ? " off" : ""}`}>
                <input type="checkbox" className="gm-sr" checked={partial && !exact} disabled={exact || !books.length || done} onChange={(e) => setPartial(e.target.checked)} />
                <span className={`gm-cb${partial && !exact ? " on" : ""}`}>{partial && !exact && <Check />}</span>
                <span>Record as partial settlement</span>
              </label>
            </div>
            <div className="gm-foot-r">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              {done
                ? <button type="button" className="btn" onClick={onUnmatch}>Unmatch</button>
                : <button type="button" className="btn primary gm-confirm" disabled={!can} onClick={() => onConfirm(bank, books, note.trim())}>{confirm}</button>}
            </div>
          </div>
        </div>
    </div>
  );
}
