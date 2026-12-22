"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { PROCESSORS, payouts } from "./payouts";
import { usePosting } from "./payoutJournals";
import { M_LABEL, matchOf, type Match, type MStatus } from "./salesMatchData";

const ALL = "all";
const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
export const mIco: Record<MStatus, React.ReactNode> = {
  matched: <svg {...fsvg} stroke="#008236" strokeWidth="1.6"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  unposted: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.3" fill="none" stroke="#8A8A8E" strokeWidth="1.3" /><path d="M7 1.7a5.3 5.3 0 0 1 0 10.6z" fill="#8A8A8E" /></svg>,
  blocked: <svg {...fsvg} stroke="#BB4D00"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>,
  salesdraft: <svg {...fsvg} stroke="#8A8A8E"><circle cx="7" cy="7" r="5" /><path d="M7 4.3V7l1.8 1.2" /></svg>,
  notbuilt: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.3" fill="none" stroke="#B4B4B8" strokeWidth="1.3" strokeDasharray="2 1.8" /></svg>,
};
const ico = {
  processor: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  status: <svg {...fsvg}><circle cx="7" cy="7" r="5" /><path d="M7 2a5 5 0 0 1 0 10z" fill="currentColor" stroke="none" /></svg>,
};

export function MatchCell({ m }: { m: Match }) {
  const exc = m.exceptions.length > 0;
  const label = m.status === "salesdraft" ? `Waiting on ${m.waitingOn} sales` : exc ? (m.status === "matched" ? "Matched with a difference" : `${m.exceptions.length} ${m.exceptions.length === 1 ? "difference" : "differences"}`) : M_LABEL[m.status];
  const tone = exc || m.status === "blocked" ? "warn" : m.status === "matched" ? "ok" : "muted";
  return <span className={`po-st ${tone}`}>{exc ? mIco.blocked : mIco[m.status]}{label}</span>;
}

const TEST: Record<string, (m: Match, v: string) => boolean> = {
  processor: (m, v) => m.payout.processor === v,
  status: (m, v) => m.status === v,
  diff: (m, v) => (v === "yes") === m.exceptions.length > 0,
};
const ORDER: MStatus[] = ["matched", "unposted", "blocked", "salesdraft", "notbuilt"];
const FIELDS: Field[] = [
  { key: "status", label: "Status", plural: "statuses", unit: "row", icon: ico.status, options: ORDER.map((k) => ({ key: k, label: M_LABEL[k], icon: mIco[k] })) },
  { key: "processor", label: "Processor", plural: "processors", unit: "row", icon: ico.processor, options: PROCESSORS.map((p) => ({ key: p, label: p, icon: PLogo[p] })) },
  { key: "diff", label: "Difference", plural: "states", unit: "row", icon: mIco.blocked, options: [{ key: "yes", label: "Has a difference", icon: mIco.blocked }, { key: "no", label: "Ties exactly", icon: mIco.matched }] },
];

