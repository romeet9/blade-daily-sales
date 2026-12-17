"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { Topbar, type Route } from "./chrome";
import { PLogo } from "./logos";
import { AccountPicker } from "./AccountPicker";
import { ManualMatch } from "./ManualMatch";
import { ActivityCard, type Act } from "./cards";
import { ACCOUNT, compare, dayLabel, dismiss, matchLines, money, openBooks, restore, unmatchLine, monthOfLine, useBankRec, type BankLine, type Book } from "./bankRecData";
import { BANK_ACCOUNTS, FEE_ACCOUNT, GROUPS, ToastHost, TYPE_LABEL, confirmLines, explain, inOrder, matchTo, nextOf, okIcon, plural, say, status, subOf, titleOf, warnIcon, type Next } from "./bankRecParts";

/* One bank line, laid out like the Sales journal detail page: actions in the breadcrumb bar, a tabs row with the
   details toggle (⌘I), then a ledger table. Its Amount heading spans two columns, Chase and NetSuite, the way the
   journal's spans Debit and Credit. The Chase group holds the bank line, the NetSuite group the entries it could
   match; a cell that disagrees is amber with the reason on hover, and the total row gives the difference.
   The details panel holds the next step, the properties and the activity. */

type Tab = "all" | "bank" | "books";
function tagOf(l: BankLine, c: Book, n: Next, used: boolean): { text: string; tone: "ok" | "warn" | "muted" } {
  if (l.matchedTo.includes(c.ref)) return { text: "Matched", tone: "ok" };
  if (used) return { text: "Matched elsewhere", tone: "muted" };
  if (c.state === "void") return { text: "Voided", tone: "muted" };
  if (c.state === "blocked") return { text: "Blocked", tone: "warn" };
  if (c.state === "unposted") return { text: "Not posted", tone: "warn" };
  if (l.split) return { text: `Part ${l.candidates.indexOf(c) + 1} of ${l.candidates.length}`, tone: "muted" };
  if (c.note && n.kind === "choose") return { text: c.note, tone: "warn" };
  if (c.amount !== l.amount) return { text: "Amount differs", tone: "warn" };
  return n.kind === "match" && n.refs.includes(c.ref) ? { text: "Best match", tone: "ok" } : { text: "Same amount", tone: "muted" };
}
type Look = "table" | "side";
const LOOK_KEY = "blade.bankLineLook";
const readLook = (): Look => { try { return localStorage.getItem(LOOK_KEY) === "side" ? "side" : "table"; } catch { return "table"; } };

/** Side by side: Chase on the left, the verdict in the middle, NetSuite on the right, one row per entry. Opening an
    entry lines up its fields (the bank value, the check, the NetSuite value) under it. */
function SideBySide({ l, n, shown, used, open, onToggle, actions }: {
  l: BankLine; n: Next; shown: Book[]; used: (c: Book) => boolean; open: (c: Book) => boolean; onToggle: (c: Book) => void; actions: (c: Book) => React.ReactNode;
}) {
  const bank = <div className="td first bk-ref"><b>{l.party}</b><span>{l.id} · {dayLabel(l.day)}</span></div>;
  if (!shown.length) return (
    <div className="jd-grid sb jd-row bk-none">
      {bank}<div className="td r net">{money(l.amount)}</div>
      <div className="td bk-ref"><b>{n.kind === "close" ? "No entry needed" : "No entry found"}</b><span>{n.kind === "close" ? `Books to ${n.refs[0]}` : "Find a match or close it to an account"}</span></div><div className="td r dash">—</div>
      <div className="td last bk-st off">{warnIcon}<span>{n.kind === "close" ? "Bank only" : "Missing"}</span></div>
    </div>
  );
  return <>{shown.map((c) => {
    const on = open(c), tag = tagOf(l, c, n, used(c)), act = actions(c);
    return (
      <div key={c.ref} className={`sb-entry${on ? " open" : ""}`}>
        <div className={`jd-grid sb jd-row sb-head${act ? " bk-acts" : ""}`} role="button" tabIndex={0} aria-expanded={on} onClick={() => onToggle(c)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(c); } }}>
          <div className="td first sb-caret"><span className={`jd-caret${on ? " on" : ""}`}>{Icon.caretTri}</span><span className="sb-name"><b>{l.party}</b><span>{l.id} · {dayLabel(l.day)}</span></span></div>
          <div className="td r net">{money(l.amount)}</div>
          <div className="td bk-ref"><b>{c.ref}</b><span>{c.desc}</span></div>
          <div className="td r net">{money(c.amount)}</div>
          <div className={`td last bk-st ${tag.tone}`}>{tag.tone === "ok" ? okIcon : tag.tone === "warn" ? warnIcon : <span className="bk-dot" />}<span>{tag.text}</span>{act && <span className="bk-act" onClick={(e) => e.stopPropagation()}>{act}</span>}</div>
        </div>
        {on && compare(l, c, used(c)).map((r) => (
          <div key={r.field} className={`jd-grid sb jd-row sb-field${r.ok ? "" : " off"}`}>
            <div className="td first faint sb-label">{r.field}</div>
            <div className="td r">{r.bank}</div>
            <div className="td faint">{r.field}</div>
            <div className={`td r${r.ok ? "" : " bk-off"}`}>{r.books}</div>
            <div className={`td last bk-st${r.ok ? "" : " off"}`}>{r.ok ? okIcon : warnIcon}<span>{r.text}</span></div>
          </div>
        ))}
      </div>
    );
  })}</>;
}

