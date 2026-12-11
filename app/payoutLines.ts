import { payouts, type Payout } from "./payouts";
import { days } from "./data";

/* Lines inside one payout: orders (charges), refunds, fees and adjustments.
   SP-778 follows Paper 05: gross 51,510.98 − refunds 1,126.40 − fees 1,462.35 − adjustment 110.00 = 48,812.23.
   Gross minus refunds (50,384.58) equals Shopify's Dec 2–4 total on Daily sales. Other payouts are generated
   the same way from their order count and net amount. */

export type LineType = "order" | "refund" | "fee" | "adjustment";
export type PLine = { id: string; type: LineType; desc: string; order: string | null; ref: string; amount: number; score: number | null };
export type Detail = {
  payout: Payout;
  lines: PLine[];
  totals: Record<LineType, number>;
  gross: number;
  chargebacks: number;
  reserves: number;
  dayIds: string[];
};

function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Split a total into n positive cent amounts that add up exactly. */
function split(total: number, n: number, r: () => number, min = 18, max = 260) {
  const raw = Array.from({ length: n }, () => min + r() * (max - min));
  const k = total / raw.reduce((a, b) => a + b, 0);
  const cents = raw.map((v) => Math.round(v * k * 100));
  cents[n - 1] += Math.round(total * 100) - cents.reduce((a, b) => a + b, 0);
  return cents.map((c) => c / 100);
}

const CARDS = ["Visa ••4242", "Shop Pay", "Mastercard ••8810", "Amex ••1005", "Visa ••1881", "Apple Pay", "Google Pay", "Mastercard ••4417", "Visa ••0093", "Amex ••3002"];
const METHODS: Record<Payout["processor"], string[]> = {
  "Shopify Payments": CARDS,
  Stripe: CARDS.filter((c) => c !== "Shop Pay"),
  PayPal: ["PayPal balance", "PayPal · Visa", "PayPal · Mastercard", "PayPal Pay Later", "Venmo"],
  Amazon: ["Amazon order"],
};
const REASONS = ["Returned item", "Wrong size", "Damaged in transit", "Changed mind", "Arrived late", "Duplicate order"];
const PREFIX: Record<Payout["processor"], [string, string]> = {
  "Shopify Payments": ["ch_", "re_"],
  Stripe: ["ch_", "re_"],
  PayPal: ["TX-", "RF-"],
  Amazon: ["112-", "RF-"],
};
const code = (r: () => number, len = 4) => Array.from({ length: len }, () => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(r() * 54)]).join("");

/** Day ids covered by a period like "Dec 2–4" or "Dec 7". */
function periodDays(period: string) {
  const m = period.match(/^Dec (\d+)(?:–(\d+))?$/);
  if (!m) return [];
  const a = Number(m[1]), b = Number(m[2] ?? m[1]);
  return Array.from({ length: b - a + 1 }, (_, i) => `dec-${a + i}`);
}

/** Payouts that paid a different amount than Daily sales shows for their days (see salesMatchData EXCEPTIONS). */
export const SALES_GAP: Record<string, number> = { "SP-776": -64 };

/** The processor's net sales on Daily sales for these days, or null when any day is missing. */
export function dailyTotal(processor: string, dayIds: string[]) {
  if (!dayIds.length) return null;
  let t = 0;
  for (const id of dayIds) {
    const l = days.find((d) => d.id === id)?.lines.find((x) => x.processor === processor);
    if (!l?.net) return null;
    t += Number(l.net.replace(/,/g, ""));
  }
  return Math.round(t * 100) / 100;
}

const detailCache = new Map<string, Detail | null>();
export function payoutDetail(id: string): Detail | null {
  if (!detailCache.has(id)) detailCache.set(id, buildDetail(id));
  return detailCache.get(id)!;
}

