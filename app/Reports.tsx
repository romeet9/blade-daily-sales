"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./reports.css";
import { Icon } from "./icons";
import { Topbar, type Route } from "./chrome";
import { PLogo } from "./logos";
import { ReportChart } from "./ReportChart";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import {
  CHANNELS, DECK_STYLES, LATEST, MONTHS, TEMPLATE_IDS, blocksOf, buildCustom, fmtVal, getReport, newId, putDeck, putReport, refine, slidesFor, tablesOf, titleOf, totalOf, useStore,
  type ChartBlock, type Deck, type DeckStyle, type Kpi, type Report, type Row, type Slide, type TableBlock,
} from "./reportsData";

type Common = { sidebarHidden: boolean; toggleSidebar: () => void };
type Open = (r: Route, newTab?: boolean) => void;

const RONIN = <span className="rp-av" aria-hidden="true">{Icon.blade}</span>;

/* Custom reports Ronin is still building. */
const building = new Set<string>();

export const reportRoute = (id: string): Route => ((TEMPLATE_IDS as readonly string[]).includes(id) ? (id as Route) : (`report:${id}` as Route));

/* ---------- Report filters: Period (always set) and Channel (when the report is split by channel) ---------- */

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
const PERIOD: Field = {
  key: "period", label: "Period", plural: "months", unit: "row", single: true,
  icon: <svg {...fsvg}><rect x="2" y="3" width="10" height="9" rx="1.5" /><path d="M2 6h10M5 1.8v2.4M9 1.8v2.4" /></svg>,
  options: MONTHS.map((m, i) => ({ key: String(i), label: m })).reverse(),
};
const CHANNEL: Field = {
  key: "channel", label: "Channel", plural: "channels", unit: "row",
  icon: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  options: CHANNELS.map((c) => ({ key: c, label: c, icon: PLogo[c] })),
};
const splitByChannel = (t: TableBlock) => t.rows.some((r) => CHANNELS.includes(r.label));

/** Keep or drop channel rows; the total is worked out again from what is left. */
function filterChannels(t: TableBlock, f: Filter | undefined): TableBlock {
  if (!f || !splitByChannel(t)) return t;
  const keep = (r: Row) => !CHANNELS.includes(r.label) || (f.op === "is" ? f.values.includes(r.label) : !f.values.includes(r.label));
  const rows = t.rows.filter((r) => r.kind === "total" || keep(r));
  const body = rows.filter((r) => r.kind !== "total");
  return { ...t, rows: rows.map((r) => (r.kind === "total" ? { ...r, values: totalOf(body, t.fmt) } : r)) };
}

/* ---------- KPI tile (deck slides only) ---------- */

function KpiTile({ k }: { k: Kpi }) {
  const val = fmtVal(k.value, k.fmt);
  const good = k.delta == null || k.goodWhenUp == null ? null : (k.delta >= 0) === k.goodWhenUp;
  return (
    <div className="rp-kpi">
      <div className="rp-kpi-l">{k.label}</div>
      <div className="rp-kpi-v">{val}</div>
      {k.delta != null && <div className={`rp-kpi-d${good === null ? "" : good ? " good" : " bad"}`}><span aria-hidden="true">{k.delta >= 0 ? "↑" : "↓"}</span>{(Math.abs(k.delta) * 100).toFixed(1)}% {k.deltaLabel ?? ""}</div>}
    </div>
  );
}

/* ---------- Report table: Order to cash grid, every row shown, hierarchy by indent ---------- */

function flatten(rows: Row[], depth = 0): { r: Row; depth: number }[] {
  return rows.flatMap((r) => [{ r, depth }, ...(r.children ? flatten(r.children, depth + 1) : [])]);
}

/** Keys of every line that has lines under it, e.g. "/Current assets/Cash & clearing". */
function groupKeys(rows: Row[], path = ""): string[] {
  return rows.flatMap((r) => (r.children ? [`${path}/${r.label}`, ...groupKeys(r.children, `${path}/${r.label}`)] : []));
}

