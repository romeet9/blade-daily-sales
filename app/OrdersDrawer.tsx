"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import type { JGroup } from "./journal";
import { ordersFor } from "./orders";

/* Orders drawer: opens from a journal line's "N orders" source link.
   Lists every order behind the line; the column that feeds the clicked line is highlighted,
   and its footer total ties back to the line's amount. */

export type OrderCol = "sales" | "tax" | "ship" | "total";
export type OrdersFor = { g: JGroup; lineNo: number; account: string; col: OrderCol; amount: number };

const money = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const COLS: { k: OrderCol; label: string }[] = [
  { k: "sales", label: "Sales" },
  { k: "tax", label: "Tax" },
  { k: "ship", label: "Shipping" },
  { k: "total", label: "Total" },
];

export function OrdersDrawer({ dayId, date, src, onClose }: { dayId: string; date: string; src: OrdersFor | null; onClose: () => void }) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const orders = useMemo(() => (src ? ordersFor(dayId, src.g) : []), [dayId, src]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? orders.filter((o) => o.id.toLowerCase().includes(s) || o.customer.toLowerCase().includes(s)) : orders;
  }, [orders, q]);

  useEffect(() => { setQ(""); }, [src?.g.processor]);
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [src, onClose]);

  const sum = (k: OrderCol) => Math.round(shown.reduce((s, o) => s + (o[k] ?? 0), 0) * 100) / 100;
  const hasTax = src?.g.tax !== null;
  const cols = COLS.filter((c) => c.k !== "tax" || hasTax);
  const filtering = q.trim().length > 0;

  return (
    <aside className={`od${src ? " open" : ""}`} aria-hidden={!src} aria-label="Orders">
      {src && (
        <>
          <div className="od-head">
            <span className="od-logo">{PLogo[src.g.processor]}</span>
            <div className="od-title">
              <div className="od-name">{src.g.processor} orders</div>
              <div className="od-sub">{date} · {orders.length.toLocaleString("en-US")} orders</div>
            </div>
            <button className="icon-btn od-x" onClick={onClose} aria-label="Close orders" data-tip="Close" data-kbd="Esc">{Icon.x}</button>
          </div>

          <div className="od-line">
            <span className="od-line-no">Line {src.lineNo}</span>
            <span className="od-line-acct">{src.account}</span>
            <span className="od-line-amt">{money(src.amount)}</span>
          </div>

          <div className="od-search">
            {Icon.search}
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order or customer" aria-label="Search orders" />
            {filtering && <span className="od-count">{shown.length} of {orders.length}</span>}
          </div>

          <div className={`od-grid od-th${hasTax ? "" : " notax"}`}>
            <div>Order</div>
            <div>Time</div>
            <div>Customer</div>
            {cols.map((c) => <div key={c.k} className={`r${c.k === src.col ? " hl" : ""}`}>{c.label}</div>)}
          </div>
          <div className="od-body">
            {shown.length === 0 && <div className="od-empty">No orders match “{q}”.</div>}
            {shown.map((o) => (
              <div key={o.id} className={`od-grid od-row${hasTax ? "" : " notax"}`}>
                <div className="mono od-id">{o.id}</div>
                <div className="mono faint">{o.time}</div>
                <div className="od-cust">{o.customer}</div>
                {cols.map((c) => <div key={c.k} className={`r mono${c.k === src.col ? " hl" : ""}`}>{money(o[c.k] ?? 0)}</div>)}
              </div>
            ))}
          </div>
          <div className={`od-grid od-foot${hasTax ? "" : " notax"}`}>
            <div className="od-foot-label">{filtering ? `${shown.length} shown` : `${orders.length.toLocaleString("en-US")} orders`}</div>
            <div />
            <div className="od-tie">
              {!filtering && sum(src.col) === src.amount && (
                <><svg width="12" height="12" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#008236" /><path d="M4.3 7.2l1.8 1.8 3.6-3.9" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>Ties to line {src.lineNo}</>
              )}
            </div>
            {cols.map((c) => <div key={c.k} className={`r mono${c.k === src.col ? " hl" : ""}`}>{money(sum(c.k))}</div>)}
          </div>
        </>
      )}
    </aside>
  );
}
