"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { StepIcon, type StepState } from "./PayoutDetail";
import { MatchCell } from "./SalesMatch";
import { ExceptionsCard } from "./cards";
import { journalById, usePosting } from "./payoutJournals";
import { EXC_LABEL, matchById, resKey, resolve, useResolutions, type ExcType } from "./salesMatchData";

const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = (v: number) => v.toLocaleString("en-US");
const ok = <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#008236" strokeWidth="1.6" strokeLinecap="round"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>;
const warn = <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#BB4D00" strokeWidth="1.3" strokeLinecap="round"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>;
const wait = <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#B4B4B8" strokeWidth="1.3" strokeDasharray="2 1.8"><circle cx="7" cy="7" r="5.3" /></svg>;

export function SalesMatchDetail({ id, active, onBack, onOpenDailySales, onOpenJournal, onOpenPayout, onOpenMatch, sidebarHidden, toggleSidebar }: {
  id: string; active: boolean; onBack: () => void; onOpenDailySales: () => void; onOpenJournal: () => void; onOpenPayout: () => void; onOpenMatch: (id: string) => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const st = usePosting();
  const resolutions = useResolutions();
  const m = matchById(id, st);
  const j = journalById(id, st);
  const [starred, setStarred] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [cards, setCards] = useState({ props: true, steps: true, exc: true });
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const autoClosed = useRef(false);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    const el = mainRef.current, b = barRef.current;
    if (!el || !b) return;
    const place = () => {
      setPanelTop(b.getBoundingClientRect().bottom - el.getBoundingClientRect().top - el.clientTop);
      // In a narrow split pane the panel would cover the table: close it, and bring it back when the pane widens.
      const narrow = el.clientWidth < 760;
      if (narrow && !autoClosed.current) { autoClosed.current = true; setPanelOpen((o) => { wasOpen.current = o; return false; }); }
      else if (!narrow && autoClosed.current) { autoClosed.current = false; if (wasOpen.current) setPanelOpen(true); }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanelOpen((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!m || !j) return null;
  const p = m.payout;
  const arrived = !!p.arrived;
  const tot = (k: "ordersA" | "ordersB" | "amountA" | "amountB") => m.days.reduce((s, d) => s + (d[k] ?? 0), 0);
  const final = m.status === "matched";
  const short = p.processor.replace(" Payments", "");

  const note =
    m.status === "notbuilt" ? `${p.id} hasn't arrived yet (expected ${p.expected}). The match runs once it arrives and its journal posts.`
      : m.status === "salesdraft" ? `The ${m.waitingOn} sales journal is still a draft. Post it on Daily sales and the match runs.`
        : m.exceptions.length ? m.exceptions.map((e) => `${e.detail} ${e.next}`).join(" ")
        : final ? `All ${m.days.length} sales ${m.days.length === 1 ? "day ties" : "days tie"} to ${p.id}. Both journals are posted, so the match is final.`
          : `Preview: all ${m.days.length} sales ${m.days.length === 1 ? "day already ties" : "days already tie"} to ${p.id}. The match becomes final once the payout journal (${j.id}) is posted${m.status === "blocked" ? ` — ${j.unexplained} ${j.unexplained === 1 ? "line still needs" : "lines still need"} an account` : ""}.`;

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

  const exceptions = [
    { key: "short" as ExcType, cause: "Late capture or held payment", fix: "Ronin looks for it in the next payout" },
    { key: "over" as ExcType, cause: "Sale added after the day's journal posted", fix: "Update the day's sales journal" },
    { key: "count" as ExcType, cause: "Split or combined orders", fix: "Review and match with a reason" },
  ];

  return (
    <main className="main jd-main" ref={mainRef}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.check, label: "Matching", cls: "po", onClick: onBack },
          { icon: PLogo[p.processor], label: `${p.id} · ${p.period}`, cls: "logo" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export</button>
        <button className="btn lg" onClick={onOpenDailySales}>{Icon.chart}Open Daily sales</button>
        {final
          ? <button className="btn lg">Unmatch</button>
          : (m.status === "blocked" || m.status === "unposted")
            ? <button className="btn lg primary" onClick={onOpenJournal}>{Icon.post}{m.status === "blocked" ? "Fix payout journal" : "Post payout journal"}</button>
            : <button className="btn lg" disabled>{Icon.check}Match manually</button>}
      </Topbar>

      <div className={`content jd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                <button role="tab" aria-selected className="vtab on">Sales days<span className="vtab-n">{m.days.length}</span></button>
              </div>
              <div className="filters">
                <button className={`round-btn details${panelOpen ? " on" : ""}`} onClick={() => setPanelOpen((v) => !v)} aria-label={panelOpen ? "Hide details" : "Show details"} aria-pressed={panelOpen} data-tip={panelOpen ? "Hide details" : "Show details"} data-kbd="⌘I">
                  {Icon.details}
                </button>
              </div>
            </div>
            <div className="jd-grid smd thead">
              <div className="th first tall">Day</div>
              <div className="th tall">Sales journal</div>
              <div className="th span grp" style={{ gridColumn: "span 2" }}>Orders</div>
              <div className="th span grp" style={{ gridColumn: "span 2" }}>Amount</div>
              <div className="th r tall grp th-tip">Difference<Tip k="difference" /></div>
              <div className="th tall last c th-tip">Match<Tip k="dayMatch" /></div>
              <div className="th r grp">Daily sales</div>
              <div className="th r">In payout</div>
              <div className="th r grp">Daily sales</div>
              <div className="th r">In payout</div>
            </div>
          </div>

          {m.days.map((d) => {
            const diff = d.amountB === null ? null : Math.round((d.amountA - d.amountB) * 100) / 100;
            const off = d.ordersB !== null && (d.ordersB !== d.ordersA || diff !== 0);
            return (
              <div key={d.id} className={`jd-grid smd jd-row${off ? " attn" : ""}`}>
                <div className="td first">{d.label}</div>
                <div className={`td${d.posted ? " muted" : " faint"}`}><span className="mono-ish">{d.journal}</span></div>
                <div className="td r mono grp">{int(d.ordersA)}</div>
                <div className={`td r mono${d.ordersB === null ? " faint" : d.ordersB !== d.ordersA ? " amber" : ""}`}>{d.ordersB === null ? "—" : int(d.ordersB)}</div>
                <div className="td r net grp">{money(d.amountA)}</div>
                <div className={`td r net${d.amountB === null ? " faint" : diff ? " amber" : ""}`}>{d.amountB === null ? "—" : money(d.amountB)}</div>
                <div className={`td r net grp${diff ? " amber" : " faint"}`}>{diff === null ? "—" : money(diff)}</div>
                <div className="td last c">{off ? warn : diff === 0 && d.posted ? ok : wait}</div>
              </div>
            );
          })}

          <div className="jd-grid smd jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>Total · {p.id} pays {m.days.length} sales {m.days.length === 1 ? "day" : "days"}</div>
            <div className="td r mono bold grp">{int(tot("ordersA"))}</div>
            <div className={`td r mono bold${arrived && tot("ordersB") !== tot("ordersA") ? " amber" : ""}`}>{arrived ? int(tot("ordersB")) : "—"}</div>
            <div className="td r net bold grp">{money(tot("amountA"))}</div>
            <div className={`td r net bold${m.diff ? " amber" : ""}`}>{arrived ? money(tot("amountB")) : "—"}</div>
            <div className={`td r net bold grp${m.diff ? " amber" : ""}`}>{arrived ? money(m.diff) : "—"}</div>
            <div className="td last c">{m.exceptions.length ? warn : final ? ok : wait}</div>
          </div>
          <div className="sm-note">{note}</div>
        </div>
      </div>

      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label="Details">
        <ExceptionsCard
          items={exceptions.map((x) => {
            const hit = m.exceptions.filter((e) => e.type === x.key);
            return {
              key: x.key,
              label: EXC_LABEL[x.key],
              days: hit.length,
              amount: hit.reduce((s2, h) => s2 + Math.abs(h.amount), 0),
              hint: `Usually: ${x.cause.charAt(0).toLowerCase()}${x.cause.slice(1)}. ${x.fix}.`,
              cases: hit.map((e, n) => ({ key: `${x.key}${n}`, title: e.title, amount: e.amount, detail: e.detail, next: e.next })),
            };
          })}
          cta={(() => {
            const e = m.exceptions[0];
            if (!e) return undefined;
            if (e.link) return { label: `Open ${e.link}`, onClick: () => onOpenMatch(e.link!) };
            const key = resKey(p.id, e.day);
            return resolutions[key]?.kind === "reason"
              ? { label: "Matched with a reason", onClick: () => {}, done: true }
              : { label: "Match with a reason", onClick: () => resolve(key, { kind: "reason", reason: "Reviewed" }) };
          })()}
        />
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
              <div className="po-prop"><dt>Daily sales</dt><dd className="mono">{money(tot("amountA"))}</dd></div>
              <div className="po-prop"><dt>Payout sales</dt><dd className="mono">{m.sales === null ? "—" : money(m.sales)}</dd></div>
              <div className="po-prop"><dt>Difference</dt><dd className={`mono${m.diff ? " warn" : arrived ? " okc" : ""}`}>{arrived ? money(m.diff) : "—"}</dd></div>
            </dl>
          )}
        </div>

      </aside>
    </main>
  );
}