function SheetTable({ t, closed, toggle }: { t: TableBlock; closed: Set<string>; toggle: (k: string) => void }) {
  const n = t.columns.length;
  // Account numbers get their own column, after the line-item name, when the table has any.
  const hasCodes = flatten(t.rows).some(({ r }) => r.hint);
  const style = { gridTemplateColumns: `minmax(${n > 4 ? 150 : 220}px, 1.6fr)${hasCodes ? " 112px" : ""} repeat(${n}, minmax(${n > 4 ? 102 : 124}px, 1fr))` };
  const code = (r?: Row) => (hasCodes ? <div className="td rp-code">{r?.hint ?? ""}</div> : null);
  const dash = (j: number) => <div key={j} className={`td r rp-dash${j === n - 1 ? " last" : ""}`}>–</div>;
  const cell = (v: number | null, i: number, bold?: boolean) => (v == null ? dash(i) : (
    <div key={i} className={`td r ${t.fmt[i] === "money" ? "net" : "mono"}${bold ? " bold" : ""}${i === n - 1 ? " last" : ""}${v < 0 && t.fmt[i] === "money" ? " neg" : ""}`}>{fmtVal(v, t.fmt[i])}</div>
  ));
  // Every section starts open; a caret folds it, as in the journal tables.
  // An open section reads heading, lines, then its own total; a folded one is a single line with the total.
  const body: { r: Row; depth: number; key: string; part: "line" | "head" | "foot" }[] = [];
  const walk = (rs: Row[], depth: number, path: string) => rs.forEach((r) => {
    if (r.kind === "total") return;
    const key = `${path}/${r.label}`;
    if (!r.children) { body.push({ r, depth, key, part: "line" }); return; }
    body.push({ r, depth, key, part: "head" });
    if (closed.has(key)) return;
    walk(r.children, depth + 1, key);
    // A one-line section's total would only repeat that line, so it gets no total line of its own.
    if (r.children.length > 1 || r.totalLabel) body.push({ r: { ...r, label: r.totalLabel ?? `Total ${r.label.charAt(0).toLowerCase()}${r.label.slice(1)}` }, depth, key: `${key}#total`, part: "foot" });
  });
  walk(t.rows, 0, "");
  const total = t.rows.find((r) => r.kind === "total");
  const hasGroups = t.rows.some((r) => r.children);
  return (
    <>
      <div className="jd-grid rp-grid thead" style={style}>
        <div className="th first">{t.rowHeader ?? "Account"}</div>
        {hasCodes && <div className="th rp-code">Account no.</div>}
        {t.columns.map((c, i) => <div key={c} className={`th r${i === n - 1 ? " last" : ""}`} title={c}>{c}</div>)}
      </div>
      {body.map(({ r, depth, key, part }) => {
        const group = part === "head";
        const open = group && !closed.has(key);
        if (part === "foot") {
          return (
            <div key={key} className="jd-grid rp-grid jd-row rp-foot-row" style={style}>
              <div className="td first" style={{ paddingLeft: `calc(var(--edge) + ${depth * 20}px)` }}><span className="rp-fold-gap" /><span className="bold">{r.label}</span></div>
              {code()}
              {r.values.map((v, j) => cell(v, j, true))}
            </div>
          );
        }
        const fold = group ? { role: "button", tabIndex: 0, "aria-expanded": open, onClick: () => toggle(key), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(key); } } } : {};
        return (
          <div key={key} className={`jd-grid rp-grid ${group ? `rp-band jd-group${open ? " open" : ""}` : "jd-row"}${r.kind === "subtotal" ? " rp-sub" : ""}`} style={style} {...fold}>
            <div className="td first" style={{ paddingLeft: `calc(var(--edge) + ${depth * 20}px)` }}>
              {group ? <span className="jd-caret rp-fold">{Icon.caretTri}</span> : hasGroups ? <span className="rp-fold-gap" /> : null}
              {CHANNELS.includes(r.label) && PLogo[r.label] && <span className="proc-logo rp-plogo">{PLogo[r.label]}</span>}
              <span className={group || r.kind ? "bold" : ""}>{r.label}</span>
            </div>
            {code(group ? undefined : r)}
            {open ? r.values.map((_, j) => dash(j)) : r.values.map((v, j) => cell(v, j, !!r.kind))}
          </div>
        );
      })}
      {total && (
        <div className="jd-grid rp-grid jd-total" style={style}>
          <div className="td first bold">{hasGroups && <span className="rp-fold-gap" />}{total.label}</div>
          {code()}
          {total.values.map((v, i) => cell(v, i, true))}
        </div>
      )}
    </>
  );
}

/* ---------- CSV export (real) ---------- */

