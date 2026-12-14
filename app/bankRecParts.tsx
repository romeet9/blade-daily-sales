"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "./icons";
import { PLogo } from "./logos";
import { postJournals } from "./payoutJournals";
import { PROCESSORS } from "./payouts";
import { MONTHS, compare, dateOfDay, dayLabel, daysOf, matchLines, money, sumOf, unmatchLine, type BankLine, type Book, type Run } from "./bankRecData";
import type { Account } from "./AccountPicker";

/* Shared by the bank reconciliation list and the single-line page: what a line needs next,
   the status icons, and the message at the bottom right. */

export const FEE_ACCOUNT: Account = { code: "6170", name: "Bank service charges", hint: "Used in November" };
export const BANK_ACCOUNTS: Account[] = [
  FEE_ACCOUNT,
  { code: "7100", name: "Interest income" },
  { code: "2400", name: "Customer deposits" },
  { code: "1190", name: "Suspense" },
  { code: "6900", name: "Other operating expenses" },
];
const FEE_LABEL = `${FEE_ACCOUNT.code} · ${FEE_ACCOUNT.name}`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/* ---------- what a line needs next ---------- */

export type GroupKey = "ready" | "post" | "account" | "decide" | "fixed" | "matched";
export const GROUPS: Record<GroupKey, { label: string; hint: string }> = {
  ready: { label: "Ready to confirm", hint: "One clear match each" },
  post: { label: "Journals to post", hint: "Posting matches the deposit" },
  account: { label: "Needs an account", hint: "The payout journal is blocked" },
  decide: { label: "Needs your decision", hint: "No single clear match" },
  fixed: { label: "Fixed in this review", hint: "" },
  matched: { label: "Already matched", hint: "" },
};
export const OPEN_GROUPS: GroupKey[] = ["ready", "post", "account", "decide"];

/** match / close / post finish the line in one step; the rest need the person to look first. */
export type Next = {
  group: GroupKey;
  kind: "match" | "close" | "post" | "account" | "short" | "choose" | "manual" | "done";
  refs: string[];
  verb: string; // button on the row
  pill: string; // what the row shows at rest
};
export const oneStep = (n: Next) => n.kind === "match" || n.kind === "close" || n.kind === "post";

export function nextOf(l: BankLine, run: Run): Next {
  if (l.status === "matched") return { group: l.wasOpen ? "fixed" : "matched", kind: "done", refs: l.matchedTo, verb: "Open", pill: l.matchedTo.join(" + ") };
  if (l.kind === "payout") {
    const c = l.candidates[0];
    return c.state === "blocked"
      ? { group: "account", kind: "account", refs: [c.ref], verb: "Choose account", pill: `${plural(c.needs ?? 1, "line")} without an account` }
      : { group: "post", kind: "post", refs: [c.ref], verb: "Post", pill: c.ref };
  }
  const gone = run.dismissed[l.id] ?? [];
  const left = l.candidates.filter((c) => !gone.includes(c.ref) && !run.used.has(c.ref) && c.state !== "void");
  if (l.split && left.length === l.candidates.length) return { group: "ready", kind: "match", refs: left.map((c) => c.ref), verb: "Match both", pill: left.map((c) => c.ref).join(" + ") };
  if (l.kind === "fee") return { group: "ready", kind: "close", refs: [FEE_LABEL], verb: "Book fee", pill: FEE_LABEL };
  const same = left.filter((c) => c.amount === l.amount);
  if (same.length === 1) return { group: "ready", kind: "match", refs: [same[0].ref], verb: "Match", pill: same[0].ref };
  if (same.length > 1) return { group: "decide", kind: "choose", refs: same.map((c) => c.ref), verb: "Compare", pill: `${same.length} possible entries` };
  if (l.status === "partial" && !l.split && left.length) return { group: "decide", kind: "short", refs: [left[0].ref], verb: "Review", pill: `${money(Math.abs(left[0].amount - l.amount))} short` };
  return { group: "decide", kind: "manual", refs: [], verb: "Find a match", pill: "No entry found" };
}