function buildDetail(id: string): Detail | null {
  const p = payouts.find((x) => x.id === id);
  if (!p) return null;
  const r = rng(id);
  const exact = id === "SP-778";
  const dayIds = periodDays(p.period);
  const feeDays = dayIds.length ? dayIds.map((d) => d.replace("dec-", "Dec ")) : [p.period];

  const ADJ = ["Amazon reimbursement reversal", "FBA inventory fee correction", "Amazon service fee adjustment"];
  const adjList: [string, number][] = exact ? [["Shopify Payments chargeback protection fee", 110]] : Array.from({ length: p.classify }, (_, i) => [ADJ[i % 3], [42.5, 18.9, 7.35][i % 3]]);
  const adjustment = adjList.reduce((a, [, v]) => a + v, 0);
  const nRefunds = exact ? 23 : Math.max(1, Math.round(p.lines * 0.035));
  // Gross − refunds equals the processor's total on Daily sales for the same days, when those days are on Daily sales.
  const daily = dailyTotal(p.processor, dayIds);
  const sales = Math.round(((daily ?? p.net / 0.9688) + (SALES_GAP[id] ?? 0)) * 100) / 100;
  const refundsTotal = exact ? 1126.4 : Math.round(sales * 0.021 * 100) / 100;
  const gross = exact ? 51510.98 : Math.round((sales + refundsTotal) * 100) / 100;
  const disputeFee = exact ? 15 : 0;
  const feesTotal = exact ? 1462.35 : Math.round((gross - refundsTotal - p.net - adjustment) * 100) / 100;

  const [chP, reP] = PREFIX[p.processor];
  const methods = METHODS[p.processor];
  const orderBase = 10000 + (parseInt(id.replace(/\D/g, ""), 10) % 90) * 700;
  const orderNo = (i: number) => (p.processor === "Amazon" ? `112-${String(4000000 + orderBase + i * 37).slice(0, 7)}` : `#${orderBase + i}`);

  const lines: PLine[] = [];
  split(gross, p.lines, r).forEach((amt, i) => {
    lines.push({
      id: `o${i}`, type: "order", desc: methods[Math.floor(r() * methods.length)], order: orderNo(i),
      ref: chP + code(r), amount: amt, score: r() < 0.03 ? 99 : 100,
    });
  });
  split(refundsTotal, nRefunds, r, 12, 90).forEach((amt, i) => {
    lines.push({
      id: `r${i}`, type: "refund", desc: REASONS[Math.floor(r() * REASONS.length)], order: orderNo(Math.floor(r() * p.lines)),
      ref: reP + code(r), amount: -amt, score: 100,
    });
  });
  split(feesTotal - disputeFee, feeDays.length, r, 300, 320).forEach((amt, i) => {
    lines.push({
      id: `f${i}`, type: "fee", desc: `${p.processor === "Amazon" ? "Amazon selling fees" : `${p.processor.replace(" Payments", "")} processing fees`} · ${feeDays[i]}`,
      order: null, ref: `fee_${code(r)}`, amount: -amt, score: 100,
    });
  });
  if (disputeFee) lines.push({ id: "f-dispute", type: "fee", desc: "Chargeback dispute fee", order: null, ref: "fee_4Tz", amount: -disputeFee, score: 100 });
  adjList.forEach(([desc, v], i) => lines.push({ id: `a${i}`, type: "adjustment", desc, order: null, ref: exact ? "adj_9Qe2" : `adj_${code(r)}`, amount: -v, score: null }));

  const totals = { order: 0, refund: 0, fee: 0, adjustment: 0 } as Record<LineType, number>;
  for (const l of lines) totals[l.type] = Math.round((totals[l.type] + l.amount) * 100) / 100;
  return { payout: p, lines, totals, gross, chargebacks: 0, reserves: 0, dayIds };
}

/** Sales journals behind the payout's sales days, from Daily sales. */
export function salesJournals(d: Detail) {
  const ds = days.filter((x) => d.dayIds.includes(x.id)).reverse(); // oldest first
  return {
    ds,
    posted: ds.length > 0 && ds.every((x) => x.state === "posted" || x.state === "reconciled"),
    refs: ds.map((x) => x.chip.split(" · ")[1]).filter(Boolean) as string[],
  };
}
