"use client";

import { useEffect, useMemo, useState } from "react";
import { days, tabs, type Day, type Line } from "./data";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { Proc } from "./logos";
import { AddFilterMenu, FilterChip, applyFilters, fieldOf, type Filter } from "./filters";

const num = (v: string | null) => (v ? Number(v.replace(/,/g, "")) : 0);
const fmtInt = (n: number) => n.toLocaleString("en-US");
const fmtMoney = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Recompute a day's total from the rows still shown. */
function retotal(d: Day): Day {
  if (d.total.orders === null) return d;
  return {
    ...d,
    total: {
      ...d.total,
      orders: fmtInt(d.lines.reduce((s, l) => s + num(l.orders), 0)),
      net: fmtMoney(d.lines.reduce((s, l) => s + num(l.net), 0)),
    },
  };
}

/* ---------- table ---------- */

function Num({ v, cls }: { v: string | null; cls: string }) {
  return v ? <div className={`td r ${cls}`}>{v}</div> : <div className="td r dash">—</div>;
}

function Tie({ tie }: { tie: Line["tie"] }) {
  if (tie.tone === "ok") return <div className="td tiecol ok">{Icon.check}{tie.text}</div>;
  return <div className={`td tiecol ${tie.tone === "amber" ? "amber" : "muted"}`}>{tie.text}</div>;
}

function PaidOut({ p }: { p: Line["paidOut"] }) {
  if (p.tone === "ref") return <div className="td"><span className="ref">{p.text}</span></div>;
  if (p.tone === "refLink") {
    const [ref, rest] = p.text.split(" · ");
    return <div className="td muted"><span className="ref link" style={{ color: "var(--text-1)" }}>{ref}</span>&nbsp;· {rest}</div>;
  }
  return <div className={`td ${p.tone === "amber" ? "amber" : "muted"}`}>{p.text}</div>;
}

function Chip({ d }: { d: Day }) {
  const [label, je] = d.chip.split(" · ");
  return (
    <span className={`chip ${d.state}`}>
      {label}
      {je && <>{" · "}<span className="link">{je}</span></>}
    </span>
  );
}

