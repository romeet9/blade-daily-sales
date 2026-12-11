"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { StepIcon, type StepState } from "./PayoutDetail";
import { AccountPicker } from "./AccountPicker";
import { StatusCell } from "./Posting";
import { ActivityCard, type Act } from "./cards";
import { classifyLine, journalById, postJournals, usePosting } from "./payoutJournals";
import { payoutDetail, salesJournals } from "./payoutLines";

const money = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Amt = ({ v, cls }: { v: number | null; cls: string }) =>
  v === null ? <div className={`td r faint ${cls}`}>–</div> : <div className={`td r net ${cls}`}>{money(v)}</div>;

export function PayoutJournal({ id, active, onBack, onOpenPayout, sidebarHidden, toggleSidebar }: {
  id: string; active: boolean; onBack: () => void; onOpenPayout: () => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const st = usePosting();
  const j = journalById(id, st);
  const [starred, setStarred] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [cards, setCards] = useState({ props: true, steps: true, act: true });
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const autoClosed = useRef(false);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
    const place = () => {
      setPanelTop(b.getBoundingClientRect().bottom - m.getBoundingClientRect().top - m.clientTop);
      // In a narrow split pane the panel would cover the table: close it, and bring it back when the pane widens.
      const narrow = m.clientWidth < 760;
      if (narrow && !autoClosed.current) { autoClosed.current = true; setPanelOpen((o) => { wasOpen.current = o; return false; }); }
      else if (!narrow && autoClosed.current) { autoClosed.current = false; if (wasOpen.current) setPanelOpen(true); }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuFor(null);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanelOpen((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!j) return null;
  const p = j.payout;
  const d = p.arrived ? payoutDetail(p.id)! : null;
  const sj = d ? salesJournals(d) : null;
  const nPayoutLines = d?.lines.length ?? 0;
  const debit = j.lines.reduce((s, l) => s + (l.debit ?? 0), 0);
  const credit = j.lines.reduce((s, l) => s + (l.credit ?? 0), 0);
  const cls = st.classified[p.id] ?? {};
  const pending = j.lines.filter((l) => l.lineId && !l.account);

  const steps: { title: string; sub: React.ReactNode; s: StepState; action?: React.ReactNode }[] = [
    { title: "Sales journals posted", s: sj?.posted ? "done" : "pending", sub: sj?.ds.length ? `${sj.ds.length} ${sj.ds.length === 1 ? "journal" : "journals"} · ${sj.refs.join(", ")}` : `${p.period} sales` },
    { title: "Payout imported", s: p.arrived ? "done" : "pending", sub: p.arrived ? `${p.id} · ${p.arrived} · net ${money(p.net)}` : `Expected ${p.expected}`, action: <button className="jd-link-btn" onClick={onOpenPayout}>Open payout{Icon.linkArrow}</button> },
    j.status === "posted"
      ? { title: "Payout journal posted", s: "current", sub: `${j.posted!.je} · ${j.posted!.date}` }
      : j.status === "blocked"
        ? { title: "Payout journal posted", s: "blocked", sub: <span className="amber">Blocked · {j.unexplained} {j.unexplained === 1 ? "line needs" : "lines need"} an account</span> }
        : j.status === "ready"
          ? { title: "Payout journal posted", s: "ready", sub: "Every line has an account · ready to post" }
          : { title: "Payout journal posted", s: "pending", sub: "Builds when the payout arrives" },
    { title: "Reconciliation · orders = payout", s: j.status === "posted" ? "done" : "pending", sub: j.status === "posted" ? "Orders matched to the sales journals" : "Runs once this journal posts" },
    { title: "Bank reconciliation · payout = deposit", s: j.status === "posted" ? "done" : "pending", sub: j.status === "posted" ? `Deposit $${money(p.net)} on ${p.arrived}` : "Runs once this journal posts" },
  ];
  const doneCount = steps.filter((s) => s.s === "done" || s.s === "current").length;

  const acts: Act[] = [];
  if (p.arrived) {
    acts.push({ key: "b", actor: "blade", text: `Blade built the journal from ${nPayoutLines.toLocaleString("en-US")} payout lines`, time: p.arrived });
    j.lines.filter((l) => l.lineId).forEach((l) => {
      acts.push({ key: `x${l.n}`, actor: "blade", tone: "warn", text: `Line ${l.n} needs an account · $${money(l.debit ?? 0)}`, time: p.arrived! });
      if (cls[l.lineId!]) acts.push({ key: `c${l.n}`, actor: "you", text: `You booked line ${l.n} to ${cls[l.lineId!].split(" · ")[0]}`, time: "now" });
    });
    if (j.posted) acts.push({ key: "p", actor: "blade", tone: "ok", text: `Posted to NetSuite as ${j.posted.je}`, time: st.posted[p.id] ? "now" : j.posted.date });
  }

  const props = [
    { k: "Status", v: <StatusCell j={j} /> },
    { k: "Entry memo", v: `Payout · ${p.processor.replace(" Payments", "")} ${p.id}` },
    { k: "Date", v: p.arrived ? `${p.arrived}, 2026` : "—" },
    { k: "Reference", v: <span className="mono">{j.id}</span> },
    { k: "Subsidiary", v: "Coastline Goods Inc." },
    { k: "Source", v: p.arrived ? `${nPayoutLines.toLocaleString("en-US")} payout lines · ${p.period}` : "—" },
    ...(j.posted ? [{ k: "NetSuite", v: <span className="mono">{j.posted.je} · {j.posted.date}</span> }] : []),
  ];

  return (
    <main className="main jd-main" ref={mainRef} onClick={() => setMenuFor(null)}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.post, label: "Journal entries", cls: "po", onClick: onBack },
          { icon: PLogo[p.processor], label: j.id, cls: "logo" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Export CSV</button>
        <button className="btn lg" onClick={onOpenPayout}>{Icon.payouts}Open payout</button>
        {j.status === "posted"
          ? <button className="btn lg">{Icon.post}Open in NetSuite</button>
          : <button className="btn lg primary" disabled={j.status !== "ready"} title={j.status === "blocked" ? `Choose an account for line ${pending[0]?.n} first` : undefined} onClick={() => postJournals([p.id])}>{Icon.post}Post to NetSuite</button>}
      </Topbar>

      <div className={`content jd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                <button role="tab" aria-selected className="vtab on">Journal lines<span className="vtab-n">{j.lines.length}</span></button>
              </div>
              <div className="filters">
                <button className={`round-btn details${panelOpen ? " on" : ""}`} onClick={() => setPanelOpen((v) => !v)} aria-label={panelOpen ? "Hide details" : "Show details"} aria-pressed={panelOpen} data-tip={panelOpen ? "Hide details" : "Show details"} data-kbd="⌘I">
                  {Icon.details}
                </button>
              </div>
            </div>
            <div className="jd-grid jl pjl thead">
              <div className="th first tall">Line</div>
              <div className="th tall">Account</div>
              <div className="th tall">Memo</div>
              <div className="th tall th-tip">Source<Tip k="source" /></div>
              <div className="th span grp last" style={{ gridColumn: "span 2" }}>Amount</div>
              <div className="th r grp">Debit</div>
              <div className="th r last">Credit</div>
            </div>
          </div>

          {j.lines.length === 0 && <div className="empty">This journal builds when {p.id} arrives ({p.expected}).</div>}
          {j.lines.map((l) => {
            const needs = !l.account;
            return (
              <div key={l.n} className={`jd-grid jl pjl jd-row${needs ? " attn" : ""}`}>
                <div className="td first mono faint">{l.n}</div>
                <div className={`td${l.indent ? " indent" : ""}`}>
                  {needs ? (
                    <span className="lm-root" onClick={(e) => e.stopPropagation()}>
                      <button className="pj-pick" aria-haspopup="listbox" aria-expanded={menuFor === l.lineId} onClick={() => setMenuFor(menuFor === l.lineId ? null : l.lineId!)}><span className="pj-pick-ico">{Icon.plus}</span>No account yet</button>
                      {menuFor === l.lineId && (
                        <AccountPicker
                          title={`Book line ${l.n} to account…`}
                          className="below classify-menu"
                          onClose={() => setMenuFor(null)}
                          onPick={(a) => { classifyLine(p.id, l.lineId!, `${a.code} · ${a.name}`); setMenuFor(null); }}
                        />
                      )}
                    </span>
                  ) : l.account}
                </div>
                <div className="td muted">{l.memo}</div>
                <div className="td">
                  {l.sourceTab ? <a className="jd-link" href="#" onClick={(e) => { e.preventDefault(); onOpenPayout(); }}>{l.source}</a> : <span className="muted">{l.source}</span>}
                </div>
                <Amt v={l.debit} cls={`grp${needs ? " amber" : ""}`} />
                <Amt v={l.credit} cls="last" />
              </div>
            );
          })}

          {j.lines.length > 0 && (
            <div className="jd-grid jl pjl jd-total">
              <div className="td first bold" style={{ gridColumn: "span 2" }}>Journal total</div>
              <div className="td" />
              <div className="td" />
              <Amt v={debit} cls="bold grp" />
              <Amt v={credit} cls="bold last" />
            </div>
          )}
        </div>
      </div>

      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label="Details">
        <div className="jd-card">
          <button className="jd-card-head" onClick={() => setCards((c) => ({ ...c, props: !c.props }))} aria-expanded={cards.props}>
            <span className="jd-card-title">Properties<span className={`jd-card-caret${cards.props ? "" : " closed"}`}>{Icon.caretTri}</span></span>
          </button>
          {cards.props && (
            <dl className="po-props">
              {props.map((x) => <div key={x.k} className="po-prop"><dt>{x.k}</dt><dd>{x.v}</dd></div>)}
            </dl>
          )}
        </div>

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
                    <div className="pd-step-title">{s.title}{i === 2 && <span className="pd-here">This page</span>}</div>
                    <div className="pd-step-sub">{s.sub}</div>
                    {s.action && <div className="pd-step-act">{s.action}</div>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        {acts.length > 0 && <ActivityCard acts={acts} />}
      </aside>
    </main>
  );
}
