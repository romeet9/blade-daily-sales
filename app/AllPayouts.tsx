"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { PROCESSORS, bankLabel, payouts, type Payout } from "./payouts";

const ALL = "all";
const money = (v: number) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
const ico = {
  processor: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  bank: <svg {...fsvg}><path d="M2 5.5L7 2.5l5 3M3 6v5M7 6v5M11 6v5M2 11.5h10" /></svg>,
  lines: <svg {...fsvg}><path d="M3 4h8M3 7h8M3 10h5" /></svg>,
  amount: <svg {...fsvg}><path d="M7 2v10M9.5 4.2C9 3.6 8.1 3.3 7 3.3c-1.4 0-2.4.7-2.4 1.8 0 2.6 4.9 1.4 4.9 4 0 1.1-1 1.8-2.5 1.8-1.2 0-2.1-.4-2.6-1.1" /></svg>,
  ok: <svg {...fsvg} stroke="#008236" strokeWidth="1.6"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  wait: <svg {...fsvg} stroke="#8A8A8E"><circle cx="7" cy="7" r="5" /><path d="M7 4.3V7l1.8 1.2" /></svg>,
  inbank: <svg {...fsvg} stroke="#8A8A8E"><circle cx="7" cy="7" r="5" /><path d="M7 2a5 5 0 0 1 0 10z" fill="#8A8A8E" stroke="none" /></svg>,
  warn: <svg {...fsvg} stroke="#BB4D00"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>,
};

const bankKey = (p: Payout) => (p.bank.kind === "matched" ? "matched" : p.bank.kind === "inbank" ? "inbank" : "due");
const amountKey = (p: Payout) => (p.net < 10000 ? "lt10" : p.net <= 20000 ? "10to20" : "gt20");
const TEST: Record<string, (p: Payout, v: string) => boolean> = {
  processor: (p, v) => p.processor === v,
  bank: (p, v) => bankKey(p) === v,
  lines: (p, v) => (v === "classify" ? p.classify > 0 : p.classify === 0),
  amount: (p, v) => amountKey(p) === v,
};

const FIELDS: Field[] = [
  { key: "processor", label: "Processor", plural: "processors", unit: "row", icon: ico.processor, options: PROCESSORS.map((p) => ({ key: p, label: p, icon: PLogo[p] })) },
  {
    key: "bank", label: "Bank match", plural: "states", unit: "row", icon: ico.bank,
    options: [
      { key: "due", label: "Not arrived yet", icon: ico.wait },
      { key: "inbank", label: "In bank · not posted", icon: ico.inbank },
      { key: "matched", label: "Matched", icon: ico.ok },
    ],
  },
  {
    key: "lines", label: "Order status", plural: "states", unit: "row", icon: ico.lines,
    options: [{ key: "explained", label: "All explained", icon: ico.ok }, { key: "classify", label: "Has unexplained orders", icon: ico.warn }],
  },
  {
    key: "amount", label: "Net amount", plural: "ranges", unit: "row", icon: ico.amount,
    options: [{ key: "lt10", label: "Under $10,000" }, { key: "10to20", label: "$10,000 – $20,000" }, { key: "gt20", label: "Over $20,000" }],
  },
];

function BankCell({ p }: { p: Payout }) {
  const b = p.bank;
  if (b.kind === "matched") return <span className="po-st ok">{ico.ok}{bankLabel(b)}</span>;
  if (b.kind === "inbank") return <span className="po-st muted">{ico.inbank}{bankLabel(b)}</span>;
  return <span className="po-st muted">{ico.wait}{bankLabel(b)}</span>;
}

