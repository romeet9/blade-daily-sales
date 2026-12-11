"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { setPref, usePrefs, type Prefs } from "./settingsStore";
import { play, type Sound } from "./sounds";

/* Settings, laid out like Linear's settings modal (measured Dec 11):
   1021px modal, #F9F9FA; 241px left menu on #EFEFF0 with a pill search and grouped items;
   page title, then white cards (#E8E8E8 border) of rows: label + description left, control right. */

type PageKey = "general" | "notifications" | "shortcuts" | "processors" | "accounts" | "rules" | "members" | "integrations" | "profile" | "security";
const NAV: { label: string; items: { key: PageKey; label: string; icon: React.ReactNode }[] }[] = [
  { label: "Preferences", items: [
    { key: "general", label: "General", icon: Icon.settings },
    { key: "notifications", label: "Notifications", icon: Icon.review },
    { key: "shortcuts", label: "Keyboard shortcuts", icon: Icon.newView },
  ] },
  { label: "Order to cash", items: [
    { key: "processors", label: "Processors", icon: Icon.payouts },
    { key: "accounts", label: "Accounts & mapping", icon: Icon.journal },
    { key: "rules", label: "Matching rules", icon: Icon.rules },
  ] },
  { label: "Workspace", items: [
    { key: "members", label: "Members", icon: Icon.today },
    { key: "integrations", label: "Integrations", icon: Icon.plug },
  ] },
  { label: "Account", items: [
    { key: "profile", label: "Profile", icon: Icon.today },
    { key: "security", label: "Security & access", icon: Icon.check },
  ] },
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`st-toggle${on ? " on" : ""}`} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

