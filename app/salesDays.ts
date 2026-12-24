import { useSyncExternalStore } from "react";

/* Daily sales, one row per day and channel (Figma · Daily sales).
   Every figure on the list, the day page and the journal comes from here, so they always add up to each other. */

export type Channel = "Shopify Payments" | "Walmart" | "Amazon" | "Stripe";
export const CHANNELS: Channel[] = ["Shopify Payments", "Amazon", "Stripe", "Walmart"]; // tab order
const CODE: Record<string, Channel> = { SP: "Shopify Payments", WM: "Walmart", AZ: "Amazon", ST: "Stripe" };
const codeOf = (c: Channel) => Object.keys(CODE).find((k) => CODE[k] === c)!;
export const short = (c: Channel) => c.replace(" Payments", "");

export type Status =
  | "notbuilt" | "waiting" | "ready" | "building" | "sentback" | "posted" | "bank" | "reversed"
  | "mismatch" | "correction" | "nothing" | "before";

type Payout = {
  ref: string;
  date: string; // arrived, or expected when it hasn't
  arrived: boolean;
  net?: number; // the payout's own net, when it covers more than this day
  open?: number; // lines Blade could not explain yet
};
export type SalesDay = {
  id: string; // 2026-12-07-SP
  date: string; // 07/12/2026
  channel: Channel;
  orders: number | null;
  sales: number; discounts: number; shipping: number; tax: number; refunds: number; // discounts and refunds are negative
  net: number;
  fees: number; other: number; // kept by the platform, negative
  base: Status; // before anyone acts on it
  je: string | null;
  payout: Payout | null;
  platform: number | null; // the platform's own total
};

const r2 = (v: number) => Math.round(v * 100) / 100;
export const money = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const int = (v: number) => v.toLocaleString("en-US");

/* ---------- the days ---------- */

const FEE: Record<Channel, number> = { "Shopify Payments": 0.0312, Walmart: 0.0299, Amazon: 0.0195, Stripe: 0.029 };

type Extra = { fees?: number; other?: number; platform?: number };
type Row = [code: string, orders: number | null, sales: number, discounts: number, shipping: number, tax: number, refunds: number, base: Status, je: string | null, payout: Payout | null, extra?: Extra];
const inn = (ref: string, date: string, net?: number, open?: number): Payout => ({ ref, date, arrived: true, net, open });
const due = (ref: string, date: string): Payout => ({ ref, date, arrived: false });
const amz = due("AMZ-0413", "16/12/2026");
const wm = due("WMT-9928", "11/12/2026");
const wm1 = inn("WMT-9921", "05/12/2026", 11873.02);

function day(iso: string, rows: Row[]): SalesDay[] {
  const [y, m, d] = iso.split("-");
  return rows.map(([code, orders, sales, discounts, shipping, tax, refunds, base, je, payout, x = {}]) => {
    const net = r2(sales + discounts + shipping + tax + refunds);
    const channel = CODE[code];
    return {
      id: `${iso}-${code}`, date: `${d}/${m}/${y}`, channel, orders, sales, discounts, shipping, tax, refunds, net,
      fees: x.fees ?? -r2(net * FEE[channel]), other: x.other ?? 0, base, je, payout, platform: x.platform ?? (net || null),
    };
  });
}

