"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Topbar, type Route } from "./chrome";
import { PLogo } from "./logos";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { ManualMatch } from "./ManualMatch";
import { BankBoard } from "./BankBoard";
import { MONTHS, dayLabel, matchLines, money, setPeriodClosed, sumOf, unmatchLine, unusedBooks, useBankRec, type BankLine, type Month, type Run } from "./bankRecData";
import { BankCalendar, dayTitle } from "./BankCalendar";
import { BankGrid, gridSources, inSpot, openSpots, type Spot } from "./BankGrid";
import { BankLinesPanel, LOOKS, type Look } from "./BankLinesPanel";
import { AtBar, BankMap } from "./BankMap";
import { AGES, BankAging, BankCash, BankFlow, BankProgress, BankScatter, BankTrend, flowLabel, inAge, inFlow } from "./BankCharts";
import { BankLargest, BankStatement, BankTable, BankTimeline, orderRows, type RowLayout, type Sort } from "./BankRows";
import { getViews, setViews, useViews, type Layout, type TabKey, type ViewConfig } from "./bankViews";
import { BankReconcile, recRows } from "./BankReconcile";
import { BankFocus } from "./BankFocus";
import { BankInbox } from "./BankInbox";
import { BankPairs, LOOSE_KEY } from "./BankPairs";
import { BankBalance } from "./BankBalance";
import { OPEN_GROUPS, SOURCES, ToastHost, TYPE_LABEL, bucketOf, bulkOf, confirmLines, groupRows, nextOf, oneStep, order, plural, say, status, subOf, type Group, type GroupBy, type GroupKey, type Row } from "./bankRecParts";

/* Bank reconciliation (Linear's issue list). The Display menu picks a layout (LAYOUTS below)
   and a grouping (source, next step, day, amount); a setup can be saved as a view. A row opens the line's own page; anything that takes one step can be done from the row,
   its group, or a selection. */

const TABS: { key: TabKey; label: string; groups: GroupKey[] }[] = [
  { key: "open", label: "To review", groups: OPEN_GROUPS },
  { key: "matched", label: "Matched", groups: ["fixed", "matched"] },
  { key: "all", label: "All", groups: [...OPEN_GROUPS, "fixed", "matched"] },
];

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const FIELDS: Field[] = [
  { key: "source", label: "Source", plural: "sources", unit: "line", icon: <svg {...fsvg}><path d="M2 5.5L7 2.5l5 3M3 6v5M7 6v5M11 6v5M2 11.5h10" /></svg>, options: SOURCES },
  { key: "type", label: "Type", plural: "types", unit: "line", icon: <svg {...fsvg}><path d="M2.5 4h9M2.5 7h9M2.5 10h5" /></svg>, options: (Object.keys(TYPE_LABEL) as BankLine["kind"][]).map((k) => ({ key: k, label: TYPE_LABEL[k] })) },
  { key: "way", label: "Direction", plural: "directions", unit: "line", icon: <svg {...fsvg}><path d="M4.5 11V3M2.5 5l2-2 2 2M9.5 3v8M7.5 9l2 2 2-2" /></svg>, options: [{ key: "in", label: "Money in" }, { key: "out", label: "Money out" }] },
  { key: "size", label: "Amount", plural: "ranges", unit: "line", icon: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><circle cx="7" cy="7" r="1.3" /></svg>, options: [{ key: "s", label: "Under $5,000" }, { key: "m", label: "$5,000 to $20,000" }, { key: "l", label: "Over $20,000" }] },
];
const test = (l: BankLine, f: string, v: string) => {
  const a = Math.abs(l.amount);
  return f === "source" ? bucketOf(l, "source") === v : f === "type" ? l.kind === v : f === "way" ? (l.amount > 0 ? v === "in" : v === "out") : v === "s" ? a < 5000 : v === "m" ? a >= 5000 && a <= 20000 : a > 20000;
};

/** Kept between visits, so coming back from a line lands where you left. */
const LAYOUTS: { key: Layout; label: string }[] = [
  { key: "reconcile", label: "Reconcile" },
  { key: "list", label: "List" }, { key: "inbox", label: "Inbox" }, { key: "pairs", label: "Side by side" },
  { key: "board", label: "Board" }, { key: "calendar", label: "Calendar" }, { key: "grid", label: "Grid" },
  { key: "map", label: "Map" }, { key: "balance", label: "Balance" }, { key: "focus", label: "Focus" },
  { key: "table", label: "Table" }, { key: "statement", label: "Statement" }, { key: "timeline", label: "Timeline" }, { key: "largest", label: "Largest" },
  { key: "cash", label: "Cash flow" }, { key: "trend", label: "Trend" }, { key: "aging", label: "Aging" },
  { key: "progress", label: "Progress" }, { key: "flow", label: "Flow" }, { key: "scatter", label: "Scatter" },
];
const SECTIONS: { label: string; keys: Layout[] }[] = [
  { label: "Match", keys: ["reconcile", "pairs", "inbox", "focus"] },
  { label: "Lines", keys: ["list", "table", "statement", "board"] },
  { label: "By date", keys: ["calendar", "timeline", "cash", "trend", "aging"] },
  { label: "Overview", keys: ["grid", "map", "balance", "progress", "flow", "scatter", "largest"] },
];
const GROUPED: Layout[] = ["list", "inbox", "pairs", "board", "map", "balance"]; // the others have their own order
const OPEN_ONLY: Layout[] = ["focus", "balance", "aging"]; // these are about the lines to review
const WHOLE: Layout[] = ["reconcile", "statement"]; // these need every line, so they open on the All tab
const ROWS: Layout[] = ["table", "statement", "timeline", "largest"];
const LAYOUT_ICON: Record<Layout, React.ReactNode> = { reconcile: Icon.reconcile, list: Icon.list, board: Icon.board, calendar: Icon.month, grid: Icon.grid, map: Icon.map, inbox: Icon.inbox, pairs: Icon.pairs, balance: Icon.balance, focus: Icon.focus, table: Icon.table, statement: Icon.statement, timeline: Icon.timeline, largest: Icon.largest, cash: Icon.cash, trend: Icon.trend, aging: Icon.aging, progress: Icon.progress, flow: Icon.flow, scatter: Icon.scatter };
const ABOUT: Partial<Record<Layout, string>> = {
  focus: "One line at a time, only those that need your decision or an account.",
  calendar: "The whole month on one screen. Pick a day to see its lines beside it.",
  reconcile: "The bank statement and the books side by side, tied together where they match.",
  table: "Every detail in columns. Click a column to sort.",
  statement: "The bank statement with its running balance.",
  timeline: "Bank date against NetSuite date, the widest gaps first.",
  largest: "Biggest amounts first, and how much they add up to.",
  cash: "Money in and out per day. Pick a day to see its lines.",
  trend: "Chase and NetSuite balances day by day, and the gap between them. Always counts every line.",
  aging: "How long the open lines have been waiting.",
  progress: "How much of each source is matched.",
  flow: "From each source to what its lines need next. Pick a flow to see its lines.",
  scatter: "Every line by day and size, to spot the odd ones out.",
  inbox: "Lines on the left, the open one on the right. Finish it and the next comes up.",
  pairs: "Chase on the left, NetSuite on the right, and the gap between them.",
  balance: "What sits between the NetSuite balance and the Chase balance.",
  map: "Every line as a block, sized by its amount.",
  grid: "Sources by day. Darker means more money still open. Pick a cell to see its lines.",
};
const GROUPINGS: { key: GroupBy; label: string }[] = [{ key: "source", label: "Source" }, { key: "step", label: "Next step" }, { key: "day", label: "Day" }, { key: "amount", label: "Amount" }];

