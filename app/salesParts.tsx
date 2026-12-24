"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import type { PageKey } from "./chrome";
import { dismissToast, money, postCorrection, postDays, pullAgain, reverse, sendBack, short, transactions, journalLines, nameOf, plural, useSales, type Mark, type SalesDay } from "./salesDays";

/* Pieces shared by the Daily sales list and its day pages (Figma · Daily sales). */

/* Status icons, as exported from Figma. */
const s = { fill: "none", "aria-hidden": true } as const;
export function StatusIcon({ mark, size = 16 }: { mark: Mark; size?: 14 | 16 }) {
  const box = { ...s, width: size, height: size, viewBox: "0 0 16 16" };
  if (mark === "none") return <svg {...box}><path d="M13.6406 6.87782C13.7124 7.24076 13.75 7.61598 13.75 8C13.75 8.38402 13.7124 8.75924 13.6406 9.12218M12.7815 4.80521C12.3617 4.17816 11.8218 3.6383 11.1948 3.2185M9.12218 2.35945C8.75924 2.28764 8.38402 2.25 8 2.25C7.61598 2.25 7.24076 2.28764 6.87782 2.35945M4.80521 3.2185C4.17816 3.6383 3.6383 4.17816 3.2185 4.80521M2.35945 6.87782C2.28764 7.24076 2.25 7.61598 2.25 8C2.25 8.38402 2.28764 8.75924 2.35945 9.12218M3.2185 11.1948C3.6383 11.8218 4.17816 12.3617 4.80521 12.7815M6.87782 13.6406C7.24076 13.7124 7.61598 13.75 8 13.75C8.38402 13.75 8.75924 13.7124 9.12218 13.6406M11.1948 12.7815C11.8218 12.3617 12.3617 11.8218 12.7815 11.1948" strokeWidth="1.5" stroke="var(--ds-faint)" /></svg>;
  if (mark === "pending") return <svg {...box}><circle cx="8" cy="8" r="5.75" strokeWidth="1.5" stroke="var(--text-3)" /><path d="M8 5.25V8L10 9.25" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" stroke="var(--text-3)" /></svg>;
  if (mark === "partial") return <svg {...box}><circle cx="8" cy="8" r="5.75" strokeWidth="1.5" stroke="var(--amber)" /><path d="M8 4.5a3.5 3.5 0 0 1 0 7z" fill="var(--amber)" /></svg>;
  if (mark === "done") return <svg {...box}><circle cx="8" cy="8" r="6.5" fill="var(--ds-done)" /><path d="M5.25 8.25L7.1 10L10.75 6.25" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" stroke="#fff" /></svg>;
  return <svg {...box}><circle cx="8" cy="8" r="6.5" fill="var(--ds-warn)" /><path d="M8 4.75V8.5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" stroke="#fff" /><circle cx="8" cy="10.95" r="0.85" fill="#fff" /></svg>;
}

/** A figure, or a faint dash when there is none. */
export const Num = ({ v, strong }: { v: number | null; strong?: boolean }) =>
  v ? <div className={`ds-td r num${strong ? " strong" : ""}`}>{money(v)}</div> : <div className="ds-td r dash">—</div>;

/* ---------- dialogs ---------- */

/** The browser's own modal: keeps focus inside, closes on Esc and sits above everything. */
export function Modal({ label, className, onClose, children }: { label: string; className: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = ref.current; if (el && !el.open) el.showModal(); }, []);
  return createPortal(
    <dialog ref={ref} className={`ds-modal ${className}`} aria-label={label} onClose={onClose}
      onKeyDown={(e) => e.stopPropagation()} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {children}
    </dialog>, document.body);
}

export type Ask = { kind: "post" | "sendback" | "reverse" | "correct"; days: SalesDay[] };

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function textOf({ kind, days }: Ask): { title: string; text: string; action: string; field?: [string, string]; red?: boolean } {
  const d = days[0];
  if (kind === "sendback") return { title: "Send this journal back?", text: "It won’t be posted. Blade asks for your yes again when something changes.", action: "Send back", field: ["What is wrong?", "For example: wrong tax account"] };
  if (kind === "reverse") return { title: "Reverse this journal?", text: "Blade posts an opposite journal in NetSuite. The first one stays there, so nothing is deleted.", action: "Reverse", field: ["Reason", "Why does it need to be reversed?"], red: true };
  if (kind === "correct") return { title: "Post this correction?", text: `${money(-d.refunds)} less sales for ${nameOf(d)}. ${d.je} stays as it is.`, action: "Post to NetSuite" };
  if (days.length > 1) {
    const dates = [...new Set(days.map((x) => x.date))];
    return { title: `Post ${days.length} sales journals?`, text: `${list([...new Set(days.map((x) => short(x.channel)))])} for ${list(dates)}. The total is ${money(days.reduce((t, x) => t + journalLines(x).total, 0))}.`, action: "Post to NetSuite" };
  }
  const tx = transactions(d), j = journalLines(d);
  return { title: "Post this sales journal?", text: `${nameOf(d)}. ${plural(tx.filter((t) => t.kind === "Order").length, "order")} and ${plural(tx.filter((t) => t.kind === "Refund").length, "refund")}, ${plural(j.lines.length, "line")}, ${money(j.total)} on each side.`, action: "Post to NetSuite" };
}

