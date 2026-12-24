"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { AskDialog, Num, StatusIcon, type Ask } from "./salesParts";
import { CHANNELS, checkOf, downloadCsv, hasFigures, int, lookOf, nameOf, needsLook, plural, pullAgain, salesDays, statusOf, useSales, type Channel, type SalesDay, type Status } from "./salesDays";

/* Daily sales list: one row per day and channel (Figma · Daily sales). Each row opens its day. */

const STATUSES = [
  { key: "any", label: "Any status", test: () => true },
  { key: "ready", label: "Ready to post", test: (s: Status) => s === "ready" },
  { key: "look", label: "Needs a look", test: needsLook },
] as const;
const DATES = [
  { key: "dec", label: "01/12/2026 – 31/12/2026", test: (d: SalesDay) => d.id.startsWith("2026-12") },
  { key: "nov", label: "01/11/2026 – 30/11/2026", test: (d: SalesDay) => d.id.startsWith("2026-11") },
  { key: "any", label: "Any date", test: () => true },
] as const;
type Filter = { status: (typeof STATUSES)[number]["key"]; dates: (typeof DATES)[number]["key"] };
const NONE: Filter = { status: "any", dates: "dec" };
/* Opening a day replaces the list on screen, so its tab and filter are kept here for the way back. */
let kept: { channel: Channel | null; filter: Filter } = { channel: null, filter: NONE };

