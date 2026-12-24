"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { days } from "./data";
import { payouts, type Payout } from "./payouts";
import { journalById, usePosting } from "./payoutJournals";
import { MatchCards, matchNote } from "./MatchCards";
import { MatchCell, mIco } from "./SalesMatch";
import { salesOf, type Sale } from "./matchSales";
import { dayLabel, matchOf, ordOf, resKey, resolve, useResolutions, type Exc, type Match, type Resolution, type SDay } from "./salesMatchData";

/* One payout's match. It covers the days in this payout's own sales period and nothing outside it. Each day lists every
   sale: what Daily sales has, beside what the payout paid. Days that don't tie turn red until they have a reason. The side panel sits
   beside the table; the table keeps all its rows and columns and scrolls. */

const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (v: number) => Math.round(v * 100) / 100;
const sum = (ns: number[]) => r2(ns.reduce((a, b) => a + b, 0));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

const LAST_DAY = 8; // Dec 8, the newest day on Daily sales
const REASONS = ["Clears in a later payout", "Orders split or combined", "Fee or rounding difference", "Other"];

type Tone = "ok" | "bad" | "warn" | "wait";
type Row = {
  o: number; id: string; label: string;
  daily: number | null; match: Match; day: SDay; exc: Exc | null; res: Resolution | null;
  diff: number | null; tone: Tone; result: string;
};

const redDot = <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="3" fill="currentColor" /></svg>;
const toneIco: Record<Tone, React.ReactNode> = { ok: mIco.matched, bad: redDot, warn: mIco.blocked, wait: mIco.salesdraft };
const needsReason = (r: Row) => r.tone === "bad";
const payoutDate = (p: Payout) => p.arrived ?? p.expected;

/** The days this payout covers, up to the newest one on Daily sales. */
function rowsFor(match: Match, resolutions: Record<string, Resolution>): Row[] {
  const out: Row[] = [];
  for (const day of match.days) {
    const id = day.id, o = ordOf(id);
    if (o > LAST_DAY) continue;
    const line = days.find((d) => d.id === id.toLowerCase())?.lines.find((l) => l.processor === match.payout.processor);
    const base = { o, id, label: dayLabel(o), match, day };
    const net = line?.net ? Number(line.net.replace(/,/g, "")) : null;
    const wait = (daily: number | null, result: string): Row => ({ ...base, daily, exc: null, res: null, diff: null, tone: "wait", result });
    if (day.amountB === null) { out.push(wait(line ? net : day.amountA, `Payout due ${match.payout.expected}`)); continue; }
    if (!day.posted) { out.push(wait(day.amountA, "Waiting for journal")); continue; }

    const diff = r2(day.amountA - day.amountB);
    const exc = match.exceptions.find((e) => e.day === id) ?? null;
    const res = resolutions[resKey(match.payout.id, id)] ?? null;
    const off = diff !== 0 || day.ordersA !== day.ordersB;
    const [tone, result]: [Tone, string] = !off ? ["ok", "Ties"]
      : res?.kind === "reason" ? ["warn", "Matched with a reason"]
        : res?.kind === "open" ? ["warn", "Kept open"]
          : exc?.link ? ["warn", "Explained · paid late"]
            : ["bad", diff > 0 ? `Paid ${money(diff)} less` : diff < 0 ? `Paid ${money(-diff)} more` : "Order count differs"];
    out.push({ ...base, daily: day.amountA, exc, res, diff, tone, result });
  }
  return out;
}

function payoutState(m: Match, rows: Row[]): [Tone, string] {
  if (m.status === "notbuilt") return ["wait", "Not arrived"];
  if (m.status === "salesdraft") return ["wait", "Waiting"];
  if (rows.some(needsReason)) return ["bad", "To review"];
  if (m.status === "blocked") return ["warn", "Blocked"];
  if (m.status === "unposted") return ["wait", "Not posted"];
  return rows.some((r) => r.tone === "warn") ? ["warn", "Difference"] : ["ok", "Matched"];
}