export function AskDialog({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const t = textOf(ask);
  const [why, setWhy] = useState("");
  const id = ask.days[0].id;
  const run = () => {
    if (ask.kind === "post") postDays(ask.days.map((d) => d.id));
    else if (ask.kind === "sendback") sendBack(id, why);
    else if (ask.kind === "reverse") reverse(id, why);
    else postCorrection(id);
    onClose();
  };
  return (
    <Modal label={t.title} className={t.field ? "wide" : ""} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); run(); }}>
        <div className="ds-modal-body">
          <div className="ds-modal-head"><h2>{t.title}</h2><p>{t.text}</p></div>
          {t.field && <label className="ds-field">{t.field[0]}<textarea autoFocus value={why} placeholder={t.field[1]} onChange={(e) => setWhy(e.target.value)} /></label>}
        </div>
        <div className="ds-modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" autoFocus={!t.field} className={`btn ${t.red ? "danger" : "primary"}`}>{t.action}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- message, bottom right ---------- */

export function SalesToast() {
  const { toast } = useSales();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(dismissToast, 6000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div className="ds-toasts" role="status">
      {toast && (
        <div className="ds-toast" key={toast.id}>
          <span className="ds-toast-ico">{Icon.okCircle}</span>
          <div><b>{toast.title}</b><p>{toast.text}</p></div>
          <button onClick={dismissToast} aria-label="Dismiss">{Icon.closeX}</button>
        </div>
      )}
    </div>
  );
}

/* ---------- search ---------- */

type Cmd = { label: string; icon: React.ReactNode; page?: PageKey; keys?: string };
const GO: Cmd[] = [
  { label: "Daily sales", icon: Icon.chart, page: "daily-sales", keys: "G D" },
  { label: "All payouts", icon: Icon.o2c, page: "payouts", keys: "G P" },
  { label: "Matching", icon: Icon.newView, page: "sales-match", keys: "G M" },
  { label: "Journal entries", icon: Icon.reports, page: "posting" },
];
const ACTIONS: Cmd[] = [
  { label: "Run now", icon: Icon.plus },
  { label: "Review", icon: Icon.upload, page: "review" },
  { label: "Today", icon: Icon.sparkle, page: "today" },
  { label: "Rules", icon: Icon.settings, page: "rules" },
];

export function SearchDialog({ onClose, onGo }: { onClose: () => void; onGo: (p: PageKey) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const hit = (c: Cmd) => c.label.toLowerCase().includes(q.trim().toLowerCase());
  const groups = [{ title: "Go to", items: GO.filter(hit) }, { title: "Actions", items: ACTIONS.filter(hit) }].filter((g) => g.items.length);
  const all = groups.flatMap((g) => g.items);
  const open = (c?: Cmd) => { if (!c) return; onClose(); if (c.page) onGo(c.page); else pullAgain(); };
  return (
    <Modal label="Search" className="search-box" onClose={onClose}>
      <div className="ds-cmd-top">
        <label>{Icon.search}
          <input autoFocus value={q} placeholder="Type a command or search…" onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((i) => Math.min(i + 1, all.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((i) => Math.max(i - 1, 0)); }
              if (e.key === "Enter") { e.preventDefault(); open(all[sel]); }
            }} />
        </label>
      </div>
      <div className="ds-cmd-list">
        {!all.length && <p className="ds-cmd-none">Nothing matches “{q}”.</p>}
        {groups.map((g) => (
          <div key={g.title} role="group" aria-label={g.title}>
            <div className="ds-cmd-title">{g.title}</div>
            {g.items.map((c) => (
              <button key={c.label} tabIndex={-1} className={all[sel] === c ? "on" : ""} onMouseMove={() => setSel(all.indexOf(c))} onClick={() => open(c)}>
                {c.icon}<span>{c.label}</span>{c.keys && <kbd>{c.keys}</kbd>}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="ds-cmd-foot"><span>↑↓ Navigate</span><span>↵ Open</span><span>esc Close</span></div>
    </Modal>
  );
}
