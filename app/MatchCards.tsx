"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { StepIcon, type StepState } from "./PayoutDetail";
import { MatchCell } from "./SalesMatch";
import type { PJournal } from "./payoutJournals";
import type { Match } from "./salesMatchData";

const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* One or two sentences on where this payout's match stands. */
export function matchNote(m: Match, j: PJournal) {
  const p = m.payout, final = m.status === "matched";
  return m.status === "notbuilt" ? `${p.id} hasn't arrived yet (expected ${p.expected}). The match runs once it arrives and its journal posts.`
      : m.status === "salesdraft" ? `The ${m.waitingOn} sales journal is still a draft. Post it on Daily sales and the match runs.`
        : m.exceptions.length ? m.exceptions.map((e) => `${e.detail} ${e.next}`).join(" ")
        : final ? `All ${m.days.length} sales ${m.days.length === 1 ? "day ties" : "days tie"} to ${p.id}. Both journals are posted, so the match is final.`
          : `Preview: all ${m.days.length} sales ${m.days.length === 1 ? "day already ties" : "days already tie"} to ${p.id}. The match becomes final once the payout journal (${j.id}) is posted${m.status === "blocked" ? ` — ${j.unexplained} ${j.unexplained === 1 ? "line still needs" : "lines still need"} an account` : ""}.`;
}

/* The Steps and Properties cards shown under Details on a payout's match page. */
export function MatchCards({ m, j, onOpenJournal, onOpenPayout }: { m: Match; j: PJournal; onOpenJournal: () => void; onOpenPayout: () => void }) {
  const [cards, setCards] = useState({ props: true, steps: true });
  const p = m.payout;
  const arrived = !!p.arrived;
  const tot = (k: "ordersA" | "ordersB" | "amountA" | "amountB") => m.days.reduce((s, d) => s + (d[k] ?? 0), 0);
  const final = m.status === "matched";
  const short = p.processor.replace(" Payments", "");

  const steps: { title: string; sub: React.ReactNode; s: StepState; action?: React.ReactNode }[] = [
    { title: "Sales journals posted", s: m.status === "salesdraft" ? "pending" : "done", sub: m.status === "salesdraft" ? `${m.waitingOn} still a draft` : `${m.days.length} ${m.days.length === 1 ? "journal" : "journals"} · ${p.period}` },
    { title: "Payout imported", s: arrived ? "done" : "pending", sub: arrived ? `${p.id} · ${p.arrived} · net ${money(p.net)}` : `Expected ${p.expected}` },
    j.status === "posted" ? { title: "Payout journal posted", s: "done", sub: `${j.posted!.je} · ${j.posted!.date}` }
      : j.status === "blocked" ? { title: "Payout journal posted", s: "blocked", sub: <span className="amber">Blocked · {j.unexplained} {j.unexplained === 1 ? "line needs" : "lines need"} an account</span>, action: <button className="jd-link-btn" onClick={onOpenJournal}>Fix journal{Icon.linkArrow}</button> }
        : { title: "Payout journal posted", s: j.status === "ready" ? "ready" : "pending", sub: j.status === "ready" ? "Ready to post" : "Builds when the payout arrives", action: j.status === "ready" ? <button className="jd-link-btn" onClick={onOpenJournal}>Open journal{Icon.linkArrow}</button> : undefined },
    { title: "Reconciliation · Daily sales = payout", s: final ? (m.exceptions.length ? "blocked" : "current") : "pending", sub: final ? (m.exceptions.length ? <span className="amber">{m.days.length - m.exceptions.length} of {m.days.length} sales days tie · {m.exceptions.length} {m.exceptions.length === 1 ? "difference" : "differences"}</span> : `${m.days.length} of ${m.days.length} sales days tie`) : "Runs once step 3 posts" },
    { title: "Bank reconciliation · payout = deposit", s: final ? "done" : "pending", sub: final ? `Deposit ${money(p.net)} on ${p.arrived}` : "Runs once step 3 posts" },
  ];
  const doneCount = steps.filter((s) => s.s === "done" || s.s === "current").length;

  return (
    <>
        <div className="jd-card">
          <button className="jd-card-head" onClick={() => setCards((c) => ({ ...c, steps: !c.steps }))} aria-expanded={cards.steps}>
            <span className="jd-card-title">Steps<span className={`jd-card-caret${cards.steps ? "" : " closed"}`}>{Icon.caretTri}</span></span>
            <span className="jd-card-link" style={{ pointerEvents: "none" }}>{doneCount} of 5 done</span>
          </button>
          {cards.steps && (
            <ol className="pd-steps">
              {steps.map((s, i) => (
                <li key={i} className={`pd-step ${s.s}`}>
                  <span className="pd-step-ico"><StepIcon s={s.s} /></span>
                  <div>
                    <div className="pd-step-title">{s.title}{i === 3 && <span className="pd-here">This page</span>}</div>
                    <div className="pd-step-sub">{s.sub}</div>
                    {s.action && <div className="pd-step-act">{s.action}</div>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="jd-card">
          <button className="jd-card-head" onClick={() => setCards((c) => ({ ...c, props: !c.props }))} aria-expanded={cards.props}>
            <span className="jd-card-title">Properties<span className={`jd-card-caret${cards.props ? "" : " closed"}`}>{Icon.caretTri}</span></span>
          </button>
          {cards.props && (
            <dl className="po-props">
              <div className="po-prop"><dt>Status</dt><dd><MatchCell m={m} /></dd></div>
              <div className="po-prop"><dt>Payout</dt><dd><button className="jd-link-btn" onClick={onOpenPayout}>{p.id}</button> · {short}</dd></div>
              <div className="po-prop"><dt>Sales days</dt><dd>{m.days.length} · {p.period}</dd></div>
              <div className="po-prop"><dt>Orders</dt><dd>{tot("ordersA").toLocaleString("en-US")} in Daily sales{arrived && ` · ${tot("ordersB").toLocaleString("en-US")} in payout`}</dd></div>
              <div className="po-prop"><dt>Daily sales</dt><dd className="mono">{money(tot("amountA"))}</dd></div>
              <div className="po-prop"><dt>Payout sales</dt><dd className="mono">{m.sales === null ? "—" : money(m.sales)}</dd></div>
              <div className="po-prop"><dt>Difference</dt><dd className={`mono${m.diff ? " warn" : arrived ? " okc" : ""}`}>{arrived ? money(m.diff) : "—"}</dd></div>
            </dl>
          )}
        </div>
    </>
  );
}
