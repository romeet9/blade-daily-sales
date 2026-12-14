"use client";

import { useState } from "react";
import { money, sumOf, type Run } from "./bankRecData";
import { OPEN_GROUPS, SOURCES, bucketOf, groupRows, okIcon, plural, status, type GroupBy, type GroupKey, type Row } from "./bankRecParts";
import { PColor, PMark } from "./logos";
import { DayStats } from "./BankDayStats";

/* The lines beside the calendar or the grid, drawn like the Inbox list: grouped the same way (by source unless the
   person picked another grouping), each group under a small sticky header, each row a status icon, the party with
   "ID · what it needs", and the amount. Up to 8 lines are one plain list; past that, group headers, 5 lines a group.
   A busy day (over 40 lines) adds a quiet search box, keeps its matched lines apart in one folded row at the end,
   and shows 50 lines a group at a time. The day's one button for every one-step line is in the panel header. */
const BIG = 40, FLAT = 8, FEW = 5, PAGE = 50;

/* Three ways to draw the rows, picked in Display → Day list:
   inbox  — Linear's Inbox: a round tile with the source, two lines (party and status / ID and amount), no group headers, matched rows faded.
   rows   — Linear's issue list: a grey rounded band per group, one line per bank line (status, ID, party, amount).
   simple — the Inbox view of this page: small headers past 8 lines, two lines per row. */
export type Look = "inbox" | "rows" | "simple";
export const LOOKS: { key: Look; label: string }[] = [{ key: "inbox", label: "Tiles" }, { key: "rows", label: "Rows" }, { key: "simple", label: "Simple" }];
const STEPS: GroupKey[] = [...OPEN_GROUPS, "fixed", "matched"];
type LineProps = { look: Look; run: Run; cursor: string | null; picked: string[]; onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void };

/** `all` is everything in the picked spot; `picks` is what the current tab shows of it. */
export function BankLinesPanel({ look, run, title, by, all, picks, month, onDay, review, next, headAct, cursor, picked, onCursor, onOpen, onAct }: {
  look: Look; run: Run; by: GroupBy; title: string; all: Row[]; picks: Row[]; month?: Row[]; onDay?: (d: number) => void; shown: Row[]; full: boolean; onFull: () => void; review: boolean; next?: { label: string; go: () => void };
  headAct: { label: string; run: () => void } | null; cursor: string | null; picked: string[];
  onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void;
}) {
  const left = all.filter((r) => r.l.status !== "matched");
  const line: LineProps = { look, run, cursor, picked, onCursor, onOpen, onAct };
  // The month's progress scrolls away with the lines, so a short panel still shows lines under the sticky tabs.
  const stats = (month ?? all).length > 0 && <DayStats rows={month ?? all} title={month ? run.month.label : title} onDay={onDay}
    day={all.length > 0 && all.every((r) => r.l.day === all[0].l.day) ? all[0].l.day : undefined} />;
  return (
    <section className="bc-day" aria-label={`Lines: ${title}`}>
      <header>
        <div><h2>{title}</h2>{headAct && <button className="btn sm" onClick={headAct.run}>{headAct.label}</button>}</div>
      </header>
      {!all.length ? <div className="bi-list bc-lines">{stats}<div className="bc-none"><span>No bank lines here.</span></div></div>
        : <Lines top={stats} rows={all} start={picks.length > 0 && picks.every((r) => r.n.kind === "done") ? "done" : "open"} next={review ? next : undefined} by={by} big={all.length > BIG} {...line} />}
    </section>
  );
}

