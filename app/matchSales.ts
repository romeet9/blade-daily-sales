import { CHANNELS, dayFor, transactions, type Channel, type SalesDay } from "./salesDays";
import type { Exc, Match, SDay } from "./salesMatchData";

/* Every order and refund of one day in a payout's sales period: what Daily sales has, beside what the payout paid.
   The sales are the ones on that day's Daily sales page. Days from before that page has figures are filled in the same
   way, so the sales always add up to the day. */

export type Sale = { id: string; what: string; refund: boolean; daily: number | null; paid: number | null; exc: Exc | null; note: string | null };

const r2 = (v: number) => Math.round(v * 100) / 100;
const MONTH: Record<string, string> = { Oct: "10", Nov: "11", Dec: "12" };

/** A day worked back from its net and order count, for days that Daily sales has no breakdown for. */
function filledIn(date: string, channel: Channel, day: SDay): SalesDay {
  const refunds = -r2(day.amountA * 0.021), gross = r2(day.amountA - refunds);
  const tax = channel === "Amazon" ? 0 : r2(gross * 0.052), shipping = r2(gross * 0.02), discounts = -r2(gross * 0.05);
  return {
    id: `${date}-${channel}-match`, date, channel, orders: day.ordersA, sales: r2(gross - tax - shipping - discounts), discounts, shipping, tax, refunds,
    net: day.amountA, fees: 0, other: 0, base: "posted", je: null, payout: null, platform: null,
  };
}

const cache = new Map<string, Sale[]>();
export function salesOf(m: Match, day: SDay): Sale[] {
  const key = `${m.payout.id}:${day.id}:${day.amountB === null}:${m.exceptions.length}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [mon, n] = day.id.split("-"), date = `2026-${MONTH[mon]}-${n.padStart(2, "0")}`;
  const channel = CHANNELS.find((c) => c === m.payout.processor)!;
  const listed = dayFor(date, channel);
  const tx = transactions(listed && listed.net === day.amountA && listed.orders === day.ordersA ? listed : filledIn(date, channel, day));
  const arrived = day.amountB !== null;
  const exc = m.exceptions.find((e) => e.day === day.id) ?? null;
  const sales: Sale[] = tx.map((t) => ({ id: t.id, what: t.kind === "Refund" ? `Refund · ${t.what}` : t.what, refund: t.kind === "Refund", daily: t.amount, paid: arrived ? t.amount : null, exc: null, note: null }));

  // The sales behind a difference come first, so nobody has to look for them.
  const named: string[] = exc?.title.match(/#\d+/g) ?? [];
  let first: Sale[] = [];
  if (exc?.type === "over") first = [{ id: named[0], what: "Added after the journal was posted", refund: false, daily: null, paid: exc.amount, exc, note: "Not in Daily sales" }];
  if (exc?.type === "short") first = sales.filter((s) => s.id === named[0] && !s.refund).map((s) => ({ ...s, paid: null, exc, note: exc.link ? `Paid in ${exc.link}` : "Not paid" }));
  if (exc?.type === "count") first = sales.slice(0, 2).map((s, i) => ({ ...s, what: `Order ${named[i]} · ${s.what}`, exc, note: `Paid with ${named[1 - i]}` }));
  const out = [...first, ...(exc?.type === "count" ? sales.slice(2) : exc?.type === "short" ? sales.filter((s) => s.id !== named[0] || s.refund) : sales)];
  cache.set(key, out);
  return out;
}
