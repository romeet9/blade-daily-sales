"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { days } from "./data";
import { PROCESSORS, payouts, type Payout } from "./payouts";
import { usePosting } from "./payoutJournals";
import { mIco } from "./SalesMatch";
import { dayAt, dayLabel, matchOf, ordOf, resKey, resolve, useResolutions, type Exc, type Match, type Resolution, type SDay } from "./salesMatchData";

/* Matching by day: each row is a sales day, each column a payout, and the amount sits under the payout that paid it.
   A payout that covers several days shows as a block. Days that don't tie turn red until they have a reason. */

const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (v: number) => Math.round(v * 100) / 100;
const sum = (ns: number[]) => r2(ns.reduce((a, b) => a + b, 0));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

const LAST_DAY = 8; // Dec 8, the newest day on Daily sales
const WEEK0 = -1; // Sun, Nov 29
const REASONS = ["Clears in a later payout", "Orders split or combined", "Fee or rounding difference", "Other"];

type Tone = "ok" | "bad" | "warn" | "wait";
type Row = {
  o: number; id: string; label: string; journal: string;
  daily: number | null; match: Match | null; day: SDay | null; exc: Exc | null; res: Resolution | null;
  diff: number | null; tone: Tone; result: string;
};

const redDot = <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="3" fill="currentColor" /></svg>;
const toneIco: Record<Tone, React.ReactNode> = { ok: mIco.matched, bad: redDot, warn: mIco.blocked, wait: mIco.salesdraft };
const needsReason = (r: Row) => r.tone === "bad";
const payoutDate = (p: Payout) => p.arrived ?? p.expected;