function DayBlock({ d, selected, onSelect }: { d: Day; selected: boolean; onSelect: (newTab: boolean) => void }) {
  return (
    <div className={`grid dayblock${selected ? " sel" : ""}`} data-route={d.total.net !== null ? `journal:${d.id}` : undefined} data-route-label={`${d.date} · Sales journal`} onClick={(e) => onSelect(e.metaKey || e.ctrlKey)} style={{ ["--rows" as string]: d.lines.length + 1 }}>
      <div className="daycell">
        <div><span className="wd">{d.weekday}</span><span className="dt">{d.date}</span></div>
        <Chip d={d} />
      </div>
      {d.lines.map((l) => (
        <div className="row-total" key={l.processor}>
          <div className="td"><Proc name={l.processor} /></div>
          <div className="td mono muted">{l.account}</div>
          <PaidOut p={l.paidOut} />
          <Num v={l.orders} cls="mono" />
          <Num v={l.net} cls="net" />
          <Tie tie={l.tie} />
        </div>
      ))}
      <div className="row-total row-last">
        <div className="td bold">Total</div>
        <div className="td" />
        <div className="td" />
        <Num v={d.total.orders} cls="mono" />
        <Num v={d.total.net} cls="net bold" />
        <Tie tie={d.total.tie} />
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export function DailySales({ active, sidebarHidden, toggleSidebar, onOpenJournal }: { active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpenJournal: (dayId: string, newTab: boolean) => void }) {
  const [tab, setTab] = useState<string>("all");
  const [selected, setSelected] = useState("dec-7");
  const [filters, setFilters] = useState<Filter[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [starred, setStarred] = useState(false);

  // "F" opens the filter menu, as in Linear (only in the visible tab).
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

  /** Add, toggle or replace values of one field's filter. */
  function setValues(field: string, values: string[], mode: "toggle" | "only") {
    setSaved(false);
    setFilters((fs) => {
      const cur = fs.find((f) => f.field === field);
      const single = fieldOf(field).single;
      if (!cur) return [...fs, { field, op: "is", values }];
      let next = values;
      if (mode === "toggle" && !single) {
        const v = values[0];
        next = cur.values.includes(v) ? cur.values.filter((x) => x !== v) : [...cur.values, v];
      }
      if (!next.length) return fs.filter((f) => f.field !== field);
      return fs.map((f) => (f.field === field ? { ...f, values: next } : f));
    });
  }
  const update = (field: string, patch: Partial<Filter>) => { setSaved(false); setFilters((fs) => fs.map((f) => (f.field === field ? { ...f, ...patch } : f))); };
  const remove = (field: string) => { setSaved(false); setFilters((fs) => fs.filter((f) => f.field !== field)); };

  const filtered = useMemo(() => applyFilters(days, filters).map(retotal), [filters]);
  const match = (d: Day, key: string) =>
    key === "all" ? true : key === "posted" ? d.state === "posted" || d.state === "reconciled" : d.state === key;
  const visible = filtered.filter((d) => match(d, tab));
  const hidden = days.length - filtered.length;

  const built = visible.filter((d) => d.total.orders !== null);
  const footer = {
    orders: fmtInt(built.reduce((s, d) => s + num(d.total.orders), 0)),
    net: fmtMoney(built.reduce((s, d) => s + num(d.total.net), 0)),
  };
  const rangeLabel = visible.length ? `${visible[visible.length - 1].date} – ${visible[0].date.replace("Dec ", "")}` : "—";

  return (
    <main className="main">
        <Topbar
          sidebarHidden={sidebarHidden}
          toggleSidebar={toggleSidebar}
          crumbs={[
            { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
            { icon: Icon.chart, label: "Daily sales", cls: "ds" },
          ]}
          starred={starred}
          onStar={() => setStarred((v) => !v)}
        >
            <label className="search">
              {Icon.search}
              <input placeholder="Search order, payout, amount" />
              <kbd>⌘K</kbd>
            </label>
            <button className="btn lg">Run now <span className="meta">· 08:02</span></button>
            <button className="btn lg primary">{Icon.sparkle}Ask Blade</button>
        </Topbar>

        <div className="content">
          <div className="sheet">
            <div className="sheet-head">
              <div className="toolbar">
                <div className="vtabs" role="tablist">
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      role="tab"
                      aria-selected={tab === t.key}
                      className={`vtab${tab === t.key ? " on" : ""}`}
                      title={`${filtered.filter((d) => match(d, t.key)).length} days`}
                      onClick={() => setTab(t.key)}
                    >
                      {t.label}
                    </button>
                  ))}
                  <button className="icon-btn newview" aria-label="New view" data-tip="New view" data-kbd="">{Icon.newView}</button>
                </div>
                <div className="filters">
                  <AddFilterMenu
                    open={menuOpen}
                    setOpen={setMenuOpen}
                    scope={days}
                    filters={filters}
                    setValues={setValues}
                    anchor={
                      <button
                        className={`round-btn${menuOpen || filters.length ? " on" : ""}`}
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Filter"
                        aria-expanded={menuOpen}
                        data-tip="Filter"
                        data-kbd="F"
                      >
                        {Icon.filterLines}
                        {filters.length > 0 && <span className="round-badge">{filters.length}</span>}
                      </button>
                    }
                  />
                  <span className="vsep" />
                  <button className="btn">{Icon.upload}Export</button>
                  <button className="btn">{Icon.post}Post</button>
                </div>
              </div>

              {filters.length > 0 && (
                <div className="fbar-wrap"><div className="fbar">
                  <div className="fchips">
                    {filters.map((f) => (
                      <FilterChip
                        key={f.field}
                        f={f}
                        scope={days}
                        onOp={(op) => update(f.field, { op })}
                        onValues={(v, mode) => setValues(f.field, v, mode)}
                        onRemove={() => remove(f.field)}
                      />
                    ))}
                    <AddFilterMenu
                      open={addOpen}
                      setOpen={setAddOpen}
                      align="left"
                      scope={days}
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

              <div className="grid thead">
                <div className="th day">Day</div>
                <div className="th span grp" style={{ gridColumn: "span 3" }}>Channel</div>
                <div className="th span grp" style={{ gridColumn: "span 2" }}>Sales</div>
                <div className="th tie grp th-tip">Tie-out<Tip k="tieOut" /></div>
                <div className="th">Processor</div>
                <div className="th th-tip">Settles to<Tip k="settlesTo" /></div>
                <div className="th th-tip">Paid out in<Tip k="paidOutIn" /></div>
                <div className="th r grp">Orders</div>
                <div className="th r th-tip">Net sales<Tip k="netSales" /></div>
              </div>
            </div>

            <div className="table">
              {visible.length === 0 && <div className="empty">No days match these filters.</div>}
              {visible.map((d) => (
                <DayBlock key={d.id} d={d} selected={selected === d.id} onSelect={(nt) => { setSelected(d.id); if (d.total.net !== null) onOpenJournal(d.id, nt); }} />
              ))}

              <div className="grid tfoot">
                <div className="td lbl">Total · {rangeLabel}</div>
                <div className="td r mono">{footer.orders}</div>
                <div className="td r net bold">{footer.net}</div>
                <div className="td tiecol" />
              </div>
            </div>

            {filters.length > 0 && hidden > 0 && (
              <div className="hidden-note">
                <b>{hidden} {hidden === 1 ? "day" : "days"}</b>&nbsp;hidden by filters
                <button onClick={() => setFilters([])}>Clear filters {Icon.x}</button>
              </div>
            )}
          </div>
        </div>
      </main>
  );
}