/* ---------- grouping: by next step, source, day or amount ---------- */

export type GroupBy = "step" | "source" | "day" | "amount";
export type Row = { l: BankLine; n: Next };
export type Group = { key: string; step?: GroupKey; label: string; icon: React.ReactNode; hint: string; rows: Row[] };

/** Processors one by one (they bring most of the lines), everything else by who it's with. */
type Bucket = { key: string; label: string; icon: React.ReactNode };
export const SOURCES: Bucket[] = [
  ...PROCESSORS.map((p) => ({ key: p as string, label: p as string, icon: PLogo[p] })),
  { key: "customers", label: "Customers", icon: Icon.arrowIn },
  { key: "vendors", label: "Vendors", icon: Icon.arrowOut },
  { key: "bank", label: "Bank fees", icon: Icon.bank },
];
const DAYS: Bucket[] = MONTHS.flatMap(daysOf).map((d) => ({
  key: `day-${d}`, icon: Icon.today, label: `${dateOfDay(d).toLocaleDateString("en-US", { weekday: "short" })}, ${dayLabel(d)}`,
}));
const bars = (n: number) => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{[0, 1, 2].map((i) => <rect key={i} x={2.5 + i * 4} y={9.5 - i * 3} width="3" height={4 + i * 3} rx="1" opacity={i < n ? 1 : 0.25} />)}</svg>;
/** Same limits as the Amount filter. */
const AMOUNTS: Bucket[] = [{ key: "amt-l", label: "Over $20,000", icon: bars(3) }, { key: "amt-m", label: "$5,000 to $20,000", icon: bars(2) }, { key: "amt-s", label: "Under $5,000", icon: bars(1) }];
const BUCKETS = { source: SOURCES, day: DAYS, amount: AMOUNTS };
const sourceOf = (l: BankLine) => l.processor ?? (l.kind === "fee" ? "bank" : l.kind === "vendor" ? "vendors" : "customers");

export function bucketOf(l: BankLine, by: Exclude<GroupBy, "step">) {
  const a = Math.abs(l.amount);
  return by === "source" ? sourceOf(l) : by === "day" ? `day-${l.day}` : a > 20000 ? "amt-l" : a >= 5000 ? "amt-m" : "amt-s";
}

const LEFT: [GroupKey, string, string][] = [["ready", "to confirm", "to confirm"], ["post", "to post", "to post"], ["account", "needs an account", "need an account"], ["decide", "to decide", "to decide"]];
export const leftText = (rows: Row[]) => LEFT.map(([g, one, many]) => { const k = rows.filter((r) => r.n.group === g).length; return k ? `${k} ${k === 1 ? one : many}` : ""; }).filter(Boolean).join(" · ");

export function groupRows(rows: Row[], by: GroupBy, steps: GroupKey[]): Group[] {
  const byStep = steps.map((g) => ({ key: g as string, step: g, label: GROUPS[g].label, icon: status(g), hint: GROUPS[g].hint, rows: rows.filter((r) => r.n.group === g) }));
  const out: Group[] = by === "step" ? byStep : BUCKETS[by].map((s) => {
    const own = byStep.flatMap((g) => g.rows).filter((r) => bucketOf(r.l, by) === s.key);
    return { ...s, hint: leftText(own), rows: own };
  });
  return out.filter((g) => g.rows.length);
}

/** The grouping picked on the list. The line page reads it too, so previous / next agree with the list. */
export const order: { by: GroupBy } = { by: "source" };
export const inOrder = (run: Run, matched: boolean): BankLine[] =>
  groupRows(run.lines.map((l) => ({ l, n: nextOf(l, run) })), order.by, matched ? ["fixed", "matched"] : OPEN_GROUPS).flatMap((g) => g.rows.map((r) => r.l));

