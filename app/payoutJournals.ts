import { useSyncExternalStore } from "react";
import { payouts, type Payout } from "./payouts";
import { payoutDetail } from "./payoutLines";

/* Payout journals (Paper 04 · Posting, 04b · Journal detail).
   One journal per payout. It clears what the sales journals put into the processor clearing account:
     Dr 1010 bank (net payout) · Dr clearing (refunds taken from the payout) · Dr fees · Dr adjustments
     Cr clearing (gross sales in the payout)
   Clearing nets to gross − refunds, the same amount the sales journals debited, so clearing ends at zero. */

/* ---------- shared state: posting and classifying update every page ---------- */
type State = { posted: Record<string, { date: string; je: string }>; classified: Record<string, Record<string, string>> };
let state: State = { posted: {}, classified: {} };
const subs = new Set<() => void>();
const set = (s: State) => { state = s; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => (subs.add(f), () => { subs.delete(f); });
export const usePosting = () => useSyncExternalStore(subscribe, () => state, () => state);

let nextJe = 2251;
export function postJournals(ids: string[]) {
  const posted = { ...state.posted };
  for (const id of ids) if (!posted[id]) posted[id] = { date: "Dec 11", je: `JE-${nextJe++}` };
  set({ ...state, posted });
}
export function classifyLine(payoutId: string, lineId: string, account: string) {
  set({ ...state, classified: { ...state.classified, [payoutId]: { ...state.classified[payoutId], [lineId]: account } } });
}

/* ---------- accounts ---------- */
export const CLEARING: Record<Payout["processor"], string> = {
  "Shopify Payments": "1205 · Shopify clearing",
  Walmart: "1207 · Walmart clearing",
  Amazon: "1206 · Amazon clearing",
  Stripe: "1208 · Stripe clearing",
};
const FEES: Record<Payout["processor"], string> = {
  "Shopify Payments": "6110 · Merchant fees",
  Walmart: "6110 · Merchant fees",
  Amazon: "6120 · Marketplace selling fees",
  Stripe: "6110 · Merchant fees",
};
const short = (p: Payout["processor"]) => p.replace(" Payments", "");

export type JStatus = "notbuilt" | "ready" | "blocked" | "posted";
export type PJLine = {
  n: number;
  account: string | null; // null = no account yet
  memo: string;
  source: string; // "24 refunds", "Chase deposit · Dec 6"…
  sourceTab?: "order" | "refund" | "fee" | "adjustment";
  debit: number | null;
  credit: number | null;
  indent?: boolean;
  lineId?: string; // payout line it books, when it needs an account
};
export type PJournal = {
  payout: Payout;
  id: string; // BLD-SP-778
  status: JStatus;
  lines: PJLine[];
  amount: number; // total debits (= total credits)
  unexplained: number;
  built: string | null;
  posted: { date: string; je: string } | null;
};

const r2 = (v: number) => Math.round(v * 100) / 100;

// NetSuite numbers for journals that posted before today, newest first.
const SEEDED: Record<string, { date: string; je: string }> = {};
payouts
  .filter((p) => p.bank.kind === "matched" && p.classify === 0)
  .forEach((p, i) => { SEEDED[p.id] = { date: p.arrived ?? p.expected, je: `JE-${2247 - i * 4}` }; });

const cache = new Map<string, Omit<PJournal, "status" | "posted" | "unexplained">>();
function base(p: Payout) {
  const hit = cache.get(p.id);
  if (hit) return hit;
  const id = `BLD-${p.id}`;
  let lines: PJLine[] = [];
  let amount = 0;
  if (p.arrived) {
    const d = payoutDetail(p.id)!;
    const nRef = d.lines.filter((l) => l.type === "refund").length;
    const nFee = d.lines.filter((l) => l.type === "fee").length;
    const adj = d.lines.filter((l) => l.type === "adjustment");
    const gross = r2(d.totals.order);
    lines = [
      { n: 1, account: "1010 · Chase operating", memo: "Net payout deposited", source: `Deposit · ${p.arrived}`, debit: p.net, credit: null },
      { n: 2, account: CLEARING[p.processor], memo: "Refunds taken from the payout", source: `${nRef} refunds`, sourceTab: "refund", debit: -d.totals.refund, credit: null },
      { n: 3, account: FEES[p.processor], memo: `${short(p.processor)} fees`, source: `${nFee} fee lines`, sourceTab: "fee", debit: -d.totals.fee, credit: null },
      ...adj.map((a, i) => ({ n: 4 + i, account: null, memo: `Adjustment · ${a.desc.replace("Shopify Payments ", "").replace(/^./, (c) => c.toLowerCase())}`, source: "1 adjustment", sourceTab: "adjustment" as const, debit: -a.amount, credit: null, lineId: a.id })),
    ];
    lines.push({ n: lines.length + 1, account: CLEARING[p.processor], memo: `Gross sales · ${p.period}`, source: `${d.lines.filter((l) => l.type === "order").length} orders`, sourceTab: "order", debit: null, credit: gross, indent: true });
    amount = gross;
  }
  const out = { payout: p, id, lines, amount, built: p.arrived };
  cache.set(p.id, out);
  return out;
}

export function journalOf(p: Payout, s: State = state): PJournal {
  const b = base(p);
  const cls = s.classified[p.id] ?? {};
  const lines = b.lines.map((l) => (l.lineId && cls[l.lineId] ? { ...l, account: cls[l.lineId] } : l));
  const unexplained = !p.arrived ? 0 : lines.filter((l) => l.account === null).length;
  const posted = s.posted[p.id] ?? SEEDED[p.id] ?? null;
  const status: JStatus = !p.arrived ? "notbuilt" : posted && unexplained === 0 ? "posted" : unexplained > 0 ? "blocked" : "ready";
  return { ...b, lines, unexplained, status, posted: status === "posted" ? posted : null };
}

export const journalById = (payoutId: string, s?: State) => {
  const p = payouts.find((x) => x.id === payoutId);
  return p ? journalOf(p, s) : null;
};
