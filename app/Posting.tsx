"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { PROCESSORS, payouts } from "./payouts";
import { journalOf, postJournals, usePosting, type JStatus, type PJournal } from "./payoutJournals";

const ALL = "all";
const money = (v: number) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
export const stIco = {
  posted: <svg {...fsvg} stroke="#008236" strokeWidth="1.6"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  ready: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.3" fill="none" stroke="#5E6AD2" strokeWidth="1.3" /><path d="M7 1.7a5.3 5.3 0 0 1 0 10.6z" fill="#5E6AD2" /></svg>,
  blocked: <svg {...fsvg} stroke="#BB4D00"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>,
  notbuilt: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.3" fill="none" stroke="#B4B4B8" strokeWidth="1.3" strokeDasharray="2 1.8" /></svg>,
};
const ico = {
  processor: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  status: <svg {...fsvg}><circle cx="7" cy="7" r="5" /><path d="M7 2a5 5 0 0 1 0 10z" fill="currentColor" stroke="none" /></svg>,
  amount: <svg {...fsvg}><path d="M7 2v10M9.5 4.2C9 3.6 8.1 3.3 7 3.3c-1.4 0-2.4.7-2.4 1.8 0 2.6 4.9 1.4 4.9 4 0 1.1-1 1.8-2.5 1.8-1.2 0-2.1-.4-2.6-1.1" /></svg>,
};
export const ST_LABEL: Record<JStatus, string> = { notbuilt: "Not built", ready: "Ready to post", blocked: "Blocked", posted: "Posted" };

export function StatusCell({ j }: { j: PJournal }) {
  if (j.status === "blocked") return <span className="po-st warn">{stIco.blocked}Blocked · {j.unexplained} {j.unexplained === 1 ? "line" : "lines"}</span>;
  if (j.status === "posted") return <span className="po-st ok">{stIco.posted}Posted</span>;
  if (j.status === "ready") return <span className="po-st">{stIco.ready}Ready to post</span>;
  return <span className="po-st muted">{stIco.notbuilt}Not built</span>;
}

const amountKey = (j: PJournal) => (j.amount === 0 ? "none" : j.amount < 10000 ? "lt10" : j.amount <= 20000 ? "10to20" : "gt20");
const TEST: Record<string, (j: PJournal, v: string) => boolean> = {
  processor: (j, v) => j.payout.processor === v,
  status: (j, v) => j.status === v,
  amount: (j, v) => amountKey(j) === v,
};
const FIELDS: Field[] = [
  { key: "status", label: "Status", plural: "statuses", unit: "row", icon: ico.status, options: (["ready", "blocked", "posted", "notbuilt"] as JStatus[]).map((k) => ({ key: k, label: ST_LABEL[k], icon: stIco[k] })) },
  { key: "processor", label: "Processor", plural: "processors", unit: "row", icon: ico.processor, options: PROCESSORS.map((p) => ({ key: p, label: p, icon: PLogo[p] })) },
  { key: "amount", label: "Amount", plural: "ranges", unit: "row", icon: ico.amount, options: [{ key: "lt10", label: "Under $10,000" }, { key: "10to20", label: "$10,000 – $20,000" }, { key: "gt20", label: "Over $20,000" }, { key: "none", label: "Not built yet" }] },
];