/** Long groups show this many lines, then "Show all". Fewer in the step list, Inbox and Side by side, to stay on one screen.
    Two extra are shown rather than hidden behind a button. */
const CAP = 10, CAP_SHORT = 5;

const view: { month: Month; layout: Layout; tab: TabKey; cursor: string | null; top: number; back: Exclude<Layout, "focus">; by: GroupBy; tight: boolean; look: Look; day: number | null; spot: Spot | null; filters: Filter[]; q: string; saved: string | null; shut: string[]; opened: string[]; full: string[]; focusIds: string[]; focusAt: string | null; pair: string | null | undefined; step: string | null; parts: Partial<Record<Layout, string>>; sort: Sort; tabBefore: TabKey | null } =
  { month: MONTHS[0], layout: "calendar", tab: "open", cursor: null, top: 0, back: "list", by: "source", tight: false, look: "inbox", day: null, spot: null, filters: [], q: "", saved: null, shut: [], opened: [], full: [], focusIds: [], focusAt: null, pair: undefined, step: null, parts: {}, sort: { by: "day", desc: false }, tabBefore: null };

const Progress = ({ done, total }: { done: number; total: number }) => (
  <span className="br-prog" title={`${done} of ${total} matched`}><span className="bf-track"><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span><span>{done} of {total}</span></span>
);

/** Linear's display options: how the lines are laid out, and what they are grouped by. */
function DisplayMenu({ open, setOpen, layout, setLayout, by, setBy, tight, setTight, look, setLook, side }: { open: boolean; setOpen: (v: boolean) => void; layout: Layout; setLayout: (v: Layout) => void; by: GroupBy; setBy: (v: GroupBy) => void; tight: boolean; setTight: (v: boolean) => void; look: Look; setLook: (v: Look) => void; side: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out);
    window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); window.removeEventListener("keydown", esc); };
  }, [open, setOpen]);
  return (
    <div className="lm-root" ref={root}>
      <button className={`round-btn${open ? " on" : ""}`} onClick={() => setOpen(!open)} aria-label="Display" aria-expanded={open} data-tip="Display">{Icon.rules}</button>
      {open && (
        <div className="lm-menu br-display" role="dialog" aria-label="Display">
          <div role="radiogroup" aria-label="Layout">
            {SECTIONS.map((s) => (
              <div key={s.label}>
                <span className="br-sec">{s.label}</span>
                <div className="br-layouts">{s.keys.map((k) => <button key={k} role="radio" aria-checked={layout === k} className={layout === k ? "on" : ""} onClick={() => setLayout(k)}>{LAYOUT_ICON[k]}{LAYOUTS.find((x) => x.key === k)!.label}</button>)}</div>
              </div>
            ))}
          </div>
          {ABOUT[layout] && <p>{ABOUT[layout]}</p>}
          {GROUPED.includes(layout) && (
            <div className="br-by">
              <span>Group by</span>
              <span role="radiogroup" aria-label="Group by">{GROUPINGS.map((x) => <button key={x.key} role="radio" aria-checked={by === x.key} className={by === x.key ? "on" : ""} onClick={() => setBy(x.key)}>{x.label}</button>)}</span>
            </div>
          )}
          {side && (
            <div className="br-by">
              <span>Day list</span>
              <span role="radiogroup" aria-label="Day list">{LOOKS.map((x) => <button key={x.key} role="radio" aria-checked={look === x.key} className={look === x.key ? "on" : ""} onClick={() => setLook(x.key)}>{x.label}</button>)}</span>
            </div>
          )}
          {layout === "list" && <label className="br-tight">Compact rows<input type="checkbox" role="switch" checked={tight} onChange={(e) => setTight(e.target.checked)} /></label>}
        </div>
      )}
    </div>
  );
}