function rowsFor(week: number, processor: string, matches: Match[], resolutions: Record<string, Resolution>): Row[] {
  const out: Row[] = [];
  for (let o = WEEK0 + week * 7; o < WEEK0 + week * 7 + 7 && o <= LAST_DAY; o++) {
    const [mon, n] = dayAt(o);
    const id = `${mon}-${n}`;
    const match = matches.find((m) => m.payout.processor === processor && m.days.some((d) => d.id === id)) ?? null;
    const day = match?.days.find((d) => d.id === id) ?? null;
    const listed = days.find((d) => d.id === `${mon.toLowerCase()}-${n}`);
    const line = listed?.lines.find((l) => l.processor === processor);
    if (!day && !line) continue;
    const base = {
      o, id, label: dayLabel(o), match, day,
      journal: day ? day.journal.split(" · ")[0] : listed!.chip.split(" · ")[1] ?? (listed!.state === "not-built" ? "Not built" : "Draft"),
    };
    const net = line?.net ? Number(line.net.replace(/,/g, "")) : null;
    const wait = (daily: number | null, result: string): Row => ({ ...base, daily, exc: null, res: null, diff: null, tone: "wait", result });
    if (!match || !day) { out.push(wait(net, line!.net ? "Not paid out yet" : line!.paidOut.text)); continue; }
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

export function MatchByDay({ active, sidebarHidden, toggleSidebar, onOpen, onOpenJournal, modeSwitch }: {
  active: boolean; sidebarHidden: boolean; toggleSidebar: () => void;
  onOpen: (id: string, newTab: boolean) => void; onOpenJournal: (dayId: string | null) => void; modeSwitch: React.ReactNode;
}) {
  const st = usePosting();
  const resolutions = useResolutions();
  const matches = useMemo(() => payouts.map((p) => matchOf(p, st)), [st]);
  const [processor, setProcessor] = useState<string>(PROCESSORS[0]);
  const [week, setWeek] = useState(0);
  const [review, setReview] = useState(false);
  const [selId, setSelId] = useState<string | null>(null);
  const [starred, setStarred] = useState(false);
  const [panelTop, setPanelTop] = useState(96);
  const [barW, setBarW] = useState<number>();
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const all = useMemo(() => rowsFor(week, processor, matches, resolutions), [week, processor, matches, resolutions]);
  const off = all.filter((r) => r.tone === "bad" || r.tone === "warn");
  const open = off.filter(needsReason);
  const reviewing = review && off.length > 0;
  const rows = reviewing ? off : all;
  const cols = [...new Map(rows.filter((r) => r.match).map((r) => [r.match!.payout.id, r.match!])).values()];
  const sel = reviewing ? off.find((r) => r.id === selId) ?? null : null;

  // The first and last weeks that have anything to show for this processor.
  const [minWeek, maxWeek] = useMemo(() => {
    const os = matches.filter((m) => m.payout.processor === processor).flatMap((m) => m.days.map((d) => ordOf(d.id)));
    const w = (o: number) => Math.floor((o - WEEK0) / 7);
    return [w(Math.min(...os)), w(LAST_DAY)];
  }, [matches, processor]);

  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
    // The toolbar keeps the width of the view while a wide grid scrolls sideways under it.
    const place = () => { setPanelTop(b.getBoundingClientRect().bottom - m.getBoundingClientRect().top - m.clientTop); setBarW(m.clientWidth); };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m); ro.observe(b);
    return () => ro.disconnect();
  }, [active, open.length, reviewing]);

  const reset = () => { setReview(false); setSelId(null); };
  const showDay = (id: string) => { setReview(true); setSelId(id); };
  const cells = (m: Match) => rows.filter((r) => r.match === m && r.day?.amountB != null);
  // Beside the open panel there may not be room for every payout: show one "Paid" column instead.
  const tight = !!sel && barW !== undefined && barW - 376 < 424 + cols.length * 108;
  const template = [
    "calc(104px + var(--edge))", ...(sel ? [] : ["96px"]), "108px",
    ...(tight ? ["minmax(108px, 1fr)"] : cols.map(() => "minmax(108px, 1fr)")), ...(sel ? [] : ["88px"]), "calc(172px + var(--edge))",
  ].join(" ");
  const grid = { gridTemplateColumns: template };
  const lead = sel ? 2 : 3; // columns before the first payout
  const ranged = all.length ? `${all[0].id.replace("-", " ")} – ${all[all.length - 1].id.replace("-", " ")}` : "No sales";
  const firstOpen = open[0] ?? off[0];

  return (
    <main className="main jd-main mbd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.payouts, label: "Payouts", cls: "je" },
          { icon: Icon.check, label: "Matching", cls: "po" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export</button>
      </Topbar>

      <div className={`content jd mbd${sel ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div ref={barRef} className="mbd-bar" style={{ width: barW }}>
              <div className="toolbar">
                <div className="vtabs" role="tablist">
                  {PROCESSORS.map((p) => (
                    <button key={p} role="tab" aria-selected={processor === p} className={`vtab${processor === p ? " on" : ""}`} onClick={() => { setProcessor(p); setWeek(0); reset(); }}>
                      <span className="vtab-logo">{PLogo[p]}</span>{p}
                    </button>
                  ))}
                </div>
                <div className="filters">
                  <div className="mbd-week">
                    <button className="round-btn" aria-label="Previous week" disabled={week <= minWeek} onClick={() => { setWeek(week - 1); reset(); }}><Chevron left /></button>
                    <span aria-live="polite">{ranged}</span>
                    <button className="round-btn" aria-label="Next week" disabled={week >= maxWeek} onClick={() => { setWeek(week + 1); reset(); }}><Chevron /></button>
                  </div>
                  {modeSwitch}
                </div>
              </div>
              {(open.length > 0 || reviewing) && (
                <div className={`mbd-note${open.length ? " bad" : ""}`} role="status">
                  {open.length ? redDot : mIco.matched}
                  <span>
                    {reviewing
                      ? `Showing only the days that don’t match · ${open.length ? `${open.length} ${open.length === 1 ? "needs" : "need"} a reason` : "all have a reason"}`
                      : `${plural(open.length, "sales day")} ${open.length === 1 ? "doesn’t match its payout and needs" : "don’t match their payout and need"} a reason`}
                  </span>
                  {reviewing
                    ? <button className="btn sm" onClick={reset}>Show all days</button>
                    : <button className="btn sm" onClick={() => showDay(firstOpen.id)}>Review {plural(open.length, "day")}</button>}
                </div>
              )}
            </div>
            <div className="jd-grid thead" style={grid}>
              <div className="th first">Sales day</div>
              {!sel && <div className="th">Journal</div>}
              <div className="th r">Daily sales</div>
              {tight ? <div className="th r grp">Paid</div> : cols.map((m) => (
                <div key={m.payout.id} className="th r grp">
                  <button className="mbd-head" onClick={(e) => onOpen(m.payout.id, e.metaKey || e.ctrlKey)} title={`${m.payout.arrived ? "Reached the bank" : "Expected"} ${payoutDate(m.payout)} · ${m.payout.id}`}>
                    {m.payout.arrived ? "Payout" : "Due"} · {payoutDate(m.payout)}
                  </button>
                </div>
              ))}
              {!sel && <div className="th r grp">Difference</div>}
              <div className="th grp last th-tip">Result<Tip k="dayResult" /></div>
            </div>
          </div>

          {rows.length === 0 && <div className="empty">No sales days this week.</div>}
          {rows.map((r) => {
            const mismatch = r.tone === "bad" || r.tone === "warn";
            const act = mismatch ? () => showDay(r.id) : r.match ? () => onOpen(r.match!.payout.id, false) : undefined;
            return (
              <div key={r.id} className={`jd-grid jd-row${act ? " po-row" : ""}${sel?.id === r.id ? " mbd-sel" : ""}`} style={grid} onClick={act}
                {...(r.match ? { "data-route": `sm:${r.match.payout.id}`, "data-route-label": `${r.match.payout.id} · Matching` } : {})}>
                <div className="td first">{r.label}</div>
                {!sel && <div className={`td${r.day?.posted ? " muted" : " faint"}`}>{r.journal}</div>}
                <div className={`td r net${r.daily === null ? " faint" : ""}`}>{r.daily === null ? "—" : money(r.daily)}</div>
                {(tight ? [r.match!] : cols).map((m) => (
                  <div key={m.payout.id} className={`td r net grp${r.match === m ? ` mbd-cell ${r.tone}` : ""}`}>
                    {r.match === m && (r.day!.amountB === null ? "Due" : money(r.day!.amountB))}
                  </div>
                ))}
                {!sel && <div className={`td r net grp${r.diff === null || r.diff === 0 ? " faint" : ` mbd-${r.tone}`}`}>{r.diff === null ? "—" : money(r.diff)}</div>}
                <div className="td grp last">
                  {mismatch
                    ? <button className={`po-st mbd-${r.tone}`} aria-expanded={sel?.id === r.id} onClick={(e) => { e.stopPropagation(); showDay(r.id); }}>{toneIco[r.tone]}{r.result}</button>
                    : <span className={`po-st ${r.tone === "ok" ? "ok" : "muted"}`}>{toneIco[r.tone]}{r.result}</span>}
                </div>
              </div>
            );
          })}

          {tight && (
            <div className="jd-grid mbd-foot strong" style={grid}>
              <div className="td first">Total</div>
              <div className="td r net">{money(sum(rows.map((r) => r.daily ?? 0)))}</div>
              <div className="td r net grp">{money(sum(rows.map((r) => r.day?.amountB ?? 0)))}</div>
              <div className="td grp last" />
            </div>
          )}
          {rows.length > 0 && !tight && (
            <>
              <Foot label="Total" strong grid={grid} lead={lead} narrow={!!sel} daily={money(sum(rows.map((r) => r.daily ?? 0)))} cols={cols}
                cell={(m) => { const c = cells(m); return <span className="mbd-num">{c.length ? money(sum(c.map((r) => r.day!.amountB!))) : "—"}</span>; }}
                diff={money(sum(rows.map((r) => r.diff ?? 0)))} />
              <Foot label="Expected" grid={grid} lead={lead} narrow={!!sel} cols={cols}
                cell={(m) => { const c = cells(m); return <span className="mbd-num">{c.length ? money(sum(c.map((r) => r.day!.amountA))) : "—"}</span>; }} />
              <Foot label="Sales days" grid={grid} lead={lead} narrow={!!sel} cols={cols}
                cell={(m) => { const n = rows.filter((r) => r.match === m).length; return n === m.days.length ? plural(n, "day") : `${n} of ${m.days.length} days`; }} />
              <Foot label="Match" grid={grid} lead={lead} narrow={!!sel} cols={cols}
                cell={(m) => { const [t, l] = payoutState(m, rows.filter((r) => r.match === m)); return <span className={t === "ok" ? "mbd-ok" : t === "wait" ? "" : `mbd-${t}`}>{l}</span>; }} />
              <Foot label="Payout ID" grid={grid} lead={lead} narrow={!!sel} cols={cols}
                cell={(m) => <button className="jd-link-btn" onClick={(e) => onOpen(m.payout.id, e.metaKey || e.ctrlKey)}>{m.payout.id}</button>} />
            </>
          )}
        </div>
      </div>

      <aside className={`jd-panel${sel ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!sel} aria-label="Mismatch details">
        {sel && <DayPanel key={`${sel.match!.payout.id}${sel.id}`} r={sel} onClose={() => setSelId(null)} onOpen={onOpen} onOpenJournal={onOpenJournal} />}
      </aside>
    </main>
  );
}

const Chevron = ({ left }: { left?: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={left ? "M8.5 3.5L5 7l3.5 3.5" : "M5.5 3.5L9 7l-3.5 3.5"} /></svg>
);

function Foot({ label, strong, grid, lead, narrow, daily, cols, cell, diff }: {
  label: string; strong?: boolean; grid: React.CSSProperties; lead: number; narrow: boolean; daily?: string; cols: Match[]; cell: (m: Match) => React.ReactNode; diff?: string;
}) {
  return (
    <div className={`jd-grid mbd-foot${strong ? " strong" : ""}`} style={grid}>
      <div className="td first" style={{ gridColumn: `span ${lead - 1}` }}>{label}</div>
      <div className="td r net">{daily}</div>
      {cols.map((m) => <div key={m.payout.id} className="td r grp">{cell(m)}</div>)}
      {!narrow && <div className="td r net grp">{diff}</div>}
      <div className="td grp last" />
    </div>
  );
}

function DayPanel({ r, onClose, onOpen, onOpenJournal }: { r: Row; onClose: () => void; onOpen: (id: string, newTab: boolean) => void; onOpenJournal: (dayId: string | null) => void }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const d = r.day!, p = r.match!.payout, exc = r.exc;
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
            <button className="btn" onClick={() => resolve(key, null)}>Undo</button>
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
            {exc?.link ? <button className="btn primary" onClick={() => onOpen(exc.link!, false)}>Open {exc.link}{Icon.linkArrow}</button>
              : exc?.type === "short" ? <><button className="btn primary" onClick={() => resolve(key, { kind: "open" })}>Keep open for the next payout</button>{withReason()}</>
                : exc?.type === "over" ? <><button className="btn primary" onClick={() => onOpenJournal(hasJournal ? dayId : null)}>{hasJournal ? `Open ${r.id.replace("-", " ")} sales journal` : "Open Daily sales"}</button>{withReason()}</>
                  : withReason(true)}
            <button className="btn" onClick={() => onOpen(p.id, false)}>Open payout match</button>
          </div>
        )}
      </div>
    </>
  );
}
