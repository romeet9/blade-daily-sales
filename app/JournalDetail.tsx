"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { ActivityCard, type Act } from "./cards";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { journalFor, type JGroup, type JLine } from "./journal";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { PLogo, Proc } from "./logos";
import { OrdersDrawer, type OrdersFor, type OrderCol } from "./OrdersDrawer";

const money = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = (v: number) => v.toLocaleString("en-US");

function Amt({ v, cls = "" }: { v: number | null; cls?: string }) {
  return v === null ? <div className="td r dash">—</div> : <div className={`td r net ${cls}`}>{money(v)}</div>;
}

const ALL = "all";

const sumSide = (rows: { l: JLine }[], side: "debit" | "credit") => rows.reduce((s, { l }) => s + (l[side] ?? 0), 0);

const TEST: Record<string, (g: JGroup, l: JLine, v: string) => boolean> = {
  processor: (g, _l, v) => g.processor === v,
  account: (_g, l, v) => l.account === v,
  side: (_g, l, v) => (v === "debit" ? l.debit !== null : l.credit !== null),
};

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
const FIcon = {
  processor: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  account: <svg {...fsvg}><rect x="3" y="2" width="8" height="10" rx="1" /><path d="M5 5h4M5 7.2h4M5 9.4h2" /></svg>,
  side: <svg {...fsvg}><path d="M4 2.5v9M4 11.5L2 9.5M4 11.5l2-2M10 11.5v-9M10 2.5L8 4.5M10 2.5l2 2" /></svg>,
};

const Ok = ({ children }: { children: React.ReactNode }) => <span className="jd-ok">{Icon.check}{children}</span>;