/** The month being reconciled. Each one shows what it still needs, or that it's closed. */
function MonthMenu({ run, open, setOpen, onPick }: { run: Run; open: boolean; setOpen: (v: boolean) => void; onPick: (m: Month) => void }) {
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [open, setOpen]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); setOpen(false); button.current?.focus(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const all = [...root.current!.querySelectorAll<HTMLElement>("[role=menuitemradio]")], i = all.indexOf(document.activeElement as HTMLElement);
      all[Math.max(0, Math.min(all.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
    }
  };
  return (
    <div className="lm-root br-month" ref={root}>
      <button ref={button} className={`btn${open ? " on" : ""}`} onClick={() => setOpen(!open)} aria-label={`Month: ${run.month.label}`} aria-haspopup="menu" aria-expanded={open}>{Icon.today}<span className="full">{run.month.label}</span><span className="short">{run.month.short}</span>{Icon.chevD}</button>
      {open && (
        <div className="lm-menu" role="menu" aria-label="Month" onKeyDown={onKey}>
          {run.months.map(({ month: m, open: n, closed }) => (
            <button key={m.key} role="menuitemradio" aria-checked={m.key === run.month.key} className="lm-item" onMouseEnter={(e) => e.currentTarget.focus()} onClick={() => { onPick(m); button.current?.focus(); }}>
              <span className="lm-icon">{closed ? status("fixed") : status(n ? "ready" : "fixed")}</span><span className="lm-label">{m.label}</span><span className="lm-count">{closed ? "Closed" : n ? `${n} to review` : "Ready to close"}</span><span className="br-month-on">{m.key === run.month.key && Icon.check}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Save what's on screen under a name, or update the saved view that's open. */
function SaveView({ suggest, current, dirty, onSave, onUpdate }: { suggest: string; current?: string; dirty: boolean; onSave: (name: string) => void; onUpdate: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [open]);
  const save = () => { const v = name.trim(); if (v) { onSave(v); setOpen(false); } };
  return (
    <div className="lm-root" ref={root}>
      <button className={`icon-btn br-newview${dirty ? " dirty" : ""}`} onClick={() => { setName(suggest); setOpen(!open); }} aria-label="Save view" aria-expanded={open} data-tip={dirty ? "Save changes" : "Save view"}>{Icon.newView}</button>
      {open && (
        <div className="lm-menu br-save" role="dialog" aria-label="Save view" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}>
          {dirty && current && <button className="btn" onClick={() => { onUpdate(); setOpen(false); }}>Update “{current}”</button>}
          <label>{dirty && current ? "Or save as a new view" : "Save this view as"}<input autoFocus value={name} maxLength={40} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} /></label>
          <p>Keeps the tab, layout, grouping, filters and search.</p>
          <button className="btn primary" disabled={!name.trim()} onClick={save}>Save view</button>
        </div>
      )}
    </div>
  );
}

export function BankRec({ active, sidebarHidden, toggleSidebar, onOpen }: { active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpen: (r: Route, newTab: boolean) => void }) {
  const [month, setMonthState] = useState<Month>(view.month);
  const [monthOpen, setMonthOpen] = useState(false);
  const run = useBankRec(month);
  const [tab, setTabState] = useState<TabKey>(view.tab);
  const [layout, setLayoutState] = useState<Layout>(view.layout);
  const [cursor, setCursorState] = useState<string | null>(view.cursor);
  const [byPref, setByState] = useState<GroupBy>(view.by);
  const [look, setLookState] = useState<Look>(view.look);
  const setLook = (v: Look) => { view.look = v; setLookState(v); };
  const [tight, setTightState] = useState(view.tight);
  const [dayPref, setDayState] = useState<number | null>(view.day);
  const [spotPref, setSpotState] = useState<Spot | null>(view.spot);
  const saved = useViews();
  const [savedId, setSavedId] = useState<string | null>(view.saved);
  const [shut, setShut] = useState<string[]>(view.shut); // groups the person collapsed
  const [opened, setOpened] = useState<string[]>(view.opened); // sources, days and amounts start collapsed, so these are the open ones
  const [full, setFull] = useState<string[]>(view.full); // groups showing every line
  const [pairPref, setPairState] = useState<string | null | undefined>(view.pair); // undefined = the first group, null = all closed
  const [stepPref, setStepState] = useState<string | null>(view.step);
  const [parts, setParts] = useState(view.parts); // what is picked in Aging, Progress and Flow
  const [sort, setSortState] = useState<Sort>(view.sort);
  const lineMenu = useRef(false); // an account menu is open in Inbox
  const [focusAt, setFocusAt] = useState<string | null>(view.focusAt);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState(view.q);
  const [searching, setSearching] = useState(false);
  const [filters, setFilters] = useState<Filter[]>(view.filters);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const [starred, setStarred] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const lastPick = useRef<string | null>(null);
  const board = layout === "board", calendar = layout === "calendar", grid = layout === "grid", map = layout === "map", inbox = layout === "inbox", pairs = layout === "pairs", balance = layout === "balance", scatter = layout === "scatter", focus = layout === "focus";
  const byDay = calendar || layout === "cash" || layout === "trend"; // a day is picked, its lines sit beside
  const byRows = ROWS.includes(layout);
  const by: GroupBy = calendar ? "day" : byPref;

  const setLayout = (v: Layout) => {
    if (v === "focus") { view.focusIds = []; view.focusAt = null; setFocusAt(null); setPicked([]); view.tab = "open"; setTabState("open"); if (layout !== "focus") view.back = layout; }
    if (OPEN_ONLY.includes(v)) { view.tab = "open"; setTabState("open"); }
    // Reconcile and Statement show every line; leaving them goes back to the tab from before.
    if (WHOLE.includes(v) && !WHOLE.includes(layout)) { view.tabBefore = view.tab; view.tab = "all"; setTabState("all"); }
    else if (!WHOLE.includes(v) && WHOLE.includes(layout) && view.tabBefore && view.tab === "all" && !OPEN_ONLY.includes(v)) { view.tab = view.tabBefore; setTabState(view.tab); }
    if (v !== layout && (v === "reconcile" || ROWS.includes(v))) setCursor(null); // start on the first page
    view.layout = v;
    setLayoutState(v);
  };
  // Focus, Balance and Aging only cover lines to review, so the other tabs go back to the layout before it.
  const setTab = (t: TabKey) => {
    if (savedId) { view.saved = null; setSavedId(null); setFilters([]); setQ(""); setSearching(false); }
    if (t !== "open" && OPEN_ONLY.includes(layout)) setLayout(focus && !OPEN_ONLY.includes(view.back) ? view.back : "list");
    view.tabBefore = null;
    view.tab = t; setTabState(t); setPicked([]);
  };
  /** Another month starts fresh: its first open day, or every line when it's already closed. */
  const setMonth = (m: Month) => {
    setMonthOpen(false);
    if (m.key === month.key) return;
    const t: TabKey = run.months.find((x) => x.month.key === m.key)!.open && !WHOLE.includes(layout) ? "open" : "all";
    view.month = m; setMonthState(m);
    setTab(t);
    Object.assign(view, { day: null, spot: null, step: null, top: 0, full: [], opened: [], shut: [], pair: undefined, focusIds: [], focusAt: null });
    setDayState(null); setSpotState(null); setStepState(null); setFull([]); setOpened([]); setShut([]); setPairState(undefined); setFocusAt(null); setCursor(null);
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const setBy = (v: GroupBy) => { view.by = v; setByState(v); };
  const setSort = (s: Sort) => { view.sort = s; setSortState(s); };
  const setTight = (v: boolean) => { view.tight = v; setTightState(v); };
  useEffect(() => { order.by = by; }, [by]);
  useEffect(() => { view.filters = filters; view.q = q; }, [filters, q]);

  const config: ViewConfig = { tab, layout, by: byPref, tight, filters, q: q.trim() };
  const savedNow = saved.find((v) => v.id === savedId);
  const dirty = !!savedNow && JSON.stringify(savedNow.config) !== JSON.stringify(config);
  const openSaved = (id: string) => {
    const c = getViews().find((v) => v.id === id)?.config;
    if (!c) return;
    setLayout(c.layout); view.tab = c.tab; setTabState(c.tab); setBy(c.by); setTight(c.tight);
    setFilters(c.filters); setQ(c.q); setSearching(false); setPicked([]);
    view.saved = id; setSavedId(id);
  };
  const saveAs = (name: string) => { const id = `v${Date.now()}`; setViews([...getViews(), { id, name, config }]); view.saved = id; setSavedId(id); };
  const updateSaved = () => { if (savedNow) { setViews(getViews().map((v) => (v.id === savedNow.id ? { ...v, config } : v))); say(`“${savedNow.name}” updated`); } };
  const removeSaved = (id: string) => {
    const before = getViews(), v = before.find((x) => x.id === id);
    setViews(before.filter((x) => x.id !== id));
    if (savedId === id) { view.saved = null; setSavedId(null); }
    if (v) say(`“${v.name}” deleted`, () => setViews(before));
  };
  const filterText = filters.map((f) => `${f.op === "not" ? "Not " : ""}${f.values.map((v) => FIELDS.find((x) => x.key === f.field)?.options.find((o) => o.key === v)?.label ?? v).join(", ")}`).join(" · ");
  const suggest = (filterText || q.trim() || `${LAYOUTS.find((x) => x.key === layout)!.label}${GROUPED.includes(layout) ? ` by ${GROUPINGS.find((x) => x.key === byPref)!.label.toLowerCase()}` : ""}`).slice(0, 40);
  const moveFocus = (id: string) => { view.focusAt = id; setFocusAt(id); };
  const startFocus = (id: string) => { setLayout("focus"); moveFocus(id); };
  // Keys read the ref: after a mouse move the new row is known here before React has redrawn.
  const cursorRef = useRef(cursor);
  const setCursor = (id: string | null) => { view.cursor = id; cursorRef.current = id; setCursorState(id); };

  const term = q.trim().toLowerCase();
  const all = useMemo<Row[]>(() => run.lines.map((l) => ({ l, n: nextOf(l, run) })), [run]);
  const kit = useMemo<Kit>(() => ({ fields: FIELDS, count: (f, v) => run.lines.filter((l) => test(l, f.key, v)).length }), [run]);
  const keep = ({ l }: Row) =>
    filters.every((f) => { const hit = f.values.some((v) => test(l, f.field, v)); return f.op === "is" ? hit : !hit; }) &&
    (!term || `${l.id} ${l.desc} ${l.party} ${l.amount.toFixed(2)} ${money(l.amount)} ${l.matchedTo.join(" ")} ${l.candidates.map((c) => c.ref).join(" ")}`.toLowerCase().includes(term));
  const kept = all.filter(keep);
  const groups = groupRows(kept, by, TABS.find((t) => t.key === tab)!.groups);
  const rolled = by !== "step";
  // The board always has a matched column to drop on, even while it's empty.
  const cols: Group[] = rolled || tab !== "open" || !groups.length ? groups : [...groups, { key: "fixed", step: "fixed", label: "Fixed in this review", icon: status("fixed"), hint: "", rows: kept.filter((r) => r.n.group === "fixed") }];
  const narrowed = filters.length > 0 || !!term;

  // Sources, days and amounts start collapsed: one row each. A search opens them, so its hits are never hidden.
  const tucked = rolled && !narrowed;
  const isShut = (k: string) => (tucked ? !opened.includes(k) : shut.includes(k));
  const flip = (xs: string[], k: string) => (xs.includes(k) ? xs.filter((x) => x !== k) : [...xs, k]);
  const toggleGroup = (k: string) => { if (tucked) setOpened((view.opened = flip(opened, k))); else setShut((view.shut = flip(shut, k))); };
  const toggleFull = (k: string) => setFull((view.full = flip(full, k)));
  const cap = (layout === "list" && !rolled) || inbox || pairs ? CAP_SHORT : CAP;
  const seen = (g: Group) => (full.includes(g.key) || g.rows.length <= cap + 2 ? g.rows : g.rows.slice(0, cap));
  // Sources, days and amounts with nothing left to review stay in view as done: days in their place, the rest at the end.
  const finished = rolled && tab === "open" && !narrowed && groups.length ? groupRows(kept, by, ["fixed", "matched"]).filter((d) => !groups.some((g) => g.key === d.key)) : [];
  const sections = [...groups.map((g) => ({ g, done: false })), ...finished.map((g) => ({ g, done: true }))];
  if (by === "day") sections.sort((a, b) => a.g.rows[0].l.day - b.g.rows[0].l.day);

  // Calendar: the picked day, or the first one with something open. A search moves to a day that has hits.
  const hasDay = dayPref !== null && (!calendar || !narrowed || kept.some((r) => r.l.day === dayPref));
  const day = (hasDay ? dayPref : null) ?? kept.find((r) => r.l.status !== "matched")?.l.day ?? kept[0]?.l.day ?? month.from;
  // Grid: the picked spot, or the one with the most money still open.
  const spots = grid ? openSpots(kept) : [];
  const spot: Spot = spotPref ?? spots[0] ?? {};
  const spotName = (s: Spot) => [s.src ? SOURCES.find((x) => x.key === s.src)!.label : s.day !== undefined ? "" : "All sources", s.day !== undefined ? dayTitle(s.day) : ""].filter(Boolean).join(", ");
  const setSpot = (s: Spot) => { view.spot = s; setSpotState(s); setCursor(null); setPicked([]); };
  // Balance: the picked step, or the first.
  const stepAt = balance ? groups.find((g) => g.key === stepPref) ?? groups[0] : undefined;
  const setStep = (k: string) => { view.step = k; setStepState(k); setCursor(null); setPicked([]); };
  // Side by side: one group open at a time; when it's finished the first one left opens. A search opens them all.
  const proposed = new Set(all.filter((r) => r.l.status !== "matched").flatMap((r) => r.n.refs));
  const loose = pairs && tab !== "matched" && !filters.length ? unusedBooks(run).filter((b) => !proposed.has(b.ref) && (!term || `${b.ref} ${b.party} ${b.desc} ${b.amount.toFixed(2)} ${money(b.amount)}`.toLowerCase().includes(term))) : [];
  const pairKeys = [...groups.map((g) => g.key), ...(loose.length ? [LOOSE_KEY] : [])];
  const pairAt = pairPref === null ? null : pairPref && pairKeys.includes(pairPref) ? pairPref : pairKeys[0];
  const pairOpen = (k: string) => narrowed || k === pairAt;
  const togglePair = (k: string) => { if (narrowed) return; view.pair = k === pairAt ? null : k; setPairState(view.pair); };
  const tabRows = groups.flatMap((g) => g.rows);
  const bySource = SOURCES.filter((s) => kept.some((r) => bucketOf(r.l, "source") === s.key));
  const flows = layout === "flow" ? bySource.map((s) => `${s.key}|`).filter((k) => tabRows.some((r) => inFlow(r, k))) : [];
  /** What can be picked in Aging, Progress and Flow with the arrow keys, and the part that is. */
  const partKeys = layout === "aging" ? AGES.map((a) => a.key).filter((k) => tabRows.some((r) => inAge(r, k, month.to))) : layout === "progress" ? ["all", ...bySource.map((s) => s.key)] : flows;
  const partOk = (k?: string) => !!k && (layout === "flow" ? tabRows.some((r) => inFlow(r, k)) : partKeys.includes(k));
  const part = partOk(parts[layout]) ? parts[layout]! : layout === "aging" ? partKeys[partKeys.length - 1] : partKeys[0];
  const setPart = (k: string) => { view.parts = { ...view.parts, [layout]: k }; setParts(view.parts); setCursor(null); setPicked([]); };
  const inPart = (r: Row) => byDay ? r.l.day === day : grid ? inSpot(r, spot) : layout === "aging" ? inAge(r, part, month.to) : layout === "flow" ? inFlow(r, part) : part === "all" || bucketOf(r.l, "source") === part;
  const partName = () => layout === "aging" ? `Waiting ${AGES.find((a) => a.key === part)!.label}` : layout === "flow" ? flowLabel(part) : part === "all" ? "All sources" : SOURCES.find((s) => s.key === part)!.label;
  const beside: Group | undefined = part ? { key: `${layout}-${part}`, label: partName(), icon: null, hint: "", rows: tabRows.filter(inPart) } : byDay ? { key: `day-${day}`, label: dayTitle(day), icon: null, hint: "", rows: tabRows.filter(inPart) }
    : grid ? { key: `spot-${spot.src ?? "all"}-${spot.day ?? "all"}`, label: spotName(spot), icon: null, hint: "", rows: tabRows.filter(inPart) } : stepAt;
  const openDays = [...new Set(kept.filter((r) => r.l.status !== "matched").map((r) => r.l.day))].sort((a, b) => Number(a < day) - Number(b < day) || a - b);
  const nextSpot = byDay ? openDays.find((d) => d !== day) : spots.find((s) => !(s.src === spot.src && s.day === spot.day));
  const next = nextSpot === undefined ? undefined : typeof nextSpot === "number" ? { label: `Go to ${dayLabel(nextSpot)}`, go: () => setDay(nextSpot) } : { label: `Go to ${spotName(nextSpot)}`, go: () => setSpot(nextSpot) };
  const setDay = (d: number) => { view.day = d; setDayState(d); setCursor(null); setPicked([]); };

  const flat = beside ? seen(beside) : byRows ? orderRows(tabRows, layout as RowLayout, sort) : scatter || layout === "reconcile" ? orderRows(tabRows, "statement", sort) : map ? [...groups].flatMap((g) => [...g.rows].sort((a, b) => Math.abs(b.l.amount) - Math.abs(a.l.amount))) : board ? cols.flatMap(seen) : inbox ? groups.flatMap(seen) : pairs ? groups.flatMap((g) => (pairOpen(g.key) ? seen(g) : [])) : groups.flatMap((g) => (isShut(g.key) ? [] : seen(g)));
  // Map and Scatter: something is always picked, the biggest line to begin with.
  const mapAt = map || scatter ? flat.find((r) => r.l.id === cursor) ?? flat.reduce<Row | undefined>((m, r) => (m && Math.abs(m.l.amount) >= Math.abs(r.l.amount) ? m : r), undefined) : undefined;
  // Inbox: the line on the right. When the last one was finished and left the list, the line that took its place.
  const spotInList = useRef(0);
  const inboxAt = inbox ? flat.find((r) => r.l.id === cursor) ?? flat[Math.min(spotInList.current, flat.length - 1)] : undefined;
  useEffect(() => { const i = inbox ? flat.findIndex((r) => r.l.id === cursor) : -1; if (i >= 0) spotInList.current = i; });
  const at = mapAt ?? inboxAt;
  // What the arrow keys stop at. In a rolled-up list that includes the group rows themselves.
  const stops = pairs ? [...groups.flatMap((g) => [`src:${g.key}`, ...(pairOpen(g.key) ? seen(g).map((r) => r.l.id) : [])]), ...(loose.length ? [`src:${LOOSE_KEY}`] : [])] : layout === "list" && rolled ? groups.flatMap((g) => [`src:${g.key}`, ...(isShut(g.key) ? [] : seen(g).map((r) => r.l.id))]) : flat.map((r) => r.l.id);

  // Focus keeps the lines it started with, so finishing one doesn't renumber the rest.
  const focusIds = [...view.focusIds, ...all.filter((r) => (r.n.group === "decide" || r.n.group === "account") && !view.focusIds.includes(r.l.id)).sort((a, b) => Number(a.n.group === "account") - Number(b.n.group === "account")).map((r) => r.l.id)];
  const focusRows = focusIds.map((id) => all.find((r) => r.l.id === id)).filter((r): r is Row => !!r && keep(r));
  useEffect(() => { if (focus) view.focusIds = focusIds; });

  const sel = flat.filter((r) => picked.includes(r.l.id));
  const openN = all.filter((r) => r.l.status !== "matched").length;
  const countOf = (t: TabKey) => (t === "all" ? all.length : t === "open" ? openN : all.length - openN);
  const canClose = openN === 0 && run.diff === 0;

  useLayoutEffect(() => { if (listRef.current) listRef.current.scrollTop = view.top; }, []);

  function setValues(field: string, values: string[], mode: "toggle" | "only") {
    setFilters((fs) => {
      const cur = fs.find((f) => f.field === field);
      if (!cur) return [...fs, { field, op: "is", values }];
      const next = mode === "toggle" ? (cur.values.includes(values[0]) ? cur.values.filter((x) => x !== values[0]) : [...cur.values, values[0]]) : values;
      return next.length ? fs.map((f) => (f.field === field ? { ...f, values: next } : f)) : fs.filter((f) => f.field !== field);
    });
  }

  // A bank line opens in the manual-match sheet over this page; there's no separate page for it.
  const open = (id: string, _nt = false) => { setCursor(id); setManual(id); };

  /** The row's own button. One-step lines finish here; the cursor moves to the next row. */
  function act({ l, n }: Row) {
    if (run.closed || n.kind === "done" || n.kind === "choose" || n.kind === "short") return open(l.id);
    if (n.kind === "account") { setCursor(l.id); return onOpen(`pj:${l.id}`, false); }
    if (n.kind === "manual") { setCursor(l.id); return setManual(l.id); }
    const i = flat.findIndex((r) => r.l.id === l.id);
    // In Reconcile the line stays where it is, so you see the pair join.
    setCursor(layout === "reconcile" && tab === "all" ? l.id : (flat[i + 1] ?? flat[i - 1])?.l.id ?? null);
    setPicked((p) => p.filter((x) => x !== l.id));
    confirmLines([l], run);
  }
  function pick(id: string, range = false) {
    const a = flat.findIndex((r) => r.l.id === lastPick.current), b = flat.findIndex((r) => r.l.id === id);
    if (range && a >= 0 && b >= 0) {
      const ids = flat.slice(Math.min(a, b), Math.max(a, b) + 1).map((r) => r.l.id);
      setPicked((p) => [...new Set([...p, ...ids])]);
    } else setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    lastPick.current = id;
  }
  const go = (id?: string) => {
    if (!id) return;
    setCursor(id);
    requestAnimationFrame(() => mainRef.current?.querySelector(`[data-line="${id}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  };
  /** Up and down stay inside a column on the board; side moves to the next column, keeping the row. */
  function move(d: 1 | -1, side = false) {
    const cursor = at?.l.id ?? cursorRef.current;
    const s = cursor ? stops.indexOf(cursor) : -1;
    if (s < 0) return go(stops[0]);
    if (!board) return go(stops[Math.max(0, Math.min(stops.length - 1, s + d))]);
    const filled = cols.map((c) => seen(c).map((r) => r.l.id)).filter((c) => c.length);
    const c = filled.findIndex((x) => x.includes(cursor!));
    const i = filled[c].indexOf(cursor!);
    if (!side) return go(filled[c][i + d]);
    const to = filled[c + d];
    if (to) go(to[Math.min(i, to.length - 1)]);
  }
  /** A card dropped on another column. Dragging a ticked card takes the other ticked ones along. */
  function drop(id: string, to: "match" | "unmatch") {
    const rows = flat.filter((r) => (picked.includes(id) ? picked.includes(r.l.id) : r.l.id === id));
    if (to === "unmatch") {
      const back = rows.filter((r) => r.n.kind === "done" && r.l.kind !== "payout");
      back.forEach((r) => unmatchLine(r.l.id));
      say(back.length === 1 ? `${back[0].l.id} unmatched` : `${plural(back.length, "line")} unmatched`);
    } else if (rows.length === 1) return act(rows[0]);
    else confirmLines(rows.map((r) => r.l), run);
    setPicked([]);
  }

  useEffect(() => {
    if (!active || manual) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); setLayout(board ? "list" : "board"); return; }
      if (mod || e.altKey || (t.tagName === "INPUT" && (t as HTMLInputElement).type !== "checkbox") || menuOpen || addOpen || displayOpen || monthOpen) return;
      const k = e.key.toLowerCase();
      if (inbox && (lineMenu.current || k === "m")) return; // the line on the right handles these
      const cursor = at?.l.id ?? cursorRef.current;
      const cur = flat.find((r) => r.l.id === cursor);
      if (focus && e.key !== "/" && k !== "f") return; // Focus has its own keys
      if (grid && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const keys = gridSources(kept).map((s) => s.key), i = spot.src ? keys.indexOf(spot.src) : 0;
        const dy = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0, dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (keys.length) setSpot({ src: keys[Math.max(0, Math.min(keys.length - 1, i + dy))], day: Math.max(month.from, Math.min(month.to, (spot.day ?? month.from) + dx)) });
      }
      else if (e.key === "ArrowDown" || k === "j") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp" || k === "k") { e.preventDefault(); move(-1); }
      else if (part && partKeys.length && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); setPart(partKeys[Math.max(0, Math.min(partKeys.length - 1, partKeys.indexOf(part) + (e.key === "ArrowRight" ? 1 : -1)))]); }
      else if ((map || scatter) && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1); }
      else if (balance && stepAt && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); setStep(groups[Math.max(0, Math.min(groups.length - 1, groups.indexOf(stepAt) + (e.key === "ArrowRight" ? 1 : -1)))].key); }
      else if (byDay && ["ArrowRight", "ArrowLeft", "l", "h"].includes(e.key)) { e.preventDefault(); setDay(Math.max(month.from, Math.min(month.to, day + (e.key === "ArrowRight" || k === "l" ? 1 : -1)))); }
      else if (board && (e.key === "ArrowRight" || k === "l")) { e.preventDefault(); move(1, true); }
      else if (board && (e.key === "ArrowLeft" || k === "h")) { e.preventDefault(); move(-1, true); }
      else if (e.key === "/") { e.preventDefault(); setSearching(true); requestAnimationFrame(() => searchRef.current?.focus()); }
      else if (k === "f") { e.preventDefault(); setMenuOpen(true); }
      else if (e.key === "Escape") setPicked([]);
      else if (t.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
      else if (e.key === "Enter" && cursor?.startsWith("src:") && stops.includes(cursor)) { e.preventDefault(); (pairs ? togglePair : toggleGroup)(cursor.slice(4)); }
      else if (!cur) return;
      else if (e.key === "Enter") { e.preventDefault(); open(cur.l.id); }
      else if (k === "x") { e.preventDefault(); pick(cur.l.id, e.shiftKey); }
      else if (k === "m") { e.preventDefault(); act(cur); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const manualLine = manual ? run.lines.find((l) => l.id === manual) : undefined;
  const { doable, label: bulkLabel } = bulkOf(sel);
  const undoable = sel.filter((r) => r.n.kind === "done" && r.l.kind !== "payout");
  const clearAll = () => { setQ(""); setSearching(false); setFilters([]); };

  /** The one button in a group's header: finish everything that takes one step, or go through the rest in Focus. */
  function headAct(g: Group): { label: string; run: () => void } | null {
    if (run.closed) return null;
    const { doable: d, label } = bulkOf(g.rows);
    if (d.length && (d.length > 1 || !g.step)) return { label: !g.step ? label : `${g.step === "post" ? "Post" : "Confirm"} all ${d.length}`, run: () => confirmLines(d.map((r) => r.l), run) };
    const first = g.rows.find((r) => r.n.group === "decide" || r.n.group === "account");
    return first && !d.length ? { label: g.step ? "Review one by one" : `Review ${g.rows.filter((r) => r.n.kind !== "done").length}`, run: () => startFocus(first.l.id) } : null;
  }
  const sizeOf = (k: string) => { const own = by === "step" ? [] : kept.filter((r) => bucketOf(r.l, by) === k); return { total: own.length, done: own.filter((r) => r.l.status === "matched").length, bank: sumOf(own.map((r) => r.l)) }; };

  // Only posted entries belong to the bank account in the books; an open invoice isn't cash yet.
  const recItems = layout === "reconcile" ? recRows(flat, tab === "matched" || filters.length ? [] : unusedBooks(run).filter((b) => b.state === "posted" && !proposed.has(b.ref) && (!term || `${b.ref} ${b.party} ${b.desc} ${b.amount.toFixed(2)} ${money(b.amount)}`.toLowerCase().includes(term)))) : [];
  const rowProps = { run, rows: flat, busy: !active || !!manual || menuOpen || addOpen || displayOpen || monthOpen, cursor, picked, onCursor: setCursor, onOpen: open, onAct: act };

  // Match manually is its own page: it takes the place of the list until it's confirmed or left.
  if (manualLine) return (
    <main className="main jd-main br mm-main" ref={mainRef}>
      <ManualMatch key={manualLine.id} run={run} line={manualLine} active={active} sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar} onClose={() => setManual(null)}
        onConfirm={(ids, refs, note) => { matchLines(ids, refs, "manual"); setManual(null); say(`${ids.join(" + ")} matched to ${refs.join(" + ")}${note ? ` · “${note}”` : ""}`, () => unmatchLine(ids[0])); }}
        onUnmatch={() => { unmatchLine(manualLine.id); setManual(null); say(`${manualLine.id} unmatched`); }} />
      <ToastHost active={active} lifted />
    </main>
  );

  return (
    <main className="main jd-main br" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[{ icon: Icon.journal, label: "Books", cls: "je" }, { icon: Icon.bank, label: "Bank reconciliation", cls: "po" }]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export</button>
        {run.closed
          ? <button className="btn lg" onClick={() => setPeriodClosed(month, false)}>Reopen period</button>
          : <button className={`btn lg${canClose ? " primary" : ""}`} disabled={!canClose} title={canClose ? undefined : `${plural(openN, "line")} still to review`} onClick={() => { setPeriodClosed(month, true); say(`${month.label} approved and closed`, () => setPeriodClosed(month, false)); }}>{Icon.close}Approve &amp; close period</button>}
      </Topbar>

      <div className="toolbar br-bar">
        <div className="vtabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={!savedNow && tab === t.key} className={`vtab${!savedNow && tab === t.key ? " on" : ""}`} onClick={() => setTab(t.key)}>
              {t.label}<span className="vtab-n">{countOf(t.key)}</span>
            </button>
          ))}
          {saved.length > 0 && (
            <div className="br-saved">
              {saved.map((v) => (
                <span key={v.id} className={`br-view${savedNow?.id === v.id ? " on" : ""}`}>
                  <button role="tab" aria-selected={savedNow?.id === v.id} className={`vtab${savedNow?.id === v.id ? " on" : ""}`} onClick={() => openSaved(v.id)} title={v.name}>{LAYOUT_ICON[v.config.layout]}<span>{v.name}</span></button>
                  <button className="br-view-x" onClick={() => removeSaved(v.id)} aria-label={`Delete view ${v.name}`}>{Icon.x}</button>
                </span>
              ))}
            </div>
          )}
        </div>
        <SaveView suggest={suggest} current={savedNow?.name} dirty={dirty} onSave={saveAs} onUpdate={updateSaved} />
        <div className="br-bar-mid">
          <MonthMenu run={run} open={monthOpen} setOpen={setMonthOpen} onPick={setMonth} />
          {run.closed && <span className="br-diff"><b className="good">Closed</b></span>}
        </div>
        <div className="filters">
          {searching || term
            ? <div className="od-search br-search">{Icon.search}
                <input ref={searchRef} autoFocus value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => { if (!q) setSearching(false); }}
                  onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); setSearching(false); } if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); setCursor(flat[0]?.l.id ?? null); } }}
                  placeholder="Name, amount or reference" aria-label="Search bank lines" />
                {term && <button className="br-search-x" onClick={() => { setQ(""); setSearching(false); }} aria-label="Clear search">{Icon.x}</button>}
              </div>
            : <button className="round-btn" onClick={() => setSearching(true)} aria-label="Search" data-tip="Search" data-kbd="/">{Icon.search}</button>}
          <AddFilterMenu open={menuOpen} setOpen={setMenuOpen} scope={[]} kit={kit} filters={filters} setValues={setValues}
            anchor={
              <button className={`round-btn${menuOpen || filters.length ? " on" : ""}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Filter" aria-expanded={menuOpen} data-tip="Filter" data-kbd="F">
                {Icon.filterLines}{filters.length > 0 && <span className="round-badge">{filters.length}</span>}
              </button>
            } />
          <DisplayMenu open={displayOpen} setOpen={setDisplayOpen} layout={layout} setLayout={setLayout} by={byPref} setBy={setBy} tight={tight} setTight={setTight} look={look} setLook={setLook} side={!!beside} />
        </div>
      </div>

      {filters.length > 0 && (
        <div className="fbar-wrap"><div className="fbar">
          <div className="fchips">
            {filters.map((f) => (
              <FilterChip key={f.field} f={f} scope={[]} kit={kit}
                onOp={(op) => setFilters((fs) => fs.map((x) => (x.field === f.field ? { ...x, op } : x)))}
                onValues={(v, mode) => setValues(f.field, v, mode)}
                onRemove={() => setFilters((fs) => fs.filter((x) => x.field !== f.field))} />
            ))}
            <AddFilterMenu open={addOpen} setOpen={setAddOpen} align="left" scope={[]} kit={kit} filters={filters} setValues={setValues}
              anchor={<button className="fplus" onClick={() => setAddOpen(!addOpen)} aria-label="Add filter">{Icon.plus}</button>} />
          </div>
          <div className="fbar-actions"><button className="fclear" onClick={() => setFilters([])}>Clear</button></div>
        </div></div>
      )}

      <div className="br-body">
        {focus ? (
          <BankFocus run={run} rows={focusRows} at={focusAt} busy={!active || !!manual || menuOpen || addOpen || displayOpen || monthOpen} narrowed={narrowed}
            rest={{ ready: all.filter((r) => r.n.group === "ready").length, post: all.filter((r) => r.n.group === "post").length }}
            onAt={moveFocus} onManual={setManual} onOpen={(id, nt) => { moveFocus(id); open(id, nt); }} onBack={() => setLayout(view.back)} onClear={clearAll} />
        ) : beside && (kept.length > 0 || !narrowed) ? (
          <div className={`bc${calendar ? "" : " wide"}`}>
            {balance ? <BankBalance run={run} groups={groups} at={beside.key} onAt={setStep} /> 
              : grid ? <BankGrid month={month} rows={kept} spot={spot} onSpot={setSpot} />
              : layout === "cash" ? <BankCash month={month} rows={kept} day={day} onDay={setDay} />
              : layout === "trend" ? <BankTrend run={run} day={day} onDay={setDay} />
              : layout === "aging" ? <BankAging to={month.to} rows={kept} at={part} onAt={setPart} />
              : layout === "progress" ? <BankProgress rows={kept} at={part} onAt={setPart} />
              : layout === "flow" ? <BankFlow rows={tabRows} at={part} onAt={setPart} /> : <BankCalendar run={run} rows={kept} day={day} onDay={setDay} />}
            <BankLinesPanel key={beside.key} run={run} look={look} by={byPref === "day" ? "source" : byPref} title={beside.label} all={balance ? (by === "step" ? beside.rows : kept.filter((r) => bucketOf(r.l, by) === beside.key)) : kept.filter(inPart)} picks={beside.rows} month={kept.filter((r) => r.l.day >= month.from && r.l.day <= month.to)} onDay={byDay ? setDay : undefined} shown={seen(beside)} full={full.includes(beside.key)} onFull={() => toggleFull(beside.key)}
              review={tab === "open"} next={part || balance ? undefined : next} headAct={headAct(beside)} cursor={cursor} picked={picked} onCursor={setCursor} onOpen={open} onAct={act} />
          </div>
        ) : inbox && inboxAt ? (
          <BankInbox run={run} groups={groups} seen={seen} full={full} onFull={toggleFull} at={inboxAt} picked={picked} busy={!active || !!manual || menuOpen || addOpen || displayOpen || monthOpen}
            onAt={setCursor} onManual={(id) => { setCursor(id); setManual(id); }} onOpen={open} onMenu={(v) => { lineMenu.current = v; }} />
        ) : pairs && pairKeys.length > 0 ? (
          <BankPairs run={run} groups={groups} loose={loose} seen={seen} full={full} onFull={toggleFull} isOpen={pairOpen} onToggle={togglePair} headAct={headAct}
            cursor={cursor} picked={picked} onCursor={setCursor} onOpen={open} onAct={act} />
        ) : layout === "reconcile" && recItems.length > 0 ? (
          <BankReconcile run={run} items={recItems} busy={rowProps.busy} cursor={cursor} picked={picked} onCursor={setCursor} onOpen={open} onAct={act}
            onUndo={(r) => { unmatchLine(r.l.id); say(`${r.l.id} unmatched`); }} />
        ) : byRows && flat.length > 0 ? (
          layout === "table" ? <BankTable {...rowProps} sort={sort} onSort={setSort} /> : layout === "statement" ? <BankStatement {...rowProps} />
            : layout === "timeline" ? <BankTimeline {...rowProps} /> : <BankLargest {...rowProps} open={tab === "open"} />
        ) : scatter && mapAt ? (
          <div className="bm"><AtBar run={run} at={mapAt} onOpen={open} onAct={act} /><BankScatter month={month} rows={tabRows} at={mapAt.l.id} picked={picked} onAt={setCursor} onOpen={open} /></div>
        ) : map && groups.length > 0 ? (
          <BankMap run={run} groups={groups} at={mapAt} picked={picked} onAt={setCursor} onOpen={open} onAct={act} />
        ) : board && groups.length > 0 ? (
          <BankBoard run={run} cols={cols} seen={seen} full={full} onFull={toggleFull} headAct={headAct} cursor={cursor} picked={picked} onCursor={setCursor} onOpen={open} onPick={pick} onAct={act} onDrop={drop} />
        ) : (
        <div className={`br-list${tight ? " tight" : ""}`} ref={listRef} onScroll={(e) => { view.top = e.currentTarget.scrollTop; }}>
          {groups.length === 0 && (
            narrowed
              ? <div className="br-empty"><b>No lines match</b><span>Try another search or clear the filters.</span><button className="btn" onClick={clearAll}>Clear search and filters</button></div>
              : <div className="br-empty">{status("fixed")}<b>Every bank line is matched</b><span>{run.closed ? `${month.label} is closed.` : "The difference is $0.00. You can approve and close the period."}</span>{!run.closed && <button className="btn" onClick={() => setTab("matched")}>See matched lines</button>}</div>
          )}
          {rolled && sections.length > 0 && <div className="br-cols" aria-hidden="true"><span>Matched</span><span>{tab === "open" ? "Bank total" : ""}</span><span>{tab === "open" ? "Still open" : "Total"}</span><span /></div>}
          {sections.map(({ g, done }) => {
            if (done) return (
              <section key={g.key} aria-label={g.label} className="src">
                <div className="br-group src done">
                  <div className="br-group-toggle"><span className="jd-card-caret" /><span className="br-group-ico">{g.icon}</span><b>{g.label}</b><span className="br-group-hint" /><Progress total={g.rows.length} done={g.rows.length} /><span className="br-group-bank">{money(sumOf(g.rows.map((r) => r.l)))}</span><span className="br-group-sum">{money(0)}</span></div>
                  <span className="br-group-end">{status("fixed")}Done</span>
                </div>
              </section>
            );
            const closed = isShut(g.key);
            const act1 = headAct(g);
            const size = g.step ? null : sizeOf(g.key);
            return (
              <section key={g.key} aria-label={g.label} className={size ? `src${closed ? "" : " open"}` : undefined}>
                <div className={`br-group ${g.step ?? "src"}${cursor === `src:${g.key}` ? " cur" : ""}`} data-line={size ? `src:${g.key}` : undefined} onMouseMove={size ? () => { if (cursor !== `src:${g.key}`) setCursor(`src:${g.key}`); } : undefined}>
                  <button className="br-group-toggle" onClick={() => toggleGroup(g.key)} aria-expanded={!closed}>
                    <span className={`jd-card-caret${closed ? " closed" : ""}`}>{Icon.caretTri}</span>
                    <span className="br-group-ico">{g.icon}</span><b>{g.label}</b>{!(size && g.hint) && <span className="br-group-n">{g.rows.length}</span>}<span className="br-group-hint">{g.hint}</span>
                    {size && <Progress done={size.done} total={size.total} />}
                    {size && <span className="br-group-bank">{tab === "open" ? money(size.bank) : ""}</span>}
                    {size && <span className="br-group-sum">{money(sumOf(g.rows.map((r) => r.l)))}</span>}
                  </button>
                  {(act1 || size) && <span className="br-group-end">{act1 && <button className={size ? "btn sm" : "br-group-act"} onClick={act1.run}>{act1.label}</button>}</span>}
                </div>
                {!closed && seen(g).map((r) => {
                  const { l, n } = r;
                  const on = picked.includes(l.id);
                  return (
                    <div key={l.id} data-line={l.id} className={`br-row${on ? " picked" : ""}${l.id === cursor ? " cur" : ""}`} data-route={`bank:${l.id}`} data-route-label={l.id}
                      onMouseMove={() => { if (cursor !== l.id) setCursor(l.id); }} onClick={(e) => open(l.id, e.metaKey || e.ctrlKey)}>
                      <label className="br-check" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={on} onChange={(e) => pick(l.id, (e.nativeEvent as MouseEvent).shiftKey)} aria-label={`Select ${l.id}`} />
                      </label>
                      <span className="br-src" title={l.amount > 0 ? "Money in" : "Money out"}>{l.processor ? PLogo[l.processor] : l.amount > 0 ? Icon.arrowIn : Icon.arrowOut}</span>
                      <span className="br-id">{l.id}</span>
                      <span className="br-st">{status(n.group)}</span>
                      <button className="br-name" onClick={(e) => { e.stopPropagation(); open(l.id, e.metaKey || e.ctrlKey); }}><b>{l.party}</b><span>{subOf(l)}</span></button>
                      <span className="br-slot">
                        <span className={`br-pill${n.group === "account" || n.group === "decide" ? " warn" : ""}`} title={n.pill}>{n.pill}</span>
                        {!run.closed && n.kind !== "done" && <button className={`btn sm${oneStep(n) ? " primary" : ""}`} onClick={(e) => { e.stopPropagation(); act(r); }} title={`${n.verb} (M)`}>{n.verb}</button>}
                      </span>
                      <span className="br-amt">{money(l.amount)}</span>
                      <span className="br-day">{dayLabel(l.day)}</span>
                    </div>
                  );
                })}
                {!closed && g.rows.length > cap + 2 && <button className="br-show" onClick={() => toggleFull(g.key)}>{full.includes(g.key) ? "Show fewer" : `Show all ${g.rows.length}`}</button>}
              </section>
            );
          })}
        </div>
        )}

      </div>

      {sel.length > 0 && (
        <div className="br-bulk" role="toolbar" aria-label="Selected lines">
          <span className="br-bulk-n">{sel.length} selected<b>{money(sel.reduce((s, r) => s + Math.round(r.l.amount * 100), 0) / 100)}</b></span>
          {!run.closed && undoable.length > 0 && <button className="btn" onClick={() => { undoable.forEach((r) => unmatchLine(r.l.id)); setPicked([]); say(`${plural(undoable.length, "line")} unmatched`); }}>Unmatch {undoable.length}</button>}
          {!run.closed && doable.length > 0 && <button className="btn primary" onClick={() => { confirmLines(doable.map((r) => r.l), run); setPicked([]); }}>{bulkLabel}</button>}
          {doable.length + undoable.length < sel.length && <span className="br-faint">{sel.length - doable.length - undoable.length} {run.closed ? "in a closed period" : "to open one by one"}</span>}
          <button className="br-toast-x" onClick={() => setPicked([])} aria-label="Clear selection">{Icon.x}</button>
        </div>
      )}

      <ToastHost active={active} lifted={sel.length > 0 || byRows || layout === "reconcile"} />
    </main>
  );
}
