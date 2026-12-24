"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { AREAS, PAGES, Topbar, baseOf, defOf, isBank, isDeck, isJournal, isPayout, isPJ, isReport, isSM, type Area, type PageKey, type Route } from "./chrome";
import { AskRonin, DeckView, DecksHome, ReportsHome, ReportView } from "./Reports";
import { TEMPLATE_IDS } from "./reportsData";
import { DailySales } from "./DailySales";
import { SalesDayPage } from "./SalesDayPage";
import { SalesToast, SearchDialog } from "./salesParts";
import { dayIdFor } from "./salesDays";
import { payouts } from "./payouts";
import { AllPayouts } from "./AllPayouts";
import { PayoutDetail } from "./PayoutDetail";
import { Posting } from "./Posting";
import { PayoutJournal } from "./PayoutJournal";
import { SalesMatch } from "./SalesMatch";
import { SalesMatchDetail } from "./SalesMatchDetail";
import { BankRec } from "./BankRec";
import { BankLinePage } from "./BankLinePage";
import { SettingsModal } from "./Settings";
import { installSounds } from "./sounds";
import { SideNav } from "./SideNav";

/* ---------- tab model ---------- */

type Tab = { id: number; page: Route; back: Route[]; fwd: Route[] };
let nextId = 2;

/* ---------- window tab strip ---------- */

type Split = { a: number; b: number; ratio: number };

function TabStrip({ tabs, activeId, split, onSelect, onClose, onNew, onBack, onFwd, canBack, canFwd, onReorder, onDragTab, onMenu, onUnsplit }: {
  tabs: Tab[]; activeId: number; split: Split | null;
  onSelect: (id: number) => void; onClose: (id: number) => void; onNew: () => void;
  onBack: () => void; onFwd: () => void; canBack: boolean; canFwd: boolean;
  onReorder: (from: number, to: number) => void;
  onDragTab: (id: number | null) => void;
  onMenu: (id: number, x: number, y: number) => void;
  onUnsplit: () => void;
}) {
  const drag = useRef<number | null>(null);
  const tabEl = (t: Tab, i: number) => {
    const def = defOf(t.page);
    const on = t.id === activeId;
    return (
      <div
        key={t.id}
        role="tab"
        aria-selected={on}
        className={`wtab${on ? " on" : ""}`}
        onMouseDown={(e) => { if (e.button === 0) onSelect(t.id); }}
        onAuxClick={(e) => { if (e.button === 1) onClose(t.id); }}
        onContextMenu={(e) => { e.preventDefault(); onMenu(t.id, e.clientX, e.clientY); }}
        draggable
        onDragStart={(e) => { drag.current = i; e.dataTransfer.effectAllowed = "move"; onDragTab(t.id); }}
        onDragEnd={() => onDragTab(null)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => { if (drag.current !== null && drag.current !== i) onReorder(drag.current, i); drag.current = null; onDragTab(null); }}
        title={def.label}
      >
        <span className="wtab-ico" style={def.tint ? { color: def.tint } : undefined}>{def.icon}</span>
        <span className="wtab-label">{def.label}</span>
        {tabs.length > 1 && (
          <button
            className="wtab-x"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onClose(t.id); }}
            aria-label={`Close ${def.label}`}
          >
            {Icon.x}
          </button>
        )}
      </div>
    );
  };
  return (
    <div className="winbar">
      <div className="winbar-nav">
        <button className="wb-btn" onClick={onBack} disabled={!canBack} aria-label="Back" data-tip="Back" data-kbd="⌘[">{Icon.arrowL}</button>
        <button className="wb-btn" onClick={onFwd} disabled={!canFwd} aria-label="Forward" data-tip="Forward" data-kbd="⌘]">{Icon.arrowR}</button>
      </div>
      <div className="wtabs" role="tablist">
        {tabs.map((t, i) => {
          if (split && t.id === split.b) return null;
          if (split && t.id === split.a) {
            const bi = tabs.findIndex((x) => x.id === split.b);
            const on = activeId === split.a || activeId === split.b;
            return (
              <div key={`split-${t.id}`} className={`wtab-split${on ? " on" : ""}`} role="group" aria-label="Split view">
                {tabEl(t, i)}
                <button className="wtab-split-ico" onClick={onUnsplit} aria-label="Close split view" data-tip="Close split view" data-kbd="⌘\">{Icon.split}</button>
                {tabEl(tabs[bi], bi)}
              </div>
            );
          }
          return tabEl(t, i);
        })}
        <button className="wb-btn plus" onClick={onNew} aria-label="New tab" data-tip="New tab" data-kbd="⌘T">{Icon.plus}</button>
      </div>
    </div>
  );
}