export function JournalDetail({ dayId, active, onOpenDailySales, sidebarHidden, toggleSidebar }: {
  dayId: string; active: boolean; onOpenDailySales: () => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const j = useMemo(() => journalFor(dayId), [dayId]);
  const [tabKey, setTabKey] = useState(ALL);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [starred, setStarred] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [ordersSrc, setOrdersSrc] = useState<OrdersFor | null>(null);
  const [actOpen, setActOpen] = useState(true);
  const [seeAll, setSeeAll] = useState(false);
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const autoClosed = useRef(false);
  const wasOpen = useRef(false);

  // The panel starts just under the tabs row, wherever that row ends up.
  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
    // Absolute positions start inside the border, so take the border off (clientTop).
    const place = () => {
      setPanelTop(b.getBoundingClientRect().bottom - m.getBoundingClientRect().top - m.clientTop);
      // In a narrow split pane the panel would cover the table: close it, and bring it back when the pane widens.
      const narrow = m.clientWidth < 760;
      if (narrow && !autoClosed.current) { autoClosed.current = true; setPanelOpen((o) => { wasOpen.current = o; return false; }); }
      else if (!narrow && autoClosed.current) { autoClosed.current = false; if (wasOpen.current) setPanelOpen(true); }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m);
    return () => ro.disconnect();
  }, [active]);

  // ⌘I toggles the details panel, as in Linear.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanelOpen((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  // "F" opens the filter menu, as on Daily sales.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT") return;
      if (e.key === "f" || e.key === "F") { e.preventDefault(); setMenuOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const kit = useMemo<Kit | null>(() => {
    if (!j) return null;
    const accounts = [...new Map(j.groups.flatMap((g) => g.lines).map((l) => [l.account, l])).keys()];
    const fields: Field[] = [
      {
        key: "processor", label: "Processor", plural: "processors", unit: "line", icon: FIcon.processor,
        options: j.groups.map((g) => ({ key: g.processor, label: g.processor, icon: PLogo[g.processor] })),
      },
      { key: "account", label: "Account", plural: "accounts", unit: "line", icon: FIcon.account, options: accounts.map((a) => ({ key: a, label: a })) },
      {
        key: "side", label: "Side", plural: "sides", unit: "line", icon: FIcon.side,
        options: [{ key: "debit", label: "Debit" }, { key: "credit", label: "Credit" }],
      },
    ];
    const rows = j.groups.flatMap((g) => g.lines.map((l) => ({ g, l })));
    return { fields, count: (f, v) => rows.filter(({ g, l }) => TEST[f.key](g, l, v)).length };
  }, [j]);

  if (!j || !kit) return null;

  function setValues(field: string, values: string[], mode: "toggle" | "only") {
    setSaved(false);
    setFilters((fs) => {
      const cur = fs.find((f) => f.field === field);
      if (!cur) return [...fs, { field, op: "is", values }];
      let next = values;
      if (mode === "toggle") next = cur.values.includes(values[0]) ? cur.values.filter((x) => x !== values[0]) : [...cur.values, values[0]];
      if (!next.length) return fs.filter((f) => f.field !== field);
      return fs.map((f) => (f.field === field ? { ...f, values: next } : f));
    });
  }
  const events: Act[] = [
    { key: "built", actor: "blade", text: `Blade built the journal from ${int(j.orders)} orders · ${j.lineCount} lines`, time: j.day.date },
    { key: "tie", actor: "blade", tone: "ok", text: `Ties out to all ${j.groups.length} processor reports`, time: j.day.date },
    j.day.state === "draft"
      ? { key: "post", actor: "blade", text: "Draft · waiting to be posted to NetSuite", time: j.day.date }
      : { key: "post", actor: "blade", tone: "ok", text: `Posted to NetSuite as ${j.day.chip.split(" · ")[1] ?? "JE"}`, time: j.day.date },
  ];
  const keep = (g: JGroup, l: JLine) =>
    filters.every((f) => { const hit = f.values.some((v) => TEST[f.field](g, l, v)); return f.op === "is" ? hit : !hit; });

  const { day } = j;
  const draft = day.state === "draft";
  const je = day.chip.split(" · ")[1];
  const all = tabKey === ALL;
  const filtering = filters.length > 0;
  // Each group keeps its line numbers; filters drop lines, and groups left empty.
  const shown = (all ? j.groups : j.groups.filter((g) => g.processor === tabKey))
    .map((g) => ({ g, rows: g.lines.map((l, i) => ({ l, i })).filter(({ l }) => keep(g, l)) }))
    .filter((x) => x.rows.length > 0);
  const tot = (side: "debit" | "credit") => shown.reduce((s, x) => s + x.rows.reduce((t, { l }) => t + (l[side] ?? 0), 0), 0);
  const nShown = shown.reduce((s, x) => s + x.rows.length, 0);
  const nScope = (all ? j.groups : j.groups.filter((g) => g.processor === tabKey)).reduce((s, g) => s + g.lines.length, 0);
  const scopeGroup = all ? null : j.groups.find((g) => g.processor === tabKey)!;
  // Line numbers run across the whole journal, so they match in every tab.
  const starts: Record<string, number> = {};
  j.groups.reduce((n, g) => { starts[g.processor] = n; return n + g.lines.length; }, 0);

  const groupMeta = (g: JGroup) => `${int(g.orders)} orders · ${g.lines.length} lines · ${g.note}`;

  return (
    <main className="main jd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.chart, label: "Daily sales", cls: "ds", onClick: onOpenDailySales },
          { icon: Icon.journal, label: `${day.date} · Sales journal`, cls: "je" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export CSV</button>
        <button className="btn lg" onClick={onOpenDailySales}>{Icon.chart}Open in Daily sales</button>
        {draft
          ? <button className="btn lg primary">{Icon.post}Post to NetSuite</button>
          : <button className="btn lg">{Icon.post}Open in NetSuite</button>}
      </Topbar>

      <div className={`content jd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          {/* Same stack as Daily sales: tabs row, then the table's header, both pinned while rows scroll. */}
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                {[{ key: ALL, label: "All", n: j.lineCount }, ...j.groups.map((g) => ({ key: g.processor, label: g.processor, n: g.lines.length }))].map((t) => (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={tabKey === t.key}
                    className={`vtab${tabKey === t.key ? " on" : ""}`}
                    title={`${t.n} lines`}
                    onClick={() => setTabKey(t.key)}
                  >
                    {t.key !== ALL && <span className="vtab-logo">{PLogo[t.key]}</span>}
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="filters">
                <AddFilterMenu
                  open={menuOpen}
                  setOpen={setMenuOpen}
                  scope={[]}
                  kit={kit}
                  filters={filters}
                  setValues={setValues}
                  anchor={
                    <button
                      className={`round-btn${menuOpen || filtering ? " on" : ""}`}
                      onClick={() => setMenuOpen(!menuOpen)}
                      aria-label="Filter"
                      aria-expanded={menuOpen}
                      data-tip="Filter"
                      data-kbd="F"
                    >
                      {Icon.filterLines}
                      {filtering && <span className="round-badge">{filters.length}</span>}
                    </button>
                  }
                />
                <button
                  className={`round-btn details${panelOpen ? " on" : ""}`}
                  onClick={() => setPanelOpen((v) => !v)}
                  aria-label={panelOpen ? "Hide details" : "Show details"}
                  aria-pressed={panelOpen}
                  data-tip={panelOpen ? "Hide details" : "Show details"}
                  data-kbd="⌘I"
                >
                  {Icon.details}
                </button>
              </div>
            </div>

            {filtering && (
              <div className="fbar-wrap"><div className="fbar">
                <div className="fchips">
                  {filters.map((f) => (
                    <FilterChip
                      key={f.field}
                      f={f}
                      scope={[]}
                      kit={kit}
                      onOp={(op) => { setSaved(false); setFilters((fs) => fs.map((x) => (x.field === f.field ? { ...x, op } : x))); }}
                      onValues={(v, mode) => setValues(f.field, v, mode)}
                      onRemove={() => { setSaved(false); setFilters((fs) => fs.filter((x) => x.field !== f.field)); }}
                    />
                  ))}
                  <AddFilterMenu
                    open={addOpen}
                    setOpen={setAddOpen}
                    align="left"
                    scope={[]}
                    kit={kit}
                    filters={filters}
                    setValues={setValues}
                    anchor={<button className="fplus" onClick={() => setAddOpen(!addOpen)} aria-label="Add filter">{Icon.plus}</button>}
                  />
                </div>
                <div className="fbar-actions">
                  <button className="fclear" onClick={() => { setFilters([]); setSaved(false); }}>Clear</button>
                  <button className="fsave" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save"}</button>
                </div>
              </div></div>
            )}
            <div className="jd-grid jl thead">
              <div className="th first tall">Line</div>
              <div className="th tall">Account</div>
              <div className="th tall">Memo</div>
              <div className="th tall th-tip">Source<Tip k="source" /></div>
              <div className="th span grp last" style={{ gridColumn: "span 2" }}>Amount</div>
              <div className="th r grp">Debit</div>
              <div className="th r last">Credit</div>
            </div>
          </div>

          {shown.length === 0 && <div className="empty">No journal lines match these filters.</div>}
          {shown.map(({ g, rows }) => {
            const start = starts[g.processor];
            const isOpen = !all || !closed[g.processor];
            return (
              <Fragment key={g.processor}>
                {all && (
                  <button
                    className={`jd-grid jl jd-group${isOpen ? " open" : ""}`}
                    onClick={() => setClosed((c) => ({ ...c, [g.processor]: isOpen }))}
                    aria-expanded={isOpen}
                    title={isOpen ? `Collapse ${g.processor}` : `Expand ${g.processor}`}
                  >
                    <div className="jd-group-label first">
                      <span className="jd-caret">{Icon.caretTri}</span>
                      <b><Proc name={g.processor} /></b>
                      <span className="jd-gmeta">{filtering ? `${rows.length} of ${g.lines.length} lines` : groupMeta(g)}</span>
                    </div>
                    <div className="td r net grp">{isOpen ? "" : money(sumSide(rows, "debit"))}</div>
                    <div className="td r net last">{isOpen ? "" : money(sumSide(rows, "credit"))}</div>
                  </button>
                )}
                {isOpen && rows.map(({ l, i }) => (
                  <div className="jd-grid jl jd-row" key={l.account}>
                    <div className="td first mono faint">{start + i + 1}</div>
                    <div className={`td${l.indent ? " indent" : ""}`}>{l.account}</div>
                    <div className="td muted">{l.memo}</div>
                    <div className="td"><a className={`jd-link${ordersSrc?.g.processor === g.processor && ordersSrc.lineNo === start + i + 1 ? " on" : ""}`} href="#" onClick={(e) => {
                      e.preventDefault();
                      const code = l.account.slice(0, 4);
                      const col: OrderCol = code === "4000" ? "sales" : code === "2200" ? "tax" : code === "4050" ? "ship" : "total";
                      setOrdersSrc({ g, lineNo: start + i + 1, account: l.account, col, amount: (l.debit ?? l.credit ?? 0) });
                    }}>{int(g.orders)} orders</a></div>
                    <Amt v={l.debit} cls="grp" />
                    <Amt v={l.credit} cls="last" />
                  </div>
                ))}
                {isOpen && all && !filtering && (
                  <div className="jd-grid jl jd-row jd-subtotal">
                    <div className="td first muted" style={{ gridColumn: "span 2" }}>{g.processor} total</div>
                    <div className="td" />
                    <div className="td" />
                    <div className="td r net muted grp">{money(g.net)}</div>
                    <div className="td r net muted last">{money(g.net)}</div>
                  </div>
                )}
              </Fragment>
            );
          })}
          <div className="jd-grid jl jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>{all ? `Journal total · ${day.date}` : `${tabKey} total`}</div>
            <div className="td">
              {filtering
                ? <span className="jd-gmeta">{nShown} of {nScope} lines shown</span> : null}
            </div>
            <div className="td" />
            <Amt v={tot("debit")} cls="bold grp" />
            <Amt v={tot("credit")} cls="bold last" />
          </div>

        </div>
      </div>

      <OrdersDrawer dayId={dayId} date={j.day.date} src={ordersSrc} onClose={() => setOrdersSrc(null)} />

      {/* Linear details panel: slides in from the right under the tabs row and pushes the table over. */}
      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label="Details">
        <ActivityCard acts={events} />
      </aside>
    </main>
  );
}
