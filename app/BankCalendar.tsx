"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { dateOfDay, dayLabel, daysOf, money, sumOf, type Run } from "./bankRecData";
import { bucketOf, leftText, SOURCES, status, type GroupKey, type Row } from "./bankRecParts";
import { Icon } from "./icons";
import { PColor, PMark } from "./logos";

/* The month on one screen: each day shows what it needs and how much is still open. The picked day's lines sit beside it (BankLinesPanel).
   `rows` is every line that passes the search and filters. */

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const dayTitle = (d: number) => `${WEEK[dateOfDay(d).getDay()]}, ${dayLabel(d)}`;

/** Who the day still waits on outside the payout processors, the most important first: what a person must settle, then the biggest amount. */
const needsPerson = (r: Row) => r.n.group === "decide" || r.n.group === "account";
const waitingOn = (open: Row[]) => open.filter((r) => !r.l.processor).sort((a, b) => Number(needsPerson(b)) - Number(needsPerson(a)) || Math.abs(b.l.amount) - Math.abs(a.l.amount));
const whoOf = (r: Row) => (r.l.kind === "fee" ? "Bank fee" : r.l.party);

/** The processors the day's payouts come from, as a row of their marks. The ones that don't fit end in a count.
    Each sits in a small circle, overlapping the one before: processors in their own logo and colours, customers, vendors and bank fees as an icon.
    The source of the day's main issue has a red ring. */
function Sources({ of, open, cause }: { of: typeof SOURCES; open: Row[]; cause?: string }) {
  const busy = (k: string) => open.some((r) => bucketOf(r.l, "source") === k), rank = (k: string) => (k === cause ? 0 : busy(k) ? 1 : 2);
  // When they don't all fit, the ones that need work stay. A narrow day has three places, a wide one four; the stylesheet picks.
  const ranked = [...of].sort((a, b) => rank(a.key) - rank(b.key)), fit = (n: number) => (of.length > n ? ranked.slice(0, n - 1) : of);
  const tight = fit(3), wide = fit(4);
  const more = (shown: typeof SOURCES, when: string) => shown.length < of.length && <span className={`more ${when}${of.some((s) => !shown.includes(s) && busy(s.key)) ? " open" : ""}`}>+{of.length - shown.length}</span>;
  return (
    <span className="bc-srcs">
      {of.filter((s) => wide.includes(s)).map((s) => <span key={s.key} className={`${tight.includes(s) ? "" : "wide "}${s.key === cause ? "cause" : busy(s.key) ? "open" : ""}`} data-src={s.key} title={s.label} style={PColor[s.key] ? { color: PColor[s.key] } : undefined}>{PMark[s.key] ?? s.icon}</span>)}
      {more(tight, "tight")}{more(wide, "wide")}
    </span>
  );
}

/** The share of lines matched, as a ring that fills up. */
const Ring = ({ done, of }: { done: number; of: number }) => (
  <svg className="bc-prog" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" />{done > 0 && <circle cx="8" cy="8" r="6.5" pathLength={100} strokeDasharray={`${(done / of) * 100} 100`} />}</svg>
);

/** The cents are dropped where the day is too narrow for them. */
function Sum({ v }: { v: number }) {
  const t = money(v);
  return <span className="bc-sum">{t.slice(0, -3)}<i>{t.slice(-3)}</i></span>;
}

/** What a day needs, the part only a person can settle first. The rest is a "+1"; the card spells it out. */
const NEEDS: [GroupKey, string][] = [["decide", "to decide"], ["account", "to assign"], ["ready", "to match"], ["post", "to post"]];
function Need({ open }: { open: Row[] }) {
  const [group, words] = NEEDS.find(([g]) => open.some((r) => r.n.group === g))!, n = open.filter((r) => r.n.group === group).length;
  return <span className="bc-left bc-need"><b>{open.length}</b><i>{n} {words}</i>{open.length > n && <i>+{open.length - n}</i>}</span>;
}

/** The day in full, shown while pointing at it: what it needs and the numbers. */
type Spot = { day: number; x: number; y: number; w: number; h: number };
function DayCard({ run, rows, at }: { run: Run; rows: Row[]; at: Spot }) {
  const ref = useRef<HTMLDivElement>(null);
  // Below the day, above it when there's no room, beside it when neither fits. It may reach over the day's list.
  useLayoutEffect(() => {
    const el = ref.current!, box = el.closest<HTMLElement>(".bc")!, W = box.clientWidth - 8, H = box.clientHeight - 8, w = el.offsetWidth, h = el.offsetHeight;
    let left = Math.max(8, Math.min(at.x, W - w)), top = at.y + at.h + 6;
    if (top + h > H) top = at.y - h - 6;
    if (top < 0) { left = at.x + at.w + 6 + w <= W ? at.x + at.w + 6 : Math.max(8, at.x - w - 6); top = Math.max(0, Math.min(at.y, H - h)); }
    el.style.left = `${left}px`; el.style.top = `${top}px`;
  });
  const lines = rows.map((r) => r.l), open = rows.filter((r) => r.l.status !== "matched"), done = rows.length - open.length;
  const top = open.reduce<Row | undefined>((m, r) => (m && Math.abs(m.l.amount) >= Math.abs(r.l.amount) ? m : r), undefined);
  const closing = Math.round((run.statement - sumOf(run.lines.filter((l) => l.day > at.day))) * 100) / 100;
  const who = waitingOn(open);
  const sourceOf = (r: Row) => SOURCES.find((s) => s.key === bucketOf(r.l, "source"))!;
  const stat = (icon: React.ReactNode, label: string, value: React.ReactNode) => <div><dt>{icon}{label}</dt><dd>{value}</dd></div>;
  return (
    <div className="bc-card" role="tooltip" id="bc-card" ref={ref}>
      <header><b>{dayTitle(at.day)}</b><span className="bc-done"><Ring done={done} of={rows.length} />{done} of {rows.length} matched</span></header>
      <ul>
        {open.length === 0 && <li>{status("fixed")}All matched</li>}
        {NEEDS.map(([g]) => { const n = open.filter((r) => r.n.group === g); return n.length > 0 && <li key={g}>{status(g)}{leftText(n)}<span>{money(sumOf(n.map((r) => r.l)))}</span></li>; })}
      </ul>
      <dl>
        {stat(Icon.arrowIn, "Money in", money(sumOf(lines.filter((l) => l.amount > 0))))}
        {stat(Icon.arrowOut, "Money out", money(sumOf(lines.filter((l) => l.amount < 0))))}
        {stat(Icon.bank, "Bank total", money(sumOf(lines)))}
        {stat(Icon.journal, "Matched in books", money(sumOf(lines.filter((l) => l.status === "matched"))))}
        {who.length > 0 && stat(Icon.payouts, "Waiting on", <><span className="bc-full">{whoOf(who[0])}</span>{who.length > 1 && <small>+{who.length - 1}</small>}</>)}
        {top && stat(Icon.largest, "Biggest open", <>{top.l.processor && <span className="bc-logo">{PMark[sourceOf(top).key]}</span>}{money(top.l.amount)}</>)}
        {stat(Icon.balance, "Closing balance", money(closing))}
      </dl>
    </div>
  );
}

