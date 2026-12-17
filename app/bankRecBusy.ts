import type { Book, BookState } from "./bankRecData";
import type { LateLine } from "./bankRecMonth";

/* A busy day, to see the screens under real load: Dec 15 gets about 3,000 bank lines.
   Most are customer receipts and vendor payments NetSuite already matched; about 60 still need a person.
   Built from a fixed seed, so it's the same on every load. */

const DAY = 15;
let seed = 1515;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
const amount = (lo: number, hi: number) => Math.round((lo + rand() * (hi - lo)) * 100) / 100;
const pad = (n: number) => String(n).padStart(4, "0");
// An entry's date is the one in its description ("Invoice due Dec 10"), else the busy day itself.
const dueDay = (desc: string) => { const m = desc.match(/Dec (\d+)$/); return m ? +m[1] : DAY; };
const b = (ref: string, desc: string, party: string, amt: number, state: BookState, extra: Partial<Book> = {}): Book => ({ ref, desc, day: dueDay(desc), party, amount: amt, state, ...extra });

const CUSTOMERS = [
  "Northgate Retail", "Harbor & Pine Inc.", "Meridian Boutique", "Allston Outfitters", "Marina Office Supplies", "Cedar & Co.", "Bluebird Market", "Copper Lane Goods",
  "Fieldstone Supply", "Juniper Home", "Lantern & Oak", "Maple Row Stores", "Northwind Traders", "Oakridge Outfitters", "Pebble Street Co.", "Quarry Hill Retail",
  "Redwood Mercantile", "Saltbox General", "Tidewater Shops", "Union Square Goods", "Vale & Finch", "Westbrook Supply", "Yellow Door Market", "Brightwater Co.",
];
const VENDORS = ["Pacific Freight", "Lakeside Packaging", "Gusto", "Meta Ads", "Google Ads", "UPS", "FedEx", "Uline", "Packlane", "Klaviyo", "Twilio", "AWS"];

const lines: LateLine[] = [];
let n = 0;
const id = (p: string) => `${p}-15${pad(++n)}`;

// Already matched by NetSuite: receipts against posted payments, vendor payments against posted bills.
for (let i = 0; i < 2700; i++) {
  const party = pick(CUSTOMERS), amt = amount(40, 2400), lid = id(rand() < 0.7 ? "ACH" : "CARD");
  lines.push({ id: lid, day: DAY, desc: "Customer payment", party, amount: amt, kind: "customer", seed: "auto", candidates: [b(`PMT-B${pad(i)}`, "Payment on Dec 15", party, amt, "posted", { memo: lid })] });
}
for (let i = 0; i < 230; i++) {
  const party = pick(VENDORS), amt = -amount(60, 6800), lid = id("ACH");
  lines.push({ id: lid, day: DAY, desc: "Outgoing ACH", party, amount: amt, kind: "vendor", seed: "auto", candidates: [b(`VP-B${pad(i)}`, "Vendor payment Dec 15", party, amt, "posted", { memo: lid })] });
}

// Still open.
for (let i = 0; i < 22; i++) { // one open invoice for exactly this amount: ready to match
  const party = pick(CUSTOMERS), amt = amount(300, 9000);
  lines.push({ id: id("ACH"), day: DAY, desc: "Incoming ACH", party, amount: amt, kind: "customer", candidates: [b(`INV-B${pad(i)}`, "Invoice due Dec 14", party, amt, "open")] });
}
for (let i = 0; i < 10; i++) { // a posted bill for exactly this amount
  const party = pick(VENDORS), amt = -amount(120, 5200);
  lines.push({ id: id("ACH"), day: DAY, desc: "Outgoing ACH", party, amount: amt, kind: "vendor", candidates: [b(`VP-BO${pad(i)}`, "Vendor payment Dec 14", party, amt, "posted")] });
}
for (let i = 0; i < 8; i++) lines.push({ id: id("CHG"), day: DAY, desc: i % 2 ? "Wire fee" : "Card processing fee", party: "Chase", amount: -amount(15, 240), kind: "fee", candidates: [] });
const loose: Book[] = [];
for (let i = 0; i < 12; i++) { // no entry points at it; an open invoice for it exists, for the manual match sheet to find
  const party = pick(CUSTOMERS), amt = amount(200, 7500);
  lines.push({ id: id("DEP"), day: DAY, desc: "Mobile check deposit", party, amount: amt, kind: "customer", candidates: [] });
  loose.push(b(`INV-BL${pad(i)}`, "Invoice due Dec 11", party, amt, "open"));
}
for (let i = 0; i < 5; i++) { // paid short of the invoice
  const party = pick(CUSTOMERS), amt = amount(1000, 8000);
  lines.push({ id: id("ACH"), day: DAY, desc: "Incoming ACH", party, amount: amt, kind: "customer", partial: true, candidates: [b(`INV-BS${pad(i)}`, "Invoice due Dec 12", party, Math.round((amt + amount(20, 400)) * 100) / 100, "open")] });
}
for (let i = 0; i < 3; i++) { // two invoices for the same amount
  const party = pick(CUSTOMERS), amt = amount(800, 4000);
  lines.push({ id: id("WIRE"), day: DAY, desc: "Incoming wire", party, amount: amt, kind: "customer", candidates: [b(`INV-BD${pad(i)}a`, "Invoice due Dec 10", party, amt, "open"), b(`INV-BD${pad(i)}b`, "Invoice due Dec 13", party, amt, "open")] });
}

export const BUSY_LINES = lines;
/** Open invoices no bank line points at yet. */
export const BUSY_LOOSE = loose;
