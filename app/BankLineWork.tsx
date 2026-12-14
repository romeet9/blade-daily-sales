"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { AccountPicker, SUGGESTED } from "./AccountPicker";
import { classifyLine, journalById, usePosting } from "./payoutJournals";
import { ACCOUNT, compare, dayLabel, money, sumOf, unmatchLine, type Run } from "./bankRecData";
import { BANK_ACCOUNTS, FEE_ACCOUNT, confirmLines, explain, matchTo, okIcon, plural, say, subOf, titleOf, warnIcon, type Row } from "./bankRecParts";

/* One bank line, ready to finish on the spot: the task, the bank line beside its NetSuite entry, and the buttons.
   Used by Focus and Inbox. Keys: M main action, left / right for another entry. Give it the line's id as its key. */

export function LineWork({ run, row, busy, onTouch, onManual, onOpen, onMenu, onSkip }: {
  run: Run; row: Row; busy: boolean; onSkip?: () => void;
  onTouch: (id: string) => void; // called just before anything changes on the line
  onManual: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onMenu: (open: boolean) => void;
}) {
  const posting = usePosting();
  const [choice, setChoice] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null); // "close", or the journal line being given an account
  useEffect(() => { onMenu(!!menu); return () => onMenu(false); }, [menu]); // eslint-disable-line react-hooks/exhaustive-deps

  const { l, n } = row;
  const done = n.kind === "done";
  const gone = run.dismissed[l.id] ?? [];
  const entries = (l.kind !== "payout" || l.late) && !done ? l.candidates.filter((c) => c.state !== "void" && !gone.includes(c.ref) && !run.used.has(c.ref)) : [];
  const whole = !!l.split && n.kind === "match"; // several entries that make up the line together
  const entry = entries.find((c) => c.ref === choice) ?? entries.find((c) => n.refs.includes(c.ref)) ?? entries[0];
  const journal = l.kind === "payout" && !l.late ? journalById(l.id, posting) : null;
  const gaps = journal?.lines.filter((x) => x.lineId) ?? [];
  const missing = gaps.find((x) => !x.account);

  const main = run.closed || done ? null
    : journal || n.kind === "post" ? (missing ? "Choose account" : "Post and match")
    : n.kind === "close" ? "Book fee"
    : whole ? "Match both"
    : !entry ? "Find a match"
    : entry.amount === l.amount ? `Match to ${entry.ref}` : n.kind === "short" ? "Match as part payment" : "Find a match";

  function primary() {
    if (!main) return;
    onTouch(l.id);
    if (journal && missing) setMenu(missing.lineId!);
    else if (journal || n.kind === "post" || whole || n.kind === "close") confirmLines([l], run);
    else if (main === "Find a match") onManual(l.id);
    else matchTo(l, [entry!.ref]);
  }

  useEffect(() => {
    if (busy) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || t.tagName === "INPUT") return;
      if (menu) { if (e.key === "Escape") { e.preventDefault(); setMenu(null); } return; }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && entries.length > 1 && !whole) {
        e.preventDefault();
        const j = entries.indexOf(entry!) + (e.key === "ArrowRight" ? 1 : -1);
        setChoice(entries[(j + entries.length) % entries.length].ref);
      }
      else if (e.key.toLowerCase() === "m") { e.preventDefault(); primary(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const facts = entry ? compare(l, entry, false) : [];
  return (
    <div className="bf-line" data-focus={l.id}>
      <h2>{titleOf(l, n)}</h2>
      <p className="bf-why">{n.kind === "choose" ? `${n.refs.length} entries have this exact amount. Pick the right one below.` : n.kind === "account" ? `${plural(gaps.filter((g) => !g.account).length, "line")} in the payout journal still ${gaps.filter((g) => !g.account).length === 1 ? "needs" : "need"} an account. Then the journal can post, and the deposit matches.` : explain(l, n)}</p>

      {!done && !l.split && entries.length > 1 && (
        <div className="bf-picks" role="radiogroup" aria-label="Possible entries">
          {entries.map((c) => (
            <button key={c.ref} role="radio" aria-checked={c === entry} className={c === entry ? "on" : ""} onClick={() => setChoice(c.ref)}>{c.ref}{c.note && <span>{c.note}</span>}</button>
          ))}
        </div>
      )}

      <div className="bf-pair">
        <section className="bf-card" aria-label="Bank line">
          <header>{l.processor ? PLogo[l.processor] : Icon.bank}<b>{ACCOUNT.bank}</b><span>{l.id}</span></header>
          <p className="bf-amt">{money(l.amount)}</p>
          <dl>
            <div><dt>Date</dt><dd>{dayLabel(l.day)}</dd></div>
            <div><dt>{l.processor ? "Processor" : "Counterparty"}</dt><dd>{l.party}</dd></div>
            <div><dt>Reference</dt><dd>{l.id}</dd></div>
            <div><dt>Type</dt><dd>{subOf(l)}</dd></div>
          </dl>
        </section>

        {done || n.kind === "close" ? (
          <section className="bf-card" aria-label="NetSuite entry">
            <header>{Icon.journal}<b>NetSuite</b><span>{n.refs.join(" + ")}</span></header>
            <p className="bf-amt">{money(l.amount)}{done && <span className="br-verdict">{okIcon}{l.how === "closed" ? "Booked" : "Matched"}</span>}</p>
            <dl>
              <div><dt>{done && l.how !== "closed" ? "Entry" : "Account"}</dt><dd>{n.refs.join(" + ")}</dd></div>
              <div><dt>Status</dt><dd>{done ? (l.how === "auto" ? "Matched by Blade" : l.how === "posted" ? "Journal posted" : l.how === "closed" ? "Booked by you" : "Matched by hand") : "Not booked yet"}</dd></div>
            </dl>
          </section>
        ) : whole ? (
          <section className="bf-card" aria-label="NetSuite entries">
            <header>{Icon.journal}<b>NetSuite</b><span>{plural(l.candidates.length, "entry", "entries")}</span></header>
            <p className="bf-amt">{money(sumOf(l.candidates))}<span className="br-verdict">{okIcon}Exact together</span></p>
            <dl>{l.candidates.map((c) => <div key={c.ref}><dt>{c.ref}</dt><dd>{c.desc}</dd><span className="br-verdict">{money(c.amount)}</span></div>)}</dl>
          </section>
        ) : journal ? (
          <section className="bf-card" aria-label="Payout journal">
            <header>{Icon.journal}<b>NetSuite</b><span>{journal.id}</span></header>
            <p className="bf-amt">{money(l.amount)}</p>
            {gaps.length === 0 && (
              <dl>
                <div><dt>Status</dt><dd>Not posted yet</dd></div>
                <div><dt>Lines</dt><dd>{journal.lines.length}, all with an account</dd></div>
              </dl>
            )}
            <ul className="bf-gaps">
              {gaps.map((g) => (
                <li key={g.lineId}>
                  <span className="bf-gap-memo"><b>{g.memo.replace("Adjustment · ", "").replace(/^./, (c) => c.toUpperCase())}</b><small>{money(g.debit !== null ? -g.debit : g.credit!)}</small></span>
                  <span className="lm-root">
                    <button className={`bf-acct${g.account ? "" : " none"}`} aria-haspopup="listbox" aria-expanded={menu === g.lineId} onClick={() => setMenu(menu === g.lineId ? null : g.lineId!)}>{g.account ? okIcon : Icon.plus}<span>{g.account ?? "Choose account"}</span></button>
                    {menu === g.lineId && <AccountPicker title={`Book ${g.memo.replace("Adjustment · ", "")} to account…`} className="below classify-menu bf-menu" suggested={/chargeback/i.test(g.memo) ? SUGGESTED : []} onClose={() => setMenu(null)} onPick={(a) => { onTouch(l.id); classifyLine(l.id, g.lineId!, `${a.code} · ${a.name}`); setMenu(null); }} />}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : entry ? (
          <section className="bf-card" aria-label="NetSuite entry">
            <header>{Icon.journal}<b>NetSuite</b><span>{entry.ref} · {entry.desc}</span></header>
            <p className={`bf-amt${facts[0].ok ? "" : " off"}`}>{money(entry.amount)}<span className="br-verdict">{facts[0].ok ? okIcon : warnIcon}{facts[0].text}</span></p>
            <dl>{facts.slice(1).map((f) => <div key={f.field} className={f.ok ? undefined : "off"}><dt>{f.field}</dt><dd>{f.books}</dd><span className="br-verdict">{f.ok ? okIcon : warnIcon}{f.text}</span></div>)}</dl>
          </section>
        ) : (
          <section className="bf-card empty" aria-label="NetSuite entry"><b>No entry with this amount</b><span>Combine several entries to reach {money(l.amount)}.</span></section>
        )}
      </div>

      <div className="bl-act">
        {main && <button className="btn lg primary" onClick={primary}>{main}<kbd>M</kbd></button>}
        {onSkip && <button className="btn lg" onClick={onSkip}>Skip<kbd>S</kbd></button>}
        {!run.closed && !done && !journal && (
          <>
            {main !== "Find a match" && <button className="btn lg" onClick={() => { onTouch(l.id); onManual(l.id); }}>Find another match</button>}
            <span className="lm-root">
              <button className="btn lg" aria-haspopup="listbox" aria-expanded={menu === "close"} onClick={() => setMenu(menu === "close" ? null : "close")}>{n.kind === "close" ? "Choose another account" : "Close to an account"}</button>
              {menu === "close" && <AccountPicker title={`Book ${money(l.amount)} to account…`} className="classify-menu" suggested={l.kind === "fee" ? [FEE_ACCOUNT] : []} accounts={l.kind === "fee" ? BANK_ACCOUNTS.slice(1) : BANK_ACCOUNTS} onClose={() => setMenu(null)}
                onPick={(a) => { onTouch(l.id); setMenu(null); matchTo(l, [`${a.code} · ${a.name}`], "closed"); }} />}
            </span>
          </>
        )}
        {done && !run.closed && l.kind !== "payout" && <button className="btn lg" onClick={() => { onTouch(l.id); unmatchLine(l.id); say(`${l.id} unmatched`); }}>{l.how === "closed" ? "Undo booking" : "Unmatch"}</button>}
        <button className="btn lg bf-more" onClick={(e) => onOpen(l.id, e.metaKey || e.ctrlKey)}>Open line</button>
      </div>
    </div>
  );
}
