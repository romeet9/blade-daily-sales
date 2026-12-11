"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Tip } from "./tips";
import { AccountPicker } from "./AccountPicker";
import { Topbar } from "./chrome";
import { PLogo } from "./logos";
import { AddFilterMenu, FilterChip, type Field, type Filter, type Kit } from "./filters";
import { classifyLine, journalById, postJournals, usePosting } from "./payoutJournals";
import { payoutDetail, salesJournals, type LineType, type PLine } from "./payoutLines";

const ALL = "all";
const money = (v: number) => (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TYPES: { key: LineType; label: string; plural: string }[] = [
  { key: "order", label: "Order", plural: "Orders" },
  { key: "refund", label: "Refund", plural: "Refunds" },
  { key: "fee", label: "Fee", plural: "Fees" },
  { key: "adjustment", label: "Adjustment", plural: "Adjustments" },
];

const fsvg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };
const ico = {
  ok: <svg {...fsvg} stroke="#008236" strokeWidth="1.6"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  warn: <svg {...fsvg} stroke="#BB4D00"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>,
  match: <svg {...fsvg}><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  method: <svg {...fsvg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
  amount: <svg {...fsvg}><path d="M7 2v10M9.5 4.2C9 3.6 8.1 3.3 7 3.3c-1.4 0-2.4.7-2.4 1.8 0 2.6 4.9 1.4 4.9 4 0 1.1-1 1.8-2.5 1.8-1.2 0-2.1-.4-2.6-1.1" /></svg>,
};

export type StepState = "done" | "current" | "blocked" | "ready" | "pending";
export function StepIcon({ s }: { s: StepState }) {
  if (s === "done" || s === "current") return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#008236" /><path d="M5 8.3l2 2 4-4.4" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>;
  if (s === "blocked") return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#BB4D00" /><path d="M8 4.6v4M8 11v.1" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" /></svg>;
  if (s === "ready") return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.3" fill="none" stroke="#5E6AD2" strokeWidth="1.4" /><path d="M8 1.7a6.3 6.3 0 0 1 0 12.6z" fill="#5E6AD2" /></svg>;
  return <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.3" fill="none" stroke="#B4B4B8" strokeWidth="1.4" strokeDasharray="2.2 2" /></svg>;
}

export function PayoutDetail({ id, active, onBack, onOpenJournal, sidebarHidden, toggleSidebar }: {
  id: string; active: boolean; onBack: () => void; onOpenJournal: (dayId: string) => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const d = useMemo(() => payoutDetail(id), [id]);
  const [tab, setTab] = useState<string>(ALL);
  const [starred, setStarred] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [cards, setCards] = useState({ props: true, flow: true, steps: true });
  const [classifyFor, setClassifyFor] = useState<{ line: string; where: "row" | "top" } | null>(null);
  const st = usePosting();
  const classified = st.classified[id] ?? {};
  const setPosted = (_: boolean) => postJournals([id]);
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
      const t = e.target as HTMLElement;
      if (e.key === "Escape") setClassifyFor(null);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanelOpen((v) => !v); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT") return;
      if (e.key === "f" || e.key === "F") { e.preventDefault(); setMenuOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const kit = useMemo<Kit | null>(() => {
    if (!d) return null;
    const methods = [...new Set(d.lines.filter((l) => l.type === "order").map((l) => l.desc))];
    const fields: Field[] = [
      { key: "match", label: "Match", plural: "states", unit: "line", icon: ico.match, options: [{ key: "matched", label: "Matched", icon: ico.ok }, { key: "unexplained", label: "Unexplained", icon: ico.warn }] },
      { key: "method", label: "Payment method", plural: "methods", unit: "line", icon: ico.method, options: methods.map((m) => ({ key: m, label: m })) },
      { key: "amount", label: "Amount", plural: "ranges", unit: "line", icon: ico.amount, options: [{ key: "neg", label: "Money out (negative)" }, { key: "lt100", label: "Under $100" }, { key: "gt100", label: "$100 and over" }] },
    ];
    return { fields, count: (f, v) => d.lines.filter((l) => test(f.key, l, v)).length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  if (!d || !kit) return null;
  const p = d.payout;

  function test(field: string, l: PLine, v: string) {
    if (field === "match") return v === "matched" ? isMatched(l) : !isMatched(l);
    if (field === "method") return l.type === "order" && l.desc === v;
    if (field === "amount") return v === "neg" ? l.amount < 0 : v === "lt100" ? Math.abs(l.amount) < 100 : Math.abs(l.amount) >= 100;
    return true;
  }
  function isMatched(l: PLine) { return l.score !== null || !!classified[l.id]; }
  function setValues(field: string, values: string[], mode: "toggle" | "only") {
    setSaved(false);
    setFilters((fs) => {
      const cur = fs.find((f) => f.field === field);
      if (!cur) return [...fs, { field, op: "is", values }];
      let next = values;
      if (mode === "toggle") next = cur.values.includes(values[0]) ? cur.values.filter((x) => x !== values[0]) : [...cur.values, values[0]];
      if (!next.length) return fs.filter((f) => f.field !== field);
      return fs.map((f) => (f.field === field ? { ...f, values: next } : f));
    });
  }
  const keep = (l: PLine) => filters.every((f) => { const hit = f.values.some((v) => test(f.field, l, v)); return f.op === "is" ? hit : !hit; });

  const unexplained = d.lines.filter((l) => !isMatched(l));
  const explainedPct = ((d.lines.length - unexplained.length) / d.lines.length) * 100;
  const sj = salesJournals(d);
  const arrived = !!p.arrived;
  const journalPosted = journalById(id, st)?.status === "posted";
  const filtering = filters.length > 0;
  const types = TYPES.filter((t) => d.lines.some((l) => l.type === t.key));
  const groups = types
    .filter((t) => tab === ALL || tab === t.key)
    .map((t) => ({ t, rows: d.lines.filter((l) => l.type === t.key && keep(l)) }))
    .filter((g) => g.rows.length > 0);
  const shownTotal = groups.reduce((s, g) => s + g.rows.reduce((a, l) => a + l.amount, 0), 0);
  const nShown = groups.reduce((s, g) => s + g.rows.length, 0);

  // The five steps from sales to bank (Linear "milestones" card).
  const steps: { title: string; sub: React.ReactNode; s: StepState; action?: React.ReactNode }[] = [
    {
      title: "Sales journals posted",
      s: sj.posted ? "done" : "pending",
      sub: sj.ds.length ? (sj.posted ? `${sj.ds.length} ${sj.ds.length === 1 ? "journal" : "journals"} · ${sj.refs.join(", ")}` : `${p.period} sales still in draft on Daily sales`) : `${p.period} sales`,
    },
    { title: "Payout imported", s: arrived || p.bank.kind !== "due" ? "current" : "pending", sub: `${p.id} · ${p.arrived ? `arrived ${p.arrived}` : `expected ${p.expected}`} · net ${money(p.net)}` },
    journalPosted
      ? { title: "Payout journal posted", s: "done", sub: "Fees and refunds booked against clearing" }
      : unexplained.length
        ? { title: "Payout journal posted", s: "blocked", sub: <span className="amber">Blocked · {unexplained.length} {unexplained.length === 1 ? "line needs" : "lines need"} an account</span>, action: <button className="jd-link-btn" onClick={() => { setTab("adjustment"); setClassifyFor({ line: unexplained[0].id, where: "row" }); }}>Classify line{Icon.linkArrow}</button> }
        : arrived
          ? { title: "Payout journal posted", s: "ready", sub: "Every line explained · ready to post", action: <button className="jd-link-btn" onClick={() => setPosted(true)}>Post payout journal{Icon.linkArrow}</button> }
          : { title: "Payout journal posted", s: "pending", sub: "Waits for the payout to arrive" },
    { title: "Reconciliation · orders = payout", s: journalPosted ? "done" : "pending", sub: journalPosted ? `${d.lines.filter((l) => l.type === "order").length} orders matched to the sales journals` : "Runs once the payout journal posts" },
    { title: "Bank reconciliation · payout = deposit", s: journalPosted && arrived ? "done" : "pending", sub: journalPosted && arrived ? `Deposit ${money(p.net)} on ${p.arrived}` : "Runs once the payout journal posts" },
  ];
  const doneCount = steps.filter((s) => s.s === "done" || s.s === "current").length;

  const flow: { key: LineType | "net" | "bank" | "cb" | "res"; label: string; v: number; tab?: string; warn?: boolean; strong?: boolean; ok?: boolean }[] = [
    { key: "order", label: "Gross sales", v: d.totals.order, tab: "order" },
    { key: "refund", label: "Refunds", v: d.totals.refund, tab: "refund" },
    { key: "fee", label: "Fees", v: d.totals.fee, tab: "fee" },
    { key: "cb", label: "Chargebacks", v: d.chargebacks },
    { key: "res", label: "Reserves", v: d.reserves },
    { key: "adjustment", label: "Adjustments", v: d.totals.adjustment, tab: d.totals.adjustment ? "adjustment" : undefined, warn: unexplained.some((l) => l.type === "adjustment") },
    { key: "net", label: "Net payout", v: p.net, strong: true },
    { key: "bank", label: "Bank deposit", v: arrived ? p.net : 0, ok: arrived },
  ];

  const ClassifyMenu = ({ line }: { line: string }) => (
    <AccountPicker
      title="Book to account…"
      className="below classify-menu"
      onClose={() => setClassifyFor(null)}
      onPick={(a) => { classifyLine(id, line, `${a.code} · ${a.name}`); setClassifyFor(null); }}
    />
  );

  return (
    <main className="main jd-main" ref={mainRef} onClick={() => setClassifyFor(null)}>
      <Topbar
        sidebarHidden={sidebarHidden}
        toggleSidebar={toggleSidebar}
        crumbs={[
          { icon: Icon.o2c, label: "Order to cash", cls: "o2c" },
          { icon: Icon.list, label: "All payouts", cls: "po", onClick: onBack },
          { icon: PLogo[p.processor], label: p.id, cls: "logo" },
        ]}
        starred={starred}
        onStar={() => setStarred((v) => !v)}
      >
        <button className="btn lg">{Icon.upload}Download report</button>
        <button className="btn lg">Open in {p.processor.replace(" Payments", "")}</button>
        {unexplained.length > 0 ? (
          <div className="lm-root" onClick={(e) => e.stopPropagation()}>
            <button className="btn lg primary" aria-haspopup="listbox" aria-expanded={classifyFor?.where === "top"} onClick={() => setClassifyFor(classifyFor?.where === "top" ? null : { line: unexplained[0].id, where: "top" })}>
              {Icon.rules}Classify {unexplained.length} {unexplained.length === 1 ? "line" : "lines"}
            </button>
            {classifyFor?.where === "top" && <div className="classify-top"><ClassifyMenu line={classifyFor.line} /></div>}
          </div>
        ) : !journalPosted && arrived ? (
          <button className="btn lg primary" onClick={() => setPosted(true)}>{Icon.post}Post payout journal</button>
        ) : null}
      </Topbar>

      <div className={`content jd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              <div className="vtabs" role="tablist">
                {[{ key: ALL, label: "All", n: d.lines.length }, ...types.map((t) => ({ key: t.key, label: t.plural, n: d.lines.filter((l) => l.type === t.key).length }))].map((t) => (
                  <button key={t.key} role="tab" aria-selected={tab === t.key} className={`vtab${tab === t.key ? " on" : ""}`} onClick={() => setTab(t.key)}>
                    {t.label}<span className="vtab-n">{t.n.toLocaleString("en-US")}</span>
                  </button>
                ))}
              </div>
              <div className="filters">
                <AddFilterMenu
                  open={menuOpen}
                  setOpen={setMenuOpen}
                  scope={[]}
                  kit={kit}
                  filters={filters}
                  setValues={setValues}
                  anchor={
                    <button className={`round-btn${menuOpen || filtering ? " on" : ""}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Filter" aria-expanded={menuOpen} data-tip="Filter" data-kbd="F">
                      {Icon.filterLines}
                      {filtering && <span className="round-badge">{filters.length}</span>}
                    </button>
                  }
                />
                <button className={`round-btn details${panelOpen ? " on" : ""}`} onClick={() => setPanelOpen((v) => !v)} aria-label={panelOpen ? "Hide details" : "Show details"} aria-pressed={panelOpen} data-tip={panelOpen ? "Hide details" : "Show details"} data-kbd="⌘I">
                  {Icon.details}
                </button>
              </div>
            </div>

            {filtering && (
              <div className="fbar-wrap"><div className="fbar">
                <div className="fchips">
                  {filters.map((f) => (
                    <FilterChip
                      key={f.field}
                      f={f}
                      scope={[]}
                      kit={kit}
                      onOp={(op) => { setSaved(false); setFilters((fs) => fs.map((x) => (x.field === f.field ? { ...x, op } : x))); }}
                      onValues={(v, mode) => setValues(f.field, v, mode)}
                      onRemove={() => { setSaved(false); setFilters((fs) => fs.filter((x) => x.field !== f.field)); }}
                    />
                  ))}
                  <AddFilterMenu open={addOpen} setOpen={setAddOpen} align="left" scope={[]} kit={kit} filters={filters} setValues={setValues}
                    anchor={<button className="fplus" onClick={() => setAddOpen(!addOpen)} aria-label="Add filter">{Icon.plus}</button>} />
                </div>
                <div className="fbar-actions">
                  <button className="fclear" onClick={() => { setFilters([]); setSaved(false); }}>Clear</button>
                  <button className="fsave" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save"}</button>
                </div>
              </div></div>
            )}

            <div className="jd-grid pd thead">
              <div className="th first">Type</div>
              <div className="th">Description</div>
              <div className="th">Order</div>
              <div className="th">Reference</div>
              <div className="th r">Amount</div>
              <div className="th grp last th-tip">Match<Tip k="lineMatch" /></div>
            </div>
          </div>

          {groups.length === 0 && <div className="empty">No payout lines match these filters.</div>}
          {groups.map(({ t, rows }) => {
            return (
              <Fragment key={t.key}>
                {rows.map((l) => {
                  const cls = classified[l.id];
                  const open = classifyFor?.line === l.id && classifyFor.where === "row";
                  return (
                    <div key={l.id} className={`jd-grid pd jd-row${!isMatched(l) ? " attn" : ""}`}>
                      <div className={`td first${l.type === "adjustment" && !cls ? " amber" : " muted"}`}>{TYPES.find((x) => x.key === l.type)!.label}</div>
                      <div className="td pd-desc">
                        <span className="pd-desc-text">{l.desc}</span>
                        {!isMatched(l) && (
                          <span className="lm-root" onClick={(e) => e.stopPropagation()}>
                            <button className="btn sm primary" aria-haspopup="listbox" aria-expanded={open} onClick={() => setClassifyFor(open ? null : { line: l.id, where: "row" })}>Classify</button>
                            {open && <ClassifyMenu line={l.id} />}
                          </span>
                        )}
                      </div>
                      <div className="td mono">{l.order ?? <span className="faint">—</span>}</div>
                      <div className="td mono faint">{l.ref}</div>
                      <div className="td r net">{money(l.amount)}</div>
                      <div className="td grp last">
                        {cls ? <span className="po-st ok" title={`Booked to ${cls}`}>{ico.ok}<span className="pd-cls">Booked to {cls.split(" · ")[0]}</span></span>
                          : l.score === null ? <span className="po-st warn">{ico.warn}Unexplained</span>
                            : <span className="po-st ok" title={`Matched with ${l.score}% confidence`}>{ico.ok}{l.score}%</span>}
                      </div>
                    </div>
                  );
                })}
              </Fragment>
            );
          })}

          <div className="jd-grid pd jd-total">
            <div className="td first bold" style={{ gridColumn: "span 2" }}>
              {tab === ALL ? "Net payout" : `${TYPES.find((x) => x.key === tab)!.plural} total`}
              {filtering && <span className="jd-gmeta" style={{ marginLeft: 10 }}>{nShown} lines shown</span>}
            </div>
            <div className="td" />
            <div className="td" />
            <div className="td r net bold">{money(tab === ALL && !filtering ? p.net : shownTotal)}</div>
            <div className="td grp last" />
          </div>
        </div>
      </div>

      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label="Details">
        <div className="jd-card">
          <button className="jd-card-head" onClick={() => setCards((c) => ({ ...c, props: !c.props }))} aria-expanded={cards.props}>
            <span className="jd-card-title">Properties<span className={`jd-card-caret${cards.props ? "" : " closed"}`}>{Icon.caretTri}</span></span>
          </button>
          {cards.props && (
            <dl className="po-props">
              <div className="po-prop"><dt>Processor</dt><dd><span className="proc"><span className="proc-logo">{PLogo[p.processor]}</span>{p.processor}</span></dd></div>
              <div className="po-prop"><dt>Sales period</dt><dd>{p.period} · {p.lines.toLocaleString("en-US")} orders</dd></div>
              <div className="po-prop"><dt>Bank</dt><dd>{p.arrived ? `In bank · ${p.arrived}` : `Expected ${p.expected}`}</dd></div>
              <div className="po-prop"><dt>Explained</dt><dd className={unexplained.length ? "warn" : "okc"}>{explainedPct === 100 ? "100%" : `${explainedPct.toFixed(1)}%`} · {(d.lines.length - unexplained.length).toLocaleString("en-US")} of {d.lines.length.toLocaleString("en-US")} lines</dd></div>
              <div className="po-prop"><dt>Payout journal</dt><dd className={unexplained.length ? "warn" : ""}>{journalPosted ? "Posted" : unexplained.length ? "Blocked" : arrived ? "Ready to post" : "Not started"}</dd></div>
            </dl>
          )}
        </div>

        <div className="jd-card">
          <button className="jd-card-head" onClick={() => setCards((c) => ({ ...c, flow: !c.flow }))} aria-expanded={cards.flow}>
            <span className="jd-card-title">From sales to bank<span className={`jd-card-caret${cards.flow ? "" : " closed"}`}>{Icon.caretTri}</span></span>
          </button>
          {cards.flow && (
            <div className="pd-flow">
              {flow.map((f) => (
                <button
                  key={f.key}
                  className={`pd-flow-row${f.strong ? " strong" : ""}${f.tab ? " clickable" : ""}${tab === f.tab ? " on" : ""}`}
                  disabled={!f.tab}
                  onClick={() => f.tab && setTab(f.tab)}
                >
                  <span className={f.warn ? "amber" : ""}>{f.label}</span>
                  <span className={`mono${f.warn ? " amber" : ""}${f.ok ? " okc" : ""}`}>
                    {money(f.v)}{f.ok && <> {ico.ok}</>}
                  </span>
                </button>
              ))}
            </div>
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
                    <div className="pd-step-title">{s.title}{s.s === "current" && <span className="pd-here">This page</span>}</div>
                    <div className="pd-step-sub">{s.sub}</div>
                    {s.action && <div className="pd-step-act">{s.action}</div>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>
    </main>
  );
}
