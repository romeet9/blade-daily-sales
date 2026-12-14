import { useMemo, useSyncExternalStore } from "react";
import { payouts } from "./payouts";
import { journalOf, usePosting } from "./payoutJournals";
import { LATE_LINES, LATE_LOOSE, LATE_PAYOUTS } from "./bankRecMonth";
import { PAST_LINES, PAST_PAYOUTS } from "./bankRecPast";
import { BUSY_LINES, BUSY_LOOSE } from "./bankRecBusy";

/* Bank reconciliation (B = C): every line on the Chase statement against the cash entries in NetSuite.

   Two kinds of bank line:
   - Payout deposits. Built from payouts.ts; the books entry is that payout's journal, so a deposit
     matches by itself the moment its journal posts (here, on Journal entries, or on the payout).
     Those payouts.ts doesn't list come from bankRecMonth.ts (after Dec 9) and bankRecPast.ts (October, November).
   - Everything else on the statement (wires, vendor payments, fees, returns). Sample data below.

   Difference = statement balance − cleared balance = the sum of the lines still open. It must be 0 to close. */

export type BookState = "posted" | "open" | "unposted" | "blocked" | "void";
export type Book = {
  ref: string;
  desc: string; // "Invoice due Dec 3"
  day: number; // counted from Dec 1 = 1; 0 = Nov 30, -29 = Nov 1
  party: string;
  amount: number;
  state: BookState;
  memo?: string; // bank reference written on the entry, when there is one
  note?: string; // extra tag, e.g. "Possible duplicate"
  needs?: number; // payout journal lines that still need an account
};
export type How = "auto" | "manual" | "posted" | "closed";
export type LineStatus = "exception" | "partial" | "matched";
export type BankLine = {
  id: string;
  day: number;
  desc: string;
  party: string;
  amount: number; // + money in, − money out
  kind: "payout" | "customer" | "vendor" | "fee" | "return";
  processor?: string;
  late?: boolean; // a payout that isn't in payouts.ts, so it has no payout or journal page
  split?: boolean; // the candidates add up to this line together
  status: LineStatus;
  how: How | null;
  matchedTo: string[];
  candidates: Book[];
  wasOpen: boolean; // open when the run started, so it counts towards "fixed"
};

export const ACCOUNT = { bank: "Chase", mask: "0193", gl: "1010 · Chase operating" };
const OPENING = 142318.55; // Dec 1. Earlier months work back from it.
const FEE = "6170 · Bank service charges";
const cents = (v: number) => Math.round(v * 100);
export const sumOf = (xs: { amount: number }[]) => xs.reduce((s, x) => s + cents(x.amount), 0) / 100;

/* ---------- days and months: one running day number, so dates in two months can be compared ---------- */

export const dateOfDay = (d: number) => new Date(2026, 11, d);
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayLabel = (d: number) => `${SHORT[dateOfDay(d).getMonth()]} ${dateOfDay(d).getDate()}`;

export type Month = { key: string; label: string; short: string; period: string; from: number; to: number };
const month = (key: string, name: string, from: number, to: number): Month => ({ key, label: `${name} 2026`, short: `${name.slice(0, 3)} 2026`, period: `${dayLabel(from)} – ${dateOfDay(to).getDate()}`, from, to });
/** The months with a bank statement, newest first. */
export const MONTHS: Month[] = [month("2026-12", "December", 1, 31), month("2026-11", "November", -29, 0), month("2026-10", "October", -60, -30)];
const monthOfDay = (d: number) => MONTHS.find((m) => d >= m.from && d <= m.to);
export const daysOf = (m: Month) => Array.from({ length: m.to - m.from + 1 }, (_, i) => m.from + i);

/* ---------- statement lines that aren't payouts ---------- */

type Raw = Pick<BankLine, "id" | "day" | "desc" | "party" | "amount" | "kind" | "candidates"> & { split?: boolean; partial?: boolean; seed?: How };
const b = (ref: string, desc: string, day: number, party: string, amount: number, state: BookState, extra: Partial<Book> = {}): Book => ({ ref, desc, day, party, amount, state, ...extra });
const paid = (ref: string, id: string, day: number, party: string, amount: number) => [b(ref, `Vendor payment ${dayLabel(day)}`, day, party, amount, "posted", { memo: id })];

