"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { PAGES, type PageKey } from "./chrome";

/* Side nav with Razorpay Blade's interaction model and our Linear look.
   - L1: the main list. Items with sub-pages are "L2 triggers" (chevron).
   - Being on a page inside a trigger collapses L1 to a 56px icon rail and shows that trigger's
     pages in an L2 panel beside it (headed by the trigger's title). Route-driven, as in Blade.
   - Hovering the rail expands L1 at once as an overlay above L2; it collapses 150ms after the
     pointer leaves. After a trigger click, hover-expand is held off for 500ms (no flicker).
   - Clicking an L1 leaf (Today, Settings…) closes L2 and brings the full L1 list back.
   - L3: an accordion inside L2 (Payouts → All payouts / Journal entries / Reconciliation). */

// Linear: 48px rail + 244px panel = 292 (measured live in Search, Dec 11).
const NAV_W_DEFAULT = 292, NAV_W_MIN = 248, NAV_W_MAX = 400, NAV_W_KEY = "blade.navWidth.v3";
const L1_EXIT_HOVER_DELAY = 150;
const HOVER_AGAIN_DELAY = 500;

type Leaf = { page: PageKey; count?: string };
type L3 = { label: string; icon: React.ReactNode; children: Leaf[] };
type Section = { title?: string; items: (Leaf | L3)[] };
type L1Item = { key: string; label: string; icon: React.ReactNode; page?: PageKey; count?: string; dot?: boolean; home?: PageKey; sections?: Section[] };

const isL3 = (x: Leaf | L3): x is L3 => "children" in x;

const NAV: L1Item[] = [
  { key: "today", label: "Today", icon: Icon.today, page: "today" },
  { key: "review", label: "Review", icon: Icon.review, page: "review", count: "7", dot: true },
  { key: "close", label: "Close", icon: Icon.close, page: "close", count: "Dec · 1/5" },
  {
    key: "o2c", label: "Order to cash", icon: Icon.o2c, home: "daily-sales",
    sections: [{ items: [
      { page: "daily-sales" },
      { label: "Payouts", icon: Icon.payouts, children: [{ page: "payouts", count: "2" }, { page: "posting", count: "4" }, { page: "sales-match", count: "6" }] },
      { page: "clearing" },
    ] }],
  },
  { key: "books", label: "Books", icon: Icon.bank, home: "bank-rec", sections: [{ items: [{ page: "bank-rec" }, { page: "journals" }] }] },
  {
    key: "reports", label: "Reports", icon: Icon.reports, home: "rep-overview",
    sections: [
      { items: [{ page: "rep-overview" }] },
      { title: "Financial statements", items: [{ page: "pnl" }, { page: "balance-sheet" }, { page: "cash-flow" }] },
      { title: "Sales", items: [{ page: "sales-channel" }, { page: "payout-aging" }, { page: "fees-refunds" }] },
      { title: "Saved", items: [{ page: "month-pack" }] },
    ],
  },
  { key: "ai", label: "AI dashboard", icon: Icon.sparkle, home: "ai-ask", sections: [{ items: [{ page: "ai-ask" }, { page: "ai-insights", count: "4" }, { page: "ai-anomalies", count: "3" }, { page: "ai-forecasts" }] }] },
];
const FOOTER: L1Item[] = [
  { key: "integrations", label: "Integrations", icon: Icon.plug, page: "integrations" },
  { key: "rules", label: "Rules", icon: Icon.rules, page: "rules" },
  { key: "settings", label: "Settings", icon: Icon.settings, page: "settings" },
];

const pagesOf = (t: L1Item): PageKey[] =>
  (t.sections ?? []).flatMap((s) => s.items.flatMap((x) => (isL3(x) ? x.children.map((c) => c.page) : [x.page])));

const chevRight = <svg className="sn-chev" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2.8L6.2 5 4 7.2" /></svg>;

