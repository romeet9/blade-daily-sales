"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import { dayById, nameOf } from "./salesDays";
import { getDeck, getReport, titleOf } from "./reportsData";

/* ---------- page registry ---------- */

export type Area = "o2c" | "reports" | "ai";

export type PageKey =
  | "new"
  // Order to cash
  | "today" | "review" | "close"
  | "daily-sales" | "payouts" | "posting" | "sales-match" | "clearing"
  | "bank-rec" | "journals" | "integrations" | "rules" | "settings"
  // Reports
  | "rep-overview" | "rep-decks" | "pnl" | "balance-sheet" | "cash-flow" | "sales-channel" | "payout-aging" | "fees-refunds" | "month-pack"
  // AI dashboard
  | "ai-ask" | "ai-insights" | "ai-anomalies" | "ai-forecasts";

export type PageDef = { key: PageKey; label: string; icon: React.ReactNode; area?: Area; section?: string; tint?: string };

export const AREAS: { key: Area; label: string; icon: React.ReactNode; home: PageKey; kbd: string }[] = [
  { key: "o2c", label: "Order to cash", icon: Icon.o2c, home: "daily-sales", kbd: "G then O" },
  { key: "reports", label: "Reports", icon: Icon.reports, home: "rep-overview", kbd: "G then R" },
  { key: "ai", label: "AI dashboard", icon: Icon.sparkle, home: "ai-ask", kbd: "G then A" },
];

const o2c = (key: PageKey, label: string, icon: React.ReactNode, section?: string, tint?: string): PageDef => ({ key, label, icon, area: "o2c", section, tint });
const rep = (key: PageKey, label: string, icon: React.ReactNode, section = "Reports"): PageDef => ({ key, label, icon, area: "reports", section });
const ai = (key: PageKey, label: string, icon: React.ReactNode): PageDef => ({ key, label, icon, area: "ai", section: "AI dashboard" });

/** A route is a page key, or "journal:<dayId>" for one day of one channel's sales. */
export type Route = PageKey | `journal:${string}` | `payout:${string}` | `pj:${string}` | `sm:${string}` | `bank:${string}` | `report:${string}` | `deck:${string}`;
export const isReport = (r: Route): r is `report:${string}` => r.startsWith("report:");
export const isDeck = (r: Route): r is `deck:${string}` => r.startsWith("deck:");
export const isJournal = (r: Route): r is `journal:${string}` => r.startsWith("journal:");
export const isPayout = (r: Route): r is `payout:${string}` => r.startsWith("payout:");
export const isSM = (r: Route): r is `sm:${string}` => r.startsWith("sm:");
export const isBank = (r: Route): r is `bank:${string}` => r.startsWith("bank:");
export const isPJ = (r: Route): r is `pj:${string}` => r.startsWith("pj:");
export const baseOf = (r: Route): PageKey => (isReport(r) ? "rep-overview" : isDeck(r) ? "rep-decks" : isJournal(r) ? "daily-sales" : isPayout(r) ? "payouts" : isPJ(r) ? "posting" : isSM(r) ? "sales-match" : isBank(r) ? "bank-rec" : (r as PageKey));
export function defOf(r: Route): PageDef {
  if (isReport(r)) return { key: "rep-overview", label: (() => { const x = getReport(r.slice(7)); return x ? titleOf(x) : "Report"; })(), icon: Icon.sparkle, area: "reports", section: "Reports" };
  if (isDeck(r)) return { key: "rep-decks", label: getDeck(r.slice(5))?.title ?? "Deck", icon: Icon.deck, area: "reports", section: "Decks" };
  if (isPayout(r)) return { key: "payouts", label: r.slice(7), icon: Icon.payouts, area: "o2c", section: "All payouts" };
  if (isSM(r)) return { key: "sales-match", label: `${r.slice(3)} · Matching`, icon: Icon.check, area: "o2c", section: "Matching" };
  if (isPJ(r)) return { key: "posting", label: `BLD-${r.slice(3)}`, icon: Icon.journal, area: "o2c", section: "Journal entries" };
  if (isBank(r)) return { key: "bank-rec", label: r.slice(5), icon: Icon.bank, area: "o2c", section: "Bank reconciliation" };
  if (!isJournal(r)) return PAGES[r];
  const d = dayById(r.slice(8));
  return { key: "daily-sales", label: d ? nameOf(d) : "Daily sales", icon: Icon.bank, area: "o2c", section: "Daily sales" };
}

