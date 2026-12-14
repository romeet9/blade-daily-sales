import type { Book, BookState, How } from "./bankRecData";
import type { Payout } from "./payouts";

/* Sample data for Dec 10 – 31, used by Bank reconciliation only.
   The other pages (All payouts, Journals, Sales match) are set around Dec 9, so these payouts are not in payouts.ts:
   they have a journal to post here, but no payout or journal page to open. */

export type LatePayout = { id: string; day: number; processor: Payout["processor"]; net: number; posted: boolean };

const SP = "Shopify Payments", late = (processor: Payout["processor"], rows: [string, number, number, 1?][]): LatePayout[] => rows.map(([id, day, net, open]) => ({ id, day, processor, net, posted: !open }));
export const LATE_PAYOUTS: LatePayout[] = [
  ...late(SP, [
    ["SP-785", 10, 10676.56], ["SP-786", 11, 18204.12], ["SP-787", 12, 21940.35, 1], ["SP-788", 13, 19387.6], ["SP-789", 14, 16552.48], ["SP-790", 15, 20118.94],
    ["SP-791", 16, 22760.1, 1], ["SP-792", 17, 24315.77], ["SP-793", 18, 26480.25], ["SP-794", 19, 28912.4, 1], ["SP-795", 20, 31275.86], ["SP-796", 21, 27640.33],
    ["SP-797", 22, 25118.72], ["SP-798", 23, 22406.15], ["SP-799", 24, 17930.48, 1], ["SP-800", 25, 8214.9], ["SP-801", 26, 6105.37], ["SP-802", 27, 14872.64, 1],
    ["SP-803", 28, 18390.22], ["SP-804", 29, 17245.08, 1], ["SP-805", 30, 19560.71, 1], ["SP-806", 31, 21033.95, 1],
  ]),
  ...late("Stripe", [
    ["ST-5527", 10, 5245.52], ["ST-5528", 11, 4980.14], ["ST-5529", 12, 6120.66], ["ST-5530", 13, 5411.2], ["ST-5531", 15, 5873.09], ["ST-5532", 16, 6340.75],
    ["ST-5533", 17, 6702.18, 1], ["ST-5534", 18, 7015.36], ["ST-5535", 20, 8124.5], ["ST-5536", 21, 7390.27], ["ST-5537", 22, 6955.81, 1], ["ST-5538", 24, 4102.39],
    ["ST-5539", 25, 2318.44], ["ST-5540", 26, 1987.6], ["ST-5541", 27, 4655.02, 1], ["ST-5542", 29, 5208.91], ["ST-5543", 30, 5530.48, 1], ["ST-5544", 31, 6011.73, 1],
  ]),
  ...late("PayPal", [["PP-T-9925", 12, 13480.55], ["PP-T-9929", 19, 15902.31], ["PP-T-9933", 26, 12277.9], ["PP-T-9937", 31, 9640.12, 1]]),
  ...late("Amazon", [["AMZ-0413", 17, 24814.62], ["AMZ-0414", 31, 33105.28, 1]]),
];

const b = (ref: string, desc: string, day: number, party: string, amount: number, state: BookState, extra: Partial<Book> = {}): Book => ({ ref, desc, day, party, amount, state, ...extra });
export type LateLine = { id: string; day: number; desc: string; party: string; amount: number; kind: "customer" | "vendor" | "fee" | "return"; candidates: Book[]; split?: boolean; partial?: boolean; seed?: How };
/** A vendor payment the import matched by its bank reference. */
const paid = (id: string, day: number, desc: string, party: string, amount: number, ref: string): LateLine =>
  ({ id, day, desc, party, amount, kind: "vendor", seed: "auto", candidates: [b(ref, `Vendor payment Dec ${day}`, day, party, amount, "posted", { memo: id })] });

