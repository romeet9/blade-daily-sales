"use client";

import { useState } from "react";
import { Icon, BLADE_MARK } from "./icons";

/* Panel cards in Linear's style (see Linear project details: Milestones, Activity).
   - Activity: one line per event — actor icon · "who did what" · date. Last 3 shown, "See all" for the rest.
   - Exceptions: a Milestones-like list — status icon · name · grey meta · amount on the right.
     Rows with nothing in them are greyed; rows with a hit expand to say why and what to do. */

/* ---------- Activity ---------- */

export type Act = { key: string; actor: "blade" | "you" | "bank"; tone?: "warn" | "ok"; text: string; time: string };

const actorIco = {
  bank: <span className="act-av bank" aria-label="Bank">{Icon.bank}</span>,
  blade: <span className="act-av blade" aria-label="Ronin"><svg viewBox="0 0 24.6406 24.6406" aria-hidden="true"><path fill="#fff" d={BLADE_MARK} /></svg></span>,
  you: (
    <span className="act-av you" aria-label="You">
      <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><circle cx="5" cy="3.3" r="2" /><path d="M1.2 9.2c.4-2 1.9-3.1 3.8-3.1s3.4 1.1 3.8 3.1z" /></svg>
    </span>
  ),
};
const toneIco = {
  warn: <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#BB4D00" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>,
  ok: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#008236" /><path d="M4.3 7.2l1.8 1.8 3.6-3.9" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

export function ActivityCard({ acts }: { acts: Act[] }) {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const shown = all ? acts : acts.slice(-3);
  return (
    <div className="jd-card">
      <button className="jd-card-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="jd-card-title">Activity<span className={`jd-card-caret${open ? "" : " closed"}`}>{Icon.caretTri}</span></span>
        {open && acts.length > 3 && (
          <span className="jd-card-link" role="button" onClick={(e) => { e.stopPropagation(); setAll((v) => !v); }}>{all ? "Show less" : "See all"}</span>
        )}
      </button>
      {open && (
        <ol className="act-list">
          {shown.map((a) => (
            <li key={a.key} className={`act-row${a.tone ? ` ${a.tone}` : ""}`} title={`${a.text} · ${a.time}`}>
              <span className="act-ico">{a.tone ? toneIco[a.tone] : actorIco[a.actor]}</span>
              <span className="act-text">{a.text}<span className="act-time"> · {a.time}</span></span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ---------- Exceptions ---------- */

export type ExcCase = { key: string; title: string; amount: number; detail: string; next?: string };
export type ExcItem = {
  key: string;
  label: string;
  days: number;
  amount: number;
  hint: string; // what usually causes it, shown on hover when there are none
  cases: ExcCase[]; // each case is an accordion: the line opens to the full explanation
};

const money = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Exception types are fixed rows (always shown). Each case under a type is an accordion. One main CTA closes the card. */
export function ExceptionsCard({ items, cta }: { items: ExcItem[]; cta?: { label: string; onClick: () => void; done?: boolean } }) {
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const hits = items.filter((i) => i.days > 0);
  return (
    <div className="jd-card">
      <button className="jd-card-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="jd-card-title">Exceptions<span className={`jd-card-caret${open ? "" : " closed"}`}>{Icon.caretTri}</span></span>
        <span className="exc-count" style={{ pointerEvents: "none" }}>{hits.length ? `${hits.length} of ${items.length}` : "None"}</span>
      </button>
      {open && (
        <>
          <ul className="exc-list">
            {items.map((i) => {
              const hit = i.days > 0;
              return (
                <li key={i.key} className={`exc-item${hit ? " hit" : " none"}`}>
                  <div className="exc-row" title={hit ? undefined : i.hint}>
                    <span className="exc-ico">
                      {hit ? toneIco.warn : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="1.8 1.8"><circle cx="7" cy="7" r="5.3" /></svg>}
                    </span>
                    <span className="exc-label">{i.label}</span>
                    {hit && <span className="exc-meta">{i.days} {i.days === 1 ? "day" : "days"}</span>}
                    <span className="exc-amt">{hit ? money(i.amount) : "—"}</span>
                  </div>
                  {i.cases.length > 0 && (
                    <ul className="exc-cases">
                      {i.cases.map((c) => {
                        const isOpen = !!expanded[c.key];
                        return (
                          <li key={c.key} className={`exc-case${isOpen ? " open" : ""}`}>
                            <button type="button" className="exc-case-row" onClick={() => setExpanded((e) => ({ ...e, [c.key]: !isOpen }))} aria-expanded={isOpen}>
                              <span className="exc-case-title">{c.title}</span>
                              <span className="exc-case-amt">{money(Math.abs(c.amount))}</span>
                              <span className={`exc-case-chev${isOpen ? "" : " closed"}`}><svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4l2 2 2-2" /></svg></span>
                            </button>
                            {isOpen && (
                              <div className="exc-case-body">
                                <div>{c.detail}</div>
                                {c.next && <div className="exc-next">{c.next}</div>}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {cta && (
            <button type="button" className={`btn primary exc-cta${cta.done ? " done" : ""}`} onClick={cta.onClick} disabled={cta.done}>
              {cta.done && toneIco.ok}
              {cta.label}
              {!cta.done && Icon.linkArrow}
            </button>
          )}
        </>
      )}
    </div>
  );
}