export const salesDays: SalesDay[] = [
  ...day("2026-12-08", [
    ["SP", 201, 0, 0, 0, 0, 0, "notbuilt", null, due("SP-785", "10/12/2026")],
    ["WM", 70, 0, 0, 0, 0, 0, "notbuilt", null, wm],
    ["AZ", null, 0, 0, 0, 0, 0, "waiting", null, amz],
    ["ST", 61, 0, 0, 0, 0, 0, "notbuilt", null, due("ST-5527", "10/12/2026")],
  ]),
  ...day("2026-12-07", [
    ["SP", 216, 18234.12, -1032.12, 370, 1000.4, -382, "ready", "JE-2252", inn("SP-784", "09/12/2026"), { fees: -567.54 }],
    ["WM", 34, 4231.56, -162.75, 90, 248.44, -88.81, "ready", "JE-2253", wm, { fees: -129.12 }],
    ["AZ", 36, 4525.34, -131.81, 190, 0, -92.37, "ready", "JE-2254", amz, { fees: -87.69 }],
    ["ST", 58, 5057.68, -240.84, 235, 270, -107.24, "ready", "JE-2255", inn("ST-5526", "09/12/2026"), { fees: -151.2 }],
  ]),
  ...day("2026-12-06", [
    ["SP", 304, 17929.19, -1014.86, 358, 983.41, -375.49, "bank", "JE-2248", inn("SP-783", "08/12/2026"), { fees: -557.86 }],
    ["WM", 109, 5967.82, -229.53, 121, 333.78, -124.3, "posted", "JE-2224", wm],
    ["AZ", 76, 4013.18, -116.89, 78, 0, -80.06, "posted", "JE-2225", amz],
    ["ST", 72, 6358.29, -302.78, 128, 352.06, -134.42, "bank", "JE-2226", inn("ST-5525", "08/12/2026"), { fees: -185.89 }],
  ]),
  ...day("2026-12-05", [
    ["SP", 320, 15222.09, -861.63, 304, 834.93, -318.79, "bank", "JE-2246", inn("SP-782", "07/12/2026"), { fees: -473.63 }],
    ["WM", 114, 6292.23, -242.01, 128, 351.95, -131.15, "posted", "JE-2221", wm],
    ["AZ", 100, 5244.41, -152.75, 102, 0, -104.62, "posted", "JE-2222", amz],
    ["ST", 65, 5840.49, -278.12, 118, 323.42, -123.49, "bank", "JE-2223", inn("ST-5524", "07/12/2026"), { fees: -170.53 }],
  ]),
  ...day("2026-12-04", [
    ["SP", 253, 16887.06, -955.87, 337, 926.67, -346.38, "bank", "JE-2244", inn("SP-781", "06/12/2026")],
    ["WM", 90, 4964.76, -190.95, 101, 277.76, -102.4, "posted", "JE-2218", wm],
    ["AZ", 85, 4449.74, -129.6, 86, 0, -88.76, "posted", "JE-2219", amz],
    ["ST", 61, 5341.42, -254.35, 108, 295.79, -112.94, "bank", "JE-2220", inn("ST-5521", "06/12/2026"), { fees: -155.96 }],
  ]),
  ...day("2026-12-03", [
    ["SP", 184, 14739.94, -834.34, 294, 808.84, -302.34, "bank", "JE-2242", inn("SP-780", "05/12/2026")],
    ["WM", 66, 3657.77, -140.68, 74, 202.22, -116.63, "bank", "JE-2215", wm1],
    ["AZ", 61, 3205.36, -93.36, 62, 0, -63.94, "posted", "JE-2216", amz],
    ["ST", 49, 4078.04, -194.19, 82, 225.8, -86.21, "bank", "JE-2217", inn("ST-5519", "05/12/2026"), { fees: -119.06 }],
  ]),
  ...day("2026-12-02", [
    ["SP", 202, 19030.47, -1077.2, 377, 1035.65, -535.92, "posted", "JE-2240", inn("SP-778", "04/12/2026", undefined, 1), { fees: -546.51, other: -110 }],
    ["WM", 78, 4273.22, -164.35, 87, 239.73, -76.96, "bank", "JE-2212", wm1],
    ["AZ", 71, 3722.45, -108.42, 72, 0, -74.25, "posted", "JE-2213", amz],
    ["ST", 55, 4929.09, -234.72, 99, 272.91, -104.2, "bank", "JE-2214", inn("ST-5516", "04/12/2026"), { fees: -143.9 }],
  ]),
  ...day("2026-12-01", [
    ["SP", 204, 21051.17, -1191.58, 420, 1154.71, -439.55, "bank", "JE-2238", inn("SP-776", "03/12/2026"), { fees: -655.04 }],
    ["WM", 73, 3961.06, -152.35, 81, 222.88, -60.25, "bank", "JE-2209", wm1],
    ["AZ", 66, 3442.17, -100.26, 67, 0, -68.67, "posted", "JE-2210", inn("AMZ-0412", "03/12/2026", 29410.18, 3)],
    ["ST", 52, 4657.05, -221.76, 94, 257.88, -98.46, "bank", "JE-2211", inn("ST-5512", "03/12/2026"), { fees: -135.98 }],
  ]),
  ...day("2026-11-23", [["ST", 5, 690.36, -20, 14, 37.39, -42, "mismatch", null, due("ST-5502", "25/11/2026"), { fees: -21.53, platform: 681.85 }]]),
  ...day("2026-11-22", [["ST", 5, 518.62, -12, 14, 27.68, -45, "correction", "JE-2204", inn("ST-5501", "24/11/2026"), { fees: -17.05 }]]),
  ...day("2026-11-15", [["ST", 0, 0, 0, 0, 0, 0, "nothing", null, null]]),
  ...day("2026-10-31", [["SP", null, 0, 0, 0, 0, 0, "before", null, null]]),
];

