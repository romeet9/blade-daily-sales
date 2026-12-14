"use client";

import { useRef } from "react";
import { money, type Run } from "./bankRecData";
import { plural, status, type Group, type Row } from "./bankRecParts";
import { LineWork } from "./BankLineWork";

/* Inbox (Linear's inbox): every line on the left, the open one in full on the right. Finishing a line brings up the
   one after it, so the whole queue can be worked without leaving the page. */

export function BankInbox({ run, groups, seen, full, onFull, at, picked, busy, onAt, onManual, onOpen, onMenu }: {
  run: Run; groups: Group[]; seen: (g: Group) => Row[]; full: string[]; onFull: (k: string) => void; at: Row; picked: string[]; busy: boolean;
  onAt: (id: string) => void; onManual: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onMenu: (open: boolean) => void;
}) {
  const detail = useRef<HTMLDivElement>(null);
  return (
    <div className="bi">
      <nav className="bi-list" aria-label="Bank lines">
        {groups.map((g) => {
          const rows = seen(g);
          return (
            <section key={g.key} aria-label={g.label}>
              <header><span className="br-group-ico">{g.icon}</span><b>{g.label}</b><span>{g.rows.length}</span></header>
              {rows.map(({ l, n }) => (
                <button key={l.id} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id} aria-current={l.id === at.l.id || undefined}
                  className={`bi-row${l.id === at.l.id ? " on" : ""}${picked.includes(l.id) ? " picked" : ""}`}
                  onClick={(e) => { if (e.metaKey || e.ctrlKey) onOpen(l.id, true); else { onAt(l.id); detail.current?.scrollTo({ top: 0 }); } }}>
                  {status(n.group)}
                  <span className="bc-name"><b>{l.party}</b><small>{l.id} · {n.pill}</small></span>
                  <span className="bi-amt">{money(l.amount)}</span>
                </button>
              ))}
              {(g.rows.length > rows.length || full.includes(g.key)) && <button className="br-show" onClick={() => onFull(g.key)}>{full.includes(g.key) ? "Show fewer" : `Show all ${plural(g.rows.length, "line")}`}</button>}
            </section>
          );
        })}
      </nav>
      <div className="bi-detail" ref={detail}>
        <LineWork key={at.l.id} run={run} row={at} busy={busy} onTouch={onAt} onManual={onManual} onOpen={onOpen} onMenu={onMenu} />
      </div>
    </div>
  );
}
