import { days } from "./data";
import { payouts, type Payout } from "./payouts";
import { payoutDetail } from "./payoutLines";
import { journalOf } from "./payoutJournals";

/* Sales match (Paper 04 · Sales match, 08 · detail): A = B.
   A: what Daily sales says each processor sold on each day (from the posted sales journals).
   B: what the payout says it paid for those same days (orders − refunds).
   A day matches when orders and amount agree. The match is final once both journals are posted. */

export type MStatus = "notbuilt" | "salesdraft" | "blocked" | "unposted" | "matched";
export type SDay = {
  id: string;
  label: string; // "Wed · Dec 2"
  journal: string; // "JE-2230 · posted Dec 3"
  posted: boolean;
  ordersA: number;
  ordersB: number | null;
  amountA: number;
  amountB: number | null;
};
export type Match = {
  payout: Payout;
  status: MStatus;
  days: SDay[];
  sales: number | null; // B, payout sales
  daily: number | null; // A, Daily sales (null while any day is not posted)
  diff: number;
  waitingOn: string | null; // "Dec 7"
  exceptions: Exc[];
};
export type ExcType = "short" | "over" | "count";
export type Exc = { type: ExcType; day: string; orders: number; amount: number; title: string; detail: string; next: string; link?: string };
export const EXC_LABEL: Record<ExcType, string> = {
  short: "Payout paid less than the day",
  over: "Payout paid more than the day",
  count: "Same amount, order count differs",
};

/* Known mismatches between a payout and Daily sales, by payout. orders/amount are payout − Daily sales. */
const EXCEPTIONS: Record<string, Exc[]> = {
  "SP-776": [{ type: "short", day: "Dec-1", orders: -1, amount: -64, title: "Dec 1 · order #50417 captured late", detail: "The order was captured after the Dec 1 cutoff, so this payout is 64.00 short.", next: "It was paid in SP-782 (Dec 5). This clears when SP-782 is matched.", link: "SP-782" }],
  "ST-5512": [{ type: "count", day: "Dec-1", orders: -1, amount: 0, title: "Dec 1 · orders #8812 and #8813 combined", detail: "Both orders were charged as one payment, so the payout has 1 order fewer for the same amount.", next: "Review it and match with a reason." }],
};

const MONTH_DAYS: Record<string, number> = { Oct: 31, Nov: 30, Dec: 31 };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// Dec 1, 2026 is a Tuesday.
const weekday = (mon: string, d: number) => WD[(((mon === "Dec" ? d - 1 : mon === "Nov" ? d - 31 : d - 61) % 7) + 7 + 2) % 7];
const ord = (mon: string, d: number) => (mon === "Dec" ? d : mon === "Nov" ? d - 30 : d - 61); // Dec 1 = 1
const je = (o: number) => `JE-${2230 + 4 * (o - 2)}`;
const next = (mon: string, d: number) => (d === MONTH_DAYS[mon] ? `${mon === "Oct" ? "Nov" : "Dec"} 1` : `${mon} ${d + 1}`);

/** "Dec 2–4", "Nov 18 – Dec 1", "Dec 7" → [["Dec",2],["Dec",3],["Dec",4]] */
function expand(period: string): [string, number][] {
  const m = period.match(/^(\w{3}) (\d+)(?:\s?–\s?(?:(\w{3}) )?(\d+))?$/);
  if (!m) return [];
  const [, m1, a, m2raw, b] = m;
  const m2 = m2raw ?? m1;
  const out: [string, number][] = [];
  let mon = m1, d = Number(a);
  const end = [m2, Number(b ?? a)] as const;
  for (let guard = 0; guard < 40; guard++) {
    out.push([mon, d]);
    if (mon === end[0] && d === end[1]) break;
    if (d === MONTH_DAYS[mon]) { mon = mon === "Oct" ? "Nov" : "Dec"; d = 1; } else d++;
  }
  return out;
}

/** Split a total into parts proportional to weights, exact to the cent. */
function share(total: number, weights: number[]) {
  const w = weights.reduce((a, b) => a + b, 0);
  const cents = weights.map((x) => Math.round((total * 100 * x) / w));
  cents[cents.length - 1] += Math.round(total * 100) - cents.reduce((a, b) => a + b, 0);
  return cents.map((c) => c / 100);
}

export function matchOf(p: Payout, st?: Parameters<typeof journalOf>[1]): Match {
  const d = payoutDetail(p.id)!;
  const arrived = !!p.arrived;
  const sales = arrived ? Math.round((d.totals.order + d.totals.refund) * 100) / 100 : null;
  const span = expand(p.period);

  // Per-day Daily sales figures where the day is on Daily sales; otherwise spread the payout over its days.
  const weights = span.map(([, n]) => 0.8 + ((n * 37) % 11) / 20);
  const spreadAmt = share(sales ?? p.net / 0.9688, weights);
  const spreadOrd = share(p.lines, weights).map(Math.round);
  spreadOrd[spreadOrd.length - 1] += p.lines - spreadOrd.reduce((a, b) => a + b, 0);

  const exc = EXCEPTIONS[p.id] ?? [];
  // Use Daily sales figures only when every day of the period is on Daily sales.
  const lineOf = (mon: string, n: number) => days.find((x) => x.id === `${mon.toLowerCase()}-${n}`)?.lines.find((l) => l.processor === p.processor);
  const useDaily = span.every(([mon, n]) => lineOf(mon, n)?.net);
  const sdays: SDay[] = span.map(([mon, n], i) => {
    const day = days.find((x) => x.id === `${mon.toLowerCase()}-${n}`);
    const line = useDaily ? lineOf(mon, n) : undefined;
    const posted = day ? day.state === "posted" || day.state === "reconciled" : true;
    const ordersA = line?.orders ? Number(line.orders) : spreadOrd[i];
    const amountA = line?.net ? Number(line.net.replace(/,/g, "")) : spreadAmt[i];
    return {
      id: `${mon}-${n}`,
      label: `${weekday(mon, n)} · ${mon} ${n}`,
      journal: posted ? `${je(ord(mon, n))} · posted ${next(mon, n)}` : day?.state === "not-built" ? "Not built" : "Draft · not posted",
      posted,
      ordersA,
      ordersB: arrived ? ordersA + (exc.find((e) => e.day === `${mon}-${n}`)?.orders ?? 0) : null,
      amountA,
      amountB: arrived ? Math.round((amountA + (exc.find((e) => e.day === `${mon}-${n}`)?.amount ?? 0)) * 100) / 100 : null,
    };
  });

  const j = journalOf(p, st);
  const unposted = sdays.find((x) => !x.posted);
  const status: MStatus = !arrived ? "notbuilt" : unposted ? "salesdraft" : j.status === "blocked" ? "blocked" : j.status === "posted" ? "matched" : "unposted";
  const daily = unposted ? null : Math.round(sdays.reduce((s, x) => s + x.amountA, 0) * 100) / 100;
  const diff = sales !== null && daily !== null ? Math.round((daily - sales) * 100) / 100 : 0;
  return { payout: p, status, days: sdays, sales, daily, diff, waitingOn: unposted ? unposted.id.replace("-", " ") : null, exceptions: arrived && !unposted ? exc : [] };
}

export const matchById = (id: string, st?: Parameters<typeof journalOf>[1]) => {
  const p = payouts.find((x) => x.id === id);
  return p ? matchOf(p, st) : null;
};

export const M_LABEL: Record<MStatus, string> = {
  notbuilt: "Not built",
  salesdraft: "Sales not posted",
  blocked: "Payout journal blocked",
  unposted: "Payout not posted",
  matched: "Matched",
};