export function SalesMatch({ active, sidebarHidden, toggleSidebar, onOpen, modeSwitch }: { active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpen: (id: string, newTab: boolean) => void; modeSwitch: React.ReactNode }) {
  const st = usePosting();
  const matches = useMemo(() => payouts.map((p) => matchOf(p, st)), [st]);
  const [tab, setTab] = useState<string>(ALL);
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

  const kit = useMemo<Kit>(() => ({ fields: FIELDS, count: (f, v) => matches.filter((m) => TEST[f.key](m, v)).length }), [matches]);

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
  const keep = (m: Match) => filters.every((f) => { const hit = f.values.some((v) => TEST[f.field](m, v)); return f.op === "is" ? hit : !hit; });

  const inTab = matches.filter((m) => tab === ALL || m.payout.processor === tab);
  const shown = inTab.filter(keep);
  const filtering = filters.length > 0;
  const matched = matches.filter((m) => m.status === "matched");
  const waiting = matches.filter((m) => m.status === "unposted" || m.status === "blocked" || m.status === "salesdraft");
  const diffs = matches.filter((m) => m.exceptions.length > 0);
  const tabs = [{ key: ALL, label: "All" }, ...PROCESSORS.map((p) => ({ key: p, label: p }))];
  const compared = shown.filter((m) => m.sales !== null && m.daily !== null);
  const sum = (k: "sales" | "daily") => compared.reduce((s, m) => s + (m[k] ?? 0), 0);

  return (
    <main className="main jd-main" ref={mainRef}>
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
        <label className="search">
          {Icon.search}
          <input placeholder="Search payout or ID" />
          <kbd>⌘K</kbd>
        </label>
        <button className="btn lg">{Icon.upload}Export</button>
        <button className="btn lg" disabled title="Select a payout with a difference to match it by hand">{Icon.check}Match manually</button>
      </Topbar>

      <div className="content jd">
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                {tabs.map((t) => (
                  <button key={t.key} role="tab" aria-selected={tab === t.key} className={`vtab${tab === t.key ? " on" : ""}`} onClick={() => setTab(t.key)}
                    title={`${matches.filter((m) => t.key === ALL || m.payout.processor === t.key).length} payouts`}>
                    {t.key !== ALL && <span className="vtab-logo">{PLogo[t.key]}</span>}
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="filters">
                {modeSwitch}
                <AddFilterMenu open={menuOpen} setOpen={setMenuOpen} scope={[]} kit={kit} filters={filters} setValues={setValues}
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
                    <FilterChip key={f.field} f={f} scope={[]} kit={kit}
                      onOp={(op) => { setSaved(false); setFilters((fs) => fs.map((x) => (x.field === f.field ? { ...x, op } : x))); }}
                      onValues={(v, mode) => setValues(f.field, v, mode)}
                      onRemove={() => { setSaved(false); setFilters((fs) => fs.filter((x) => x.field !== f.field)); }}
                    />
                  ))}
                  <AddFilterMenu open={addOpen} setOpen={setAddOpen} align="left" scope={[]} kit={kit} filters={filters} setValues={setValues}
                    anchor={<button className="fplus" onClick={() => setAddOpen(!addOpen)} aria-label="Add filter">{Icon.plus}</button>} />
                </div>
                <div className="fbar-actions">
                  <button className="fclear" onClick={() => { setFilters([]); setSaved(false); }}>Clear</button>
                  <button className="fsave" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save"}</button>
                </div>
              </div></div>
            )}

            <div className="jd-grid sm thead">
              <div className="th first">Payout</div>
              <div className="th">Sales period</div>
              <div className="th r">Orders</div>
              <div className="th r th-tip">Payout sales<Tip k="payoutSales" /></div>
              <div className="th r th-tip">Daily sales<Tip k="dailySales" /></div>
              <div className="th r th-tip">Difference<Tip k="difference" /></div>
              <div className="th grp last th-tip">Status<Tip k="matchStatus" /></div>
            </div>
          </div>

          {shown.length === 0 && <div className="empty">No payouts match these filters.</div>}
          {shown.map((m) => (
            <div key={m.payout.id} className={`jd-grid sm jd-row po-row${m.status === "blocked" || m.exceptions.length ? " attn" : ""}`} data-route={`sm:${m.payout.id}`} data-route-label={`${m.payout.id} · Matching`} onClick={(e) => onOpen(m.payout.id, e.metaKey || e.ctrlKey)}>
              <div className="td first po-id"><span className="po-logo">{PLogo[m.payout.processor]}</span><b>{m.payout.id}</b></div>
              <div className="td">{m.payout.period}</div>
              <div className="td r mono">{m.payout.lines.toLocaleString("en-US")}</div>
              <div className={`td r net${m.sales === null ? " faint" : ""}`}>{m.sales === null ? "—" : money(m.sales)}</div>
              <div className={`td r${m.daily !== null ? " net" : ""}`}>{m.daily !== null ? money(m.daily) : <span className="faint">{m.waitingOn && m.status !== "notbuilt" ? `${m.waitingOn} not posted` : "—"}</span>}</div>
              <div className={`td r net${m.diff ? " amber" : " faint"}`}>{m.sales !== null && m.daily !== null ? money(m.diff) : "—"}</div>
              <div className="td grp last"><MatchCell m={m} /></div>
            </div>
          ))}

          <div className="jd-grid sm jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>
              {shown.filter((m) => m.status === "matched").length} of {shown.length} matched
              {filtering && <span className="jd-gmeta" style={{ marginLeft: 10 }}>{shown.length} of {inTab.length} shown</span>}
            </div>
            <div className="td r mono bold">{shown.reduce((s, m) => s + m.payout.lines, 0).toLocaleString("en-US")}</div>
            <div className="td r net bold">{money(sum("sales"))}</div>
            <div className="td r net bold">{money(sum("daily"))}</div>
            <div className="td r net bold">{money(compared.reduce((s, m) => s + m.diff, 0))}</div>
            <div className="td grp last"><span className="jd-gmeta">Totals cover the {compared.length} payouts with both sides</span></div>
          </div>
        </div>
      </div>

    </main>
  );
}
