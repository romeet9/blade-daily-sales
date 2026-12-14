"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/* Linear-style combobox for booking a payout line to a GL account:
   search on top, grouped list, hover and ↑↓ share one highlight, Enter picks, Esc closes. */

export type Account = { code: string; name: string; hint?: string };
export const SUGGESTED: Account[] = [{ code: "6150", name: "Chargeback protection fees", hint: "Used on SP-761" }];
export const ACCOUNTS: Account[] = [
  { code: "6110", name: "Merchant fees" },
  { code: "6120", name: "Marketplace selling fees" },
  { code: "6160", name: "Chargebacks and disputes" },
  { code: "4100", name: "Sales returns and refunds" },
  { code: "1290", name: "Processor reserves held" },
  { code: "6900", name: "Other operating expenses" },
];

const ledger = (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
    <rect x="2.5" y="2" width="9" height="10" rx="1.5" /><path d="M5 5h4M5 7.2h4M5 9.4h2.4" />
  </svg>
);
const spark = (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M7 1.5l1.1 3.4 3.4 1.1-3.4 1.1L7 10.5 5.9 7.1 2.5 6l3.4-1.1z" /><path d="M11 9.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L9 11.5l1.5-.5z" opacity=".7" /></svg>
);
const search = (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><circle cx="6.2" cy="6.2" r="4" /><path d="M9.2 9.2L12 12" /></svg>
);

export function AccountPicker({ title, onPick, onClose, className = "", suggested = SUGGESTED, accounts = ACCOUNTS }: { title: string; onPick: (a: Account) => void; onClose: () => void; className?: string; suggested?: Account[]; accounts?: Account[] }) {
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const match = (a: Account) => `${a.code} ${a.name}`.toLowerCase().includes(q.trim().toLowerCase());
  const groups = useMemo(
    () => [
      { label: "Suggested", items: suggested.filter(match), ai: true },
      { label: "Accounts", items: accounts.filter(match), ai: false },
    ].filter((g) => g.items.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q],
  );
  const flat = groups.flatMap((g) => g.items);
  useEffect(() => setHi(0), [q]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, flat.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter" && flat[hi]) { e.preventDefault(); onPick(flat[hi]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  let i = -1;
  return (
    <div className={`lm-menu ap ${className}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
      <div className="lm-search ap-search">
        <span className="ap-search-ico">{search}</span>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={title} aria-label={title} />
      </div>
      <div className="lm-list ap-list" role="listbox">
        {flat.length === 0 && <div className="lm-empty">No accounts match “{q}”</div>}
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label}>
            <div className="ap-sec">{g.label}</div>
            {g.items.map((a) => {
              i++;
              const idx = i;
              return (
                <div
                  key={a.code}
                  role="option"
                  aria-selected={hi === idx}
                  className={`lm-item ap-item${hi === idx ? " active" : ""}`}
                  onMouseEnter={() => setHi(idx)}
                  onClick={() => onPick(a)}
                >
                  <span className={`lm-icon${g.ai ? " ap-ai" : " muted"}`}>{g.ai ? spark : ledger}</span>
                  <span className="ap-code">{a.code}</span>
                  <span className="lm-label">{a.name}</span>
                  {a.hint && <span className="lm-count">{a.hint}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
