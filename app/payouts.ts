/* Payouts per processor (Paper 02 · All payouts). Shopify rows follow the design; the other processors
   are filled in to match the references used on Daily sales (ST-5521, PP-T-9921, AMZ-0412…). */

export type Bank = { kind: "due"; on: string } | { kind: "open"; on: string } | { kind: "inbank" } | { kind: "matched"; score: number };
export type Payout = {
  id: string;
  processor: "Shopify Payments" | "Amazon" | "Stripe" | "PayPal";
  period: string;
  lines: number; // orders in the payout
  expected: string;
  arrived: string | null;
  net: number;
  bank: Bank;
  classify: number; // payout lines Blade could not explain yet
};

const m = (score: number): Bank => ({ kind: "matched", score });
const inbank: Bank = { kind: "inbank" };

type Row = [string, string, number, string, string | null, number, Bank, number?];
const rows = (processor: Payout["processor"], list: Row[]): Payout[] =>
  list.map(([id, period, lines, expected, arrived, net, bank, classify = 0]) => ({ id, processor, period, lines, expected, arrived, net, bank, classify }));

export const payouts: Payout[] = [
  ...rows("Shopify Payments", [
    ["SP-785", "Dec 8", 201, "Dec 10", null, 10676.56, { kind: "due", on: "Dec 10" }],
    ["SP-784", "Dec 7", 216, "Dec 9", "Dec 9", 17622.86, inbank],
    ["SP-783", "Dec 6", 304, "Dec 8", "Dec 8", 17322.39, inbank],
    ["SP-782", "Dec 5", 320, "Dec 7", "Dec 7", 14706.97, m(98)],
    ["SP-778", "Dec 2–4", 639, "Dec 6", "Dec 6", 48812.23, inbank, 1],
    ["SP-776", "Dec 1", 203, "Dec 3", "Dec 3", 20339.71, m(99)],
    ["SP-774", "Nov 30", 192, "Dec 2", "Dec 2", 19488.9, m(99)],
    ["SP-773", "Nov 29", 169, "Dec 1", "Dec 1", 16984.96, m(97)],
    ["SP-772", "Nov 28", 159, "Nov 30", "Nov 30", 19798.04, m(99)],
    ["SP-771", "Nov 27", 224, "Nov 29", "Nov 29", 15009.52, m(99)],
    ["SP-770", "Nov 26", 177, "Nov 28", "Nov 28", 22023.45, m(99)],
    ["SP-769", "Nov 25", 203, "Nov 27", "Nov 27", 14939.15, m(99)],
    ["SP-768", "Nov 24", 220, "Nov 26", "Nov 26", 16269.7, m(97)],
    ["SP-767", "Nov 23", 222, "Nov 25", "Nov 25", 14708.35, m(99)],
    ["SP-766", "Nov 22", 230, "Nov 24", "Nov 24", 22348.07, m(96)],
    ["SP-765", "Nov 21", 157, "Nov 23", "Nov 23", 19213.77, m(99)],
    ["SP-764", "Nov 20", 156, "Nov 22", "Nov 22", 19235.66, m(99)],
    ["SP-763", "Nov 19", 167, "Nov 21", "Nov 21", 14600.61, m(98)],
    ["SP-762", "Nov 18", 181, "Nov 20", "Nov 20", 17402.18, m(99)],
    ["SP-761", "Nov 17", 170, "Nov 19", "Nov 19", 15880.42, m(98)],
    ["SP-760", "Nov 16", 205, "Nov 18", "Nov 18", 20114.09, m(99)],
    ["SP-759", "Nov 15", 188, "Nov 17", "Nov 17", 16725.33, m(99)],
  ]),
  ...rows("Amazon", [
    ["AMZ-0413", "Dec 2–15", 512, "Dec 16", null, 24814.62, { kind: "open", on: "Dec 16" }],
    ["AMZ-0412", "Nov 18 – Dec 1", 1084, "Dec 2", "Dec 3", 29410.18, m(97), 3],
    ["AMZ-0411", "Nov 4–17", 1022, "Nov 18", "Nov 19", 27655.4, m(99)],
  ]),
  ...rows("Stripe", [
    ["ST-5527", "Dec 8", 61, "Dec 10", null, 5245.52, { kind: "due", on: "Dec 10" }],
    ["ST-5526", "Dec 7", 58, "Dec 9", "Dec 9", 5063.4, inbank],
    ["ST-5525", "Dec 6", 72, "Dec 8", "Dec 8", 6215.26, inbank],
    ["ST-5524", "Dec 5", 65, "Dec 7", "Dec 7", 5709.77, m(99)],
    ["ST-5521", "Dec 4", 61, "Dec 6", "Dec 6", 5221.96, inbank],
    ["ST-5519", "Dec 3", 49, "Dec 5", "Dec 5", 3986.38, inbank],
    ["ST-5516", "Dec 2", 55, "Dec 4", "Dec 4", 4818.18, inbank],
    ["ST-5512", "Dec 1", 51, "Dec 3", "Dec 3", 4552.73, m(99)],
    ["ST-5509", "Nov 30", 47, "Dec 2", "Dec 2", 4301.55, m(98)],
  ]),
  ...rows("PayPal", [
    ["PP-T-9921", "Dec 1–3", 217, "Dec 4", "Dec 5", 11873.02, inbank],
    ["PP-T-9918", "Nov 24–30", 509, "Dec 1", "Dec 2", 24551.1, m(99)],
    ["PP-T-9914", "Nov 17–23", 471, "Nov 24", "Nov 25", 22904.66, m(99)],
    ["PP-T-9910", "Nov 10–16", 455, "Nov 17", "Nov 18", 21377.4, m(98)],
    ["PP-T-9905", "Nov 3–9", 488, "Nov 10", "Nov 11", 23018.92, m(99)],
    ["PP-T-9901", "Oct 27 – Nov 2", 432, "Nov 3", "Nov 4", 20440.15, m(99)],
  ]),
];

export const PROCESSORS = ["Shopify Payments", "Amazon", "Stripe", "PayPal"] as const;

export const bankLabel = (b: Bank) =>
  b.kind === "due" ? `Due ${b.on}` : b.kind === "open" ? `Settles ${b.on}` : b.kind === "inbank" ? "In bank · not posted" : `Matched · ${b.score}`;