export const hasFigures = (d: SalesDay) => !["notbuilt", "waiting", "nothing", "before"].includes(d.base);
export const nameOf = (d: SalesDay) => `${d.date} · ${short(d.channel)}`;
/** Older links name only the day ("dec-7"); they open that day's Shopify sales. */
export const dayById = (id: string) => {
  const old = id.match(/^dec-(\d+)$/);
  return salesDays.find((d) => d.id === (old ? `2026-12-${old[1].padStart(2, "0")}-SP` : id));
};
/** One channel's day by its date (2026-12-07). */
export const dayFor = (date: string, channel: Channel) => salesDays.find((d) => d.id === `${date}-${codeOf(channel)}`);
export const dayIdFor = (old: string, channel?: string) =>
  salesDays.find((d) => d.id === old.replace(/^dec-(\d+)$/, (_, n: string) => `2026-12-${n.padStart(2, "0")}-${codeOf((channel ?? "Shopify Payments") as Channel)}`))?.id ?? old;

/* ---------- transactions ---------- */

export type Tx = { id: string; kind: "Order" | "Refund"; what: string; sales: number; discount: number; shipping: number; tax: number; amount: number };

const V = "Visa ••", M = "Mastercard ••", A = "Amex ••", G = "Google Pay", P = "Apple Pay", S = "Shop Pay";
type O = [id: string, paid: string, sales: number, discount: number, shipping: number, tax: number];
type R = [id: string, why: string, amount: number];
/* Transactions written out in the design. The rest of a day is filled in so the columns still add up to the day exactly. */
const DRAWN: Record<string, { orders: O[]; refunds: R[]; discounted?: number; refundCount?: number }> = {
  "2026-12-07-SP": {
    discounted: 76,
    orders: [
      ["#54800", M + "4417", 105.76, 0, 0, 6.02], ["#54801", V + "4242", 123.42, -18.51, 0, 5.97], ["#54802", A + "1005", 18.2, 0, 5.95, 1.38], ["#54803", G, 118.07, 0, 0, 6.72],
      ["#54804", V + "0093", 105.51, -15.83, 0, 5.11], ["#54805", V + "1881", 63.39, 0, 0, 3.61], ["#54806", A + "3002", 49.21, 0, 5.95, 3.14], ["#54807", P, 123.86, -18.58, 0, 5.99],
      ["#54808", G, 92.7, 0, 0, 5.28], ["#54809", M + "8810", 132.71, 0, 0, 7.56], ["#54810", P, 32.25, -4.84, 5.95, 1.9], ["#54811", S, 97.22, 0, 0, 5.53],
      ["#54812", V + "1881", 118.95, 0, 0, 6.77], ["#54813", A + "1005", 80.53, -12.08, 0, 3.9], ["#54814", A + "3002", 35.36, 0, 5.95, 2.35], ["#54815", P, 116.34, 0, 0, 6.62], ["#54816", V + "0093", 34.73, -5.21, 0, 1.68],
    ],
    refunds: [["#54925", "Wrong size", -40.01], ["#54866", "Wrong size", -58.66], ["#54954", "Returned item", -26], ["#55005", "Wrong size", -81.68], ["#54988", "Duplicate order", -26.06], ["#54943", "Damaged in transit", -23.34], ["#54854", "Wrong size", -81.47], ["#54842", "Returned item", -44.78]],
  },
  "2026-12-06-SP": {
    discounted: 106, refundCount: 11,
    orders: [
      ["#54100", V + "1881", 37.46, 0, 0, 2.13], ["#54101", V + "1881", 71.06, -10.66, 0, 3.44], ["#54102", P, 9.93, 0, 0, 0.57], ["#54103", S, 74.56, 0, 0, 4.25],
      ["#54104", M + "8810", 88.72, -13.31, 0, 4.29], ["#54105", M + "4417", 108.55, 0, 0, 6.18], ["#54106", V + "4242", 15.9, 0, 0, 0.91], ["#54107", A + "1005", 118.18, -17.73, 0, 5.72],
      ["#54108", M + "8810", 9.05, 0, 0, 0.51], ["#54109", M + "8810", 44.81, 0, 0, 2.55], ["#54110", M + "8810", 29.2, -4.38, 5.95, 1.75], ["#54111", V + "4242", 97.33, 0, 0, 5.54],
      ["#54112", G, 79.57, 0, 0, 4.53], ["#54113", A + "1005", 109.85, -16.48, 0, 5.32], ["#54114", G, 98.17, 0, 5.95, 5.93], ["#54115", V + "1881", 21.7, 0, 0, 1.24], ["#54116", P, 127.86, -19.18, 0, 6.19],
    ],
    refunds: [["#54241", "Damaged in transit", -33.15], ["#54245", "Arrived late", -46.94], ["#54360", "Wrong size", -15.38], ["#54249", "Wrong size", -46.58]],
  },
  "2026-12-02-SP": {
    discounted: 71,
    orders: [
      ["#50600", P, 66.65, 0, 0, 3.77], ["#50601", G, 164.65, -24.7, 0, 7.91], ["#50602", V + "4242", 100.77, 0, 5.95, 6.03], ["#50603", V + "4242", 41.17, 0, 0, 2.33],
      ["#50604", M + "8810", 90.89, -13.63, 0, 4.36], ["#50605", V + "1881", 84.5, 0, 0, 4.77], ["#50606", M + "8810", 111.02, 0, 5.95, 6.61], ["#50607", A + "3002", 94.2, -14.13, 0, 4.52],
      ["#50608", V + "1881", 82.26, 0, 0, 4.65], ["#50609", G, 75.5, 0, 0, 4.27], ["#50611", M + "8810", 97.93, -14.69, 5.95, 5.04], ["#50612", M + "4417", 86.37, 0, 0, 4.88], ["#50613", M + "8810", 138.44, 0, 0, 7.82],
    ],
    refunds: [["#50617", "Arrived late", -57.47], ["#50623", "Returned item", -58.96], ["#50623", "Changed mind", -30.74], ["#50629", "Changed mind", -34.06], ["#50677", "Wrong size", -71.03], ["#50687", "Arrived late", -78.25], ["#50688", "Returned item", -69.75], ["#50748", "Changed mind", -56.14], ["#50773", "Damaged in transit", -20.29], ["#50779", "Duplicate order", -59.23]],
  },
  "2026-11-23-ST": {
    discounted: 1,
    orders: [["ch_8R11", V + "4242", 192.12, 0, 7, 10.88], ["ch_8R12", P, 188.8, -20, 7, 9.6], ["ch_8R13", M + "8810", 91.26, 0, 0, 4.99], ["ch_8R14", V + "1881", 134.74, 0, 0, 7.36], ["ch_8R15", G, 83.44, 0, 0, 4.56]],
    refunds: [["re_8R41", "Returned item", -42]],
  },
  "2026-11-22-ST": {
    discounted: 1,
    orders: [["ch_9T11", V + "4242", 148.91, 0, 7, 8.29], ["ch_9T12", P, 118.94, -12, 7, 6.06], ["ch_9T13", M + "8810", 93.62, 0, 0, 4.98], ["ch_9T14", V + "1881", 71.69, 0, 0, 3.81], ["ch_9T15", G, 85.46, 0, 0, 4.54]],
    refunds: [["re_9T41", "Returned item", -45]],
  },
};