/** The filter card under the round button. */
function FilterCard({ anchor, value, onApply, onClose }: { anchor: DOMRect; value: Filter; onApply: (f: Filter) => void; onClose: () => void }) {
  const [f, setF] = useState(value);
  const first = useRef<HTMLSelectElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  return createPortal(
    <>
      <div className="ctx-scrim" onMouseDown={onClose} />
      <form className="ds-filter" role="dialog" aria-label="Filter" style={{ top: anchor.bottom + 6, right: Math.max(8, window.innerWidth - anchor.right) }}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") onClose(); }} onSubmit={(e) => { e.preventDefault(); onApply(f); }}>
        <div className="ds-modal-body">
          <div className="ds-modal-head"><h2>Filter</h2><p>Show only the rows you need.</p></div>
          <label className="ds-field small">Status
            {/* Days that need a look can be from any month, so that choice also opens up the dates. */}
            <select ref={first} value={f.status} onChange={(e) => { const status = e.target.value as Filter["status"]; setF({ status, dates: status === "look" ? "any" : f.status === "look" ? "dec" : f.dates }); }}>
              {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </label>
          <label className="ds-field small">Dates
            <select value={f.dates} onChange={(e) => setF({ ...f, dates: e.target.value as Filter["dates"] })}>
              {DATES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </label>
        </div>
        <div className="ds-modal-foot">
          <button type="button" className="btn" onClick={() => onApply(NONE)}>Clear</button>
          <button type="submit" className="btn primary">Apply</button>
        </div>
      </form>
    </>, document.body);
}

export function DailySales({ active, sidebarHidden, toggleSidebar, onOpenJournal }: {
  active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpenJournal: (dayId: string, newTab: boolean) => void;
}) {
  const s = useSales();
  const [channel, setChannel] = useState(kept.channel);
  const [filter, setFilter] = useState(kept.filter);
  const [card, setCard] = useState<DOMRect | null>(null);
  const [starred, setStarred] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const filterBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { kept = { channel, filter }; }, [channel, filter]);
  const openCard = () => setCard(filterBtn.current!.getBoundingClientRect());

  // "F" opens the filter, only in the visible tab.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || document.querySelector("dialog[open]")) return;
      if (e.key.toLowerCase() === "f") { e.preventDefault(); openCard(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const status = STATUSES.find((x) => x.key === filter.status)!, dates = DATES.find((x) => x.key === filter.dates)!;
  const rows = salesDays.filter((d) => (!channel || d.channel === channel) && dates.test(d) && status.test(statusOf(d, s)));
  const ready = channel || filter.status === "look" ? [] : rows.filter((d) => statusOf(d, s) === "ready");
  const nFilters = Number(filter.status !== NONE.status) + Number(filter.dates !== NONE.dates && filter.status !== "look");
  const sum = (k: "sales" | "discounts" | "shipping" | "tax" | "refunds" | "net") => Math.round(rows.reduce((t, d) => t + d[k], 0) * 100) / 100;

  const exportRows = () => downloadCsv("daily-sales.csv", [
    ["Date", "Channel", "Orders", "Sales", "Discounts", "Shipping", "Tax", "Refunds", "Net sales", "Platform check", "Status"],
    ...rows.map((d) => {
      const has = hasFigures(d);
      return [d.date, d.channel, d.orders ?? "", ...[d.sales, d.discounts, d.shipping, d.tax, d.refunds, d.net].map((v) => (has ? v : "")), checkOf(d), lookOf(statusOf(d, s)).label];
    }),
  ]);

  return (
    <main className="main ds">
      <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar}
        crumbs={[{ icon: Icon.o2c, label: "Order to cash", cls: "je" }, { icon: Icon.chart, label: "Daily sales", cls: "je" }]}
        starred={starred} onStar={() => setStarred((v) => !v)}
        more={[{ label: "Pull again from the platform", onClick: pullAgain }]}>
        <button className="btn" onClick={exportRows}>{Icon.upload}Export</button>
        {ready.length > 0 && <button className="btn primary" onClick={() => setAsk({ kind: "post", days: ready })}>Post {plural(ready.length, "journal")}</button>}
      </Topbar>

      <div className="ds-bar">
        <div className="vtabs" role="tablist" aria-label="Channel">
          {[null, ...CHANNELS].map((c) => (
            <button key={c ?? "all"} role="tab" aria-selected={channel === c} className={`vtab${channel === c ? " on" : ""}`} onClick={() => setChannel(c)}>
              {(c === "Stripe" || c === "PayPal") && <span className="vtab-logo">{PLogo[c]}</span>}{c ?? "All"}
            </button>
          ))}
        </div>
        <button ref={filterBtn} className={`round-btn${card || nFilters ? " on" : ""}`} onClick={openCard} aria-label="Filter" aria-haspopup="dialog" aria-expanded={!!card} data-tip="Filter" data-kbd="F">
          {Icon.filterLines}{nFilters > 0 && <span className="round-badge">{nFilters}</span>}
        </button>
      </div>

      <div className="ds-scroll" tabIndex={-1}>
        <div className="ds-table">
          <div className="ds-row list ds-thead">
            <div className="ds-td">Date</div><div className="ds-td">Channel</div>
            {["Orders", "Sales", "Discounts", "Shipping", "Tax", "Refunds", "Net sales"].map((h) => <div className="ds-td r" key={h}>{h}</div>)}
            <div className="ds-td">Platform check</div><div className="ds-td st">Status</div>
          </div>
          <div className="ds-rows">
            {!rows.length && <div className="ds-none">No days match this filter.</div>}
            {rows.map((d) => {
              const st = statusOf(d, s), look = lookOf(st);
              return (
                <div key={d.id} className={`ds-row list opens${needsLook(st) ? " look" : ""}`} role="link" tabIndex={0} data-route={`journal:${d.id}`} data-route-label={nameOf(d)}
                  onClick={(e) => onOpenJournal(d.id, e.metaKey || e.ctrlKey)} onKeyDown={(e) => { if (e.key === "Enter") onOpenJournal(d.id, e.metaKey || e.ctrlKey); }}>
                  <div className="ds-td">{d.date}</div>
                  <div className="ds-td">{d.channel}</div>
                  {d.orders ? <div className="ds-td r num">{int(d.orders)}</div> : <Num v={null} />}
                  <Num v={d.sales} /><Num v={d.discounts} /><Num v={d.shipping} /><Num v={d.tax} /><Num v={d.refunds} /><Num v={d.net} strong />
                  <div className="ds-td muted">{checkOf(d)}</div>
                  <div className={`ds-td st ${look.tone}`}><StatusIcon mark={look.mark} />{look.label}</div>
                </div>
              );
            })}
          </div>
          <div className="ds-row list ds-total">
            <div className="ds-td lead" style={{ gridColumn: "span 2" }}>Total · {plural(rows.length, "row")}</div>
            <div className="ds-td r num">{int(rows.reduce((t, d) => t + (hasFigures(d) || d.base === "notbuilt" ? d.orders ?? 0 : 0), 0))}</div>
            <Num v={sum("sales")} /><Num v={sum("discounts")} /><Num v={sum("shipping")} /><Num v={sum("tax")} /><Num v={sum("refunds")} /><Num v={sum("net")} strong />
            <div className="ds-td" style={{ gridColumn: "span 2" }} />
          </div>
        </div>
      </div>

      {card && <FilterCard anchor={card} value={filter} onClose={() => { setCard(null); filterBtn.current?.focus(); }} onApply={(f) => { setFilter(f); setCard(null); filterBtn.current?.focus(); }} />}
      {ask && <AskDialog ask={ask} onClose={() => setAsk(null)} />}
    </main>
  );
}