const RAW: Raw[] = [
  {
    id: "WIRE-1204", day: 4, desc: "Incoming wire", party: "Harbor & Pine Inc.", amount: 12400, kind: "customer",
    candidates: [
      b("INV-2041", "Invoice due Dec 3", 3, "Harbor & Pine Inc.", 12400, "open"),
      b("INV-2037", "Invoice due Nov 28", -2, "Harbor & Pine Inc.", 12150, "open"),
      b("PMT-1188", "Payment on Dec 1", 1, "Harbor & Pine Inc.", 12400, "posted"),
      b("INV-2039", "Voided Dec 2", 2, "Harbor & Pine Inc.", 12400, "void"),
    ],
  },
  {
    id: "ACH-1209", day: 7, desc: "Outgoing ACH", party: "Pacific Freight", amount: -3180, kind: "vendor",
    candidates: [
      b("VP-0415", "Vendor payment Dec 7", 7, "Pacific Freight", -3180, "posted"),
      b("VP-0419", "Vendor payment Dec 8", 8, "Pacific Freight", -3180, "posted", { note: "Possible duplicate" }),
    ],
  },
  { id: "CHG-1207", day: 7, desc: "Monthly service fee", party: "Chase", amount: -45, kind: "fee", candidates: [] },
  {
    id: "RTN-1208", day: 8, desc: "Returned ACH", party: "Allston Outfitters", amount: -2215.4, kind: "return",
    candidates: [b("PMT-1179-R", "Payment reversal Dec 9", 9, "Allston Outfitters", -2215.4, "posted")],
  },
  { id: "DEP-1209", day: 9, desc: "Mobile check deposit", party: "Marina Office Supplies", amount: 4500, kind: "customer", candidates: [] },
  {
    id: "WIRE-1202", day: 2, desc: "Incoming wire", party: "Northgate Retail", amount: 33100, kind: "customer", split: true, partial: true,
    candidates: [
      b("PMT-1171", "Payment on Dec 2", 2, "Northgate Retail", 20000, "posted"),
      b("PMT-1172", "Payment on Dec 2", 2, "Northgate Retail", 13100, "posted"),
    ],
  },
  {
    id: "ACH-1203", day: 3, desc: "Incoming ACH", party: "Meridian Boutique", amount: 9870, kind: "customer", partial: true,
    candidates: [b("INV-2029", "Invoice due Dec 1", 1, "Meridian Boutique", 11000, "open", { memo: "ACH-1203" })],
  },
  { id: "ACH-1201", day: 1, desc: "Payroll", party: "Gusto", amount: -38250, kind: "vendor", seed: "auto", candidates: paid("VP-0410", "ACH-1201", 1, "Gusto", -38250) },
  { id: "WIRE-1201", day: 1, desc: "Incoming wire", party: "Harbor & Pine Inc.", amount: 12400, kind: "customer", seed: "auto", candidates: [b("PMT-1188", "Payment on Dec 1", 1, "Harbor & Pine Inc.", 12400, "posted", { memo: "WIRE-1201" })] },
  { id: "ACH-1202", day: 2, desc: "Outgoing ACH", party: "Pacific Freight", amount: -4866.2, kind: "vendor", seed: "auto", candidates: paid("VP-0411", "ACH-1202", 2, "Pacific Freight", -4866.2) },
  { id: "ACH-1204", day: 4, desc: "Card autopay", party: "Google Ads", amount: -6420, kind: "vendor", seed: "auto", candidates: paid("VP-0413", "ACH-1204", 4, "Google Ads", -6420) },
  { id: "ACH-1206", day: 4, desc: "Subscription", party: "Shopify", amount: -399, kind: "vendor", seed: "auto", candidates: paid("VP-0414", "ACH-1206", 4, "Shopify", -399) },
  { id: "ACH-1207", day: 7, desc: "Sales tax remittance", party: "CDTFA", amount: -9118.35, kind: "vendor", seed: "auto", candidates: paid("VP-0416", "ACH-1207", 7, "CDTFA", -9118.35) },
  { id: "CHK-1042", day: 8, desc: "Check paid", party: "Lakeside Packaging", amount: -2740, kind: "vendor", seed: "manual", candidates: [b("VP-0407", "Vendor payment Dec 3", 3, "Lakeside Packaging", -2740, "posted")] },
  { id: "ACH-1208", day: 8, desc: "Card autopay", party: "Meta Ads", amount: -5310.75, kind: "vendor", seed: "auto", candidates: paid("VP-0418", "ACH-1208", 8, "Meta Ads", -5310.75) },
  ...LATE_LINES,
  ...BUSY_LINES,
  ...PAST_LINES,
];

/** Open NetSuite entries no bank line points at. They only show up in the manual match sheet. */
const LOOSE: Book[] = [
  b("INV-2044", "Invoice due Dec 8", 8, "Marina Office Supplies", 2800, "open"),
  b("INV-2046", "Invoice due Dec 9", 9, "Marina Office Supplies", 1700, "open"),
  b("INV-2048", "Invoice due Dec 12", 12, "Cedar & Co.", 6240, "open"),
  b("VP-0420", "Vendor payment Dec 9", 9, "Lakeside Packaging", -1985, "posted"),
  ...LATE_LOOSE,
  ...BUSY_LOOSE,
];