/** What one button can finish for these lines. Posting can't be undone, so the label always says when it will post. */
export function bulkOf(rows: Row[]) {
  const doable = rows.filter((r) => oneStep(r.n));
  const post = doable.filter((r) => r.n.kind === "post").length, match = doable.length - post;
  if (doable.length === 1 && doable[0].n.kind === "close") return { doable, label: doable[0].n.verb };
  return { doable, label: !post ? `Match ${match}` : !match ? `Post ${post}` : `Match ${match} and post ${post}` };
}

/** What NetSuite has for this line: the matched amount, or the entry it would match. 0 when there's nothing yet. */
export function booksAmount({ l, n }: Row) {
  if (n.kind === "done") return l.amount;
  if (n.kind === "close" || n.kind === "manual") return 0;
  const hits = l.candidates.filter((c) => n.refs.includes(c.ref));
  return l.split && n.kind === "match" ? sumOf(hits) : hits[0]?.amount ?? 0;
}

/* ---------- words ---------- */

export function titleOf(l: BankLine, n: Next): string {
  switch (n.kind) {
    case "done": return l.how === "closed" ? `${l.id} is booked to ${l.matchedTo[0]}` : `${l.id} is matched to ${list(l.matchedTo)}`;
    case "match": return `Match ${l.id} to ${list(n.refs)}`;
    case "close": return `Book the bank fee ${l.id}`;
    case "post": return `Post the journal for ${l.id}`;
    case "account": return `Finish the journal for ${l.id}`;
    case "short": return `Decide on the short payment ${l.id}`;
    case "choose": return `Choose the entry for ${l.id}`;
    case "manual": return `Find the entry for ${l.id}`;
  }
}

export function explain(l: BankLine, n: Next): string {
  const c = l.candidates.find((x) => x.ref === n.refs[0]);
  switch (n.kind) {
    case "done":
      return l.how === "closed" ? "No NetSuite entry was needed. The amount is booked straight to the account."
        : l.how === "posted" ? "The payout journal posted to NetSuite, and the deposit matched it."
        : l.how === "manual" ? "Matched by hand." : "Matched automatically when the statement was imported.";
    case "match": {
      if (l.split) return `Together these entries make the full amount: ${l.candidates.map((x) => money(x.amount)).join(" + ")} = ${money(l.amount)}.`;
      const rows = compare(l, c!, false);
      const off = rows.filter((r) => !r.ok);
      const why = off.map((r) => (r.field === "Reference" ? "The bank reference isn't written on it, so check it's the right one." : `${r.field}: ${r.text.toLowerCase()}.`)).join(" ");
      return `${n.refs[0]} agrees on ${rows.length - off.length} of ${rows.length} fields. ${why}`.trim();
    }
    case "close": return `The bank charged this directly, so NetSuite has no entry for it. November's fee went to ${FEE_LABEL}.`;
    case "post": return "The money is in the bank and every line of the payout journal has an account. Posting the journal to NetSuite matches this deposit.";
    case "account": return `${plural(c?.needs ?? 1, "line")} in the payout journal ${c?.needs === 1 ? "has" : "have"} no account yet. Choose one and post the journal, and this deposit matches by itself.`;
    case "short": return `${l.party} paid ${money(Math.abs(c!.amount - l.amount))} less than ${c!.ref}. Match it as a part payment, or find a different entry.`;
    case "choose": return `${n.refs.length} entries have this exact amount. Match the right one, or dismiss the one that doesn't belong.`;
    case "manual": return "No single NetSuite entry has this amount. Combine several entries, or close the line to an account.";
  }
}

export const TYPE_LABEL: Record<BankLine["kind"], string> = { payout: "Payout deposit", customer: "Customer payment", vendor: "Vendor payment", fee: "Bank fee", return: "Returned payment" };
export const subOf = (l: BankLine) => (l.kind === "payout" ? "Payout deposit" : l.desc);
export const dateOf = (b: Book) => dayLabel(b.day);