export function BankLinePage({ id, active, sidebarHidden, toggleSidebar, onOpen }: { id: string; active: boolean; sidebarHidden: boolean; toggleSidebar: () => void; onOpen: (r: Route, newTab: boolean) => void }) {
  const run = useBankRec(monthOfLine(id));
  const [starred, setStarred] = useState(false);
  const [picking, setPicking] = useState(false);
  const [manual, setManual] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const [look, setLookState] = useState<Look>("table");
  useEffect(() => { setLookState(readLook()); }, []);
  const setLook = (v: Look) => { setLookState(v); try { localStorage.setItem(LOOK_KEY, v); } catch { /* private mode */ } };
  const [openSide, setOpenSide] = useState<Record<string, boolean>>({});
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTop, setPanelTop] = useState(96);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const autoClosed = useRef(false);
  const wasOpen = useRef(false);

  // Moving to another line reuses this page: start it at the top with nothing open over it.
  useEffect(() => { mainRef.current?.querySelector(".content")?.scrollTo({ top: 0 }); setPicking(false); setManual(false); }, [id]);

  // As on the journal page: the panel starts under the tabs row, and closes itself in a narrow pane.
  useLayoutEffect(() => {
    const m = mainRef.current, b = barRef.current;
    if (!m || !b) return;
    const place = () => {
      setPanelTop(b.getBoundingClientRect().bottom - m.getBoundingClientRect().top - m.clientTop);
      const narrow = m.clientWidth < 900;
      if (narrow && !autoClosed.current) { autoClosed.current = true; setPanelOpen((o) => { wasOpen.current = o; return false; }); }
      else if (!narrow && autoClosed.current) { autoClosed.current = false; if (wasOpen.current) setPanelOpen(true); }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m);
    return () => ro.disconnect();
  }, [active]);

  const l = run.lines.find((x) => x.id === id);
  const n = l ? nextOf(l, run) : null;
  const queue = l ? inOrder(run, l.status === "matched") : [];
  const at = queue.findIndex((x) => x.id === id);
  const toList = () => onOpen("bank-rec", false);
  const goTo = (x?: BankLine) => { if (x) onOpen(`bank:${x.id}`, false); };
  /** Once a line is done, carry on with the one after it. */
  const advance = () => { const next = queue[at + 1] ?? queue[at - 1]; if (next) goTo(next); else toList(); };

  function primary() {
    if (!l || !n || run.closed) return;
    if (n.kind === "match" || n.kind === "close" || n.kind === "post") { confirmLines([l], run); advance(); }
    else if (n.kind === "account") onOpen(`pj:${l.id}`, false);
    else if (n.kind === "short") { matchTo(l, n.refs); advance(); }
    else if (n.kind === "manual") setManual(true);
  }

  useEffect(() => {
    if (!active || manual) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") { e.preventDefault(); setPanelOpen((v) => !v); return; }
      if (e.key === "Escape") { if (picking) setPicking(false); else if (!e.defaultPrevented && t.tagName !== "INPUT") toList(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT") return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowDown" || k === "j") { e.preventDefault(); goTo(queue[at + 1]); }
      else if (e.key === "ArrowUp" || k === "k") { e.preventDefault(); goTo(queue[at - 1]); }
      else if (k === "m") { e.preventDefault(); primary(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!l || !n) return null;
  const isOpen = l.status !== "matched";
  const gone = run.dismissed[l.id] ?? [];
  const shown = isOpen ? l.candidates.filter((c) => !gone.includes(c.ref)) : l.candidates.filter((c) => l.matchedTo.includes(c.ref));
  const main: Partial<Record<Next["kind"], string>> = {
    match: l.split ? "Match both" : `Match to ${n.refs[0]}`, close: `Book to ${FEE_ACCOUNT.code} · ${FEE_ACCOUNT.name}`, post: "Post and match",
    account: "Choose account", short: "Match as part payment", manual: "Find a match",
  };
  const can = !run.closed && isOpen;
  const used = (c: Book) => run.used.has(c.ref) && !l.matchedTo.includes(c.ref);

  const entryActions = (c: Book) => {
    if (!can || l.kind === "payout" || l.split) return null;
    const free = !run.used.has(c.ref) && c.state !== "void" && c.amount === l.amount;
    return (
      <>
        <button className="br-ghost" onClick={() => dismiss(l.id, c.ref)}>Dismiss</button>
        {free && n.kind === "choose" && <button className="btn sm" onClick={() => { matchTo(l, [c.ref]); advance(); }}>Match</button>}
      </>
    );
  };

  // The NetSuite side that would be booked: the matched or proposed entries; one of them when you still have to choose.
  const counted = !isOpen ? shown : n.kind === "choose" ? shown.slice(0, 1) : shown.filter((c) => n.refs.includes(c.ref));
  const books = counted.reduce((t, c) => t + c.amount, 0);
  const diff = Math.round((l.amount - books) * 100) / 100;
  const bookLabel = l.kind === "payout" ? "Payout journal" : isOpen ? "Possible entries" : "Matched entry";

  const acts: Act[] = [
    { key: "clr", actor: "bank", text: `${ACCOUNT.bank} cleared this line`, time: dayLabel(l.day) },
    l.kind === "payout"
      ? { key: "pj", actor: "blade", text: `Ronin built the payout journal ${l.candidates[0].ref}`, time: dayLabel(l.day) }
      : { key: "find", actor: "blade", text: `Ronin found ${l.candidates.length ? plural(l.candidates.length, "possible entry", "possible entries") : "no matching entry"} in NetSuite`, time: dayLabel(l.day) },
    ...gone.map((r) => ({ key: `x${r}`, actor: "you" as const, text: `You dismissed ${r}`, time: "now" })),
    ...(!isOpen ? [{ key: "done", actor: (l.how === "auto" ? "blade" : "you") as Act["actor"], tone: "ok" as const, text: `${l.how === "auto" ? "Ronin" : "You"} ${l.how === "closed" ? "booked it to" : l.how === "posted" ? "posted and matched" : "matched it to"} ${l.matchedTo.join(" + ")}`, time: dayLabel(l.day) }] : []),
  ];

  const group = (key: string, icon: React.ReactNode, name: string, meta: string, bank: number | null, book: number | null) => {
    const open = !shut[key];
    return (
      <button className={`jd-grid bk jd-group${open ? " open" : ""}`} onClick={() => setShut((s) => ({ ...s, [key]: open }))} aria-expanded={open}>
        <div className="jd-group-label first" style={{ gridColumn: "span 5" }}>
          <span className="jd-caret">{Icon.caretTri}</span><span className="bk-gico">{icon}</span><b>{name}</b><span className="jd-gmeta">{meta}</span>
        </div>
        <div className="td r net grp">{open || bank === null ? "" : money(bank)}</div>
        <div className="td r net last">{open || book === null ? "" : money(book)}</div>
      </button>
    );
  };
  const amt = (v: number | null, cls: string, off = false, tip?: string) =>
    v === null ? <div className={`td r dash ${cls}`}>—</div> : <div className={`td r net ${cls}${off ? " bk-off" : ""}`} title={tip}>{money(v)}</div>;

  const tabs: { key: Tab; label: React.ReactNode; n: number }[] = [
    { key: "all", label: "All", n: 1 + shown.length },
    { key: "bank", label: <><span className="vtab-logo">{Icon.bank}</span>{ACCOUNT.bank} •• {ACCOUNT.mask}</>, n: 1 },
    { key: "books", label: <><span className="vtab-logo">{Icon.journal}</span>NetSuite</>, n: shown.length },
  ];
  const showBank = tab !== "books", showBooks = tab !== "bank";

  return (
    <main className="main jd-main br" ref={mainRef}>
      <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar}
        crumbs={[{ icon: Icon.bank, label: "Bank reconciliation", cls: "po", onClick: toList }, { icon: l.processor ? PLogo[l.processor] : l.amount > 0 ? Icon.arrowIn : Icon.arrowOut, label: l.id, cls: l.processor ? "logo" : "po" }]}
        starred={starred} onStar={() => setStarred((v) => !v)}>
        <span className="br-nav">
          <span>{at + 1} / {queue.length}</span>
          <button className="icon-btn" disabled={at >= queue.length - 1} onClick={() => goTo(queue[at + 1])} aria-label="Next line" data-tip="Next line" data-kbd="J">{Icon.chevD}</button>
          <button className="icon-btn" disabled={at <= 0} onClick={() => goTo(queue[at - 1])} aria-label="Previous line" data-tip="Previous line" data-kbd="K">{Icon.chevU}</button>
        </span>
        {can && l.kind !== "payout" && (
          <>
            {n.kind !== "manual" && <button className="btn lg" onClick={() => setManual(true)} aria-label="Find another match" data-tip="Find another match">{Icon.search}Find another match</button>}
            <span className="lm-root">
              <button className="btn lg" aria-haspopup="listbox" aria-expanded={picking} onClick={() => setPicking((v) => !v)} aria-label={n.kind === "close" ? "Choose another account" : "Close to an account"}>{Icon.journal}{n.kind === "close" ? "Choose another account" : "Close to an account"}</button>
              {picking && (
                <AccountPicker title={`Book ${money(l.amount)} to account…`} className="classify-menu" onClose={() => setPicking(false)}
                  suggested={l.kind === "fee" ? [FEE_ACCOUNT] : []} accounts={l.kind === "fee" ? BANK_ACCOUNTS.slice(1) : BANK_ACCOUNTS}
                  onPick={(a) => { setPicking(false); matchTo(l, [`${a.code} · ${a.name}`], "closed"); advance(); }} />
              )}
            </span>
          </>
        )}
        {l.kind === "payout" && !l.late && (
          <>
            {n.kind !== "account" && <button className="btn lg" onClick={(e) => onOpen(`pj:${l.id}`, e.metaKey || e.ctrlKey)}>{Icon.journal}Open journal</button>}
            <button className="btn lg" onClick={(e) => onOpen(`payout:${l.id}`, e.metaKey || e.ctrlKey)} aria-label="Open payout">{Icon.payouts}Open payout</button>
          </>
        )}
        {!isOpen && !run.closed && l.kind !== "payout" && <button className="btn lg" onClick={() => { unmatchLine(l.id); say(`${l.id} unmatched`); }} aria-label={l.how === "closed" ? "Undo booking" : "Unmatch"}>{Icon.x}{l.how === "closed" ? "Undo booking" : "Unmatch"}</button>}
        {can && main[n.kind] && <button className="btn lg primary" onClick={primary} aria-label={main[n.kind]} data-tip={main[n.kind]} data-kbd="M">{Icon.check}{main[n.kind]}</button>}
      </Topbar>

      <div className={`content jd${panelOpen ? " with-panel" : ""}`}>
        <div className="sheet">
          <div className="sheet-head">
            <div className="toolbar" ref={barRef}>
              {look === "side" ? <div className="bk-side-title">{Icon.pairs}{bookLabel}<span>{shown.length || ""}</span></div> : <div className="vtabs" role="tablist">
                {tabs.map((t) => (
                  <button key={t.key} role="tab" aria-selected={tab === t.key} className={`vtab${tab === t.key ? " on" : ""}`} title={plural(t.n, "line")} onClick={() => setTab(t.key)}>{t.label}</button>
                ))}
              </div>}
              <div className="filters">
                <div className="bk-look" role="radiogroup" aria-label="View">
                  <button role="radio" aria-checked={look === "table"} className={look === "table" ? "on" : ""} onClick={() => setLook("table")} aria-label="Table" data-tip="Table">{Icon.table}</button>
                  <button role="radio" aria-checked={look === "side"} className={look === "side" ? "on" : ""} onClick={() => setLook("side")} aria-label="Side by side" data-tip="Side by side">{Icon.pairs}</button>
                </div>
                <button className={`round-btn details${panelOpen ? " on" : ""}`} onClick={() => setPanelOpen((v) => !v)} aria-label={panelOpen ? "Hide details" : "Show details"} aria-pressed={panelOpen}
                  data-tip={panelOpen ? "Hide details" : "Show details"} data-kbd="⌘I">{Icon.details}</button>
              </div>
            </div>
            {look === "side" ? (
              <div className="jd-grid sb thead">
                <div className="th first">{Icon.bank}{ACCOUNT.bank} •• {ACCOUNT.mask}</div><div className="th r">Amount</div>
                <div className="th">{Icon.journal}NetSuite</div><div className="th r">Amount</div>
                <div className="th last">Result</div>
              </div>
            ) : look === "table" && <div className="jd-grid bk thead">
              <div className="th first tall">Line</div>
              <div className="th tall">Reference</div>
              <div className="th tall">Counterparty</div>
              <div className="th tall">Date</div>
              <div className="th tall">Status</div>
              <div className="th span grp last" style={{ gridColumn: "span 2" }}>Amount</div>
              <div className="th r grp">{ACCOUNT.bank}</div>
              <div className="th r last">NetSuite</div>
            </div>}
          </div>

          {look === "side" && <>
            <SideBySide l={l} n={n} shown={shown} used={used} actions={entryActions}
              open={(c) => openSide[c.ref] ?? (n.refs.includes(c.ref) && !l.split)}
              onToggle={(c) => setOpenSide((o) => ({ ...o, [c.ref]: !(o[c.ref] ?? (n.refs.includes(c.ref) && !l.split)) }))} />
            {isOpen && gone.length > 0 && <div className="jd-grid sb jd-row jd-subtotal"><div className="td first" style={{ gridColumn: "span 5" }}><button className="br-ghost" onClick={() => restore(l.id)}>Show {plural(gone.length, "dismissed entry", "dismissed entries")}</button></div></div>}
            <div className="jd-grid sb jd-total">
              <div className="td first bold">{diff ? `Difference · ${money(Math.abs(diff))}` : "Difference · $0.00"}</div>
              <div className="td r net bold">{money(l.amount)}</div>
              <div className="td" />
              <div className="td r net bold">{counted.length ? money(books) : "—"}</div>
              <div className="td last">{diff ? <span className="bk-st off">{warnIcon}<span>{n.kind === "choose" ? "Pick one entry" : counted.length ? "Doesn't tie out" : "Nothing to tie to"}</span></span> : <span className="bk-st ok">{okIcon}<span>Ties out</span></span>}</div>
            </div>
          </>}

          {look === "table" && <>
          {showBank && <>
            {tab === "all" && group("bank", Icon.bank, `${ACCOUNT.bank} •• ${ACCOUNT.mask}`, `${subOf(l)} · ${TYPE_LABEL[l.kind]}`, l.amount, null)}
            {(tab !== "all" || !shut.bank) && (
              <div className="jd-grid bk jd-row">
                <div className="td first mono faint">1</div>
                <div className="td bk-ref"><b>{l.id}</b><span>{l.desc}</span></div>
                <div className="td"><span className="bk-txt">{l.party}</span></div>
                <div className="td">{dayLabel(l.day)}</div>
                <div className="td bk-st">{status(n.group)}<span>{isOpen ? GROUPS[n.group].label : "Matched"}</span></div>
                {amt(l.amount, "grp")}
                {amt(null, "last")}
              </div>
            )}
          </>}

          {showBooks && <>
            {tab === "all" && group("books", Icon.journal, bookLabel, shown.length ? plural(shown.length, "entry", "entries") : "no entry", null, books)}
            {(tab !== "all" || !shut.books) && <>
              {shown.length === 0 && (
                <div className="jd-grid bk jd-row bk-none">
                  <div className="td first mono faint">–</div>
                  <div className="td bk-ref"><b>{n.kind === "close" ? "No entry needed" : "No entry found"}</b><span>{n.kind === "close" ? `Books to ${n.refs[0]}` : "Find a match or close it to an account"}</span></div>
                  <div className="td" /><div className="td" />
                  <div className="td bk-st off">{warnIcon}<span>{n.kind === "close" ? "Bank only" : "Missing"}</span></div>
                  {amt(null, "grp")}{amt(null, "last")}
                </div>
              )}
              {shown.map((c, i) => {
                const f = Object.fromEntries(compare(l, c, used(c)).map((r) => [r.field, r]));
                const tag = tagOf(l, c, n, used(c)), act = entryActions(c);
                const flag = (k: string) => (f[k].ok ? null : <span className="bk-flag" title={`${k}: ${f[k].text}`}>{warnIcon}</span>);
                const cell = (k: string, body: React.ReactNode, cls = "") => <div className={`td ${cls}`} title={f[k].ok ? undefined : `${k}: ${f[k].text}`}>{body}{flag(k)}</div>;
                const best = counted.some((x) => x.ref === c.ref) && n.kind !== "choose";
                return (
                  <div key={c.ref} className={`jd-grid bk jd-row${act ? " bk-acts" : ""}${best ? " bk-best" : ""}`}>
                    <div className="td first mono faint">{i + 2}</div>
                    <div className="td bk-refrow"><span className="bk-refcol"><b>{c.ref}</b><span>{c.desc}</span></span>{flag("Reference")}</div>
                    {cell("Counterparty", <span className="bk-txt">{c.party}</span>)}
                    {cell("Date", dayLabel(c.day))}
                    <div className={`td bk-st ${tag.tone}`} title={`Status: ${f.Status.text}`}>{tag.tone === "ok" ? okIcon : tag.tone === "warn" ? warnIcon : <span className="bk-dot" />}<span>{tag.text}</span>{act && <span className="bk-act">{act}</span>}</div>
                    {amt(null, "grp")}
                    {amt(c.amount, "last", !f.Amount.ok, `Amount: ${f.Amount.text}`)}
                  </div>
                );
              })}
              {isOpen && gone.length > 0 && (
                <div className="jd-grid bk jd-row jd-subtotal">
                  <div className="td first" style={{ gridColumn: "span 5" }}><button className="br-ghost" onClick={() => restore(l.id)}>Show {plural(gone.length, "dismissed entry", "dismissed entries")}</button></div>
                  <div className="td grp" /><div className="td last" />
                </div>
              )}
            </>}
          </>}

          <div className="jd-grid bk jd-total">
            <div className="td first bold" style={{ gridColumn: "span 4" }}>{diff ? `Difference · ${money(Math.abs(diff))}` : "Difference · $0.00"}</div>
            <div className="td">{diff ? <span className="bk-st off">{warnIcon}<span>{n.kind === "choose" ? "Pick one entry" : counted.length ? "Doesn't tie out" : "Nothing to tie to"}</span></span> : <span className="bk-st ok">{okIcon}<span>Ties out</span></span>}</div>
            <div className="td r net bold grp">{money(l.amount)}</div>
            <div className="td r net bold last">{counted.length ? money(books) : "—"}</div>
          </div>

          </>}
          {/* Under the ledger, as on the journal page: the best entry checked field by field, then the nearest
              open entries Blade didn't suggest, each with the reason. */}
          {(() => {
            const c = counted[0] ?? shown[0];
            if (!c || (look === "table" && tab === "bank")) return null;
            const rows = compare(l, c, used(c));
            return (
              <section className="bk-sec">
                <button className="bk-sec-head" aria-expanded={!shut.checks} onClick={() => setShut((x) => ({ ...x, checks: !x.checks }))}><span className={`jd-card-caret${shut.checks ? " closed" : ""}`}>{Icon.caretTri}</span>Checks<span>{c.ref} · {rows.filter((r) => r.ok).length}/{rows.length} agree</span></button>
                {!shut.checks && <><div className="jd-grid ck thead"><div className="th first">Field</div><div className="th">{ACCOUNT.bank}</div><div className="th">NetSuite</div><div className="th last">Result</div></div>
                {rows.map((r) => (
                  <div key={r.field} className={`jd-grid ck jd-row${r.ok ? "" : " ck-off"}`}>
                    <div className="td first faint">{r.field}</div><div className="td"><span className="bk-txt">{r.bank}</span></div><div className="td"><span className="bk-txt">{r.books}</span></div>
                    <div className={`td last bk-st${r.ok ? " ok" : " off"}`}>{r.ok ? okIcon : warnIcon}<span>{r.text}</span></div>
                  </div>
                ))}</>}
              </section>
            );
          })()}
          {(() => {
            if (!isOpen || l.kind === "payout" || (look === "table" && tab === "bank")) return null;
            const near = openBooks(run, l).filter((b) => !shown.some((c) => c.ref === b.ref) && !gone.includes(b.ref))
              .map((b) => ({ b, d: Math.abs(b.day - l.day), a: Math.round(Math.abs(b.amount - l.amount) * 100) / 100 }))
              .sort((x, y) => x.a - y.a || x.d - y.d).slice(0, 5);
            if (!near.length) return null;
            return (
              <section className="bk-sec">
                <button className="bk-sec-head" aria-expanded={!shut.near} onClick={() => setShut((x) => ({ ...x, near: !x.near }))}><span className={`jd-card-caret${shut.near ? " closed" : ""}`}>{Icon.caretTri}</span>Other open entries<span>{near.length} closest that Blade didn't suggest</span></button>
                {!shut.near && <><div className="jd-grid nm thead"><div className="th first">Reference</div><div className="th">Counterparty</div><div className="th">Date</div><div className="th">Why not</div><div className="th r last">NetSuite</div></div>
                {near.map(({ b, d, a }) => (
                  <div key={b.ref} className="jd-grid nm jd-row">
                    <div className="td first bk-ref"><b>{b.ref}</b><span>{b.desc}</span></div>
                    <div className="td"><span className="bk-txt">{b.party}</span></div>
                    <div className="td">{dayLabel(b.day)}</div>
                    <div className="td bk-st muted"><span>{[a ? `${money(a)} ${Math.abs(b.amount) < Math.abs(l.amount) ? "short" : "over"}` : "", d > 3 ? `${d} days apart` : "", b.party !== l.party ? "different party" : ""].filter(Boolean).join(" · ") || "Close, but not suggested"}</span></div>
                    <div className="td r net last">{money(b.amount)}</div>
                  </div>
                ))}</>}
              </section>
            );
          })()}
        </div>
      </div>

      {/* The journal page's details panel: the next step first, then properties, then activity. */}
      <aside className={`jd-panel${panelOpen ? " open" : ""}`} style={{ top: panelTop }} aria-hidden={!panelOpen} aria-label="Details">
        <div className="jd-card bk-next">
          <div className="jd-card-head"><span className="jd-card-title">{isOpen ? "Next step" : "Done"}</span></div>
          <b>{titleOf(l, n)}</b>
          <p>{explain(l, n)}</p>
        </div>
        <div className="jd-card bk-props">
          <div className="jd-card-head"><span className="jd-card-title">Properties</span></div>
          <ul>
            <li>{status(n.group)}<span>{isOpen ? GROUPS[n.group].label : "Matched"}</span></li>
            <li>{l.amount > 0 ? Icon.arrowIn : Icon.arrowOut}<span>{money(Math.abs(l.amount))} {l.amount > 0 ? "in" : "out"}</span></li>
            <li>{Icon.today}<span>{dayLabel(l.day)}, 2026</span></li>
            <li>{l.processor ? PLogo[l.processor] : Icon.payouts}<span>{l.party}</span></li>
            <li>{Icon.journal}<span>{ACCOUNT.gl}</span></li>
          </ul>
        </div>
        <ActivityCard acts={acts} />
      </aside>

      {manual && (
        <ManualMatch run={run} line={l} active={active} sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar} onClose={() => setManual(false)}
          onConfirm={(ids, refs) => { matchLines(ids, refs, "manual"); setManual(false); say(`${ids.join(" + ")} matched to ${refs.join(" + ")}`, () => unmatchLine(ids[0])); const next = queue.slice(at + 1).concat(queue.slice(0, at)).find((x) => !ids.includes(x.id)); if (next) goTo(next); else toList(); }} />
      )}
      <ToastHost active={active} />
    </main>
  );
}