function rng(seed: string) {
  let a = 1779033703;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 3432918353) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Split an amount by weight in whole cents, so the parts add up to it exactly. */
function split(total: number, w: number[]) {
  const T = Math.round(Math.abs(total) * 100), W = w.reduce((s, x) => s + x, 0), sign = Math.sign(total);
  if (!W || !T) return w.map(() => 0);
  const out = w.map((x) => Math.floor((T * x) / W));
  const on = w.flatMap((x, i) => (x > 0 ? [i] : []));
  for (let rest = T - out.reduce((s, x) => s + x, 0), k = 0; rest > 0; rest--, k++) out[on[k % on.length]]++;
  return out.map((c) => (sign * c) / 100);
}
const WHY = ["Wrong size", "Returned item", "Damaged in transit", "Changed mind", "Arrived late", "Duplicate order"];
const CARDS = [V + "4242", V + "1881", V + "0093", M + "4417", M + "8810", A + "1005", A + "3002", P, G];
const FIRST_ORDER: Record<string, number> = { "01": 50240, "02": 50600, "03": 52900, "04": 53200, "05": 53600, "06": 54100, "07": 54800, "08": 55200 };
/** The first Shopify order number of a day. Before December, 230 numbers are kept for each day. */
const firstOrder = (id: string) => {
  const mon = id.slice(5, 7), n = Number(id.slice(8, 10));
  return mon === "12" ? FIRST_ORDER[id.slice(8, 10)] ?? 50000 : 50033 - 230 * (mon === "11" ? 30 - n : 61 - n);
};
/* Orders that a payout left out: the difference on Matching names the order and its amount, so the day has to have it. */
const LEFT_OUT: Record<string, [id: string, amount: number]> = { "2026-12-01-SP": ["#50417", 64], "2026-11-30-Shopify Payments-match": ["#50188", 120] };