export function SideNav({ hidden, current, onGo, onSearch }: {
  hidden: boolean; current: PageKey; onGo: (p: PageKey, newTab: boolean) => void; onSearch: () => void;
}) {
  const trigger = NAV.find((t) => t.sections && pagesOf(t).includes(current)) ?? null;
  const collapsed = !!trigger;
  const [hovered, setHovered] = useState(false);
  const [l3Open, setL3Open] = useState<Record<string, boolean>>({});
  const [secShut, setSecShut] = useState<Record<string, boolean>>({});
  const [width, setWidth] = useState(NAV_W_DEFAULT);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    const v = Number(localStorage.getItem(NAV_W_KEY));
    if (v >= NAV_W_MIN && v <= NAV_W_MAX) setWidth(v);
  }, []);
  // The window tab bar sits above the nav and lines its tabs up with the nav's right edge.
  useEffect(() => { document.documentElement.style.setProperty("--sn-w", `${hidden ? 0 : width}px`); }, [width, hidden]);
  const saveWidth = (v: number) => { setWidth(v); try { localStorage.setItem(NAV_W_KEY, String(v)); } catch { /* private mode */ } };
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const x0 = e.clientX, w0 = width;
    let w = w0;
    setDragging(true);
    document.body.classList.add("resizing", "nav-resizing");
    const move = (ev: MouseEvent) => { w = Math.min(NAV_W_MAX, Math.max(NAV_W_MIN, Math.round(w0 + ev.clientX - x0))); setWidth(w); };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("resizing", "nav-resizing");
      setDragging(false);
      saveWidth(w);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };
  const blockUntil = useRef(0);
  const leaveTimer = useRef<number | null>(null);

  // Route change: drop any temporary hover expansion.
  useEffect(() => { setHovered(false); }, [trigger?.key]);

  const clearLeave = () => { if (leaveTimer.current) { window.clearTimeout(leaveTimer.current); leaveTimer.current = null; } };
  const onOver = () => {
    clearLeave();
    if (collapsed && !hovered && Date.now() > blockUntil.current) setHovered(true);
  };
  const onLeave = () => {
    if (!collapsed || !hovered) return;
    clearLeave();
    leaveTimer.current = window.setTimeout(() => setHovered(false), L1_EXIT_HOVER_DELAY);
  };

  const go = (page: PageKey, e: React.MouseEvent) => { e.preventDefault(); onGo(page, e.metaKey || e.ctrlKey); };
  const clickL1 = (t: L1Item, e: React.MouseEvent) => {
    e.preventDefault();
    clearLeave();
    setHovered(false);
    if (t.sections) {
      blockUntil.current = Date.now() + HOVER_AGAIN_DELAY;
      if (trigger?.key !== t.key) onGo(t.home!, e.metaKey || e.ctrlKey);
    } else onGo(t.page!, e.metaKey || e.ctrlKey);
  };

  const l1Row = (t: L1Item) => {
    const active = t.sections ? trigger?.key === t.key : current === t.page;
    return (
      <a
        key={t.key}
        href="#"
        className={`sn-item${active ? " active" : ""}${t.sections ? " trigger" : ""}`}
        onClick={(e) => clickL1(t, e)}
        onAuxClick={(e) => { if (e.button === 1) { e.preventDefault(); onGo(t.page ?? t.home!, true); } }}
        aria-current={active ? "page" : undefined}
        title={collapsed && !hovered ? t.label : undefined}
        onFocus={(e) => { if (collapsed && e.currentTarget.matches(":focus-visible")) setHovered(true); }}
      >
        <span className="sn-ico">{t.icon}{t.dot && <span className="sn-dot" aria-hidden />}</span>
        <span className="sn-label">{t.label}</span>
        {t.count && <span className="sn-count">{t.count}</span>}
        {t.sections && chevRight}
      </a>
    );
  };

  const leaf = (l: Leaf, sub = false) => {
    const def = PAGES[l.page];
    return (
      <a
        key={l.page}
        href="#"
        className={`nav-item${current === l.page ? " active" : ""}${sub ? " sub sn-tree" : ""}`}
        onClick={(e) => go(l.page, e)}
        onAuxClick={(e) => { if (e.button === 1) { e.preventDefault(); onGo(l.page, true); } }}
        aria-current={current === l.page ? "page" : undefined}
      >
        {!sub && def.icon}
        <span>{def.label}</span>
        {l.count && <span className="nav-count">{l.count}</span>}
      </a>
    );
  };

  return (
    <aside
      className={`sidebar sn${hidden ? " hidden" : ""}${collapsed ? " collapsed" : ""}${hovered ? " hover" : ""}${dragging ? " dragging" : ""}`}
      style={{ ["--sn-w" as string]: `${width}px` }}
      aria-hidden={hidden}
    >
      {/* L2: the active trigger's pages */}
      {trigger && (
        <div className="sn-l2" onMouseOver={(e) => e.stopPropagation()} aria-label={trigger.label}>
          <div className="sn-l2-head">
            <span className="sn-l2-title">{trigger.label}</span>
            <button className="sn-l2-btn" aria-label={`${trigger.label} options`} data-tip="Options">{Icon.more}</button>
            <button className="sn-l2-btn" aria-label="Search" data-tip="Search" data-kbd="/" onClick={onSearch}>{Icon.search}</button>
          </div>
          <div className="sn-l2-body">
            {trigger.sections!.map((s, si) => (
              <div className="sn-sec" key={si}>
                {s.title && (
                  <button className="sn-sec-title" aria-expanded={!secShut[s.title]} onClick={() => setSecShut((o) => ({ ...o, [s.title!]: !o[s.title!] }))}>
                    {s.title}
                    <svg className={`sn-sec-caret${secShut[s.title] ? " closed" : ""}`} width="8" height="8" viewBox="0 0 8 8" aria-hidden><path d="M1.5 2.5h5L4 5.8z" fill="currentColor" /></svg>
                  </button>
                )}
                {!(s.title && secShut[s.title]) && s.items.map((x) => {
                  if (!isL3(x)) return leaf(x);
                  const open = l3Open[x.label] ?? true;
                  return (
                    <div key={x.label} className="sn-l3">
                      <button className="nav-item sn-l3-trigger" onClick={() => setL3Open((o) => ({ ...o, [x.label]: !open }))} aria-expanded={open}>
                        {x.icon}<span>{x.label}</span><svg className={`sn-l3-caret${open ? "" : " closed"}`} width="8" height="8" viewBox="0 0 8 8" aria-hidden><path d="M1.5 2.5h5L4 5.8z" fill="currentColor" /></svg>
                      </button>
                      {open && <div className="sn-l3-body">{x.children.map((c) => leaf(c, true))}</div>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* L1: full list, or a 56px rail while an L2 is open */}
      <nav className="sn-l1" aria-label="Main" onMouseOver={onOver} onMouseLeave={onLeave}
        onBlur={(e) => { if (collapsed && !e.currentTarget.contains(e.relatedTarget as Node)) setHovered(false); }}>
        <div className="sb-head">
          <button className="sb-ws" data-tip="Coastline Goods · All entities · USD">
            <span className="sb-logo" aria-hidden>
              {/* Blade mark, from getblade.ai/icon.svg */}
              <svg viewBox="0 0 24.6406 24.6406" width="13" height="13"><path fill="#fff" d="M8.21387 3.15918H11.3721V8.21387H13.2676V3.15918H16.4268V0H24.6406V8.21387H21.4814V11.3721H16.4268V13.2676H21.4814V16.4268H24.6406V24.6406H16.4268V21.4814H13.2676V16.4268H11.3721V21.4814H8.21387V24.6406H0V16.4268H3.15918V13.2676H8.21387V11.3721H3.15918V8.21387H0V0H8.21387V3.15918Z" /></svg>
            </span>
            <span className="sb-title">Coastline Goods</span>
            <svg className="sb-ws-caret" width="8" height="8" viewBox="0 0 8 8" aria-hidden><path d="M1.5 2.5h5L4 5.8z" fill="currentColor" /></svg>
          </button>
          <button className="sb-icon" onClick={onSearch} aria-label="Search" data-tip="Search" data-kbd="/">{Icon.search}</button>
        </div>
        <div className="sn-l1-body">{NAV.map(l1Row)}</div>
        <div className="sn-l1-foot">
          {FOOTER.map(l1Row)}
          <div className="sb-me"><span className="sb-avatar">RC</span><span className="sb-me-name">Romeet Chatterjee</span><span className="sb-me-role">Controller</span></div>
        </div>
      </nav>
      <div
        className="sn-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuemin={NAV_W_MIN}
        aria-valuemax={NAV_W_MAX}
        aria-valuenow={width}
        tabIndex={0}
        title="Drag to resize · double-click to reset"
        onMouseDown={startResize}
        onDoubleClick={() => saveWidth(NAV_W_DEFAULT)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            saveWidth(Math.min(NAV_W_MAX, Math.max(NAV_W_MIN, width + (e.key === "ArrowRight" ? 8 : -8))));
          }
        }}
      />
    </aside>
  );
}
