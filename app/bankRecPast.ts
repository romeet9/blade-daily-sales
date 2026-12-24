import type { LateLine, LatePayout } from "./bankRecMonth";

/* Sample data for the two months before December. Both are closed, so every line is matched.
   Days are counted from December 1 = 1, the way bankRecData.ts does it: Nov 30 = 0, Nov 1 = -29, Oct 1 = -60.
   Payouts that All payouts lists (from Nov 4 on) come from payouts.ts; the ones before are made here. */

const OCT = -61, NOV = -30; // add the day of the month

/** The same spread of amounts on every load. Integers only, so the server and the browser agree to the cent. */
const spread = (seed: number, from: number, to: number) => Math.round((from + (((seed * 7919 + 4729) % 10007) / 10007) * (to - from)) * 100) / 100;
const days = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const sunday = (day: number) => new Date(2026, 11, day).getDay() === 0;

const stripeDays = days(OCT + 1, 0).filter((d) => !sunday(d)); // ST-5509, on Dec 2, is the first one in payouts.ts
export const PAST_PAYOUTS: LatePayout[] = [
  ...days(OCT + 1, NOV + 16).map((day) => ({ id: `SP-${day + 772}`, day, processor: "Shopify Payments" as const, net: spread(day + 100, 13800, 22400), posted: true })),
  ...stripeDays.map((day, i) => ({ id: `ST-${5509 - stripeDays.length + i}`, day, processor: "Stripe" as const, net: spread(day * 3 + 400, 3600, 6400), posted: true })),
  ...[7, 14, 21, 28].map((d, i) => ({ id: `WMT-${9885 + i * 4}`, day: OCT + d, processor: "Walmart" as const, net: spread(d + 900, 18900, 23600), posted: true })),
  { id: "AMZ-0408", day: OCT + 8, processor: "Amazon", net: 25960.74, posted: true },
  { id: "AMZ-0409", day: OCT + 22, processor: "Amazon", net: 27118.35, posted: true },
  { id: "AMZ-0410", day: NOV + 5, processor: "Amazon", net: 26804.92, posted: true },
];

type Out = [day: number, desc: string, party: string, amount: number];
type In = [day: number, party: string, amount: number];

function month(name: "Oct" | "Nov", start: number, vp: number, pmt: number, out: Out[], ins: In[], fee: number): LateLine[] {
  const no = name === "Oct" ? 1000 : 1100, entry = { state: "posted" as const };
  return [
    ...out.map(([d, desc, party, amount], i): LateLine => {
      const id = `${desc === "Check paid" ? "CHK" : "ACH"}-${no + i + 1}`, day = start + d;
      return { id, day, desc, party, amount: -amount, kind: "vendor", seed: "auto", candidates: [{ ...entry, ref: `VP-0${vp + i}`, desc: `${desc === "Transfer to savings" ? "Transfer" : "Vendor payment"} ${name} ${d}`, day, party, amount: -amount, memo: id }] };
    }),
    ...ins.map(([d, party, amount], i): LateLine => {
      const id = `WIRE-${no + i + 1}`, day = start + d;
      return { id, day, desc: "Incoming wire", party, amount, kind: "customer", seed: "auto", candidates: [{ ...entry, ref: `PMT-${pmt + i}`, desc: `Payment on ${name} ${d}`, day, party, amount, memo: id }] };
    }),
    { id: `CHG-${no + 7}`, day: start + 7, desc: "Monthly service fee", party: "Chase", amount: -fee, kind: "fee", seed: "closed", candidates: [] },
  ];
}

export const PAST_LINES: LateLine[] = [
  ...month("Oct", OCT, 350, 1140, [
    [1, "Payroll", "Gusto", 37480], [2, "Outgoing ACH", "Pacific Freight", 4215.6], [4, "Subscription", "Shopify", 399], [5, "Card autopay", "Google Ads", 5980.25],
    [7, "Sales tax remittance", "CDTFA", 8764.1], [8, "Card autopay", "Meta Ads", 4870.5], [9, "Transfer to savings", "Chase savings", 130000], [12, "Inventory payment", "Brightwell Mills", 68400],
    [13, "Check paid", "Lakeside Packaging", 2510], [15, "Payroll", "Gusto", 37690], [15, "Rent", "Fulton Street Properties", 9500], [16, "Transfer to savings", "Chase savings", 140000],
    [19, "Inventory payment", "Brightwell Mills", 72150], [20, "Card autopay", "Google Ads", 6120.8], [22, "Subscription", "Klaviyo", 720], [23, "Transfer to savings", "Chase savings", 165000],
    [26, "Outgoing ACH", "Pacific Freight", 4388.45], [27, "Card autopay", "Meta Ads", 5015.9], [28, "Inventory payment", "Brightwell Mills", 70800], [30, "Transfer to savings", "Chase savings", 175000],
  ], [[6, "Northgate Retail", 28400], [14, "Harbor & Pine Inc.", 9850], [21, "Meridian Boutique", 8600], [29, "Cedar & Co.", 5980]], 45),
  ...month("Nov", NOV, 380, 1150, [
    [2, "Payroll", "Gusto", 37910], [3, "Outgoing ACH", "Pacific Freight", 4602.75], [4, "Subscription", "Shopify", 399], [5, "Card autopay", "Google Ads", 6240.4],
    [6, "Transfer to savings", "Chase savings", 90000], [9, "Sales tax remittance", "CDTFA", 8932.7], [10, "Card autopay", "Meta Ads", 5105.2], [11, "Inventory payment", "Brightwell Mills", 81300],
    [13, "Transfer to savings", "Chase savings", 80000], [16, "Payroll", "Gusto", 38020], [16, "Rent", "Fulton Street Properties", 9500], [17, "Check paid", "Lakeside Packaging", 2895],
    [18, "Inventory payment", "Brightwell Mills", 84600], [20, "Transfer to savings", "Chase savings", 105000], [23, "Subscription", "Klaviyo", 720], [24, "Outgoing ACH", "Pacific Freight", 4710.3],
    [25, "Card autopay", "Google Ads", 8125.65], [27, "Transfer to savings", "Chase savings", 145000], [30, "Inventory payment", "Brightwell Mills", 79500],
  ], [[4, "Northgate Retail", 30250], [12, "Harbor & Pine Inc.", 11200], [19, "Meridian Boutique", 9340], [24, "Allston Outfitters", 6875]], 45),
];