export const PAGES: Record<PageKey, PageDef> = {
  new: { key: "new", label: "New tab", icon: Icon.plus },
  today: o2c("today", "Today", Icon.today),
  review: o2c("review", "Review", Icon.review),
  close: o2c("close", "Close", Icon.close),
  "daily-sales": o2c("daily-sales", "Daily sales", Icon.chart, "Order to cash", "#d9534f"),
  payouts: o2c("payouts", "All payouts", Icon.list, "Payouts"),
  posting: o2c("posting", "Journal entries", Icon.post, "Order to cash"),
  "sales-match": o2c("sales-match", "Matching", Icon.check, "Order to cash"),
  clearing: o2c("clearing", "Clearing accounts", Icon.scale, "Order to cash"),
  "bank-rec": o2c("bank-rec", "Bank reconciliation", Icon.bank, "Books"),
  journals: o2c("journals", "Journals", Icon.journal, "Books"),
  integrations: o2c("integrations", "Integrations", Icon.plug),
  rules: o2c("rules", "Rules", Icon.rules),
  settings: o2c("settings", "Settings", Icon.settings),

  "rep-overview": rep("rep-overview", "Overview", Icon.today),
  "rep-decks": rep("rep-decks", "Decks", Icon.deck),
  pnl: rep("pnl", "Profit & loss", Icon.reports, "Financial statements"),
  "balance-sheet": rep("balance-sheet", "Balance sheet", Icon.scale, "Financial statements"),
  "cash-flow": rep("cash-flow", "Cash flow", Icon.payouts, "Financial statements"),
  "sales-channel": rep("sales-channel", "Sales by channel", Icon.chart, "Sales"),
  "payout-aging": rep("payout-aging", "Payout aging", Icon.close, "Sales"),
  "fees-refunds": rep("fees-refunds", "Fees & refunds", Icon.journal, "Sales"),
  "month-pack": rep("month-pack", "Month-end pack", Icon.post, "Packs"),

  "ai-ask": ai("ai-ask", "Ask Ronin", Icon.blade),
  "ai-insights": ai("ai-insights", "Insights", Icon.today),
  "ai-anomalies": ai("ai-anomalies", "Anomalies", Icon.review),
  "ai-forecasts": ai("ai-forecasts", "Forecasts", Icon.chart),
};

/* ---------- page header (breadcrumb bar) ---------- */

export type Crumb = { icon: React.ReactNode; label: string; cls?: string; onClick?: () => void };

export function Topbar({ sidebarHidden, toggleSidebar, crumbs, starred, onStar, more, children }: {
  sidebarHidden: boolean; toggleSidebar: () => void; crumbs: Crumb[]; starred?: boolean; onStar?: () => void; more?: { label: string; onClick: () => void }[]; children?: React.ReactNode;
}) {
  const [menu, setMenu] = useState<DOMRect | null>(null);
  return (
    <header className="topbar">
      <div className="crumbs">
        <button
          className="icon-btn"
          onClick={toggleSidebar}
          aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
          data-tip={`${sidebarHidden ? "Show" : "Hide"} sidebar`}
          data-kbd="["
        >
          {Icon.sidebar}
        </button>
        {crumbs.map((c, i) => (
          <span key={c.label} style={{ display: "contents" }}>
            {i > 0 && <span className="crumb-sep">{Icon.chevR}</span>}
            <a href="#" className={`crumb${i === crumbs.length - 1 ? " last" : ""}`} onClick={(e) => { e.preventDefault(); c.onClick?.(); }} title={c.label}>
              <span className={`crumb-ico ${c.cls ?? ""}`}>{c.icon}</span>
              <span className="crumb-label">{c.label}</span>
            </a>
          </span>
        ))}
        {onStar && (
          <button
            className={`icon-btn star${starred ? " on" : ""}`}
            onClick={onStar}
            aria-label="Favorite"
            data-tip={starred ? "Remove from favorites" : "Add to favorites"}
            data-kbd=""
          >
            {Icon.star}
          </button>
        )}
        <button className="icon-btn" aria-label="More actions" aria-haspopup={more ? "menu" : undefined} aria-expanded={more ? !!menu : undefined} data-tip="More actions" data-kbd=""
          onClick={(e) => { if (more) setMenu(e.currentTarget.getBoundingClientRect()); }}>{Icon.more}</button>
        {more && menu && createPortal(
          <div onKeyDown={(e) => { if (e.key === "Escape") setMenu(null); }}>
            <div className="ctx-scrim" onMouseDown={() => setMenu(null)} />
            <div className="lm-menu more-menu" role="menu" aria-label="More actions" style={{ top: menu.bottom + 4, left: Math.max(8, Math.min(menu.left, window.innerWidth - 228)) }}>
              <div className="lm-list">
                {more.map((m, i) => <button key={m.label} role="menuitem" autoFocus={i === 0} className="lm-item" onClick={() => { setMenu(null); m.onClick(); }}><span className="lm-label">{m.label}</span></button>)}
              </div>
            </div>
          </div>, document.body)}
      </div>
      <div className="top-actions">{children}</div>
    </header>
  );
}