export function Posting({ active, sidebarHidden, toggleSidebar, onOpen }: { active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpen: (id: string, newTab: boolean) => void }) {
  const st = usePosting();
  const journals = useMemo(() => payouts.map((p) => journalOf(p, st)), [st]);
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

  const kit = useMemo<Kit>(() => ({ fields: FIELDS, count: (f, v) => journals.filter((j) => TEST[f.key](j, v)).length }), [journals]);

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
  const keep = (j: PJournal) => filters.every((f) => { const hit = f.values.some((v) => TEST[f.field](j, v)); return f.op === "is" ? hit : !hit; });

  const inTab = journals.filter((j) => tab === ALL || j.payout.processor === tab);
  const shown = inTab.filter(keep);
  const filtering = filters.length > 0;
  const ready = journals.filter((j) => j.status === "ready");
  const blocked = journals.filter((j) => j.status === "blocked");
  const built = journals.filter((j) => j.status !== "notbuilt");
  const sum = (xs: PJournal[]) => money(xs.reduce((s, j) => s + j.amount, 0));
  const tabs = [{ key: ALL, label: "All" }, ...PROCESSORS.map((p) => ({ key: p, label: p }))];

  return (
    <main className="main jd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.payouts, label: "Payouts", cls: "je" },
          { icon: Icon.post, label: "Journal entries", cls: "po" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <label className="search">
          {Icon.search}
          <input placeholder="Search payout or journal" />
          <kbd>⌘K</kbd>
        </label>
        <button className="btn lg">{Icon.upload}Export</button>
        <button className="btn lg primary" disabled={!ready.length} onClick={() => postJournals(ready.map((j) => j.payout.id))}>
          {Icon.post}{ready.length ? `Post ${ready.length} ${ready.length === 1 ? "journal" : "journals"}` : "All posted"}
        </button>
      </Topbar>

      <div className="content jd">
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                {tabs.map((t) => (
                  <button key={t.key} role="tab" aria-selected={tab === t.key} className={`vtab${tab === t.key ? " on" : ""}`} onClick={() => setTab(t.key)}
                    title={`${journals.filter((j) => t.key === ALL || j.payout.processor === t.key).length} journals`}>
                    {t.key !== ALL && <span className="vtab-logo">{PLogo[t.key]}</span>}
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="filters">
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

            <div className="jd-grid ps thead">
              <div className="th first">Payout</div>
              <div className="th">Sales period</div>
              <div className="th">Journal entry</div>
              <div className="th r">Lines</div>
              <div className="th r">Amount</div>
              <div className="th grp th-tip">Status<Tip k="journalStatus" /></div>
              <div className="th last th-tip">Posted to NetSuite<Tip k="postedTo" /></div>
            </div>
          </div>

          {shown.length === 0 && <div className="empty">No payout journals match these filters.</div>}
          {shown.map((j) => (
            <div key={j.id} className={`jd-grid ps jd-row po-row${j.status === "blocked" ? " attn" : ""}`} data-route={`pj:${j.payout.id}`} data-route-label={`BLD-${j.payout.id}`} onClick={(e) => onOpen(j.payout.id, e.metaKey || e.ctrlKey)}>
              <div className="td first po-id"><span className="po-logo">{PLogo[j.payout.processor]}</span><b>{j.payout.id}</b></div>
              <div className="td">{j.payout.period}</div>
              <div className="td ps-je">
                <span className="mono">{j.id}</span>
                <span className="ps-sub">{j.status === "notbuilt" ? `Builds when the payout arrives · ${j.payout.expected}` : `Built ${j.built}`}</span>
              </div>
              <div className={`td r mono${j.lines.length ? "" : " faint"}`}>{j.lines.length || "—"}</div>
              <div className={`td r net${j.amount ? "" : " faint"}`}>{j.amount ? money(j.amount) : "—"}</div>
              <div className="td grp"><StatusCell j={j} /></div>
              <div className="td last">{j.posted ? <span className="mono ps-posted">{j.posted.date} · {j.posted.je}</span> : <span className="faint">—</span>}</div>
            </div>
          ))}

          <div className="jd-grid ps jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>
              Total · {shown.length} {tab === ALL ? "" : `${tab} `}journals
              {filtering && <span className="jd-gmeta" style={{ marginLeft: 10 }}>{shown.length} of {inTab.length} shown</span>}
            </div>
            <div className="td" />
            <div className="td r mono bold">{shown.reduce((s, j) => s + j.lines.length, 0)}</div>
            <div className="td r net bold">{money(shown.reduce((s, j) => s + j.amount, 0))}</div>
            <div className="td grp" />
            <div className="td last" />
          </div>
        </div>
      </div>

    </main>
  );
}