export function AllPayouts({ active, sidebarHidden, toggleSidebar, onOpen }: { active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpen: (id: string, newTab: boolean) => void }) {
  const [tab, setTab] = useState<string>(ALL);
  const [selected, setSelected] = useState<string | null>(null);
  const [starred, setStarred] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(true);
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const autoClosed = useRef(false);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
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

  // F opens filters, ⌘I toggles the details panel (visible tab only).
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

  const kit = useMemo<Kit>(() => ({ fields: FIELDS, count: (f, v) => payouts.filter((p) => TEST[f.key](p, v)).length }), []);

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
  const keep = (p: Payout) => filters.every((f) => { const hit = f.values.some((v) => TEST[f.field](p, v)); return f.op === "is" ? hit : !hit; });

  const inTab = payouts.filter((p) => tab === ALL || p.processor === tab);
  const shown = inTab.filter(keep);
  const total = shown.reduce((s, p) => s + p.net, 0);
  const filtering = filters.length > 0;
  const sel = payouts.find((p) => p.id === selected);

  const dec = payouts.filter((p) => p.expected.startsWith("Dec"));
  const arrivedDec = dec.filter((p) => p.arrived);
  const attention = payouts.filter((p) => p.classify > 0);

  const tabs = [{ key: ALL, label: "All" }, ...PROCESSORS.map((p) => ({ key: p, label: p }))];

  return (
    <main className="main jd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.payouts, label: "Payouts", cls: "je" },
          { icon: Icon.list, label: "All payouts", cls: "po" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <label className="search">
          {Icon.search}
          <input placeholder="Search payout or ID" />
          <kbd>⌘K</kbd>
        </label>
        <button className="btn lg">{Icon.upload}Export</button>
        <button className="btn lg" disabled={!sel || sel.bank.kind !== "inbank"} title={sel ? undefined : "Select a payout that is in the bank but not matched"}>
          {Icon.check}Match manually
        </button>
      </Topbar>

      <div className="content jd">
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`vtab${tab === t.key ? " on" : ""}`}
                    title={`${payouts.filter((p) => t.key === ALL || p.processor === t.key).length} payouts`}
                    onClick={() => setTab(t.key)}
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
                    <button className={`round-btn${menuOpen || filtering ? " on" : ""}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Filter" aria-expanded={menuOpen} data-tip="Filter" data-kbd="F">
                      {Icon.filterLines}
                      {filtering && <span className="round-badge">{filters.length}</span>}
                    </button>
                  }
                />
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

            <div className="jd-grid po thead">
              <div className="th first">Payout</div>
              <div className="th">Sales period</div>
              <div className="th r">Orders</div>
              <div className="th">Expected</div>
              <div className="th">Arrived</div>
              <div className="th r">Net amount</div>
              <div className="th grp th-tip">Bank status<Tip k="bank" /></div>
              <div className="th last th-tip">Order status<Tip k="orderStatus" /></div>
            </div>
          </div>

          {shown.length === 0 && <div className="empty">No payouts match these filters.</div>}
          {shown.map((p) => (
            <div key={p.id} className={`jd-grid po jd-row po-row${selected === p.id ? " sel" : ""}`} data-route={`payout:${p.id}`} data-route-label={p.id} onClick={(e) => { setSelected(p.id); onOpen(p.id, e.metaKey || e.ctrlKey); }}>
              <div className="td first po-id">
                <span className="po-logo">{PLogo[p.processor]}</span>
                <b>{p.id}</b>
              </div>
              <div className="td">{p.period}</div>
              <div className="td r mono">{p.lines.toLocaleString("en-US")}</div>
              <div className="td">{p.expected}</div>
              <div className={`td${p.arrived ? "" : " faint"}`}>{p.arrived ?? "Not yet"}</div>
              <div className="td r net">{money(p.net)}</div>
              <div className="td grp"><BankCell p={p} /></div>
              <div className="td last">
                {p.classify > 0
                  ? <span className="po-st warn">{ico.warn}{p.classify} unexplained</span>
                  : <span className="po-st ok">{ico.ok}All explained</span>}
              </div>
            </div>
          ))}

          <div className="jd-grid po jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>
              Total · {shown.length} {tab === ALL ? "" : `${tab} `}payouts
              {filtering && <span className="jd-gmeta" style={{ marginLeft: 10 }}>{shown.length} of {inTab.length} shown</span>}
            </div>
            <div className="td r mono bold">{shown.reduce((s, p) => s + p.lines, 0).toLocaleString("en-US")}</div>
            <div className="td" />
            <div className="td" />
            <div className="td r net bold">{money(total)}</div>
            <div className="td grp" />
            <div className="td last" />
          </div>
        </div>
      </div>

    </main>
  );
}
