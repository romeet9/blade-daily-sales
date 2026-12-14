"use client";

import { ACCOUNT, dayLabel, money, sumOf, type Book, type Run } from "./bankRecData";
import { Icon } from "./icons";
import { booksAmount, dateOf, oneStep, plural, status, subOf, type Group, type Row } from "./bankRecParts";

/* Side by side: what Chase says on the left, what NetSuite says on the right, and the gap between them. One group is
   open at a time so it stays on one screen; a search or filter opens them all. The last group is the other direction:
   entries in NetSuite that no bank line uses. */

export const LOOSE_KEY = "books-only";

function booksText({ l, n }: Row): [string, string] {
  const hits = l.candidates.filter((c) => n.refs.includes(c.ref));
  if (n.kind === "manual") return ["No entry found", "Combine entries or close it"];
  if (n.kind === "close") return ["No entry needed", `Books to ${n.refs[0]}`];
  if (n.kind === "choose") return [`${hits.length} possible entries`, n.refs.join(" or ")];
  return [n.refs.join(" + "), hits.length ? (/ \d+$/.test(hits[0].desc) ? hits[0].desc : `${hits[0].desc} · ${dateOf(hits[0])}`) : l.how === "closed" ? "Booked to an account" : "Matched by hand"];
}
function verdict(r: Row): [string, boolean] {
  const k = r.n.kind;
  if (k === "done") return ["Matched", true];
  if (k === "match") return ["Agrees", true];
  if (k === "close") return ["Bank only", true];
  if (k === "post") return ["Not posted", true];
  if (k === "account") return ["Needs an account", false];
  if (k === "short") return [r.n.pill, false];
  return [k === "choose" ? "Choose one" : "Missing", false];
}
/** Amounts can agree while the journal isn't in NetSuite yet, so that is said before "No gap". */
const gapText = (v: number, rows: Row[]) => {
  const waiting = rows.filter((r) => r.n.kind === "post" || r.n.kind === "account").length;
  return v ? `${money(v)} gap` : waiting ? `${waiting} not posted` : "No gap";
};

export function BankPairs({ run, groups, loose, seen, full, onFull, isOpen, onToggle, headAct, cursor, picked, onCursor, onOpen, onAct }: {
  run: Run; groups: Group[]; loose: Book[]; seen: (g: Group) => Row[]; full: string[]; onFull: (k: string) => void;
  isOpen: (k: string) => boolean; onToggle: (k: string) => void; headAct: (g: Group) => { label: string; run: () => void } | null;
  cursor: string | null; picked: string[]; onCursor: (id: string) => void; onOpen: (id: string, newTab: boolean) => void; onAct: (r: Row) => void;
}) {
  const head = (k: string) => ({ className: `bp-group${isOpen(k) ? " open" : ""}${cursor === `src:${k}` ? " cur" : ""}`, "data-line": `src:${k}`, onMouseMove: () => { if (cursor !== `src:${k}`) onCursor(`src:${k}`); } });
  return (
    <div className="bp">
      <div className="bp-cols" aria-hidden="true">
        <div className="bp-three"><span>{Icon.bank}{ACCOUNT.bank} •• {ACCOUNT.mask}</span><span /><span>{Icon.journal}NetSuite</span></div><span className="bp-end" />
      </div>
      {groups.map((g) => {
        const on = isOpen(g.key), act = headAct(g), bank = sumOf(g.rows.map((r) => r.l)), books = sumOf(g.rows.map((r) => ({ amount: booksAmount(r) })));
        const rows = seen(g);
        return (
          <section key={g.key} aria-label={g.label}>
            <div {...head(g.key)}>
              <button className="bp-three" onClick={() => onToggle(g.key)} aria-expanded={on}>
                <span className="bp-side"><span className={`jd-card-caret${on ? "" : " closed"}`}>{Icon.caretTri}</span><span className="br-group-ico">{g.icon}</span><b>{g.label}</b><small>{g.rows.length}</small><i>{money(bank)}</i></span>
                <span className={`bp-mid${Math.round((bank - books) * 100) ? " off" : ""}`}>{gapText(Math.round((bank - books) * 100) / 100, g.rows)}</span>
                <span className="bp-side"><i>{money(books)}</i></span>
              </button>
              <span className="bp-end">{act && <button className="btn sm" onClick={act.run}>{act.label}</button>}</span>
            </div>
            {on && rows.map((r) => {
              const { l, n } = r, [ref, about] = booksText(r), [word, ok] = verdict(r), none = n.kind === "manual" || n.kind === "close";
              return (
                <div key={l.id} data-line={l.id} data-route={`bank:${l.id}`} data-route-label={l.id} className={`bp-row${l.id === cursor ? " cur" : ""}${picked.includes(l.id) ? " picked" : ""}`}
                  onMouseMove={() => { if (cursor !== l.id) onCursor(l.id); }} onClick={(e) => onOpen(l.id, e.metaKey || e.ctrlKey)}>
                  <div className="bp-three">
                    <div className="bp-side"><button className="bc-name" onClick={(e) => { e.stopPropagation(); onOpen(l.id, e.metaKey || e.ctrlKey); }}><b>{l.party}</b><small>{l.id} · {subOf(l)} · {dayLabel(l.day)}</small></button><i>{money(l.amount)}</i></div>
                    <span className={`bp-mid${ok ? "" : " off"}`} title={word}>{status(n.group)}<span>{word}</span></span>
                    <div className={`bp-side${none ? " none" : ""}`}><span className="bc-name"><b>{ref}</b><small>{about}</small></span><i>{none ? "–" : money(booksAmount(r))}</i></div>
                  </div>
                  <span className="bp-end">{!run.closed && n.kind !== "done" && <button className={`btn sm${oneStep(n) ? " primary" : ""}`} onClick={(e) => { e.stopPropagation(); onAct(r); }} title={`${n.verb} (M)`}>{n.verb}</button>}</span>
                </div>
              );
            })}
            {on && (g.rows.length > rows.length || full.includes(g.key)) && <button className="br-show" onClick={() => onFull(g.key)}>{full.includes(g.key) ? "Show fewer" : `Show all ${g.rows.length}`}</button>}
          </section>
        );
      })}
      {loose.length > 0 && (
        <section aria-label="Only in NetSuite">
          <div {...head(LOOSE_KEY)}>
            <button className="bp-three" onClick={() => onToggle(LOOSE_KEY)} aria-expanded={isOpen(LOOSE_KEY)}>
              <span className="bp-side"><span className={`jd-card-caret${isOpen(LOOSE_KEY) ? "" : " closed"}`}>{Icon.caretTri}</span><span className="br-group-ico">{Icon.journal}</span><b>Only in NetSuite</b><small>{loose.length}</small></span>
              <span className="bp-mid">Not in the Difference</span>
              <span className="bp-side"><i>{plural(loose.length, "entry", "entries")}</i></span>
            </button>
            <span className="bp-end" />
          </div>
          {isOpen(LOOSE_KEY) && loose.map((b) => (
            <div key={b.ref} className="bp-row still">
              <div className="bp-three">
                <div className="bp-side none"><span className="bc-name"><b>No bank line</b></span><i>–</i></div>
                <span className="bp-mid"><span>{b.state === "open" ? "Open invoice" : "Not cleared yet"}</span></span>
                <div className="bp-side"><span className="bc-name"><b>{b.ref}</b><small>{b.party} · {b.desc}</small></span><i>{money(b.amount)}</i></div>
              </div>
              <span className="bp-end" />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