/* ---------- actions + message ---------- */

type Toast = { key: number; text: string; undo?: () => void } | null;
let toast: Toast = null;
const subs = new Set<() => void>();
export const say = (text: string, undo?: () => void) => { toast = { key: Date.now(), text, undo }; subs.forEach((f) => f()); };
const hush = () => { toast = null; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => (subs.add(f), () => { subs.delete(f); });

/** Finish every line here that needs only one step. Posting can't be undone, so Undo shows for matches only. */
export function confirmLines(lines: BankLine[], run: Run) {
  const todo = lines.map((l) => ({ l, n: nextOf(l, run) })).filter(({ n }) => oneStep(n));
  if (!todo.length || run.closed) return;
  const posts = todo.filter(({ n }) => n.kind === "post");
  const matches = todo.filter(({ n }) => n.kind !== "post");
  matches.forEach(({ l, n }) => matchLines([l.id], n.refs, n.kind === "close" ? "closed" : "manual"));
  if (posts.length) postJournals(posts.map(({ l }) => l.id));
  const one = todo.length === 1 ? todo[0] : null;
  say(
    one ? (one.n.kind === "post" ? `${one.n.refs[0]} posted, ${one.l.id} matched` : `${one.l.id} ${one.n.kind === "close" ? "booked" : "matched"} to ${one.n.refs.join(" + ")}`)
      : [matches.length && `${plural(matches.length, "line")} matched`, posts.length && `${plural(posts.length, "journal")} posted and matched`].filter(Boolean).join(", "),
    posts.length ? undefined : () => matches.forEach(({ l }) => unmatchLine(l.id)),
  );
}
export function matchTo(l: BankLine, refs: string[], how: "manual" | "closed" = "manual") {
  matchLines([l.id], refs, how);
  say(`${l.id} ${how === "closed" ? "booked" : "matched"} to ${refs.join(" + ")}`, () => unmatchLine(l.id));
}

export function ToastHost({ active, lifted }: { active: boolean; lifted?: boolean }) {
  const t = useSyncExternalStore(subscribe, () => toast, () => null);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(hush, 6000);
    return () => clearTimeout(id);
  }, [t]);
  if (!t || !active) return null;
  return (
    <div className={`br-toast${lifted ? " lifted" : ""}`} role="status" key={t.key}>
      {status("fixed")}
      <span>{t.text}</span>
      {t.undo && <button className="br-toast-undo" onClick={() => { t.undo!(); hush(); }}>Undo</button>}
      <button className="br-toast-x" onClick={hush} aria-label="Dismiss message">{Icon.x}</button>
    </div>
  );
}

/* ---------- status icons (Linear's progress circles) ---------- */

const ring = (color: string, inner: React.ReactNode, dash?: string) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="6" stroke={color} strokeWidth="1.5" strokeDasharray={dash} />{inner}</svg>
);
export function status(g: GroupKey): React.ReactNode {
  if (g === "ready") return ring("#5e6ad2", <path d="M7 3.5A3.5 3.5 0 1 1 3.5 7H7z" fill="#5e6ad2" />);
  if (g === "post") return ring("#0f9b8e", <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="#0f9b8e" />);
  if (g === "account") return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.75" fill="#d9622b" /><path d="M7 3.8v3.7M7 9.9v.1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>;
  if (g === "decide") return ring("#a3a3a8", null);
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.75" fill="#bfe672" /><path d="M4.2 7.2l1.9 1.9 3.7-4" stroke="#1a250b" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
const svg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const okIcon = <svg {...svg} stroke="#5f8f1c"><circle cx="7" cy="7" r="5.3" /><path d="M4.7 7.2l1.6 1.6 3-3.3" /></svg>;
export const warnIcon = <svg {...svg} stroke="#BB4D00"><path d="M7 2.2l5.2 9.3H1.8z" /><path d="M7 6v2.3M7 10v.1" /></svg>;