/* ---------- new tab + placeholder pages ---------- */

const DESTS = (Object.keys(PAGES) as PageKey[]).filter((k) => k !== "new");

function NewTab({ active, onGo, sidebarHidden, toggleSidebar }: { active: boolean; onGo: (p: PageKey) => void; sidebarHidden: boolean; toggleSidebar: () => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (active) input.current?.focus(); }, [active]);
  const list = DESTS.filter((k) => PAGES[k].label.toLowerCase().includes(q.toLowerCase()) || (PAGES[k].section ?? "").toLowerCase().includes(q.toLowerCase()));

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, list.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    if (e.key === "Enter" && list[sel]) onGo(list[sel]);
  }

  return (
    <main className="main">
      <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar} crumbs={[{ icon: Icon.plus, label: "New tab" }]} />
      <div className="newtab">
        <div className="newtab-card">
          <div className="lm-search newtab-search">
            {Icon.search}
            <input ref={input} value={q} placeholder="Go to a page…" onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey} />
          </div>
          <div className="lm-list">
            {list.length === 0 && <div className="lm-empty">No pages match</div>}
            {list.map((k, i) => (
              <div key={k} className={`lm-item${i === sel ? " active" : ""}`} onMouseEnter={() => setSel(i)} onClick={() => onGo(k)}>
                <span className="lm-icon muted" style={PAGES[k].tint ? { color: PAGES[k].tint } : undefined}>{PAGES[k].icon}</span>
                <span className="lm-label">
                  {PAGES[k].section && <><span className="lm-path">{PAGES[k].section}</span><span className="lm-chev">›</span></>}
                  {PAGES[k].label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function Placeholder({ page, sidebarHidden, toggleSidebar, onGo }: { page: PageKey; sidebarHidden: boolean; toggleSidebar: () => void; onGo: (p: PageKey) => void }) {
  const def = PAGES[page];
  const crumbs = [
    ...(def.section ? [{ icon: AREAS.find((a) => a.key === def.area)?.icon ?? Icon.payouts, label: def.section, cls: "o2c" }] : []),
    { icon: def.icon, label: def.label },
  ];
  return (
    <main className="main">
      <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar} crumbs={crumbs} />
      <div className="placeholder">
        <span className="placeholder-ico">{def.icon}</span>
        <div className="placeholder-title">{def.label}</div>
        <div className="placeholder-sub">This screen isn&apos;t in the prototype yet.</div>
        <button className="btn" onClick={() => onGo("daily-sales")}>{Icon.chart}Go to Daily sales</button>
      </div>
    </main>
  );
}

/* ---------- shell ---------- */

export default function Page() {
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, page: "daily-sales", back: [], fwd: [] }]);
  const [activeId, setActiveId] = useState(1);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const active = tabs.find((t) => t.id === activeId)!;
  const toggleSidebar = () => setSidebarHidden((h) => !h);

  // Split view: two tabs side by side. activeId is the focused side.
  const [split, setSplit] = useState<Split | null>(null);
  const [dragTab, setDragTab] = useState<number | null>(null);
  const [dropSide, setDropSide] = useState<"left" | "right" | null>(null);
  const [menu, setMenu] = useState<{ id: number; x: number; y: number } | null>(null);
  const [rowMenu, setRowMenu] = useState<{ route: Route; label: string; x: number; y: number; el: HTMLElement } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const gAt = useRef(0); // when G was pressed: G then D, P or M goes to a page
  const prevActive = useRef(1);
  const panesRef = useRef<HTMLDivElement>(null);
  const inSplit = !!split && (activeId === split.a || activeId === split.b);
  const visible = inSplit ? [split!.a, split!.b] : [activeId];

  function select(id: number) {
    if (id !== activeId) prevActive.current = activeId;
    setActiveId(id);
  }

  /** Put tab `id` in a split with what's on screen now. side = where `id` goes. */
  function splitWith(id: number, side: "left" | "right" = "right") {
    let other = id !== activeId ? activeId : tabs.some((t) => t.id === prevActive.current && t.id !== id) ? prevActive.current : -1;
    if (inSplit && (id === split!.a || id === split!.b)) return;
    let list = tabs;
    const created = other === -1;
    if (other === -1) {
      other = nextId++;
      list = [...tabs, { id: other, page: "new" as Route, back: [], fwd: [] }];
    }
    const [a, b] = side === "right" ? [other, id] : [id, other];
    // keep the pair next to each other in the strip
    const rest = list.filter((t) => t.id !== b);
    const ai = rest.findIndex((t) => t.id === a);
    rest.splice(ai + 1, 0, list.find((t) => t.id === b)!);
    setTabs(rest);
    setSplit({ a, b, ratio: 0.5 });
    // a freshly made empty side gets focus so you can pick its page straight away
    select(created ? other : id);
  }
  /** Open a page in a new tab beside the one in focus (it replaces the other side if a split is already on screen). */
  function openInSplit(page: Route) {
    const id = nextId++;
    const keep = activeId;
    setTabs((ts) => {
      const next = [...ts];
      next.splice(next.findIndex((t) => t.id === keep) + 1, 0, { id, page, back: [], fwd: [] });
      return next;
    });
    setSplit((sp) => ({ a: keep, b: id, ratio: sp && inSplit ? sp.ratio : 0.5 }));
    select(id);
  }
  const unsplit = () => setSplit(null);
  const swap = () => setSplit((sp) => (sp ? { ...sp, a: sp.b, b: sp.a } : sp));

  function startResize(e: React.PointerEvent) {
    const el = panesRef.current;
    if (!el) return;
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const r = Math.min(0.75, Math.max(0.25, (ev.clientX - rect.left) / rect.width));
      setSplit((sp) => (sp ? { ...sp, ratio: r } : sp));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.classList.remove("resizing"); };
    document.body.classList.add("resizing");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function newTab(page: Route = "new") {
    const id = nextId++;
    setTabs((ts) => {
      const i = ts.findIndex((t) => t.id === activeId);
      const next = [...ts];
      // a new tab opened from a split goes after the pair, not between them
      const after = split && (activeId === split.a || activeId === split.b) ? Math.max(ts.findIndex((t) => t.id === split.a), ts.findIndex((t) => t.id === split.b)) : i;
      next.splice(after + 1, 0, { id, page, back: [], fwd: [] });
      return next;
    });
    select(id);
  }

  function closeTab(id: number) {
    if (split && (id === split.a || id === split.b)) setSplit(null);
    setTabs((ts) => {
      if (ts.length === 1) return ts;
      const i = ts.findIndex((t) => t.id === id);
      const next = ts.filter((t) => t.id !== id);
      if (id === activeId) setActiveId(next[Math.max(0, i - 1)].id);
      return next;
    });
  }

  function go(page: Route, inNewTab = false) {
    // Settings opens as a modal over the current page, as in Linear.
    if (page === "settings") return setSettingsOpen(true);
    if (inNewTab) return newTab(page);
    setTabs((ts) => ts.map((t) => (t.id !== activeId || t.page === page ? t : { ...t, page, back: [...t.back, t.page], fwd: [] })));
  }
  const back = () => setTabs((ts) => ts.map((t) => (t.id !== activeId || !t.back.length ? t : { ...t, page: t.back[t.back.length - 1], back: t.back.slice(0, -1), fwd: [t.page, ...t.fwd] })));
  const fwd = () => setTabs((ts) => ts.map((t) => (t.id !== activeId || !t.fwd.length ? t : { ...t, page: t.fwd[0], fwd: t.fwd.slice(1), back: [...t.back, t.page] })));

  // Right-click on a list row (anything with data-route) offers Open / new tab / split view.
  useEffect(() => {
    const onCtx = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-route]");
      if (!el || !el.dataset.route) return;
      e.preventDefault();
      setRowMenu({ route: el.dataset.route as Route, label: el.dataset.routeLabel ?? "", x: Math.min(e.clientX, window.innerWidth - 240), y: Math.min(e.clientY, window.innerHeight - 140), el });
    };
    document.addEventListener("contextmenu", onCtx);
    return () => document.removeEventListener("contextmenu", onCtx);
  }, []);
  useEffect(() => {
    if (!rowMenu) return;
    rowMenu.el.classList.add("ctx-target");
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setRowMenu(null); };
    window.addEventListener("keydown", onKey);
    return () => { rowMenu.el.classList.remove("ctx-target"); window.removeEventListener("keydown", onKey); };
  }, [rowMenu]);

  // Keyboard: [ sidebar, ⌘T / Ctrl+T new tab, ⌘W close, ⌘[ / ⌘] history, Ctrl+Tab cycle.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;
      if (document.querySelector("dialog[open]")) return;
      const jump = !mod && !e.altKey && !typing && !settingsOpen && Date.now() - gAt.current < 1000 ? ({ d: "daily-sales", p: "payouts", m: "sales-match" } as Record<string, PageKey>)[e.key.toLowerCase()] : undefined;
      gAt.current = !mod && !typing && e.key.toLowerCase() === "g" ? Date.now() : 0;
      if (jump) { e.preventDefault(); return go(jump); }
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); return setSearchOpen(true); }
      if (!mod && !e.altKey && !typing && e.key === "[") toggleSidebar();
      else if (mod && e.key.toLowerCase() === "t") { e.preventDefault(); newTab(); }
      else if (mod && e.key === ",") { e.preventDefault(); setSettingsOpen(true); }
      else if (mod && e.key.toLowerCase() === "w") { e.preventDefault(); closeTab(activeId); }
      else if (mod && e.key === "\\") { e.preventDefault(); if (inSplit) unsplit(); else splitWith(activeId, "left"); }
      else if (e.key === "Escape" && menu) setMenu(null);
      else if (mod && e.key === "[") { e.preventDefault(); back(); }
      else if (mod && e.key === "]") { e.preventDefault(); fwd(); }
      else if (e.ctrlKey && e.key === "Tab") {
        e.preventDefault();
        const i = tabs.findIndex((x) => x.id === activeId);
        select(tabs[(i + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => installSounds(), []);

  const common = { sidebarHidden, toggleSidebar };

  return (
    <div className={`shell${sidebarHidden ? " no-sidebar" : ""}`}>
      <div className="shell-body">
      <SideNav hidden={sidebarHidden} current={baseOf(active.page)} onGo={go} onSearch={() => setSearchOpen(true)} />
      <div className="stage">
        {/* Linear web: the nav runs full height from the top; tabs sit over the main area, on the nav header line. */}
        <TabStrip
          tabs={tabs}
          activeId={activeId}
          split={split}
          onSelect={select}
          onDragTab={(id) => { setDragTab(id); if (id === null) setDropSide(null); }}
          onMenu={(id, x, y) => setMenu({ id, x, y })}
          onUnsplit={unsplit}
          onClose={closeTab}
          onNew={() => newTab()}
          onBack={back}
          onFwd={fwd}
          canBack={active.back.length > 0}
          canFwd={active.fwd.length > 0}
          onReorder={(from, to) => setTabs((ts) => { const n = [...ts]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; })}
        />
        <div className={`panes${inSplit ? " split" : ""}`} ref={panesRef}>
          {/* Every tab stays mounted so its filters, scroll and selection survive switching. */}
          {tabs.map((t) => (
            <div
              key={t.id}
              className={`tabpane${inSplit ? " split-pane" : ""}${inSplit && t.id === activeId ? " focus" : ""}`}
              hidden={!visible.includes(t.id)}
              style={inSplit && visible.includes(t.id) ? { order: t.id === split!.a ? 0 : 2, flex: `${t.id === split!.a ? split!.ratio : 1 - split!.ratio} 1 0` } : undefined}
              onMouseDownCapture={() => { if (inSplit && t.id !== activeId) select(t.id); }}
            >
              {t.page === "daily-sales" ? (
                <DailySales active={t.id === activeId} onOpenJournal={(d, nt) => go(`journal:${d}`, nt)} {...common} />
              ) : t.page === "payouts" ? (
                <AllPayouts active={t.id === activeId} onOpen={(pid, nt) => go(`payout:${pid}`, nt)} {...common} />
              ) : t.page === "posting" ? (
                <Posting active={t.id === activeId} onOpen={(pid, nt) => go(`pj:${pid}`, nt)} {...common} />
              ) : t.page === "sales-match" ? (
                <SalesMatch active={t.id === activeId} onOpen={(pid, nt) => go(`sm:${pid}`, nt)} {...common} />
              ) : t.page === "bank-rec" ? (
                <BankRec active={t.id === activeId && !settingsOpen} onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : isBank(t.page) ? (
                <BankLinePage id={t.page.slice(5)} active={t.id === activeId && !settingsOpen} onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : isSM(t.page) ? (
                <SalesMatchDetail key={t.page} id={t.page.slice(3)} active={t.id === activeId} onBack={() => go("sales-match")} onOpenDailySales={(d) => go(d ? `journal:${dayIdFor(d, payouts.find((p) => p.id === (t.page as string).slice(3))?.processor)}` : "daily-sales")}
                  onOpenJournal={() => go(`pj:${(t.page as string).slice(3)}`)} onOpenPayout={() => go(`payout:${(t.page as string).slice(3)}`)} onOpenMatch={(mid, nt) => go(`sm:${mid}`, nt)} {...common} />
              ) : isPJ(t.page) ? (
                <PayoutJournal id={t.page.slice(3)} active={t.id === activeId} onBack={() => go("posting")} onOpenPayout={() => go(`payout:${(t.page as string).slice(3)}`)} {...common} />
              ) : isPayout(t.page) ? (
                <PayoutDetail id={t.page.slice(7)} active={t.id === activeId} onBack={() => go("payouts")} onOpenJournal={() => go("daily-sales")} {...common} />
              ) : isJournal(t.page) ? (
                <SalesDayPage key={t.page} dayId={t.page.slice(8)} onOpenDailySales={() => go("daily-sales")} {...common} />
              ) : t.page === "ai-ask" ? (
                <AskRonin onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : t.page === "rep-overview" ? (
                <ReportsHome onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : t.page === "rep-decks" ? (
                <DecksHome onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : (TEMPLATE_IDS as readonly string[]).includes(t.page) ? (
                <ReportView key={t.page} id={t.page} active={t.id === activeId} onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : isReport(t.page) ? (
                <ReportView key={t.page} id={t.page.slice(7)} active={t.id === activeId} onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : isDeck(t.page) ? (
                <DeckView key={t.page} id={t.page.slice(5)} onOpen={(r, nt) => go(r, nt)} {...common} />
              ) : t.page === "new" ? (
                <NewTab active={t.id === activeId} onGo={(p) => go(p)} {...common} />
              ) : (
                <Placeholder page={t.page as PageKey} onGo={(p) => go(p)} {...common} />
              )}
            </div>
          ))}
          {inSplit && (
            <div className="split-divider" style={{ order: 1 }} onPointerDown={startResize} onDoubleClick={() => setSplit((sp) => (sp ? { ...sp, ratio: 0.5 } : sp))}
              role="separator" aria-orientation="vertical" aria-label="Resize split view" title="Drag to resize · double-click to reset">
              <span />
            </div>
          )}
          {dragTab !== null && (
            <div className="split-drop" onDragLeave={(e) => { if (e.currentTarget === e.target) setDropSide(null); }}>
              {(["left", "right"] as const).map((side) => (
                <div
                  key={side}
                  className={`split-zone ${side}${dropSide === side ? " on" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDropSide(side); }}
                  onDrop={(e) => { e.preventDefault(); splitWith(dragTab, side); setDragTab(null); setDropSide(null); }}
                >
                  <span className="split-zone-label">{Icon.split}Open in split view</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>

      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} onGo={(p) => go(p)} />}
      <SalesToast />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {rowMenu && (() => {
        const item = (label: string, icon: React.ReactNode, kbd: string | null, fn: () => void) => (
          <div className="lm-item" role="menuitem" onClick={() => { fn(); setRowMenu(null); }}>
            <span className="lm-ico">{icon}</span><span className="lm-label">{label}</span>{kbd && <kbd className="lm-kbd">{kbd}</kbd>}
          </div>
        );
        return (
          <>
            <div className="ctx-scrim" onMouseDown={() => setRowMenu(null)} onContextMenu={(e) => { e.preventDefault(); setRowMenu(null); }} />
            <div className="lm-menu ctx-menu row-menu" style={{ left: rowMenu.x, top: rowMenu.y }} role="menu" aria-label={rowMenu.label}>
              {rowMenu.label && <div className="row-menu-title">{rowMenu.label}</div>}
              <div className="lm-list">
                {item("Open", Icon.linkArrow, null, () => go(rowMenu.route))}
                {item("Open in new tab", Icon.plus, "⌘ Click", () => go(rowMenu.route, true))}
                {item("Open in split view", Icon.split, null, () => openInSplit(rowMenu.route))}
              </div>
            </div>
          </>
        );
      })()}

      {menu && (() => {
        const inThis = !!split && (menu.id === split.a || menu.id === split.b);
        const item = (label: string, kbd: string | null, fn: () => void) => (
          <div className="lm-item" onClick={() => { fn(); setMenu(null); }}><span className="lm-label">{label}</span>{kbd && <kbd className="lm-kbd">{kbd}</kbd>}</div>
        );
        return (
          <>
            <div className="ctx-scrim" onMouseDown={() => setMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMenu(null); }} />
            <div className="lm-menu ctx-menu" style={{ left: menu.x, top: menu.y }} role="menu">
              <div className="lm-list">
                {inThis ? (
                  <>
                    {item("Swap sides", null, swap)}
                    {item("Close split view", "⌘\\", unsplit)}
                  </>
                ) : item("Open in split view", menu.id === activeId ? "⌘\\" : null, () => splitWith(menu.id, "right"))}
                {item("Duplicate tab", null, () => newTab(tabs.find((t) => t.id === menu.id)!.page))}
                <div className="lm-sep" />
                {item("Close tab", "⌘W", () => closeTab(menu.id))}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