export function BankCalendar({ run, rows, day, onDay }: { run: Run; rows: Row[]; day: number; onDay: (d: number) => void }) {
  const days = daysOf(run.month), before = dateOfDay(run.month.from).getDay();
  const cells = Array.from({ length: Math.ceil((before + days.length) / 7) * 7 }, (_, i) => run.month.from + i - before);
  const [card, setCard] = useState<Spot | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hide = () => { clearTimeout(wait.current); setCard(null); };
  useEffect(() => () => clearTimeout(wait.current), []);
  // Waits a moment, so crossing the month doesn't flash cards.
  const show = (el: HTMLElement, d: number) => {
    clearTimeout(wait.current);
    wait.current = setTimeout(() => {
      setCard({ day: d, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    }, card ? 60 : 350);
  };
  const cardRows = card ? rows.filter((r) => r.l.day === card.day) : [];
  return (
    <div className="bc-month" onMouseLeave={hide} role="group" aria-label={run.month.label}>
      <div className="bc-week">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="bc-grid">
        {cells.map((d) => {
          if (d < run.month.from || d > run.month.to) return <span key={d} className="bc-cell out" />;
          const mine = rows.filter((r) => r.l.day === d), open = mine.filter((r) => r.l.status !== "matched"), from = SOURCES.filter((s) => mine.some((r) => bucketOf(r.l, "source") === s.key));
          // What only a person can settle, the biggest amount first: its source is the day's main issue.
          const issue = open.filter(needsPerson).sort((a, b) => Math.abs(b.l.amount) - Math.abs(a.l.amount))[0];
          const cause = issue && from.find((s) => s.key === bucketOf(issue.l, "source"));
          // The line under the amount: the main issue first, in the orange of the corner mark; otherwise the customer or vendor still waited on.
          const who = waitingOn(open), lead = issue ?? who[0], others = who.filter((r) => r !== lead).length;
          const leadName = lead && (lead.l.processor ? from.find((s) => s.key === lead.l.processor)?.label.replace(" Payments", "") : whoOf(lead));
          return (
            <button key={d} data-day={d} className={`bc-cell${d === day ? " on" : ""}${mine.length && !open.length ? " done" : ""}`} aria-pressed={d === day} aria-describedby={card?.day === d ? "bc-card" : undefined} onClick={() => { hide(); onDay(d); }}
              onMouseEnter={(e) => (mine.length ? show(e.currentTarget, d) : hide())} onMouseLeave={() => clearTimeout(wait.current)}
              onFocus={(e) => { if (mine.length && e.currentTarget.matches(":focus-visible")) show(e.currentTarget, d); }} onBlur={hide} onKeyDown={(e) => { if (e.key === "Escape" && card) { e.stopPropagation(); hide(); } }}
              aria-label={`${dayLabel(d)}: ${open.length ? `${leftText(open)}, ${money(sumOf(open.map((r) => r.l)))}` : mine.length ? "all matched" : "no lines"}${from.length ? `. From ${from.map((s) => s.label).join(", ")}` : ""}${cause ? `. Main issue: ${issue.l.processor ?? whoOf(issue)}` : ""}`}>
              <span className="bc-num">{dateOfDay(d).getDate()}{mine.length > 0 && !open.length && status("fixed")}{issue && <span className="bc-flag">{status("account")}</span>}{open.length > 0 && !issue && <Ring done={mine.length - open.length} of={mine.length} />}</span>
              {open.length > 0 && <><Need open={open} /><Sum v={sumOf(open.map((r) => r.l))} /></>}
              {mine.length > 0 && !open.length && <span className="bc-left">{mine.length}<i> matched</i></span>}
              {lead && <span className={`bc-who${lead === issue ? " cause" : ""}`}><i>{leadName}{others > 0 && <small> +{others}</small>}</i></span>}
              {from.length > 0 && <span className="bc-foot"><Sources of={from} open={open} cause={cause?.key} /></span>}
            </button>
          );
        })}
      </div>
      {card && cardRows.length > 0 && <DayCard run={run} rows={cardRows} at={card} />}
    </div>
  );
}