export function SalesMatchDetail({ id, active, onBack, onOpenDailySales, onOpenJournal, onOpenPayout, onOpenMatch, sidebarHidden, toggleSidebar }: {
  id: string; active: boolean; onBack: () => void; onOpenDailySales: (dayId?: string) => void; onOpenJournal: () => void; onOpenPayout: () => void;
  onOpenMatch: (id: string, newTab?: boolean) => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const st = usePosting();
  const resolutions = useResolutions();
  const cur = useMemo(() => { const p = payouts.find((x) => x.id === id); return p ? matchOf(p, st) : null; }, [id, st]);
  const j = journalById(id, st);
  const [panel, setPanel] = useState<"day" | "details" | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [opened, setOpened] = useState<string[]>([]); // days whose sales are showing; all start folded
  const [starred, setStarred] = useState(false);
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const rows = cur ? rowsFor(cur, resolutions) : [];
  const off = rows.filter((r) => r.tone === "bad" || r.tone === "warn");
  const open = off.filter(needsReason);
  const sel = panel === "day" ? off.find((r) => r.id === selId) ?? null : null;
  const panelOpen = panel === "details" || !!sel;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanel((v) => (v === "details" ? null : "details")); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
    const place = () => setPanelTop(b.getBoundingClientRect().bottom - m.getBoundingClientRect().top - m.clientTop);
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m); ro.observe(b);
    return () => ro.disconnect();
  }, [active, open.length]);

  if (!cur || !j) return null;
  const p = cur.payout;
  const showDay = (day: string) => { setPanel("day"); setSelId(day); };
  const paid = rows.filter((r) => r.day.amountB !== null);
  const grid = { gridTemplateColumns: panelOpen
    ? "calc(112px + var(--edge)) minmax(104px, 1.5fr) minmax(92px, 1fr) minmax(108px, 1fr) minmax(76px, .8fr) 168px"
    : "calc(132px + var(--edge)) minmax(200px, 1.5fr) minmax(108px, 1fr) minmax(108px, 1fr) minmax(88px, .8fr) calc(200px + var(--edge))" };
  const [tone, state] = payoutState(cur, rows);
  const title = `${p.arrived ? "Payout" : "Due"} · ${payoutDate(p)}`;

  return (
    <main className="main jd-main mbd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.check, label: "Matching", cls: "po", onClick: onBack },
          { icon: PLogo[p.processor], label: title, cls: "logo" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export</button>
        {cur.status === "matched"
          ? <button className="btn lg">Unmatch</button>
          : cur.status === "blocked" || cur.status === "unposted"
            ? <button className="btn lg primary" onClick={onOpenJournal}>{Icon.post}{cur.status === "blocked" ? "Fix payout journal" : "Post payout journal"}</button>
            : <button className="btn lg" disabled>{Icon.check}Match manually</button>}
      </Topbar>

      <div ref={barRef} className="mbd-bar">
        <div className="toolbar">
          <div className="mbd-title">
            <span className="mbd-pid">{p.id}</span>
            <span>{plural(cur.days.length, "sales day")} · {p.period}</span>
            <MatchCell m={cur} />
          </div>
          <div className="filters">
            {rows.length > 1 && <button className="btn sm" onClick={() => setOpened(opened.length ? [] : rows.map((r) => r.id))}>{opened.length ? "Hide sales" : "Show all sales"}</button>}
            <button className={`round-btn details${panel === "details" ? " on" : ""}`} onClick={() => setPanel(panel === "details" ? null : "details")} aria-label={panel === "details" ? "Hide details" : "Show details"} aria-pressed={panel === "details"} data-tip={panel === "details" ? "Hide details" : "Show details"} data-kbd="⌘I">
              {Icon.details}
            </button>
          </div>
        </div>
        {open.length > 0 && (
          <div className="mbd-note bad" role="status">
            {redDot}
            <span>{plural(open.length, "sales day")} {open.length === 1 ? "doesn’t match this payout and needs" : "don’t match this payout and need"} a reason</span>
            {!sel && <button className="btn sm" onClick={() => showDay(open[0].id)}>Review {plural(open.length, "day")}</button>}
          </div>
        )}
      </div>

      <div className={`content jd mbd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div className="jd-grid thead" style={grid}>
              <div className="th first">Date and order</div>
              <div className="th">What happened</div>
              <div className="th r">Daily sales</div>
              <div className="th r grp mbd-here" title={`${p.arrived ? "Reached the bank" : "Expected"} ${payoutDate(p)} · ${p.id}`}>{title}</div>
              <div className="th r grp">Difference</div>
              <div className="th grp last th-tip">Result<Tip k="dayResult" /></div>
            </div>
          </div>

          {rows.length === 0 && <div className="empty">Daily sales has no days for this period yet.</div>}
          {rows.map((r) => {
            const mismatch = r.tone === "bad" || r.tone === "warn";
            const sales = r.daily === null ? [] : salesOf(cur, r.day), nRef = sales.filter((s) => s.refund).length, nOrd = sales.filter((s) => !s.refund && s.daily !== null).length;
            const open = opened.includes(r.id) && sales.length > 0;
            const toggle = () => setOpened((v) => (v.includes(r.id) ? v.filter((x) => x !== r.id) : [...v, r.id]));
            return (
              <Fragment key={r.id}>
              <div className={`jd-grid jd-row mbd-day${sales.length ? " po-row" : ""}${open ? " open" : ""}${sel?.id === r.id ? " mbd-sel" : ""}`} style={grid} onClick={sales.length ? toggle : undefined}>
                <div className="td first">
                  {sales.length ? <button className="mbd-fold" aria-expanded={open} onClick={(e) => { e.stopPropagation(); toggle(); }}><Caret />{r.label}</button> : r.label}
                </div>
                <div className="td mbd-what">{sales.length ? `${plural(nOrd, "order")}${nRef ? ` · ${plural(nRef, "refund")}` : ""}` : "No sales in yet"}</div>
                <div className={`td r net${r.daily === null ? " faint" : ""}`}>{r.daily === null ? "—" : money(r.daily)}</div>
                <div className={`td r net grp mbd-cell ${r.tone}`}>{r.day.amountB === null ? "Due" : money(r.day.amountB)}</div>
                <div className={`td r net grp${r.diff === null || r.diff === 0 ? " faint" : ` mbd-${r.tone}`}`}>{r.diff === null ? "—" : money(r.diff)}</div>
                <div className="td grp last">
                  {mismatch
                    ? <button className={`po-st mbd-${r.tone}`} aria-expanded={sel?.id === r.id} onClick={(e) => { e.stopPropagation(); showDay(r.id); }}>{toneIco[r.tone]}{r.result}</button>
                    : <span className={`po-st ${r.tone === "ok" ? "ok" : "muted"}`}>{toneIco[r.tone]}{r.result}</span>}
                </div>
              </div>
              {open && sales.map((s, i) => <SaleRow key={i} s={s} r={r} grid={grid} onOpen={() => showDay(r.id)} />)}
              </Fragment>
            );
          })}

          {rows.length > 0 && (
            <>
              <Foot label="Total" strong grid={grid} daily={money(sum(rows.map((r) => r.daily ?? 0)))} diff={money(sum(rows.map((r) => r.diff ?? 0)))}>
                <span className="mbd-num">{paid.length ? money(sum(paid.map((r) => r.day.amountB!))) : "—"}</span>
              </Foot>
              <Foot label="Expected" grid={grid}><span className="mbd-num">{paid.length ? money(sum(paid.map((r) => r.day.amountA))) : "—"}</span></Foot>
              <Foot label="Sales days" grid={grid}>{rows.length === cur.days.length ? plural(rows.length, "day") : `${rows.length} of ${cur.days.length} days`}</Foot>
              <Foot label="Match" grid={grid}><span className={tone === "wait" ? "" : `mbd-${tone}`}>{state}</span></Foot>
              <Foot label="Payout ID" grid={grid}><button className="jd-link-btn" onClick={onOpenPayout}>{p.id}</button></Foot>
            </>
          )}
        </div>
        {!sel && <div className="sm-note">{matchNote(cur, j)}</div>}
      </div>

      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label={sel ? "Mismatch details" : "Details"}>
        {sel && <DayPanel key={`${sel.match!.payout.id}${sel.id}`} r={sel} onClose={() => setPanel(null)} onOpenMatch={onOpenMatch} onOpenDailySales={onOpenDailySales} />}
        {panel === "details" && <MatchCards m={cur} j={j} onOpenJournal={onOpenJournal} onOpenPayout={onOpenPayout} />}
      </aside>
    </main>
  );
}

const Caret = () => <svg className="jd-caret" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2.5 3.75L5 6.25l2.5-2.5" /></svg>;

/** One order or refund. A sale behind the day's difference takes the day's colour and opens its details. */
function SaleRow({ s, r, grid, onOpen }: { s: Sale; r: Row; grid: React.CSSProperties; onOpen: () => void }) {
  const diff = r.tone === "wait" ? null : r2((s.daily ?? 0) - (s.paid ?? 0));
  const t = s.exc ? r.tone : null;
  return (
    <div className={`jd-grid jd-row mbd-sale${t ? ` po-row ${t}` : ""}`} style={grid} onClick={t ? onOpen : undefined}>
      <div className="td first"><span title={s.id}>{s.id}</span></div>
      <div className="td mbd-what"><span title={s.what}>{s.what}</span></div>
      <div className={`td r net${s.daily === null ? " faint" : ""}`}>{s.daily === null ? "—" : money(s.daily)}</div>
      <div className={`td r net grp${s.paid === null ? " faint" : ""}`}>{s.paid === null ? "—" : money(s.paid)}</div>
      <div className={`td r net grp${diff ? ` mbd-${r.tone}` : " faint"}`}>{diff === null ? "—" : money(diff)}</div>
      <div className="td grp last">
        {t ? <button className={`po-st mbd-${t}`} onClick={(e) => { e.stopPropagation(); onOpen(); }}>{toneIco[t]}{s.note}</button>
          : <span className="po-st muted">{r.tone === "wait" ? "Waiting" : "Ties"}</span>}
      </div>
    </div>
  );
}

function Foot({ label, strong, grid, daily, diff, children }: {
  label: string; strong?: boolean; grid: React.CSSProperties; daily?: string; diff?: string; children: React.ReactNode;
}) {
  return (
    <div className={`jd-grid mbd-foot${strong ? " strong" : ""}`} style={grid}>
      <div className="td first">{label}</div>
      <div className="td" />
      <div className="td r net">{daily}</div>
      <div className="td r grp">{children}</div>
      <div className="td r net grp">{diff}</div>
      <div className="td grp last" />
    </div>
  );
}

function DayPanel({ r, onClose, onOpenMatch, onOpenDailySales }: { r: Row; onClose: () => void; onOpenMatch: (id: string) => void; onOpenDailySales: (dayId?: string) => void }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const d = r.day, p = r.match.payout, exc = r.exc;
  const key = resKey(p.id, r.id);
  const dOrders = d.ordersA - d.ordersB!;
  const same = exc?.type === "count" ? d.ordersA - 2 : Math.min(d.ordersA, d.ordersB!);
  const dayId = r.id.toLowerCase();
  const hasJournal = days.some((x) => x.id === dayId);
  const canSave = !!reason && (reason !== "Other" || note.trim() !== "");
  const withReason = (primary?: boolean) => <button className={`btn${primary ? " primary" : ""}`} onClick={() => setAsking(true)}>Match with a reason</button>;

  return (
    <>
      <div className="jd-card">
        <div className="jd-card-head mbd-card-head">
          <span className="jd-card-title">{r.label}</span>
          <span className={`mbd-${r.tone}`}>{r.result}</span>
          <button className="mbd-x" onClick={onClose} aria-label="Close details"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 3l6 6M9 3l-6 6" /></svg></button>
        </div>
        <table className="mbd-cmp">
          <thead><tr><th /><th scope="col">Orders</th><th scope="col">Amount</th></tr></thead>
          <tbody>
            <tr><th scope="row">Daily sales</th><td>{d.ordersA.toLocaleString("en-US")}</td><td>{money(d.amountA)}</td></tr>
            <tr><th scope="row">{payoutDate(p)} payout</th><td>{d.ordersB!.toLocaleString("en-US")}</td><td>{money(d.amountB!)}</td></tr>
            <tr className={`mbd-${r.tone}`}><th scope="row">Difference</th><td>{dOrders < 0 ? `−${-dOrders}` : dOrders}</td><td>{money(r.diff!)}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="jd-card">
        <div className="jd-card-head mbd-card-head"><span className="jd-card-title">What we found</span></div>
        <ul className="mbd-found">
          <li>{mIco.matched}<div><b>{plural(same, "order")} {same === 1 ? "matches" : "match"}</b><span>Same orders and amounts on both sides</span></div></li>
          {exc && <li className={`mbd-${r.tone}`}>{toneIco[r.tone]}<div><b>{exc.title.replace(/^\w+ \d+ · o/, "O")}</b><span>{exc.detail} {!r.res && exc.next}</span></div></li>}
        </ul>
      </div>

      <div className="jd-card">
        <div className="jd-card-head mbd-card-head"><span className="jd-card-title">{r.res ? "What you decided" : asking ? "Why is this OK?" : "What you can do"}</span></div>
        {r.res ? (
          <div className="mbd-acts">
            <p>{r.res.kind === "open" ? "Kept open. It stays here until a later payout pays it." : <><b>{r.res.reason}</b>{r.res.note && <><br />{r.res.note}</>}</>}</p>
            <button className="btn" onClick={() => { setAsking(false); resolve(key, null); }}>Undo</button>
          </div>
        ) : asking ? (
          <form className="mbd-acts" onSubmit={(e) => { e.preventDefault(); if (canSave) resolve(key, { kind: "reason", reason: reason!, note: note.trim() || undefined }); }}>
            {REASONS.map((x) => (
              <label key={x} className="mbd-reason"><input type="radio" name="reason" checked={reason === x} onChange={() => setReason(x)} />{x}</label>
            ))}
            <input className="mbd-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={reason === "Other" ? "Say what happened" : "Add a note (optional)"} aria-label="Note" />
            <button type="submit" className="btn primary" disabled={!canSave}>Save reason</button>
            <button type="button" className="btn" onClick={() => setAsking(false)}>Cancel</button>
          </form>
        ) : (
          <div className="mbd-acts">
            {exc?.link ? <button className="btn primary" onClick={() => onOpenMatch(exc.link!)}>Open {exc.link}{Icon.linkArrow}</button>
              : exc?.type === "short" ? <><button className="btn primary" onClick={() => resolve(key, { kind: "open" })}>Keep open for the next payout</button>{withReason()}</>
                : exc?.type === "over" && hasJournal ? <><button className="btn primary" onClick={() => onOpenDailySales(dayId)}>Open {r.id.replace("-", " ")} sales journal</button>{withReason()}</>
                  : withReason(true)}
          </div>
        )}
      </div>
    </>
  );
}
