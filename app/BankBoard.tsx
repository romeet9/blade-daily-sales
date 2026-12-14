"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { dayLabel, money, type Run } from "./bankRecData";
import { oneStep, status, subOf, type Group, type GroupKey, type Row } from "./bankRecParts";

/* The list as a board, after Linear's: one column per group, white cards on a tinted column.
   A line's column follows from its data, so a card can only be dragged two ways:
   into a matched column (do its next step) or back out of one (unmatch). Grouped by source there is nowhere to
   drag to, so the cards stay put. */

const isDone = (g: GroupKey) => g === "fixed" || g === "matched";

export function BankBoard({ run, cols, seen, full, onFull, headAct, cursor, picked, onCursor, onOpen, onPick, onAct, onDrop }: {
  run: Run; cols: Group[]; seen: (g: Group) => Row[]; full: string[]; onFull: (key: string) => void; headAct: (g: Group) => { label: string; run: () => void } | null; cursor: string | null; picked: string[];
  onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onPick: (id: string, range: boolean) => void;
  onAct: (r: Row) => void; onDrop: (id: string, to: "match" | "unmatch") => void;
}) {
  const [drag, setDrag] = useState<Row | null>(null);
  const [over, setOver] = useState<GroupKey | null>(null);
  const end = () => { setDrag(null); setOver(null); };

  /** What dropping the dragged card on this column would do, if anything. */
  const dropOn = (g?: GroupKey): { to: "match" | "unmatch"; text: string } | null => {
    if (!drag || run.closed || !g) return null;
    const from = isDone(drag.n.group);
    if (from) return isDone(g) ? null : { to: "unmatch", text: `Drop to unmatch ${drag.l.id}` };
    if (g !== "fixed") return null;
    const { kind, refs } = drag.n;
    return { to: "match", text: kind === "post" ? "Drop to post the journal and match" : kind === "match" ? `Drop to match to ${refs.join(" + ")}` : kind === "close" ? `Drop to book to ${refs[0]}` : kind === "account" ? "Drop to choose an account" : kind === "manual" ? "Drop to find a match" : "Drop to review the entries" };
  };

  return (
    <div className="bb">
      {cols.map((col) => {
        const { step: g, rows } = col;
        const drop = dropOn(g);
        const act = headAct(col);
        return (
          <section key={col.key} data-col={col.key} aria-label={col.label} className={`bb-col${drag && !drop && drag.n.group !== g ? " dim" : ""}${drop && over === g ? " over" : ""}${drop?.to === "match" ? " pin" : ""}`}
            onDragOver={(e) => { if (drop) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== g) setOver(g ?? null); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === g ? null : o)); }}
            onDrop={(e) => { if (drop && drag) { e.preventDefault(); onDrop(drag.l.id, drop.to); } end(); }}>
            <header className="bb-head">
              <span className="br-group-ico">{col.icon}</span><b>{col.label}</b><span className="br-group-n">{rows.length}</span>
              {act && <button className="br-group-act" onClick={act.run}>{act.label}</button>}
            </header>
            <div className="bb-cards">
              {drop && <div className="bb-drop">{drop.text}</div>}
              {rows.length === 0 && !drop && <div className="bb-none">{run.closed ? "Nothing here." : "Drag a card here to match it."}</div>}
              {seen(col).map((r) => {
                const { l, n } = r;
                const on = picked.includes(l.id);
                // Posted journals can't be taken back, so those cards stay put.
                const canDrag = !!g && !run.closed && !(n.kind === "done" && l.kind === "payout");
                return (
                  <article key={l.id} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id}
                    className={`bb-card${l.id === cursor ? " cur" : ""}${on ? " picked" : ""}${drag?.l.id === l.id ? " dragging" : ""}`}
                    draggable={canDrag}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", l.id); requestAnimationFrame(() => setDrag(r)); }}
                    onDragEnd={end}
                    onMouseMove={() => { if (cursor !== l.id) onCursor(l.id); }}
                    onClick={(e) => onOpen(l.id, e.metaKey || e.ctrlKey)}>
                    <div className="bb-top">
                      <span className="br-id">{l.id}</span>
                      <label className="bb-check br-check" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={on} onChange={(e) => onPick(l.id, (e.nativeEvent as MouseEvent).shiftKey)} aria-label={`Select ${l.id}`} />
                      </label>
                      <span className="br-src" title={l.amount > 0 ? "Money in" : "Money out"}>{l.processor ? PLogo[l.processor] : l.amount > 0 ? Icon.arrowIn : Icon.arrowOut}</span>
                    </div>
                    <button className="bb-title" onClick={(e) => { e.stopPropagation(); onOpen(l.id, e.metaKey || e.ctrlKey); }}>{status(n.group)}<b>{l.party}</b><span>{money(l.amount)}</span></button>
                    <div className="bb-pills">
                      <span className="br-pill">{subOf(l)}</span>
                      <span className={`br-pill${n.group === "account" || n.group === "decide" ? " warn" : ""}`} title={n.pill}>{n.pill}</span>
                    </div>
                    <div className="bb-foot">
                      <span>{dayLabel(l.day)}</span>
                      {!run.closed && n.kind !== "done" && <button className={`btn sm${oneStep(n) ? " primary" : ""}`} onClick={(e) => { e.stopPropagation(); onAct(r); }} title={`${n.verb} (M)`}>{n.verb}</button>}
                    </div>
                  </article>
                );
              })}
              {rows.length > seen(col).length || full.includes(col.key) && rows.length ? <button className="br-show" onClick={() => onFull(col.key)}>{full.includes(col.key) ? "Show fewer" : `Show all ${rows.length}`}</button> : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