function Select<T extends string>({ value, options, onChange, label }: { value: T; options: { key: T; label: string; note?: string }[]; onChange: (v: T) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", off);
    return () => window.removeEventListener("mousedown", off);
  }, [open]);
  const cur = options.find((o) => o.key === value)!;
  return (
    <div className="lm-root" ref={ref}>
      <button type="button" className="st-select" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {cur.label}{cur.note && <span className="st-note"> {cur.note}</span>}
        {Icon.chevD}
      </button>
      {open && (
        <div className="lm-menu st-menu" role="listbox">
          <div className="lm-list">
            {options.map((o) => (
              <div key={o.key} role="option" aria-selected={o.key === value} className="lm-item" onClick={() => { onChange(o.key); setOpen(false); }}>
                <span className="lm-label">{o.label}{o.note && <span className="st-note"> {o.note}</span>}</span>
                {o.key === value && <span className="st-check">{Icon.check}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="st-row">
      <div className="st-row-text"><div className="st-row-title">{title}</div><div className="st-row-desc">{desc}</div></div>
      <div className="st-row-ctl">{children}</div>
    </div>
  );
}

function General({ p }: { p: Prefs }) {
  return (
    <>
      <div className="st-card">
        <Row title="Default home view" desc="Choose which page opens when you launch Blade">
          <Select label="Default home view" value={p.homeView} onChange={(v) => setPref("homeView", v)}
            options={[{ key: "last", label: "Last visited", note: "(default)" }, { key: "today", label: "Today" }, { key: "daily-sales", label: "Daily sales" }]} />
        </Row>
        <Row title="First day of the week" desc="Used for date pickers and weekly payout periods">
          <Select label="First day of the week" value={p.weekStart} onChange={(v) => setPref("weekStart", v)} options={[{ key: "monday", label: "Monday" }, { key: "sunday", label: "Sunday" }]} />
        </Row>
        <Row title="Number format" desc="How amounts are written across tables and exports">
          <Select label="Number format" value={p.numberFormat} onChange={(v) => setPref("numberFormat", v)} options={[{ key: "1,234.56", label: "1,234.56" }, { key: "1.234,56", label: "1.234,56" }]} />
        </Row>
        <Row title="Negative amounts" desc="How money going out is shown, like fees and refunds">
          <Select label="Negative amounts" value={p.negatives} onChange={(v) => setPref("negatives", v)} options={[{ key: "minus", label: "−1,234.56" }, { key: "parens", label: "(1,234.56)" }]} />
        </Row>
      </div>

      <h2 className="st-h2">Help</h2>
      <div className="st-card">
        <Row title="Column explanations" desc={<>Show an <span className="st-i">ⓘ</span> beside status columns, like Bank status and Order status on All payouts, that explains what each value means</>}>
          <Toggle label="Column explanations" on={p.columnHelp} onChange={(v) => setPref("columnHelp", v)} />
        </Row>
        <Row title="Keyboard shortcut hints" desc="Show the shortcut for an action in its tooltip">
          <Toggle label="Keyboard shortcut hints" on={p.shortcutHints} onChange={(v) => setPref("shortcutHints", v)} />
        </Row>
      </div>

      <h2 className="st-h2">Sound</h2>
      <div className="st-card">
        <Row title="Interface sounds" desc="A soft click when you press something. Different actions sound different: opening, choosing, confirming">
          <Toggle label="Interface sounds" on={p.sounds} onChange={(v) => { setPref("sounds", v); if (v) play("toggleOn"); }} />
        </Row>
        <Row title="Volume" desc="How loud interface sounds play">
          <Select label="Volume" value={p.soundVolume} onChange={(v) => { setPref("soundVolume", v); setTimeout(() => play("tap"), 0); }}
            options={[{ key: "quiet", label: "Quiet" }, { key: "normal", label: "Normal", note: "(default)" }]} />
        </Row>
        <div className="st-row st-preview">
          <div className="st-row-text"><div className="st-row-title">Preview</div><div className="st-row-desc">Hear each sound</div></div>
          <div className="st-row-ctl st-chips">
            {([["tap", "Press"], ["open", "Open"], ["select", "Choose"], ["confirm", "Confirm"], ["deny", "Not allowed"]] as [Sound, string][]).map(([k, l]) => (
              <button key={k} type="button" className="st-chip" data-sound-preview onClick={() => play(k)}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <h2 className="st-h2">Posting</h2>
      <div className="st-card">
        <Row title="Confirm before posting" desc="Ask before a journal is sent to NetSuite">
          <Toggle label="Confirm before posting" on={p.confirmPost} onChange={(v) => setPref("confirmPost", v)} />
        </Row>
      </div>
    </>
  );
}

function Processors() {
  const rows: [string, string, string][] = [
    ["Shopify Payments", "1205 · Shopify clearing", "Daily payouts · 2 days"],
    ["PayPal", "1207 · PayPal clearing", "Held in balance · weekly withdrawal"],
    ["Amazon", "1206 · Amazon clearing", "Every 14 days"],
    ["Stripe", "1208 · Stripe clearing", "Daily payouts · 2 days"],
  ];
  return (
    <div className="st-card">
      {rows.map(([name, acct, sched]) => (
        <div className="st-row" key={name}>
          <div className="st-row-text">
            <div className="st-row-title st-proc"><span className="st-proc-logo">{PLogo[name]}</span>{name}</div>
            <div className="st-row-desc">{acct} · {sched}</div>
          </div>
          <div className="st-row-ctl"><span className="st-connected">Connected</span></div>
        </div>
      ))}
    </div>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = usePrefs();
  const [page, setPage] = useState<PageKey>("general");
  const [q, setQ] = useState("");
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);
  if (!open) return null;

  const all = NAV.flatMap((g) => g.items);
  const title = all.find((i) => i.key === page)!.label;
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase())) })).filter((g) => g.items.length);

  return (
    <div className="st-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="st-modal" role="dialog" aria-modal="true" aria-label="Settings">
        <nav className="st-nav">
          <label className="st-search">
            {Icon.search}
            <input placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search settings" />
          </label>
          {groups.map((g) => (
            <div key={g.label} className="st-group">
              <div className="st-group-label">{g.label}</div>
              {g.items.map((i) => (
                <button key={i.key} className={`st-item${page === i.key ? " on" : ""}`} onClick={() => setPage(i.key)}>
                  <span className="st-item-ico">{i.icon}</span>{i.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="st-body">
          <button className="st-close" onClick={onClose} aria-label="Close settings">{Icon.x}</button>
          <div className="st-page">
            <h1 className="st-h1">{title}</h1>
            {page === "general" ? <General p={p} />
              : page === "processors" ? <Processors />
                : <div className="st-card st-empty">This page isn’t designed yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