function downloadCsv(r: Report, m: number, tables: TableBlock[]) {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines: string[] = [q(`${titleOf(r)} · ${r.periodLabel(m)}`), ""];
  tables.forEach((b) => {
    const codes = flatten(b.rows).some(({ r: x }) => x.hint);
    lines.push(q(b.title), [b.rowHeader ?? "Account", ...(codes ? ["Account no."] : []), ...b.columns].map(q).join(","));
    flatten(b.rows).forEach(({ r: x, depth }) => lines.push([q(`${"  ".repeat(depth)}${x.label}`), ...(codes ? [q(x.hint ?? "")] : []), ...x.values.map((v, i) => (v == null ? "" : b.fmt[i] === "pct" || b.fmt[i] === "delta" ? (v * 100).toFixed(2) + "%" : String(Math.round(v * 100) / 100)))].join(",")));
    lines.push("");
  });
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${titleOf(r).replace(/[^\w]+/g, "-").toLowerCase()}-${MONTHS[m].replace(" ", "-").toLowerCase()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Ronin panel ----------
   Modelled on Linear's agent thread: a centred timestamp, your messages as grey bubbles on the right,
   Ronin's replies as plain text with no avatar, its work folded into "Worked for N seconds", and a row of
   quiet actions under each reply. Always open on a report. */

type Msg = { who: "you" | "ronin"; text: React.ReactNode; undo?: boolean; points?: string[]; steps?: { text: string; done: boolean }[]; secs?: number };
const summaryOf = (r: Report, m: number) => (blocksOf(r, m).find((b) => b.type === "summary") as { points: string[] } | undefined)?.points;

const SUGGEST: Record<string, string[]> = {
  pnl: ["Add % of revenue", "Make a board deck"],
  "balance-sheet": ["Add % of total assets", "Make a deck"],
  "cash-flow": ["Make a deck"],
  "sales-channel": ["Only Amazon", "Make a deck"],
  "payout-aging": ["Only Amazon", "Make a deck"],
  "fees-refunds": ["Only PayPal", "Make a deck"],
  "month-pack": ["Add % of net revenue", "Make a deck"],
};

/** An inline reference, as Linear writes a project or issue into a reply. */
const RefChip = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => <span className="rn-ref"><span className="rn-ref-ico">{icon}</span>{children}</span>;

function Worked({ steps, secs, live }: { steps: { text: string; done: boolean }[]; secs?: number; live: boolean }) {
  const [open, setOpen] = useState(live);
  useEffect(() => { if (!live) setOpen(false); }, [live]);
  return (
    <div className="rn-worked">
      <button className={`rn-worked-h${open ? " open" : ""}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {live ? <><span className="rp-spin" />Working</> : <>Worked for {secs ?? steps.length} seconds</>}
        <span className="rn-worked-caret">{Icon.caretRight}</span>
      </button>
      {open && (
        <ol className="rn-steps">
          {steps.map((s, j) => {
            const cur = live && !s.done && (j === 0 || steps[j - 1].done);
            return <li key={s.text} className={s.done ? "done" : cur ? "cur" : ""}><span className="rn-step-ico" aria-hidden="true">{s.done ? Icon.check : cur ? <span className="rp-spin" /> : <span className="rp-dot" />}</span>{s.text}</li>;
          })}
        </ol>
      )}
    </div>
  );
}

function RoninPanel({ r, m, onDeck, onClose }: { r: Report; m: number; onDeck: () => void; onClose: () => void }) {
  const isNew = building.has(r.id);
  const report = <RefChip icon={r.kind === "custom" ? Icon.sparkle : Icon.fileChart}>{titleOf(r)}</RefChip>;
  const [msgs, setMsgs] = useState<Msg[]>(() =>
    isNew
      ? [{ who: "you", text: r.prompt ?? r.title }, { who: "ronin", text: "", steps: (r.steps ?? []).map((s) => ({ text: s, done: false })) }]
      : r.kind === "custom"
        ? [{ who: "you", text: r.prompt ?? r.title }, { who: "ronin", text: <>I built {report} from {r.sources.join(" and ")}. {r.tie ? `${r.tie}.` : ""} In {MONTHS[m]}:</>, points: summaryOf(r, m), steps: (r.steps ?? []).map((s) => ({ text: s, done: true })), secs: 3 }]
        : [{ who: "ronin", text: <>This is {report} for {MONTHS[m]}, from {r.sources.join(" and ")}. {r.tie ? `${r.tie}.` : ""} What stands out:</>, points: summaryOf(r, m) }],
  );
  const [text, setText] = useState("");
  const [rated, setRated] = useState<Record<number, "up" | "down">>({});
  const [copied, setCopied] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  // Walk through the build steps, then show the report.
  useEffect(() => {
    if (!isNew) return;
    const total = r.steps?.length ?? 0;
    let i = 0;
    const id = setInterval(() => {
      i++;
      setMsgs((ms) => ms.map((x) => (x.steps ? { ...x, steps: x.steps.map((s, j) => ({ ...s, done: j < i })) } : x)));
      if (i >= total) {
        clearInterval(id);
        building.delete(r.id);
        putReport({ ...getReport(r.id)! });
        setMsgs((ms) => ms.map((x) => (x.steps ? { ...x, secs: Math.max(2, Math.round(total * 0.65)), text: <>Here’s {report}. {r.tie ? `${r.tie}.` : ""} It’s saved to your reports and rebuilt each month. In {MONTHS[m]}:</>, points: summaryOf(r, m) } : x)));
      }
    }, 650);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the period changes, Ronin says so with that month's summary.
  const lastM = useRef(m);
  useEffect(() => {
    if (m === lastM.current) return;
    lastM.current = m;
    setMsgs((ms) => [...ms, { who: "ronin", text: `Switched to ${MONTHS[m]}. What stands out:`, points: summaryOf(getReport(r.id)!, m) }]);
  }, [m, r.id]);

  function send(said: string) {
    const s = said.trim();
    if (!s || building.has(r.id)) return;
    setText("");
    if (/deck|slide|ppt|powerpoint|presentation/i.test(s)) {
      setMsgs((x) => [...x, { who: "you", text: s }, { who: "ronin", text: `Opening the deck builder for ${MONTHS[m]}. Pick a style and the slides to keep.` }]);
      onDeck();
      return;
    }
    const cur = getReport(r.id)!;
    const out = refine(cur, m, s);
    if ("op" in out) {
      putReport({ ...cur, ops: [...cur.ops, out.op], updated: "Just now" });
      setMsgs((x) => [...x.map((y) => ({ ...y, undo: false })), { who: "you", text: s }, { who: "ronin", text: out.did, undo: true }]);
    } else {
      setMsgs((x) => [...x, { who: "you", text: s }, { who: "ronin", text: out.reply }]);
    }
  }
  function undo() {
    const cur = getReport(r.id)!;
    if (!cur.ops.length) return;
    putReport({ ...cur, ops: cur.ops.slice(0, -1) });
    setMsgs((x) => [...x.map((y) => ({ ...y, undo: false })), { who: "ronin", text: "Undid the last change." }]);
  }
  function copy(i: number, el: HTMLElement | null) {
    if (!el) return;
    navigator.clipboard?.writeText(el.innerText).catch(() => {});
    setCopied(i);
    setTimeout(() => setCopied((c) => (c === i ? null : c)), 1200);
  }

  const busy = building.has(r.id);
  const chips = r.kind === "custom" ? ["Only Amazon", "Add % of the first row", "Make a deck"] : SUGGEST[r.id] ?? ["Make a deck"];
  return (
    <aside className="rn-panel" aria-label="Ronin">
      <div className="rn-head">
        <span className="rn-head-ico">{Icon.blade}</span>
        <b>Ronin</b>
        <button className="icon-btn" aria-label="More actions" data-tip="More actions" data-kbd="">{Icon.more}</button>
        <button className="icon-btn rn-close" onClick={onClose} aria-label="Hide Ronin" data-tip="Hide Ronin" data-kbd="">{Icon.x}</button>
      </div>
      <div className="rn-thread" aria-live="polite">
        <div className="rn-time">Today at 08:02</div>
        {msgs.map((x, i) => (x.who === "you" ? (
          <div key={i} className="rn-you"><div className="rn-bubble">{x.text}</div></div>
        ) : (
          <div key={i} className="rn-ronin">
            {x.steps && <Worked steps={x.steps} secs={x.secs} live={busy && i === msgs.length - 1} />}
            {(!x.steps || !busy || i !== msgs.length - 1) && (
              <div className="rn-body" id={`rn-${r.id}-${i}`}>
                {x.text && <p>{x.text}</p>}
                {x.points && <ul>{x.points.map((p) => <li key={p}>{p}</li>)}</ul>}
              </div>
            )}
            {(!busy || i !== msgs.length - 1) && (
              <div className="rn-acts">
                <button className={`rn-act${rated[i] === "up" ? " on" : ""}`} onClick={() => setRated((s) => ({ ...s, [i]: "up" }))} aria-label="Good response" aria-pressed={rated[i] === "up"}>{Icon.thumbUp}</button>
                <button className={`rn-act${rated[i] === "down" ? " on" : ""}`} onClick={() => setRated((s) => ({ ...s, [i]: "down" }))} aria-label="Bad response" aria-pressed={rated[i] === "down"}>{Icon.thumbDown}</button>
                <button className="rn-act" onClick={() => copy(i, document.getElementById(`rn-${r.id}-${i}`))} aria-label="Copy">{copied === i ? Icon.check : Icon.copy}</button>
                {x.undo && <button className="rn-act text" onClick={undo}>{Icon.undo}Undo</button>}
              </div>
            )}
          </div>
        )))}
        <div ref={end} />
      </div>
      <div className="rn-foot">
        {!busy && <div className="rn-sugg">{chips.map((c) => <button key={c} className="rn-sugg-i" onClick={() => send(c)}>{c}</button>)}</div>}
        <form className="rn-composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <textarea rows={1} value={text} disabled={busy} placeholder={busy ? "Ronin is working…" : "Ask Ronin about this report"} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }} aria-label="Message Ronin" />
          <div className="rn-composer-f">
            <span className="rn-pill" title="What Ronin is looking at">{r.kind === "custom" ? Icon.sparkle : Icon.fileChart}{titleOf(r)} · {MONTHS[m]}</span>
            <span className="rn-composer-r">
              <button type="button" className="rn-tool" aria-label="Attach" data-tip="Attach a file" data-kbd="">{Icon.plus}</button>
              <button type="button" className="rn-tool" aria-label="Dictate" data-tip="Dictate" data-kbd="">{Icon.mic}</button>
              <button type="submit" className="rn-send" disabled={busy || !text.trim()} aria-label="Send">{Icon.send}</button>
            </span>
          </div>
        </form>
      </div>
    </aside>
  );
}

/* ---------- Report viewer ----------
   Reports are for people who want the raw numbers: only tables, drawn with the Order to cash parts.
   View tabs switch between the report's tables; the Filter picks the period (and a channel, where it applies). */

const DEFAULT_FILTERS: Filter[] = [{ field: "period", op: "is", values: [String(LATEST)] }];

export function ReportView({ id, active, onOpen, ...common }: { id: string; active: boolean; onOpen: Open } & Common) {
  const { reports } = useStore();
  const r = reports.find((x) => x.id === id);
  const [deckFor, setDeckFor] = useState(false);
  const [starred, setStarred] = useState(false);
  // Ronin starts hidden; Ask Ronin opens it. A report Ronin is building opens with it, so you can watch it work.
  const [panel, setPanel] = useState(() => building.has(id));
  const [tab, setTab] = useState(0);
  const [filters, setFilters] = useState<Filter[]>(DEFAULT_FILTERS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setClosed((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  // "F" opens the filter menu, as on the Order to cash tables.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      if (e.key === "f" || e.key === "F") { e.preventDefault(); setMenuOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const m = Number(filters.find((f) => f.field === "period")?.values[0] ?? LATEST);
  const chanF = filters.find((f) => f.field === "channel");
  const raw = useMemo(() => (r ? tablesOf(r, m) : []), [r, m]);
  const tables = raw.map((t) => filterChannels(t, chanF));
  const t = tables[Math.min(tab, tables.length - 1)];
  const hasChannels = raw.some(splitByChannel);
  const kit = useMemo<Kit>(() => ({
    fields: hasChannels ? [PERIOD, CHANNEL] : [PERIOD],
    count: (f, v) => (f.key === "period" ? (r ? tablesOf(r, Number(v)).reduce((s, x) => s + flatten(x.rows).length, 0) : 0) : 1),
  }), [hasChannels, r]);

  if (!r) return <main className="main"><Topbar {...common} crumbs={[{ icon: Icon.reports, label: "Reports", cls: "rep", onClick: () => onOpen("rep-overview") }]} /><div className="placeholder"><div className="placeholder-title">This report no longer exists.</div></div></main>;
  const isBuilding = building.has(id);

  function setValues(field: string, values: string[], mode: "toggle" | "only") {
    setSaved(false);
    setFilters((fs) => {
      const cur = fs.find((f) => f.field === field);
      if (field === "period") return fs.map((f) => (f.field === "period" ? { ...f, op: "is", values: [values[0]] } : f));
      if (!cur) return [...fs, { field, op: "is", values }];
      let next = values;
      if (mode === "toggle") next = cur.values.includes(values[0]) ? cur.values.filter((x) => x !== values[0]) : [...cur.values, values[0]];
      if (!next.length) return fs.filter((f) => f.field !== field);
      return fs.map((f) => (f.field === field ? { ...f, values: next } : f));
    });
  }
  // The period is always set: removing it goes back to the latest month.
  const remove = (field: string) => { setSaved(false); setFilters((fs) => (field === "period" ? fs.map((f) => (f.field === "period" ? { ...f, values: [String(LATEST)] } : f)) : fs.filter((f) => f.field !== field))); };
  const shown = filters.filter((f) => f.field !== "channel" || hasChannels);

  return (
    <main className="main jd-main">
      <Topbar {...common} starred={starred} onStar={() => setStarred((v) => !v)}
        crumbs={[{ icon: Icon.reports, label: "Reports", cls: "rep", onClick: () => onOpen("rep-overview") }, { icon: r.kind === "custom" ? Icon.sparkle : Icon.fileChart, label: titleOf(r) }]}>
        <button className="btn lg" onClick={() => downloadCsv(r, m, tables)} disabled={isBuilding}>{Icon.download}Export CSV</button>
        <button className="btn lg" onClick={() => setDeckFor(true)} disabled={isBuilding}>{Icon.deck}Create deck</button>
        <button className={`btn lg${panel ? "" : " primary"}`} onClick={() => setPanel((v) => !v)} aria-pressed={panel}>{Icon.blade}{panel ? "Hide Ronin" : "Ask Ronin"}</button>
      </Topbar>
      <div className="rp-page">
        <div className="content jd rp-sheet">
          <div className="sheet">
            <div className="sheet-head">
              <div className="toolbar">
                <div className="vtabs" role="tablist">
                  {(isBuilding ? [{ title: "Building…" }] : tables).map((x, i) => (
                    <button key={x.title} role="tab" aria-selected={i === tab} className={`vtab${i === tab ? " on" : ""}`} onClick={() => setTab(i)}>{x.title}</button>
                  ))}
                </div>
                <div className="filters rp-tools">
                  {r.tie && !isBuilding && <span className="rp-tie">{Icon.check}{r.tie}</span>}
                  {t && groupKeys(t.rows).length > 0 && (() => {
                    const keys = groupKeys(t.rows), allClosed = keys.every((k) => closed.has(k));
                    return <button className="btn" onClick={() => setClosed(allClosed ? new Set() : new Set(keys))}>{allClosed ? "Expand all" : "Collapse all"}</button>;
                  })()}
                  <AddFilterMenu open={menuOpen} setOpen={setMenuOpen} scope={[]} kit={kit} filters={filters} setValues={setValues}
                    anchor={
                      <button className="round-btn on" onClick={() => setMenuOpen(!menuOpen)} aria-label="Filter" aria-expanded={menuOpen} data-tip="Filter" data-kbd="F">
                        {Icon.filterLines}<span className="round-badge">{shown.length}</span>
                      </button>
                    } />
                </div>
              </div>
              <div className="fbar-wrap"><div className="fbar">
                <div className="fchips">
                  {shown.map((f) => (
                    <FilterChip key={f.field} f={f} scope={[]} kit={kit}
                      onOp={(op) => { if (f.field === "period") return; setSaved(false); setFilters((fs) => fs.map((x) => (x.field === f.field ? { ...x, op } : x))); }}
                      onValues={(v, mode) => setValues(f.field, v, mode)}
                      onRemove={() => remove(f.field)} />
                  ))}
                  {hasChannels && !chanF && (
                    <AddFilterMenu open={addOpen} setOpen={setAddOpen} align="left" scope={[]} kit={kit} filters={filters} setValues={setValues}
                      anchor={<button className="fplus" onClick={() => setAddOpen(!addOpen)} aria-label="Add filter">{Icon.plus}</button>} />
                  )}
                  <span className="rp-basis">{r.periodLabel(m)} · {r.basis}</span>
                </div>
                <div className="fbar-actions">
                  <button className="fclear" onClick={() => { setFilters(DEFAULT_FILTERS); setSaved(false); }}>Clear</button>
                  <button className="fsave" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save"}</button>
                </div>
              </div></div>
            </div>
            {isBuilding ? (
              <div className="rp-skel" aria-label="Ronin is building this report">{Array.from({ length: 8 }, (_, i) => <div key={i} className="rp-skel-b" style={{ height: 36 }} />)}</div>
            ) : t ? (
              <SheetTable key={`${r.id}-${tab}`} t={t} closed={closed} toggle={toggle} />
            ) : (
              <div className="empty">This report has no tables.</div>
            )}
            {!isBuilding && <div className="rp-foot">Sources: {r.sources.join(" · ")} · Updated {r.updated}</div>}
          </div>
        </div>
        {/* Kept mounted while hidden, so the conversation is still there when it comes back. */}
        <div className="rn-wrap" hidden={!panel}><RoninPanel key={r.id} r={r} m={m} onDeck={() => setDeckFor(true)} onClose={() => setPanel(false)} /></div>
      </div>
      {deckFor && <CreateDeck r={r} m={m} onClose={() => setDeckFor(false)} onCreated={(d) => { setDeckFor(false); onOpen(`deck:${d}`); }} />}
    </main>
  );
}

/* ---------- Create a deck from a report ---------- */

function CreateDeck({ r, m, onClose, onCreated }: { r: Report; m: number; onClose: () => void; onCreated: (deckId: string) => void }) {
  const [style, setStyle] = useState<DeckStyle>("board");
  const slides = useMemo(() => slidesFor(r, m, style), [r, m, style]);
  const [keep, setKeep] = useState<boolean[]>(() => slides.map(() => true));
  const [title, setTitle] = useState(`${titleOf(r)} · ${r.periodLabel(m)}`);
  useEffect(() => setKeep(slides.map(() => true)), [slides]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const chosen = slides.filter((_, i) => keep[i]);
  function create() {
    const id = newId("d");
    putDeck({ id, title: title.trim() || titleOf(r), template: DECK_STYLES.find((s) => s.key === style)!.name, reports: [r.id], slides: chosen, updated: "Just now", owner: "Romeet Chatterjee", kind: "yours" });
    onCreated(id);
  }
  return (
    <div className="rp-modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rp-modal" role="dialog" aria-modal="true" aria-labelledby="cd-title">
        <div className="rp-modal-h"><h2 id="cd-title">Create a deck from {titleOf(r)} · {MONTHS[m]}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">{Icon.x}</button></div>
        <div className="rp-modal-b">
          <label className="rp-field"><span>Deck name</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <fieldset className="rp-styles">
            <legend>Style</legend>
            {DECK_STYLES.map((s) => (
              <label key={s.key} className={`rp-style${style === s.key ? " on" : ""}`}>
                <input type="radio" name="deck-style" checked={style === s.key} onChange={() => setStyle(s.key)} />
                <b>{s.name}</b><span>{s.desc}</span>
              </label>
            ))}
          </fieldset>
          <div className="rp-pick-h">Slides <span className="muted">{chosen.length} of {slides.length}</span></div>
          <div className="rp-pick">
            {slides.map((s, i) => (
              <label key={i} className={`rp-pick-i${keep[i] ? " on" : ""}`}>
                <input type="checkbox" checked={!!keep[i]} onChange={() => setKeep((k) => k.map((x, j) => (j === i ? !x : x)))} />
                <SlideThumb s={s} n={i + 1} />
                <span className="rp-pick-t">{s.title}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="rp-modal-f">
          <span className="muted">Slides keep {MONTHS[m]}&apos;s numbers as they are now.</span>
          <button className="btn lg" onClick={onClose}>Cancel</button>
          <button className="btn lg primary" onClick={create} disabled={!chosen.length}>{Icon.deck}Create deck</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Slides ---------- */

const SW = 1280, SH = 720;

function SlideTable({ t }: { t: TableBlock }) {
  const rows = flatten(t.rows).slice(0, 12);
  return (
    <table className="rp-table">
      <thead><tr><th>{t.rowHeader ?? "Account"}</th>{t.columns.map((c) => <th key={c} className="r">{c}</th>)}</tr></thead>
      <tbody>{rows.map(({ r, depth }, i) => <tr key={i} className={r.kind ?? ""}><td style={{ paddingLeft: 12 + depth * 20 }}>{r.label}</td>{r.values.map((v, j) => <td key={j} className="r num">{fmtVal(v, t.fmt[j])}</td>)}</tr>)}</tbody>
    </table>
  );
}

function SlideBody({ s }: { s: Slide }) {
  if (s.kind === "title") {
    return (
      <div className="sl sl-title">
        <div className="sl-brand">{Icon.blade}<span>Coastline Goods</span></div>
        <h1>{s.title}</h1>
        <p>{s.subtitle}</p>
        <div className="sl-by">Prepared with Blade</div>
      </div>
    );
  }
  if (s.kind === "overview") {
    return (
      <div className="sl">
        <h2>{s.title}</h2>
        {s.kpis && <div className="sl-kpis" style={{ ["--n" as string]: s.kpis.items.length }}>{s.kpis.items.map((k) => <KpiTile key={k.label} k={k} />)}</div>}
        {s.summary && <ul className="sl-points small">{s.summary.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      </div>
    );
  }
  const b = s.block;
  return (
    <div className="sl">
      <h2>{s.title}</h2>
      {b.type === "summary" && <ul className="sl-points">{b.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {b.type === "kpis" && <div className="sl-kpis" style={{ ["--n" as string]: b.items.length }}>{b.items.map((k) => <KpiTile key={k.label} k={k} />)}</div>}
      {b.type === "chart" && <div className="sl-chart"><ReportChart c={b as ChartBlock} height={440} compact /></div>}
      {b.type === "table" && <div className="sl-table"><SlideTable t={b} /></div>}
      <div className="sl-foot"><span>Coastline Goods</span><span>{s.period}</span></div>
    </div>
  );
}

/** A slide drawn at 1280×720 and scaled to whatever width its box has. */
function SlideFrame({ s, className }: { s: Slide; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(Math.min(e.contentRect.width / SW, e.contentRect.height ? e.contentRect.height / SH : Infinity)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={`sl-frame ${className ?? ""}`} ref={box}>
      <div className="sl-canvas" style={{ width: SW, height: SH, transform: `scale(${k})` }}><SlideBody s={s} /></div>
    </div>
  );
}
function SlideThumb({ s, n }: { s: Slide; n: number }) {
  return <span className="sl-thumb"><SlideFrame s={s} /><span className="sl-n">{n}</span></span>;
}

/* ---------- Deck viewer ---------- */

export function DeckView({ id, onOpen, ...common }: { id: string; onOpen: Open } & Common) {
  const { decks } = useStore();
  const d = decks.find((x) => x.id === id);
  const [cur, setCur] = useState(0);
  const [present, setPresent] = useState(false);
  const [note, setNote] = useState(false);
  useEffect(() => {
    if (!present) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresent(false);
      if (e.key === "ArrowRight" || e.key === " ") setCur((c) => Math.min(c + 1, (d?.slides.length ?? 1) - 1));
      if (e.key === "ArrowLeft") setCur((c) => Math.max(c - 1, 0));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [present, d]);
  if (!d) return <main className="main"><Topbar {...common} crumbs={[{ icon: Icon.deck, label: "Decks", cls: "rep", onClick: () => onOpen("rep-decks") }]} /><div className="placeholder"><div className="placeholder-title">This deck no longer exists.</div></div></main>;
  const s = d.slides[Math.min(cur, d.slides.length - 1)];
  function remove(i: number) {
    if (d!.slides.length <= 1) return;
    putDeck({ ...d!, slides: d!.slides.filter((_, j) => j !== i), updated: "Just now" });
    setCur((c) => Math.max(0, Math.min(c, d!.slides.length - 2)));
  }
  return (
    <main className="main">
      <Topbar {...common} crumbs={[{ icon: Icon.deck, label: "Decks", cls: "rep", onClick: () => onOpen("rep-decks") }, { icon: Icon.deck, label: d.title }]}>
        <button className="btn lg" onClick={() => setNote(true)}>{Icon.download}Download .pptx</button>
        <button className="btn lg primary" onClick={() => setPresent(true)}>{Icon.play}Present</button>
      </Topbar>
      <div className="dk">
        <ol className="dk-rail" aria-label="Slides">
          {d.slides.map((x, i) => (
            <li key={i}>
              <button className={`dk-th${i === cur ? " on" : ""}`} onClick={() => setCur(i)} aria-current={i === cur} aria-label={`Slide ${i + 1}: ${x.title}`}><SlideThumb s={x} n={i + 1} /></button>
            </li>
          ))}
        </ol>
        <div className="dk-stage">
          <div className="dk-bar">
            <span className="dk-bar-l">
              <span className="muted">Slide {cur + 1} of {d.slides.length} · {d.template} · From</span>
              {d.reports.map((rid) => { const rr = getReport(rid); return rr ? <button key={rid} className="rp-link" onClick={() => onOpen(reportRoute(rid))}>{titleOf(rr)}</button> : null; })}
            </span>
            <span className="dk-bar-r">
              <button className="icon-btn" onClick={() => setCur((c) => Math.max(0, c - 1))} disabled={cur === 0} aria-label="Previous slide">{Icon.arrowL}</button>
              <button className="icon-btn" onClick={() => setCur((c) => Math.min(d.slides.length - 1, c + 1))} disabled={cur >= d.slides.length - 1} aria-label="Next slide">{Icon.arrowR}</button>
              {d.kind === "yours" && <button className="btn" onClick={() => remove(cur)} disabled={d.slides.length <= 1}>{Icon.x}Remove slide</button>}
            </span>
          </div>
          <SlideFrame s={s} className="dk-main" />
        </div>
      </div>
      {present && (
        <div className="dk-present" onClick={() => setCur((c) => Math.min(c + 1, d.slides.length - 1))} role="dialog" aria-label={`Presenting ${d.title}`}>
          <SlideFrame s={s} className="dk-present-f" />
          <div className="dk-present-hint">{cur + 1} / {d.slides.length} · ← → to move · Esc to exit</div>
        </div>
      )}
      {note && (
        <div className="rp-modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setNote(false); }}>
          <div className="rp-modal small" role="alertdialog" aria-modal="true" aria-labelledby="pp-t">
            <div className="rp-modal-h"><h2 id="pp-t">PowerPoint export isn&apos;t in the prototype yet</h2></div>
            <div className="rp-modal-b"><p>In the product, this downloads the deck as an editable .pptx with real charts and tables, in your brand template. For now you can present it from here.</p></div>
            <div className="rp-modal-f"><button className="btn lg primary" onClick={() => setNote(false)} autoFocus>OK</button></div>
          </div>
        </div>
      )}
    </main>
  );
}

/* ---------- Reports home ---------- */

const EXAMPLES = ["Amazon fees as a share of sales, by month", "Refund rate by channel", "What each channel keeps after fees", "Only PayPal sales by month"];
const GROUP_ICON: Record<string, React.ReactNode> = { "Financial statements": Icon.statement, Sales: Icon.chart, Packs: Icon.post, Custom: Icon.sparkle };

/* ---------- AI dashboard · Ask Ronin ----------
   The Ronin composer (after Linear's Workbench start page) lives here, not in Reports. Asking for a report
   builds it with Ronin and opens it in Reports, where it's saved with the rest. */

export function AskRonin({ onOpen, ...common }: { onOpen: Open } & Common) {
  const [ask, setAsk] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  function build(p = ask) {
    const prompt = p.trim();
    if (!prompt) { input.current?.focus(); return; }
    const id = newId("c");
    building.add(id);
    putReport(buildCustom(prompt, id));
    setAsk("");
    onOpen(`report:${id}`);
  }
  return (
    <main className="main">
      <Topbar {...common} crumbs={[{ icon: Icon.sparkle, label: "AI dashboard", cls: "rep" }, { icon: Icon.blade, label: "Ask Ronin" }]} />
      <div className="rp-scroll">
        <div className="rp-home ai-home">
          {/* Linear Workbench start: faint mark, a mode tab, the composer with its pills, suggestions under it. */}
          <section className="wb" aria-label="Ask Ronin for a report">
            <div className="wb-mark" aria-hidden="true">{Icon.blade}</div>
            <div className="wb-modes" role="tablist" aria-label="Mode">
              <button role="tab" aria-selected="true" className="wb-mode on">{Icon.fileChart}Report</button>
              <button className="icon-btn" aria-label="More" data-tip="More" data-kbd="">{Icon.more}</button>
            </div>
            <form className="wb-box" onSubmit={(e) => { e.preventDefault(); build(); }}>
              <textarea ref={input} rows={2} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ask Ronin for a report, e.g. Amazon fees as a share of sales, by month"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); build(); } }} aria-label="Describe a report" />
              <div className="wb-box-f">
                <span className="wb-pills">
                  <span className="rn-pill" title="Where Ronin reads from">{Icon.bank}NetSuite · 4 channels</span>
                  <span className="rn-pill" title="How often the report is rebuilt">{Icon.today}Monthly</span>
                </span>
                <span className="rn-composer-r">
                  <button type="button" className="rn-tool" aria-label="Attach" data-tip="Attach a file" data-kbd="">{Icon.plus}</button>
                  <button type="button" className="rn-tool" aria-label="Dictate" data-tip="Dictate" data-kbd="">{Icon.mic}</button>
                  <button type="submit" className="rn-send" disabled={!ask.trim()} aria-label="Build report">{Icon.send}</button>
                </span>
              </div>
            </form>
            <div className="wb-sugg">
              <div className="wb-sugg-h">Suggestions</div>
              {EXAMPLES.map((x) => <button type="button" key={x} className="wb-sugg-i" onClick={() => build(x)}><span className="wb-sugg-ico">{Icon.sparkle}</span>{x}</button>)}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export function ReportsHome({ onOpen, ...common }: { onOpen: Open } & Common) {
  const { reports, decks } = useStore();
  const templates = reports.filter((r) => r.kind === "template");
  const recent = [...reports].sort((a, b) => rank(b) - rank(a)).slice(0, 8);
  return (
    <main className="main">
      <Topbar {...common} crumbs={[{ icon: Icon.reports, label: "Reports", cls: "rep" }, { icon: Icon.today, label: "Overview" }]}>
        <button className="btn lg" onClick={() => onOpen("rep-decks")}>{Icon.deck}Decks</button>
      </Topbar>
      <div className="rp-scroll">
        <div className="rp-home">
          <RecentTimeline recent={recent} onOpen={onOpen} />

          <Templates templates={templates} onOpen={onOpen} />

          <OverviewDecks decks={decks.slice(0, 4)} onOpen={onOpen} />
        </div>
      </div>
    </main>
  );
}
const GROUP_TINT: Record<string, string> = { "Financial statements": "#4CB782", Sales: "#5E6AD2", Packs: "#F2994A" };
const TPL_GROUPS = ["Financial statements", "Sales", "Packs"] as const;

/* ---------- Templates: compact Linear cards (option D1) ----------
   Four across: the group with its tinted icon, the name, a two-line description, then ties out, views and owner. */

function Templates({ templates, onOpen }: { templates: Report[]; onOpen: Open }) {
  return (
    <section className="rp-sec" aria-labelledby="rp-t-h">
      <div className="rp-sec-h"><h2 id="rp-t-h">Templates</h2><span className="muted">Rebuilt by Ronin every month · latest {MONTHS[LATEST]}</span></div>
      <div className="cg">
        {templates.map((t) => (
          <button key={t.id} className="cg-card" onClick={(e) => onOpen(reportRoute(t.id), e.metaKey || e.ctrlKey)} data-route={reportRoute(t.id)} data-route-label={t.title}>
            <span className="cg-top"><span className="tl-ico" style={{ color: GROUP_TINT[t.group] }}>{GROUP_ICON[t.group]}</span><span className="cg-group">{t.group}</span></span>
            <b>{t.title}</b>
            <span className="cg-desc">{t.description}</span>
            <span className="cg-meta">
              {t.tie && <span className="tl-tie">{Icon.check}Ties out</span>}
              <span>{tablesOf(t, LATEST).length} views</span>
              <span className="cg-owner">
                <span className={`tl-av${t.owner === "Ronin" ? " ronin" : ""}`} aria-hidden="true">{t.owner === "Ronin" ? Icon.blade : t.owner.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
                {t.owner === "Ronin" ? "Ronin" : t.owner.split(" ")[0]}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- Recent reports: a timeline ----------
   One dot per report on a vertical line that fades out at the top and bottom; Today / This week / Earlier
   sit on the line as small markers. Each entry: who did what, a quiet line of detail, the time on the right. */

/** Which time band a report's last update falls in (today is Dec 15). */
const bucket = (r: Report) => (/^(Just|Today)/.test(r.updated) ? "Today" : Number(r.updated.match(/Dec (\d+)/)?.[1] ?? 0) >= 9 ? "This week" : "Earlier");

function RecentTimeline({ recent, onOpen }: { recent: Report[]; onOpen: Open }) {
  // The box keeps its height as reports pile up; the bottom blurs out until you scroll to the end.
  const [atEnd, setAtEnd] = useState(false);
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => { const el = e.currentTarget; setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4); };
  const newest = recent[0];
  const what = (r: Report) =>
    r.kind === "custom" ? (r.updated.startsWith("Just") ? "Ronin built it just now" : "Ronin built it from your request")
    : r.owner === "Ronin" ? `Ronin rebuilt it for ${LONG_LATEST}` : `${r.owner.split(" ")[0]} edited it`;
  const detail = (r: Report) => [r.kind === "custom" ? "Custom report" : r.group, `${tablesOf(r, LATEST).length} views`, r.tie ? "ties out" : null].filter(Boolean).join(" · ");
  return (
    <section className="rp-sec" aria-labelledby="rp-r-h">
      <div className="rp-sec-h"><h2 id="rp-r-h">Recent reports</h2></div>
      <div className="tlm-box">
      <div className="tlm-scroll" onScroll={onScroll}>
      <ol className="tlm">
        {(["Today", "This week", "Earlier"] as const).map((b) => {
          const rs = recent.filter((r) => bucket(r) === b);
          if (!rs.length) return null;
          return (
            <li key={b} className="tlm-group">
              <div className="tlm-mark"><span className="tlm-mark-dot" />{b}</div>
              <ol>
                {rs.map((r) => (
                  <li key={r.id}>
                    <button className={`tlm-item${r === newest ? " top" : ""}`} onClick={(e) => onOpen(reportRoute(r.id), e.metaKey || e.ctrlKey)} data-route={reportRoute(r.id)} data-route-label={titleOf(r)}>
                      <span className={`tlm-dot${r.owner === "Ronin" || r.kind === "custom" ? " ronin" : ""}`} aria-hidden="true">
                        {r.owner === "Ronin" ? Icon.blade : r.owner.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                      </span>
                      <span className="tlm-body">
                        <span className="tlm-title"><b>{titleOf(r)}</b><span>{what(r)}</span></span>
                        <span className="tlm-detail">{detail(r)}</span>
                      </span>
                      <span className="tlm-time">{r.updated}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </li>
          );
        })}
      </ol>
      </div>
      {/* Linear blur: stacked layers, each blurring more and masked lower, so the blur ramps up toward the edge. */}
      <div className={`tlm-blur${atEnd ? " off" : ""}`} aria-hidden="true"><i /><i /><i /><i /></div>
      </div>
    </section>
  );
}
const LONG_LATEST = "November";

/* ---------- Decks on the overview: stacked decks (option K3), two per row ----------
   The cover slide with the next two fanned behind it, so each reads as a deck; the name and detail underneath. */

function OverviewDecks({ decks, onOpen }: { decks: Deck[]; onOpen: Open }) {
  return (
    <section className="rp-sec" aria-labelledby="rp-d-h">
      <div className="rp-sec-h"><h2 id="rp-d-h">Decks</h2><button className="rp-link" onClick={() => onOpen("rep-decks")}>All decks {Icon.chevR}</button></div>
      <div className="dk3-grid">
        {decks.map((d) => (
          <button key={d.id} className="dk3" onClick={(e) => onOpen(`deck:${d.id}`, e.metaKey || e.ctrlKey)} data-route={`deck:${d.id}`} data-route-label={d.title}>
            <span className="dk3-stack">
              {d.slides.slice(1, 3).reverse().map((s, i) => <span key={i} className={`dk3-back b${i}`}><SlideFrame s={s} /></span>)}
              <span className="dk3-front"><SlideFrame s={d.slides[0]} /></span>
            </span>
            <span className="dk3-cap">
              <b>{d.title}</b>
              <span className="dk3-sub">{d.slides.length} slides · {d.kind === "premade" ? d.template : "Your deck"} · {d.updated}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

const rank = (r: Report) => (r.updated.startsWith("Just") ? 3 : r.updated.startsWith("Today") ? 2 : r.kind === "custom" ? 1 : 0);

/* ---------- Decks ---------- */

function DeckGrid({ decks, onOpen }: { decks: Deck[]; onOpen: Open }) {
  return (
    <div className="rp-dgrid">
      {decks.map((d) => {
        const src = getReport(d.reports[0]);
        return (
          <button key={d.id} className="rp-dcard" onClick={(e) => onOpen(`deck:${d.id}`, e.metaKey || e.ctrlKey)} data-route={`deck:${d.id}`} data-route-label={d.title}>
            <span className="rp-dcard-prev"><SlideFrame s={d.slides[0]} /></span>
            <b>{d.title}</b>
            <span className="muted">{d.slides.length} slides · {d.kind === "premade" ? d.template : `From ${src ? titleOf(src) : "a report"}`}</span>
          </button>
        );
      })}
    </div>
  );
}

export function DecksHome({ onOpen, ...common }: { onOpen: Open } & Common) {
  const { decks } = useStore();
  const yours = decks.filter((d) => d.kind === "yours");
  const premade = decks.filter((d) => d.kind === "premade");
  return (
    <main className="main">
      <Topbar {...common} crumbs={[{ icon: Icon.reports, label: "Reports", cls: "rep", onClick: () => onOpen("rep-overview") }, { icon: Icon.deck, label: "Decks" }]} />
      <div className="rp-scroll">
        <div className="rp-home">
          <section className="rp-sec first" aria-labelledby="dk-p-h">
            <div className="rp-sec-h"><h2 id="dk-p-h">Ready-made decks</h2><span className="muted">Rebuilt by Ronin from your reports at each month end</span></div>
            <DeckGrid decks={premade} onOpen={onOpen} />
          </section>
          <section className="rp-sec" aria-labelledby="dk-y-h">
            <div className="rp-sec-h"><h2 id="dk-y-h">Your decks</h2></div>
            {yours.length ? <DeckGrid decks={yours} onOpen={onOpen} /> : (
              <div className="rp-empty">
                <b>No decks yet</b>
                <span className="muted">Open any report and choose Create deck, or ask Ronin to “make a deck”.</span>
                <button className="btn lg" onClick={() => onOpen("pnl")}>{Icon.fileChart}Open Profit &amp; loss</button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