const txCache = new Map<string, Tx[]>();
/** A day's orders, then its refunds. */
export function transactions(d: SalesDay): Tx[] {
  const hit = txCache.get(d.id);
  if (hit) return hit;
  if (!hasFigures(d)) return [];
  const r = rng(d.id), pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const word = (n: number, set = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789") => Array.from({ length: n }, () => pick([...set])).join("");
  const drawn = DRAWN[d.id] ?? { orders: [], refunds: [] };
  const left = (total: number, xs: number[]) => r2(total - xs.reduce((s, x) => s + x, 0));
  const first = firstOrder(d.id);
  const newId = (i: number) => d.channel === "Shopify Payments" ? `#${first + i}` : d.channel === "Stripe" ? `ch_${word(6)}` : d.channel === "Amazon" ? `11${1 + Math.floor(r() * 4)}-${word(7, "0123456789")}` : d.channel === "Walmart" ? `2000${word(6, "0123456789")}` : word(10);

  const n = d.orders! - drawn.orders.length;
  const wSales = Array.from({ length: n }, () => 0.35 + r() * 1.4);
  const sales = split(left(d.sales, drawn.orders.map((o) => o[2])), wSales);
  const nDisc = Math.min(n, (drawn.discounted ?? Math.round(d.orders! * 0.35)) - drawn.orders.filter((o) => o[3]).length);
  const by = wSales.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const disc = split(left(d.discounts, drawn.orders.map((o) => o[3])), wSales.map((w, i) => (by.indexOf(i) < nDisc ? w : 0)));
  const shipLeft = left(d.shipping, drawn.orders.map((o) => o[4]));
  const nShip = Math.min(n, Math.max(1, Math.round(shipLeft / 5.95)));
  const byShip = wSales.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const ship = split(shipLeft, wSales.map((_, i) => (byShip.indexOf(i) < nShip ? 1 : 0)));
  const tax = split(left(d.tax, drawn.orders.map((o) => o[5])), sales.map((s, i) => Math.max(0.01, s + disc[i] + ship[i])));
  const paid = () => (d.channel === "Amazon" || d.channel === "Walmart" ? `Paid on ${d.channel}` : `Paid with ${pick(d.channel === "Shopify Payments" ? [...CARDS, S] : CARDS)}`);
  const order = (id: string, what: string, s: number, di: number, sh: number, t: number): Tx => ({ id, kind: "Order", what, sales: s, discount: di, shipping: sh, tax: t, amount: r2(s + di + sh + t) });
  const skip = drawn.orders.length ? Number(drawn.orders[drawn.orders.length - 1][0].replace(/\D/g, "")) + 1 - first : 0;
  const orders = [...drawn.orders.map((o) => order(o[0], `Paid with ${o[1]}`, o[2], o[3], o[4], o[5])), ...sales.map((s, i) => order(newId(skip + i), paid(), s, disc[i], ship[i], tax[i]))];

  const [outId, outAmount] = LEFT_OUT[d.id] ?? [];
  const x = orders.findIndex((o) => o.id === outId);
  if (x >= 0) {
    // Give the order its amount and move what is left to the day's largest order, so every column still adds up.
    const was = orders[x], tx = r2(outAmount! * 0.054), now = order(was.id, was.what, r2(outAmount! - tx), 0, 0, tx);
    const y = orders.reduce((b, o, i) => (i !== x && o.sales > (orders[b]?.sales ?? 0) && b !== x ? i : b), x === 0 ? 1 : 0), big = orders[y];
    orders[y] = order(big.id, big.what, r2(big.sales + was.sales - now.sales), r2(big.discount + was.discount), r2(big.shipping + was.shipping), r2(big.tax + was.tax - now.tax));
    orders[x] = now;
  }

  const refLeft = left(d.refunds, drawn.refunds.map((x) => x[2]));
  const nRef = refLeft === 0 ? 0 : drawn.refundCount ? drawn.refundCount - drawn.refunds.length : Math.max(1, Math.round(-refLeft / 48));
  const refund = (id: string, what: string, v: number): Tx => ({ id, kind: "Refund", what, sales: v, discount: 0, shipping: 0, tax: 0, amount: v });
  const refunds = [...drawn.refunds.map((x) => refund(...x)), ...split(refLeft, Array.from({ length: nRef }, () => 0.5 + r())).map((v) => refund(d.channel === "Stripe" ? `re_${word(6)}` : pick(orders).id, pick(WHY), v))];
  const out = [...orders, ...refunds];
  txCache.set(d.id, out);
  return out;
}

/* ---------- the journal ---------- */

export type JLine = { n: number; account: string; what: string; records: string; debit: number | null; credit: number | null };
const CLEARING: Record<Channel, string> = { "Shopify Payments": "1205 · Shopify clearing", Amazon: "1206 · Amazon clearing", Walmart: "1207 · Walmart clearing", Stripe: "1208 · Stripe clearing" };
export const plural = (n: number, one: string, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`;

export function journalLines(d: SalesDay): { lines: JLine[]; total: number } {
  const tx = transactions(d), s = short(d.channel), clr = CLEARING[d.channel];
  const orders = plural(tx.filter((t) => t.kind === "Order").length, "order"), refunds = plural(tx.filter((t) => t.kind === "Refund").length, "refund");
  const rows: [string, string, string, number, number][] = [
    [clr, `Due from ${s}`, orders, r2(d.net - d.refunds), 0],
    ["4200 · Sales discounts", "Discounts given", plural(tx.filter((t) => t.discount).length, "order"), -d.discounts, 0],
    ["4100 · Sales returns", "Refunds to customers", refunds, -d.refunds, 0],
    [d.channel === "Amazon" ? "6120 · Marketplace selling fees" : "6110 · Merchant fees", `${s} fees`, "1 fee line", -d.fees, 0],
    ["4000 · Sales", "Sales", orders, 0, d.sales],
    ["2200 · Sales tax", "Sales tax collected", orders, 0, d.tax],
    ["4050 · Shipping income", "Shipping charged", orders, 0, d.shipping],
    [clr, `Refunds taken by ${s}`, refunds, 0, -d.refunds],
    [clr, `Fees kept by ${s}`, "1 fee line", 0, -d.fees],
  ];
  const lines = rows.filter((x) => x[3] || x[4]).map(([account, what, records, dr, cr], i) => ({ n: i + 1, account, what, records, debit: dr || null, credit: cr || null }));
  return { lines, total: r2(lines.reduce((t, l) => t + (l.debit ?? 0), 0)) };
}

/* ---------- what people did: shared by the list, the day pages and every open tab ---------- */

type Act = { status: Status; je?: string; reason?: string; correction?: string };
export type Toast = { id: number; title: string; text: string };
type State = { acts: Record<string, Act>; toast: Toast | null };
let state: State = { acts: {}, toast: null };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => (subs.add(f), () => { subs.delete(f); });
const snapshot = () => state;
export const useSales = () => useSyncExternalStore(subscribe, snapshot, snapshot);

export const statusOf = (d: SalesDay, s: State): Status => s.acts[d.id]?.status ?? d.base;
export const jeOf = (d: SalesDay, s: State) => s.acts[d.id]?.je ?? d.je;

const act = (id: string, a: Partial<Act> & { status: Status }) => set({ acts: { ...state.acts, [id]: { ...state.acts[id], ...a } } });
let toastId = 0;
export const notify = (title: string, text: string) => set({ toast: { id: ++toastId, title, text } });
export const dismissToast = () => set({ toast: null });

let nextJe = 2256;
/** Posting again after a reversal gets a new NetSuite number: the first journal stays in NetSuite. */
export function postDays(ids: string[]) {
  const acts = { ...state.acts };
  for (const id of ids) {
    const d = dayById(id)!;
    if (statusOf(d, state) !== "ready") continue;
    const again = d.base !== "ready" || acts[id]?.je;
    acts[id] = { status: d.payout?.arrived && !d.payout.open ? "bank" : "posted", je: again ? `JE-${nextJe++}` : d.je! };
  }
  set({ acts });
}
export const sendBack = (id: string, reason: string) => act(id, { status: "sentback", reason: reason.trim() });
export function reverse(id: string, reason: string) {
  act(id, { status: "reversed", reason: reason.trim(), je: jeOf(dayById(id)!, state) ?? undefined });
  notify("Journal reversed", "The opposite journal is in NetSuite.");
}
export function buildAgain(id: string) {
  act(id, { status: "building", reason: "" });
  notify("Building the journal again", "Blade asks for your yes when it is ready.");
  setTimeout(() => { if (state.acts[id]?.status === "building") act(id, { status: "ready" }); }, 4000);
}
export function postCorrection(id: string) {
  act(id, { status: "posted", correction: `JE-${nextJe++}` });
  notify("Correction posted", "It is in NetSuite.");
}
export const pullAgain = () => notify("Blade is working", "It reads the platform again. This takes a few minutes.");

/* ---------- how a status reads ---------- */

export type Mark = "none" | "pending" | "partial" | "done" | "warn";
export type Look = { label: string; mark: Mark; tone: "muted" | "plain" | "green" | "amber" };
export function lookOf(st: Status): Look {
  switch (st) {
    case "notbuilt": return { label: "Not built", mark: "none", tone: "muted" };
    case "waiting": return { label: "Waiting for data", mark: "pending", tone: "muted" };
    case "building": return { label: "Building again", mark: "pending", tone: "muted" };
    case "ready": return { label: "Ready to post", mark: "partial", tone: "plain" };
    case "posted": return { label: "Posted", mark: "done", tone: "green" };
    case "bank": return { label: "In the bank", mark: "done", tone: "green" };
    case "sentback": return { label: "Sent back", mark: "warn", tone: "amber" };
    case "reversed": return { label: "Reversed", mark: "warn", tone: "amber" };
    case "mismatch": return { label: "Doesn’t match", mark: "warn", tone: "amber" };
    case "correction": return { label: "Correction to post", mark: "warn", tone: "amber" };
    case "nothing": return { label: "Nothing to enter", mark: "none", tone: "muted" };
    case "before": return { label: "Before the start date", mark: "none", tone: "muted" };
  }
}
export const needsLook = (st: Status) => ["mismatch", "correction", "sentback", "reversed"].includes(st);
export const offBy = (d: SalesDay) => r2(Math.abs((d.platform ?? d.net) - d.net));
export const checkOf = (d: SalesDay) => (!hasFigures(d) ? (d.base === "nothing" || d.base === "before" ? "—" : "Not yet") : offBy(d) ? `Off by ${money(offBy(d))}` : "Ties");

export type Step = { title: string; detail: string; mark: Mark };
export type DayView = {
  status: Look; platform: string | null; paidOut: string; journal: string;
  steps: Step[] | null; note: string | null; empty: { title: string; text: string } | null;
};

export function viewOf(d: SalesDay, s: State): DayView {
  const st = statusOf(d, s), a = s.acts[d.id], sh = short(d.channel), p = d.payout, je = jeOf(d, s);
  const paidOut = p ? `${p.ref} · ${p.date}` : "—";
  const step = (one: [string, Mark], two: [string, Mark], three: [string, Mark], four: [string, Mark], five = "After the steps above"): Step[] =>
    ["Sales journal posted", "Payout imported", "Payout explained · Daily sales = payout", "Bank match · payout = deposit"]
      .map((title, i) => ({ title, detail: [one, two, three, four][i][0], mark: [one, two, three, four][i][1] }))
      .concat({ title: "Payout journal posted", detail: five, mark: "none" });
  const later: [string, Mark] = ["After it arrives", "pending"];
  const base = { platform: null, note: null, empty: null, status: lookOf(st), paidOut };

  if (st === "nothing") return { ...base, journal: "None", steps: null, empty: { title: "Nothing to enter", text: "No sale, refund or fee on this day, so there is no journal." } };
  if (st === "before") return { ...base, journal: "None", steps: null, empty: { title: "Before the start date", text: "Blade started on 01/11/2026. Earlier days are read for history and never posted." } };
  if (st === "notbuilt" || st === "waiting") {
    const label = st === "waiting" ? `Waiting for ${sh}` : "Not built";
    return {
      ...base, status: { ...lookOf(st), label }, journal: "Not built", steps: step([label, "pending"], [`Expected ${p!.date}`, "pending"], later, later),
      empty: st === "waiting"
        ? { title: label, text: `${sh} has not sent this day’s report yet. The other channels carry on without it.` }
        : { title: "The day isn’t over", text: `${plural(d.orders!, "order")} so far. Blade adds up the day after tonight’s run at 02:00.` },
    };
  }

  const payout = r2(d.net + d.fees + d.other), net = money(p!.net ?? payout);
  const platform = `${money(d.platform!)} · ${offBy(d) ? `off by ${money(offBy(d))}` : "ties"}`;
  if (st === "mismatch") {
    const off = money(offBy(d));
    return {
      ...base, platform, status: { ...lookOf(st), label: `Off by ${off}` }, paidOut: "Not yet", journal: "Waits for the check",
      steps: step([`Off by ${off}`, "warn"], [`Due ${p!.date}`, "pending"], later, later),
      note: `${sh}’s own total is ${money(d.platform!)}. Blade adds up to ${money(d.net)}, so the journal waits until the ${off} is explained.`,
    };
  }
  const posted: [string, Mark] = [`1 journal · ${d.date}`, "done"];
  if (st === "correction" || a?.correction) {
    const fixed = st !== "correction";
    if (!fixed || st === "posted") return {
      ...base, platform, journal: fixed ? `${je} · correction ${a.correction}` : je!,
      steps: step(fixed ? [`1 journal and 1 correction · ${d.date}`, "done"] : posted, [paidOut, "done"], fixed ? ["Blade checks it on the next run", "pending"] : ["1 refund came in after posting", "warn"], [fixed ? "Once every line is explained" : "After the correction", "pending"]),
      note: fixed ? "The journal and its correction are in NetSuite. The first journal stays as it is." : `${sh} added 1 refund after posting. Blade wrote a correction of ${money(-d.refunds)}. The first journal stays as it is.`,
    };
  }
  const imported: [string, Mark] = p!.arrived ? [`${paidOut} · net ${net}`, "done"] : [`Expected ${p!.date}`, "pending"];
  const bank: [string, Mark] = [`${net} · Chase · ${p!.date}`, "done"];
  if (st === "ready" || st === "sentback" || st === "building") {
    const sent = st === "sentback";
    return {
      ...base, platform, status: st === "ready" ? { label: "Ready to post", mark: "warn", tone: "amber" } : lookOf(st),
      journal: `BLD-DS-${d.date.slice(0, 2)}${d.date.slice(3, 5)}-${codeOf(d.channel)}`,
      steps: step([lookOf(st).label, sent ? "warn" : "pending"], imported, p!.arrived ? [`Once ${d.date} is posted`, "pending"] : later, p!.arrived ? bank : later),
      note: sent ? `You sent this journal back. Blade asks for your yes again when something changes.${a?.reason ? ` You wrote: “${a.reason}”` : ""}`
        : st === "building" ? "Blade is building the journal again. It asks for your yes when it is ready."
          : `The orders match ${sh}’s own total. The journal waits for your yes.`,
    };
  }
  // In NetSuite: posted, in the bank, or reversed.
  const rev = st === "reversed", open = p!.open ?? 0;
  const one: [string, Mark] = rev ? ["Reversed in NetSuite", "warn"] : posted;
  const all = transactions(d).length + 2; // plus the fee and the adjustment line
  return {
    ...base, platform, journal: rev ? `${je} · reversed` : je!,
    steps: !p!.arrived ? step(one, imported, later, later)
      : open ? step(one, imported, [`${int(all - open)} of ${int(all)} lines · ${open} to classify`, "warn"], ["Once every line is explained", "pending"], "Written after the bank match")
        : step(one, imported, ["Every line", "done"], bank, "Ready to post"),
    note: rev ? `The opposite journal is in NetSuite, so this day has no effect on the books.${a?.reason ? ` You wrote: “${a.reason}”` : ""}`
      : !p!.arrived ? `The journal is in NetSuite. The money comes with ${p!.ref} on ${p!.date}.`
        : open ? `The journal is in NetSuite. The money is not matched to the bank yet: ${p!.ref} has ${plural(open, "open line")}.`
          : "The journal is in NetSuite, and all of this day’s money has reached the bank.",
  };
}

/* ---------- export ---------- */

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => (typeof v === "number" ? String(v) : /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify("Export ready", "The CSV file is in your downloads.");
}