/** The day's lines under two tabs, Not matched and Matched, in the same segmented style as the stats. The tab starts on what the page tab shows. */
function Lines({ top, rows, start, next, by, big, ...line }: { top?: React.ReactNode; rows: Row[]; start: "open" | "done"; next?: { label: string; go: () => void }; by: GroupBy; big: boolean } & LineProps) {
  const [tab, setTab] = useState(start);
  const [lim, setLim] = useState<Record<string, number>>({});
  const open = rows.filter((r) => r.n.kind !== "done"), done = rows.filter((r) => r.n.kind === "done");
  const hits = tab === "open" ? open : done;
  // Rows always has its group bands; Tiles never has headers; Simple gets them past 8 lines.
  const look = line.look, grouped = look === "rows" || (look === "simple" && hits.length > FLAT);
  const flat = groupRows(hits, "step", STEPS).flatMap((g) => g.rows); // what needs a person first
  const secs = grouped ? groupRows(hits, by, STEPS) : [{ key: "all", label: "", icon: null as React.ReactNode, rows: look === "inbox" ? flat : groupRows(hits, by, STEPS).flatMap((g) => g.rows) }];
  const more = (key: string, n: number) => {
    const max = lim[key] ?? (big ? PAGE : n <= FEW + 2 || !grouped ? n : FEW), rest = n - max;
    if (rest <= 0 && (big || !lim[key])) return { max, btn: null };
    return { max, btn: big
      ? <button className="br-show" onClick={() => setLim({ ...lim, [key]: max + PAGE * 4 })}>Show {Math.min(rest, PAGE * 4)} more · {rest.toLocaleString("en-US")} left</button>
      : <button className="br-show" onClick={() => { const { [key]: _, ...others } = lim; setLim(rest > 0 ? { ...lim, [key]: n } : others); }}>{rest > 0 ? `Show all ${plural(n, "line")}` : "Show fewer"}</button> };
  };
  const n = (v: number) => v.toLocaleString("en-US");
  return (
    <nav className={`bi-list bc-lines look-${look}${big ? " bc-big" : ""}`} aria-label="Bank lines">
      {top}
      <div className="bc-tools">
        <div className="ds-tabs" role="tablist" aria-label="Lines">
          <button role="tab" aria-selected={tab === "open"} className={tab === "open" ? "on" : ""} onClick={() => setTab("open")}>Not matched<span>{n(open.length)}</span></button>
          <button role="tab" aria-selected={tab === "done"} className={tab === "done" ? "on" : ""} onClick={() => setTab("done")}>Matched<span>{n(done.length)}</span></button>
        </div>
      </div>
      {!hits.length && (
        <div className="bc-none">
          <span>{tab === "open" ? <>{okIcon}All {plural(rows.length, "line")} matched</> : "Nothing matched yet."}</span>
          {tab === "open" && next && <button className="btn sm" onClick={next.go}>{next.label}</button>}
        </div>
      )}
      {secs.filter((s) => s.rows.length).map((s) => {
        const { max, btn } = more(`${tab}-${s.key}`, s.rows.length);
        return (
          <section key={s.key} aria-label={s.label || "Lines"}>
            {grouped && (look === "rows"
              ? <header className="ln-band"><span className="br-group-ico">{s.icon}</span><b>{s.label}</b><span>{n(s.rows.length)}</span><span className="ln-band-sum">{money(sumOf(s.rows.map((r) => r.l)))}</span></header>
              : <header><span className="br-group-ico">{s.icon}</span><b>{s.label}</b><span>{n(s.rows.length)}</span></header>)}
            {s.rows.slice(0, max).map((r) => <Line key={r.l.id} r={r} {...line} />)}
            {btn}
          </section>
        );
      })}
    </nav>
  );
}

const Tile = ({ r }: { r: Row }) => {
  const src = SOURCES.find((x) => x.key === bucketOf(r.l, "source"));
  return <span className="ln-tile" style={src && PColor[src.key] ? { color: PColor[src.key] } : undefined}>{(src && PMark[src.key]) ?? src?.icon}</span>;
};

/** One bank line, drawn the way the chosen look says. Its step is done from the line page, the header button, or M on the keyboard. */
function Line({ r, look, cursor, picked, onCursor, onOpen }: { r: Row } & LineProps) {
  const { l, n } = r;
  const props = {
    "data-line": l.id, "data-route": `bank:${l.id}`, "data-route-label": l.id,
    onMouseMove: () => { if (cursor !== l.id) onCursor(l.id); }, onClick: (e: React.MouseEvent) => onOpen(l.id, e.metaKey || e.ctrlKey),
  };
  const state = `${l.id === cursor ? " cur" : ""}${picked.includes(l.id) ? " picked" : ""}${n.kind === "done" ? " read" : ""}`;
  const name = (kids: React.ReactNode) => <button className="bc-name" onClick={(e) => { e.stopPropagation(); onOpen(l.id, e.metaKey || e.ctrlKey); }}>{kids}</button>;
  if (look === "inbox") return (
    <div {...props} className={`ln-row bc-line${state}`}>
      <Tile r={r} />
      {name(<><span className="ln-top"><b>{l.party}</b></span><small>{l.id} · {n.pill}</small></>)}
      <span className="ln-side">{status(n.group)}<span className="bc-amt">{money(l.amount)}</span></span>
    </div>
  );
  if (look === "rows") return (
    <div {...props} className={`ln-one bc-line${state}`}>
      {status(n.group)}<span className="ln-id">{l.id}</span>
      {name(<b>{l.party}</b>)}
      <span className="bc-amt">{money(l.amount)}</span>
    </div>
  );
  return (
    <div {...props} className={`bi-row bc-line${state}`}>
      {status(n.group)}
      {name(<><b>{l.party}</b><small>{l.id} · {n.pill}</small></>)}
      <span className="bi-amt bc-amt">{money(l.amount)}</span>
    </div>
  );
}