/* ---------- shared state ---------- */

type Match = { refs: string[]; how: How };
type State = { matches: Record<string, Match>; undone: Record<string, true>; dismissed: Record<string, string[]>; closed: Record<string, boolean> };
let state: State = { matches: {}, undone: {}, dismissed: {}, closed: { "2026-11": true, "2026-10": true } };
const subs = new Set<() => void>();
const set = (s: State) => { state = s; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => (subs.add(f), () => { subs.delete(f); });
const snapshot = () => state;

/** Match one or more bank lines to the same set of book entries (or, for "closed", to an account). */
export function matchLines(ids: string[], refs: string[], how: How) {
  const matches = { ...state.matches };
  const undone = { ...state.undone };
  for (const id of ids) { matches[id] = { refs, how }; delete undone[id]; }
  set({ ...state, matches, undone });
}
/** Undo a match. Lines matched together in one go come apart together. */
export function unmatchLine(id: string) {
  const matches = { ...state.matches };
  const undone = { ...state.undone };
  const hit = matches[id];
  if (hit) for (const k of Object.keys(matches)) { if (matches[k] === hit) delete matches[k]; }
  if (RAW.find((r) => r.id === id)?.seed) undone[id] = true;
  set({ ...state, matches, undone });
}
export const dismiss = (id: string, ref: string) => set({ ...state, dismissed: { ...state.dismissed, [id]: [...(state.dismissed[id] ?? []), ref] } });
export const restore = (id: string) => set({ ...state, dismissed: { ...state.dismissed, [id]: [] } });
export const setPeriodClosed = (month: Month, closed: boolean) => set({ ...state, closed: { ...state.closed, [month.key]: closed } });

/* ---------- the run ---------- */

/** "Nov 18" on a payout as a running day number. */
const arrivedDay = (s: string | null) => { const m = s?.match(/^(Oct|Nov|Dec) (\d+)$/); return m ? Number(m[2]) - (m[1] === "Oct" ? 61 : m[1] === "Nov" ? 30 : 0) : null; };

export type Run = {
  month: Month;
  months: { month: Month; open: number; closed: boolean }[]; // all of them, for the month menu
  lines: BankLine[];
  used: Set<string>; // book entries already tied to a bank line, in any month
  dismissed: Record<string, string[]>;
  statement: number; // Chase ending balance
  cleared: number; // NetSuite balance of everything matched
  diff: number;
  closed: boolean;
};

function build(st: State, posting: ReturnType<typeof usePosting>, month: Month): Run {
  const deposits: BankLine[] = payouts.flatMap((p) => {
    const day = arrivedDay(p.arrived);
    if (day === null) return [];
    const j = journalOf(p, posting);
    const posted = j.status === "posted";
    const now = !!posting.posted[p.id];
    return [{
      id: p.id, day, desc: "Payout", party: p.processor, amount: p.net, kind: "payout" as const, processor: p.processor,
      status: posted ? ("matched" as const) : ("exception" as const),
      how: posted ? (now ? ("posted" as const) : ("auto" as const)) : null,
      matchedTo: posted ? [j.id] : [],
      wasOpen: !posted || now,
      candidates: [b(j.id, "Payout journal", day, p.processor, p.net, posted ? "posted" : j.status === "blocked" ? "blocked" : "unposted", { memo: p.id, needs: j.unexplained })],
    }];
  });

  const late: BankLine[] = [...LATE_PAYOUTS, ...PAST_PAYOUTS].map((p) => {
    const now = !!posting.posted[p.id], posted = p.posted || now, ref = `BLD-${p.id}`;
    return {
      id: p.id, day: p.day, desc: "Payout", party: p.processor, amount: p.net, kind: "payout", processor: p.processor, late: true,
      status: posted ? "matched" : "exception", how: !posted ? null : p.posted ? "auto" : "posted", matchedTo: posted ? [ref] : [], wasOpen: !p.posted,
      candidates: [b(ref, "Payout journal", p.day, p.processor, p.net, posted ? "posted" : "unposted", { memo: p.id })],
    };
  });

  const other: BankLine[] = RAW.map(({ seed, partial, ...r }) => {
    const m = st.matches[r.id];
    const seeded = !!seed && !st.undone[r.id] && !m;
    const matched = !!m || seeded;
    return {
      ...r,
      status: matched ? "matched" : partial ? "partial" : "exception",
      how: m ? m.how : seeded ? seed : null,
      matchedTo: m ? m.refs : seeded ? seed === "closed" ? [FEE] : r.candidates.map((c) => c.ref) : [],
      wasOpen: !seed,
    };
  });

  const every = [...deposits, ...late, ...other].sort((x, y) => x.day - y.day || Math.abs(y.amount) - Math.abs(x.amount));
  const lines = every.filter((l) => l.day >= month.from && l.day <= month.to);
  const months = MONTHS.map((m) => ({ month: m, open: every.filter((l) => l.status !== "matched" && l.day >= m.from && l.day <= m.to).length, closed: !!st.closed[m.key] }));
  const opening = cents(OPENING) - cents(sumOf(every.filter((l) => l.day >= month.from && l.day < 1)));
  const used = new Set(every.filter((l) => l.how !== "closed").flatMap((l) => l.matchedTo));
  const statement = (opening + cents(sumOf(lines))) / 100;
  const cleared = (opening + cents(sumOf(lines.filter((l) => l.status === "matched")))) / 100;
  return { month, months, lines, used, dismissed: st.dismissed, statement, cleared, diff: (cents(statement) - cents(cleared)) / 100, closed: !!st.closed[month.key] };
}

export function useBankRec(month: Month = MONTHS[0]): Run {
  const posting = usePosting();
  const st = useSyncExternalStore(subscribe, snapshot, snapshot);
  return useMemo(() => build(st, posting, month), [st, posting, month]);
}

const DAY_OF = new Map<string, number>([...payouts.map((p): [string, number] => [p.id, arrivedDay(p.arrived) ?? 1]), ...[...LATE_PAYOUTS, ...PAST_PAYOUTS, ...RAW].map((l): [string, number] => [l.id, l.day])]);
/** The month a bank line is in, for the line's own page. */
export const monthOfLine = (id: string) => monthOfDay(DAY_OF.get(id) ?? 1) ?? MONTHS[0];

/** Book entries the manual sheet can offer: same direction, not matched yet, not voided. Same party first. */
export function openBooks(run: Run, line: BankLine): Book[] {
  const all = new Map([...RAW.flatMap((r) => r.candidates), ...LOOSE].map((x) => [x.ref, x]));
  return [...all.values()]
    .filter((x) => x.amount > 0 === line.amount > 0 && x.state !== "void" && x.day <= run.month.to && !run.used.has(x.ref))
    .sort((x, y) => Number(y.party === line.party) - Number(x.party === line.party) || x.day - y.day);
}

const BOOKS = new Map([...RAW.flatMap((r) => r.candidates), ...LOOSE].map((x) => [x.ref, x]));
export const findBook = (ref: string) => BOOKS.get(ref);

/** NetSuite entries no bank line uses yet, voided ones left out. */
export function unusedBooks(run: Run): Book[] {
  const all = new Map([...RAW.flatMap((r) => r.candidates), ...LOOSE].map((x) => [x.ref, x]));
  return [...all.values()].filter((x) => x.state !== "void" && x.day >= run.month.from && x.day <= run.month.to && !run.used.has(x.ref)).sort((x, y) => x.day - y.day);
}

/* ---------- field-by-field comparison ---------- */

const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export { money };

export type Verdict = { field: string; bank: string; books: string; ok: boolean; text: string };

export function compare(l: BankLine, c: Book, used: boolean): Verdict[] {
  const diff = (cents(c.amount) - cents(l.amount)) / 100;
  const gap = Math.abs(c.day - l.day);
  const due = c.desc.includes("due") ? " (due)" : "";
  const part = l.split ? l.candidates.findIndex((x) => x.ref === c.ref) + 1 : 0;
  const mine = l.matchedTo.includes(c.ref);
  const status: Record<BookState, [string, boolean, string]> = {
    posted: ["Posted", true, "In NetSuite"],
    open: ["Open invoice", true, "Can be paid"],
    unposted: ["Not posted", false, "Post it first"],
    blocked: ["Blocked", false, `${c.needs} ${c.needs === 1 ? "needs" : "need"} an account`],
    void: ["Voided", false, "Can't be matched"],
  };
  const [books, ok, text] = used && !mine ? [status[c.state][0], false, "Already matched"] : status[c.state];
  return [
    { field: "Amount", bank: money(l.amount), books: money(c.amount), ok: diff === 0 || !!part, text: part ? `Part ${part} of ${l.candidates.length}` : diff === 0 ? "Exact" : `${money(Math.abs(diff))} ${Math.abs(c.amount) > Math.abs(l.amount) ? "short" : "over"}` },
    { field: "Date", bank: dayLabel(l.day), books: dayLabel(c.day) + due, ok: gap <= 3, text: gap === 0 ? "Same day" : `${gap} ${gap === 1 ? "day" : "days"} apart` },
    { field: "Counterparty", bank: l.party, books: c.party, ok: l.party === c.party, text: l.party === c.party ? "Same party" : "Name differs" },
    { field: "Reference", bank: l.id, books: c.memo ?? c.ref, ok: c.memo === l.id, text: c.memo === l.id ? "Same" : "Not on the entry" },
    { field: "Status", bank: "Cleared", books, ok, text },
  ];
}