export const LATE_LINES: LateLine[] = [
  { id: "WIRE-1210", day: 10, desc: "Incoming wire", party: "Harbor & Pine Inc.", amount: 8150, kind: "customer", seed: "auto", candidates: [b("PMT-1190", "Payment on Dec 10", 10, "Harbor & Pine Inc.", 8150, "posted", { memo: "WIRE-1210" })] },
  paid("ACH-1210", 10, "Card autopay", "Google Ads", -6980.4, "VP-0421"),
  { id: "CHK-1043", day: 11, desc: "Check paid", party: "Lakeside Packaging", amount: -1985, kind: "vendor", candidates: [b("VP-0420", "Vendor payment Dec 9", 9, "Lakeside Packaging", -1985, "posted")] },
  paid("ACH-1211", 13, "Card autopay", "Meta Ads", -5120.75, "VP-0422"),
  { id: "WIRE-1214", day: 14, desc: "Incoming wire", party: "Cedar & Co.", amount: 6240, kind: "customer", candidates: [b("INV-2048", "Invoice due Dec 12", 12, "Cedar & Co.", 6240, "open")] },
  paid("ACH-1212", 14, "Outgoing ACH", "Pacific Freight", -4418.6, "VP-0423"),
  paid("ACH-1213", 15, "Payroll", "Gusto", -38640, "VP-0424"),
  paid("ACH-1214", 15, "Rent", "Fulton Street Properties", -9500, "VP-0425"),
  {
    id: "WIRE-1216", day: 16, desc: "Incoming wire", party: "Allston Outfitters", amount: 7300, kind: "customer",
    candidates: [b("INV-2051", "Invoice due Dec 15", 15, "Allston Outfitters", 7300, "open"), b("INV-2052", "Invoice due Dec 18", 18, "Allston Outfitters", 7300, "open")],
  },
  paid("ACH-1215", 17, "Card autopay", "Meta Ads", -5890.2, "VP-0426"),
  { id: "ACH-1216", day: 18, desc: "Incoming ACH", party: "Meridian Boutique", amount: 12480, kind: "customer", partial: true, candidates: [b("INV-2053", "Invoice due Dec 17", 17, "Meridian Boutique", 13000, "open", { memo: "ACH-1216" })] },
  paid("CHK-1044", 19, "Check paid", "Lakeside Packaging", -3120, "VP-0427"),
  paid("ACH-1217", 20, "Card autopay", "Google Ads", -7415.85, "VP-0428"),
  paid("ACH-1218", 21, "Sales tax remittance", "CDTFA", -11204.6, "VP-0429"),
  { id: "WIRE-1221", day: 21, desc: "Incoming wire", party: "Harbor & Pine Inc.", amount: 15900, kind: "customer", seed: "auto", candidates: [b("PMT-1194", "Payment on Dec 21", 21, "Harbor & Pine Inc.", 15900, "posted", { memo: "WIRE-1221" })] },
  paid("ACH-1219", 22, "Subscription", "Klaviyo", -720, "VP-0430"),
  { id: "DEP-1223", day: 23, desc: "Mobile check deposit", party: "Marina Office Supplies", amount: 3200, kind: "customer", candidates: [] },
  { id: "ACH-1220", day: 24, desc: "Outgoing ACH", party: "Pacific Freight", amount: -4310, kind: "vendor", candidates: [b("VP-0431", "Vendor payment Dec 23", 23, "Pacific Freight", -4310, "posted")] },
  paid("ACH-1221", 25, "Subscription", "Shopify", -399, "VP-0432"),
  paid("ACH-1222", 26, "Card autopay", "Meta Ads", -4275.3, "VP-0433"),
  {
    id: "WIRE-1228", day: 28, desc: "Incoming wire", party: "Northgate Retail", amount: 41000, kind: "customer", split: true, partial: true,
    candidates: [b("PMT-1197", "Payment on Dec 28", 28, "Northgate Retail", 25000, "posted"), b("PMT-1198", "Payment on Dec 28", 28, "Northgate Retail", 16000, "posted")],
  },
  paid("ACH-1223", 29, "Card autopay", "Google Ads", -6844.95, "VP-0434"),
  { id: "RTN-1230", day: 30, desc: "Returned ACH", party: "Cedar & Co.", amount: -1480, kind: "return", candidates: [b("PMT-1199-R", "Payment reversal Dec 30", 30, "Cedar & Co.", -1480, "posted")] },
  paid("ACH-1224", 31, "Payroll", "Gusto", -39120, "VP-0435"),
  { id: "CHG-1231", day: 31, desc: "Wire fees", party: "Chase", amount: -60, kind: "fee", candidates: [] },
];

/** In NetSuite, but no bank line points at them. */
export const LATE_LOOSE: Book[] = [
  b("INV-2057", "Invoice due Dec 22", 22, "Marina Office Supplies", 1900, "open"),
  b("INV-2058", "Invoice due Dec 23", 23, "Marina Office Supplies", 1300, "open"),
  b("VP-0436", "Vendor payment Dec 30", 30, "Lakeside Packaging", -2260, "posted"),
];
