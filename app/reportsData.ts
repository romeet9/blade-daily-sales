"use client";

import { useSyncExternalStore } from "react";

/* ---------- Report model ----------
   Reports are produced monthly. A report is a recipe: build(m) gives its blocks for month m, and the edits a
   user asks Ronin for are kept as ops applied on top, so they hold in every month.
   The report page shows only the tables; summary, KPI and chart blocks feed Ronin's panel and decks. */

export type Fmt = "money" | "pct" | "delta" | "int" | "text";
/** A line in a statement. A line with children is a section: its heading, its lines, then its total line
    (named by totalLabel, else "Total <label>"). Folded, the section shows its total on the heading. */
export type Row = { label: string; values: (number | null)[]; kind?: "total" | "subtotal"; children?: Row[]; hint?: string; totalLabel?: string };
export type TableBlock = { type: "table"; title: string; columns: string[]; fmt: Fmt[]; rows: Row[]; /** Heading over the line-item column. */ rowHeader?: string };
export type Kpi = { label: string; value: number; fmt: Fmt; delta?: number; deltaLabel?: string; goodWhenUp?: boolean };
export type KpiBlock = { type: "kpis"; items: Kpi[] };
export type ChartBlock = { type: "chart"; title: string; categories: string[]; series: { name: string; values: number[] }[]; unit: Fmt };
export type SummaryBlock = { type: "summary"; points: string[] };
export type Block = TableBlock | KpiBlock | ChartBlock | SummaryBlock;

export type Op = { kind: "pct" } | { kind: "only"; ch: string } | { kind: "rename"; title: string };
export type Group = "Financial statements" | "Sales" | "Packs" | "Custom";
export type Report = {
  id: string;
  title: string;
  group: Group;
  description: string;
  basis: string;
  kind: "template" | "custom";
  owner: string;
  updated: string;
  tie: string | null;
  sources: string[];
  build: (m: number) => Block[];
  /** What a month means for this report, e.g. "November 2026" or "At 30 Nov 2026". */
  periodLabel: (m: number) => string;
  ops: Op[];
  prompt?: string;
  steps?: string[];
};

/* ---------- Periods ---------- */

export const MONTHS = ["Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"];
export const LATEST = MONTHS.length - 1;
const LONG = ["August 2026", "September 2026", "October 2026", "November 2026"];
const END = ["31 Aug 2026", "30 Sep 2026", "31 Oct 2026", "30 Nov 2026"];
const SHORT = ["Aug", "Sep", "Oct", "Nov"];

/* ---------- Coastline Goods, Aug–Nov 2026 ---------- */

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const by = (rows: number[][]) => rows[0].map((_, i) => sum(rows.map((r) => r[i])));
const neg = (xs: number[]) => xs.map((x) => -x);
const pctChange = (a: number, b: number) => (b - a) / Math.abs(a);

const rev = {
  shopifyPay: [231_500, 248_300, 271_900, 301_900],
  walmart: [57_900, 60_600, 66_400, 72_480],
  stripe: [27_100, 29_500, 33_600, 38_000],
  amazon: [133_800, 140_100, 152_300, 168_940],
  wholesale: [47_900, 44_500, 51_800, 46_200],
};
const refunds = { shopifyPay: [10_900, 11_400, 12_700, 14_620], walmart: [3_400, 3_600, 3_900, 4_210], stripe: [1_200, 1_300, 1_450, 1_710], amazon: [8_100, 8_600, 9_600, 11_300] };
const fees = { shopifyPay: [7_750, 8_300, 9_050, 9_860], walmart: [4_300, 4_500, 4_950, 5_420], stripe: [2_050, 2_200, 2_400, 2_650], amazon: [18_300, 19_400, 21_900, 25_340] };
const orders = { shopifyPay: [4_980, 5_310, 5_780, 6_412], walmart: [1_140, 1_190, 1_270, 1_388], stripe: [545, 580, 650, 742], amazon: [3_090, 3_240, 3_510, 3_905] };

const storeRev = by([rev.shopifyPay, rev.stripe]); // Amazon and Walmart are marketplaces, beside the store
const grossSales = by([storeRev, rev.amazon, rev.walmart, rev.wholesale]);
const refundTotal = by(Object.values(refunds));
const netRevenue = grossSales.map((g, i) => g - refundTotal[i]);
const cogs = [216_400, 226_700, 249_500, 268_060];
const grossProfit = netRevenue.map((n, i) => n - cogs[i]);
const opex = {
  marketing: [71_800, 76_300, 84_200, 96_410],
  fulfillment: [46_300, 48_900, 53_100, 58_220],
  processing: by([fees.shopifyPay, fees.walmart, fees.stripe]),
  amazonFees: fees.amazon,
  payroll: [70_000, 70_000, 72_500, 72_500],
  software: [8_700, 8_700, 8_960, 8_960],
  rent: [12_400, 12_400, 12_400, 12_400],
};
const opexTotal = by(Object.values(opex));
const operatingIncome = grossProfit.map((g, i) => g - opexTotal[i]);
const interest = [2_220, 2_200, 2_180, 2_140];
const netIncome = operatingIncome.map((o, i) => o - interest[i]);

/* Balance sheet at each month end: index 0 is 31 Jul (opening), 1–4 are Aug–Nov.
   Operating cash rolls forward from the cash flow, so the cash flow ties to the bank and the sheet balances. */
const bsx = {
  c1205: [28_100, 29_800, 31_200, 33_900, 38_410],
  c1206: [39_500, 41_200, 44_600, 47_300, 52_180],
  c1207: [11_300, 11_900, 12_400, 13_100, 14_230],
  c1208: [7_100, 7_600, 8_100, 8_800, 9_870],
  ar: [55_900, 57_300, 58_900, 60_200, 61_400],
  inventory: [668_000, 702_400, 741_800, 794_400, 842_600],
  prepaid: [26_700, 26_100, 25_500, 24_900, 24_300],
  equipment: [84_000, 86_200, 88_900, 92_900, 96_500],
  ap: [250_100, 261_300, 274_900, 287_400, 318_900],
  card: [37_300, 38_200, 39_600, 41_100, 42_700],
  salesTax: [28_900, 29_800, 31_400, 32_300, 36_480],
  payroll: [28_000, 28_000, 28_000, 28_000, 28_000],
  loan: [450_000, 440_000, 430_000, 410_000, 400_000],
};
const da = [2_900, 3_000, 3_100, 3_200];
const STOCK = 500_000, NI_TO_JULY = 175_000, CASH_JULY = 1_180_000;
const clearingAt = (j: number) => bsx.c1205[j] + bsx.c1206[j] + bsx.c1207[j] + bsx.c1208[j];

function cashFlowFor(m: number) {
  const j = m + 1;
  const d = (k: keyof typeof bsx) => bsx[k][j] - bsx[k][j - 1];
  const items = {
    ni: netIncome[m], da: da[m],
    clearing: -(clearingAt(j) - clearingAt(j - 1)), ar: -d("ar"), inventory: -d("inventory"), prepaid: -d("prepaid"),
    ap: d("ap"), card: d("card"), tax: d("salesTax"), payroll: d("payroll"),
  };
  const cfo = sum(Object.values(items));
  const capex = -(d("equipment") + da[m]);
  const loan = d("loan");
  return { items, cfo, capex, loan, net: cfo + capex + loan };
}
const opCash: number[] = [CASH_JULY];
for (let m = 0; m < MONTHS.length; m++) opCash.push(opCash[m] + cashFlowFor(m).net);

/* ---------- Formatting ---------- */

export function fmtVal(v: number | null, f: Fmt): string {
  if (v == null) return "—";
  if (f === "pct") return `${(v * 100).toFixed(1)}%`;
  if (f === "delta") return `${v > 0 ? "+" : v < 0 ? "−" : ""}${(Math.abs(v) * 100).toFixed(1)}%`;
  if (f === "int") return v.toLocaleString("en-US");
  // Dollars and cents, with a minus sign for negatives: $1,059,789.21 and −$31,840.00.
  if (f === "money") return `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return String(v);
}
export function moneyShort(v: number) {
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  if (a >= 1_000_000) return `${s}$${(a / 1_000_000).toFixed(2)}M`;
  if (a >= 1_000) return `${s}$${(a / 1_000).toFixed(1)}k`;
  return `${s}$${a.toFixed(0)}`;
}
export function pctTxt(v: number, signed = true) {
  const t = `${(Math.abs(v) * 100).toFixed(1)}%`;
  return signed ? `${v >= 0 ? "+" : "−"}${t}` : t;
}

/** This month, the month before, and the change in size (a cost that grows reads as growth). */
const mom = (xs: number[], m: number): (number | null)[] => [xs[m], m > 0 ? xs[m - 1] : null, m > 0 ? pctChange(Math.abs(xs[m - 1]), Math.abs(xs[m])) : null];
const momCols = (m: number) => [MONTHS[m], m > 0 ? MONTHS[m - 1] : "Jul 2026", "Change"];
const MOM_FMT: Fmt[] = ["money", "money", "delta"];
const ch = (xs: number[], m: number) => (m > 0 ? pctChange(Math.abs(xs[m - 1]), Math.abs(xs[m])) : undefined);
const vsPrev = (m: number) => (m > 0 ? `vs ${SHORT[m - 1]}` : undefined);
const window3 = (m: number) => [m - 2, m - 1, m].filter((i) => i >= 0);

/* ---------- Templates ---------- */

export const CHANNELS = ["Shopify Payments", "Amazon", "Walmart", "Stripe"];
const CH = [
  { name: "Shopify Payments", k: "shopifyPay" as const },
  { name: "Amazon", k: "amazon" as const },
  { name: "Walmart", k: "walmart" as const },
  { name: "Stripe", k: "stripe" as const },
];
type ChKey = (typeof CH)[number]["k"];

const base = { kind: "template" as const, owner: "Ronin", updated: "Today, 08:02", ops: [] as Op[] };

const pnl: Report = {
  ...base, id: "pnl", title: "Profit & loss", group: "Financial statements",
  description: "Revenue, costs and profit for the month, against the month before.",
  basis: "Accrual · USD", tie: "Ties to the NetSuite trial balance", sources: ["NetSuite general ledger", "Shopify, Amazon, Walmart and Stripe settlements"],
  periodLabel: (m) => LONG[m],
  build: (m) => [
    { type: "summary", points: [
      m > 0 ? `Net revenue ${netRevenue[m] >= netRevenue[m - 1] ? "grew" : "fell"} ${pctTxt(ch(netRevenue, m)!, false)} to ${moneyShort(netRevenue[m])}; Shopify Payments ${pctTxt(ch(rev.shopifyPay, m)!)}, Amazon ${pctTxt(ch(rev.amazon, m)!)}.` : `Net revenue was ${moneyShort(netRevenue[m])}.`,
      `Gross margin ${pctTxt(grossProfit[m] / netRevenue[m], false)}; marketing ${moneyShort(opex.marketing[m])}${m > 0 ? ` (${pctTxt(ch(opex.marketing, m)!)})` : ""}.`,
      `Net income ${moneyShort(netIncome[m])}${m > 0 ? `, ${pctTxt(ch(netIncome, m)!)} on ${SHORT[m - 1]}` : ""}.`,
    ] },
    { type: "kpis", items: [
      { label: "Net revenue", value: netRevenue[m], fmt: "money", delta: ch(netRevenue, m), deltaLabel: vsPrev(m), goodWhenUp: true },
      { label: "Gross margin", value: grossProfit[m] / netRevenue[m], fmt: "pct" },
      { label: "Operating expenses", value: opexTotal[m], fmt: "money", delta: ch(opexTotal, m), deltaLabel: vsPrev(m), goodWhenUp: false },
      { label: "Net income", value: netIncome[m], fmt: "money", delta: ch(netIncome, m), deltaLabel: vsPrev(m), goodWhenUp: true },
    ] },
    { type: "chart", title: "Revenue by channel", unit: "money", categories: window3(m).map((i) => SHORT[i]), series: CH.map((c) => ({ name: c.name, values: window3(m).map((i) => rev[c.k][i]) })) },
    { type: "table", title: "Profit & loss", rowHeader: "Account", columns: momCols(m), fmt: MOM_FMT, rows: [
      { label: "Revenue", values: mom(grossSales, m), totalLabel: "Gross sales", children: [
        { label: "Online store", values: mom(storeRev, m), children: [
          { label: "Shopify Payments", values: mom(rev.shopifyPay, m), hint: "4010 · 1205" },
          { label: "Stripe", values: mom(rev.stripe, m), hint: "4010 · 1208" },
        ] },
        { label: "Amazon", values: mom(rev.amazon, m), hint: "4020 · 1206" },
        { label: "Walmart", values: mom(rev.walmart, m), hint: "4020 · 1207" },
        { label: "Wholesale", values: mom(rev.wholesale, m), hint: "4030" },
      ] },
      { label: "Returns & refunds", values: mom(neg(refundTotal), m), hint: "4090" },
      { label: "Net revenue", values: mom(netRevenue, m), kind: "subtotal" },
      { label: "Cost of sales", values: mom(neg(cogs), m), children: [
        { label: "Cost of goods sold", values: mom(neg(cogs), m), hint: "5000" },
      ] },
      { label: "Gross profit", values: mom(grossProfit, m), kind: "subtotal" },
      { label: "Operating expenses", values: mom(neg(opexTotal), m), children: [
        { label: "Sales & marketing", values: mom(neg(opex.marketing), m), children: [
          { label: "Marketing", values: mom(neg(opex.marketing), m), hint: "6100" },
        ] },
        { label: "Fulfillment", values: mom(neg(opex.fulfillment), m), children: [
          { label: "Fulfillment & shipping", values: mom(neg(opex.fulfillment), m), hint: "6200" },
        ] },
        { label: "Transaction costs", values: mom(neg(by([opex.processing, opex.amazonFees])), m), children: [
          { label: "Payment processing fees", values: mom(neg(opex.processing), m), hint: "6110" },
          { label: "Amazon fees", values: mom(neg(opex.amazonFees), m), hint: "6120" },
        ] },
        { label: "General & administrative", values: mom(neg(by([opex.payroll, opex.software, opex.rent])), m), children: [
          { label: "Payroll", values: mom(neg(opex.payroll), m), hint: "6300" },
          { label: "Software", values: mom(neg(opex.software), m), hint: "6400" },
          { label: "Rent & utilities", values: mom(neg(opex.rent), m), hint: "6500" },
        ] },
      ] },
      { label: "Operating income", values: mom(operatingIncome, m), kind: "subtotal" },
      { label: "Other expense", values: mom(neg(interest), m), children: [
        { label: "Interest expense", values: mom(neg(interest), m), hint: "7100" },
      ] },
      { label: "Net income", values: mom(netIncome, m), kind: "total" },
    ] },
  ],
};

function bsAt(j: number) {
  const cash = { operating: opCash[j], c1205: bsx.c1205[j], c1206: bsx.c1206[j], c1207: bsx.c1207[j], c1208: bsx.c1208[j] };
  const cashT = sum(Object.values(cash));
  const current = cashT + bsx.ar[j] + bsx.inventory[j] + bsx.prepaid[j];
  const assets = current + bsx.equipment[j];
  const curLiab = bsx.ap[j] + bsx.card[j] + bsx.salesTax[j] + bsx.payroll[j];
  const liab = curLiab + bsx.loan[j];
  const nytd = NI_TO_JULY + sum(netIncome.slice(0, j));
  const retained = assets - liab - STOCK - nytd;
  return { cash, cashT, current, assets, curLiab, liab, nytd, retained, equity: STOCK + retained + nytd };
}
const balanceSheet: Report = {
  ...base, id: "balance-sheet", title: "Balance sheet", group: "Financial statements",
  description: "What the business owns and owes at month end, against the month before.",
  basis: "Accrual · USD", tie: "Assets equal liabilities plus equity", sources: ["NetSuite general ledger", "Bank feeds for 5 accounts"],
  periodLabel: (m) => `At ${END[m]}`,
  build: (m) => {
    const a = bsAt(m + 1), b = bsAt(m);
    const two = (x: number, y: number) => [x, y];
    const k = (key: keyof typeof bsx) => two(bsx[key][m + 1], bsx[key][m]);
    // The statement has three parts; each also gets its own tab with its own total.
    const assetsRow: Row =
{ label: "Assets", values: two(a.assets, b.assets), children: [
          { label: "Current assets", values: two(a.current, b.current), children: [
            { label: "Cash & clearing", values: two(a.cashT, b.cashT), children: [
              { label: "Operating account", values: two(a.cash.operating, b.cash.operating), hint: "1010" },
              { label: "Shopify Payments clearing", values: k("c1205"), hint: "1205" },
              { label: "Amazon clearing", values: k("c1206"), hint: "1206" },
              { label: "Walmart clearing", values: k("c1207"), hint: "1207" },
              { label: "Stripe clearing", values: k("c1208"), hint: "1208" },
            ] },
            { label: "Accounts receivable", values: k("ar"), hint: "1100" },
            { label: "Inventory", values: k("inventory"), hint: "1300" },
            { label: "Prepaid expenses", values: k("prepaid"), hint: "1400" },
          ] },
          { label: "Non-current assets", values: k("equipment"), children: [
            { label: "Equipment, net", values: k("equipment"), hint: "1500" },
          ] },
        ] };
    const liabRow: Row =
{ label: "Liabilities", values: two(a.liab, b.liab), children: [
          { label: "Current liabilities", values: two(a.curLiab, b.curLiab), children: [
            { label: "Accounts payable", values: k("ap"), hint: "2000" },
            { label: "Credit card", values: k("card"), hint: "2100" },
            { label: "Sales tax payable", values: k("salesTax"), hint: "2200" },
            { label: "Accrued payroll", values: k("payroll"), hint: "2300" },
          ] },
          { label: "Non-current liabilities", values: k("loan"), children: [
            { label: "Term loan", values: k("loan"), hint: "2700" },
          ] },
        ] };
    const equityRow: Row =
{ label: "Equity", values: two(a.equity, b.equity), children: [
          { label: "Common stock", values: two(STOCK, STOCK), hint: "3000" },
          { label: "Retained earnings", values: two(a.retained, b.retained), hint: "3100" },
          { label: "Net income, year to date", values: two(a.nytd, b.nytd) },
        ] };
    const cols = [END[m], m > 0 ? END[m - 1] : "31 Jul 2026"];
    const part = (title: string, row: Row): TableBlock => ({ type: "table", title, rowHeader: "Account", columns: cols, fmt: ["money", "money"], rows: [...row.children!, { label: `Total ${title.toLowerCase()}`, values: row.values, kind: "total" }] });
    return [
      { type: "summary", points: [
        `Cash and clearing ${moneyShort(a.cashT)}; ${moneyShort(a.cashT - a.cash.operating)} is still in processor clearing accounts.`,
        `Inventory ${moneyShort(bsx.inventory[m + 1])}, ${pctTxt(bsx.inventory[m + 1] / a.assets, false)} of assets.`,
        `Current ratio ${(a.current / a.curLiab).toFixed(1)}×.`,
      ] },
      { type: "kpis", items: [
        { label: "Total assets", value: a.assets, fmt: "money" }, { label: "Cash & clearing", value: a.cashT, fmt: "money" },
        { label: "Total liabilities", value: a.liab, fmt: "money" }, { label: "Equity", value: a.equity, fmt: "money" },
      ] },
      { type: "table", title: "Balance sheet", rowHeader: "Account", columns: cols, fmt: ["money", "money"], rows: [
        assetsRow, liabRow, equityRow,
        { label: "Total liabilities & equity", values: two(a.liab + a.equity, b.liab + b.equity), kind: "total" },
      ] },
      part("Assets", assetsRow),
      part("Liabilities", liabRow),
      part("Equity", equityRow),
    ];
  },
};

const cashFlow: Report = {
  ...base, id: "cash-flow", title: "Cash flow", group: "Financial statements",
  description: "Where cash came from and went in the month.",
  basis: "Indirect method · USD", tie: "Ending cash ties to the operating bank account", sources: ["NetSuite general ledger", "Operating bank feed"],
  periodLabel: (m) => LONG[m],
  build: (m) => {
    const c = cashFlowFor(m), it = c.items;
    const one = (v: number) => [v];
    return [
      { type: "summary", points: [
        `Operations ${c.cfo >= 0 ? "brought in" : "used"} ${moneyShort(Math.abs(c.cfo))}; inventory ${it.inventory < 0 ? "used" : "freed"} ${moneyShort(Math.abs(it.inventory))}.`,
        `Cash ${c.net >= 0 ? "rose" : "fell"} ${moneyShort(Math.abs(c.net))} to ${moneyShort(opCash[m + 1])}.`,
      ] },
      { type: "kpis", items: [
        { label: "From operations", value: c.cfo, fmt: "money" }, { label: "Investing", value: c.capex, fmt: "money" },
        { label: "Financing", value: c.loan, fmt: "money" }, { label: "Ending cash", value: opCash[m + 1], fmt: "money" },
      ] },
      { type: "table", title: "Cash flow", rowHeader: "Activity", columns: [MONTHS[m]], fmt: ["money"], rows: [
        { label: `Cash at beginning of ${SHORT[m]}`, values: one(opCash[m]), kind: "subtotal" },
        { label: "Operating activities", values: one(c.cfo), totalLabel: "Net cash from operating activities", children: [
          { label: "Net income", values: one(it.ni) },
          { label: "Adjustments", values: one(it.da), children: [
            { label: "Depreciation", values: one(it.da), hint: "6600" },
          ] },
          { label: "Changes in working capital", values: one(it.clearing + it.ar + it.inventory + it.prepaid + it.ap + it.card + it.tax + it.payroll), children: [
            { label: "Processor clearing accounts", values: one(it.clearing), hint: "1205–1208" },
            { label: "Accounts receivable", values: one(it.ar), hint: "1100" },
            { label: "Inventory", values: one(it.inventory), hint: "1300" },
            { label: "Prepaid expenses", values: one(it.prepaid), hint: "1400" },
            { label: "Accounts payable", values: one(it.ap), hint: "2000" },
            { label: "Credit card", values: one(it.card), hint: "2100" },
            { label: "Sales tax payable", values: one(it.tax), hint: "2200" },
            { label: "Accrued payroll", values: one(it.payroll), hint: "2300" },
          ] },
        ] },
        { label: "Investing activities", values: one(c.capex), totalLabel: "Net cash used in investing", children: [
          { label: "Purchase of warehouse equipment", values: one(c.capex), hint: "1500" },
        ] },
        { label: "Financing activities", values: one(c.loan), totalLabel: "Net cash used in financing", children: [
          { label: "Term loan repayment", values: one(c.loan), hint: "2700" },
        ] },
        { label: "Net change in cash", values: one(c.net), kind: "subtotal" },
        { label: `Cash at end of ${SHORT[m]}`, values: one(opCash[m + 1]), kind: "total" },
      ] },
    ];
  },
};

const salesByChannel: Report = {
  ...base, id: "sales-channel", title: "Sales by channel", group: "Sales",
  description: "Orders, refunds, fees and what each channel actually paid out.",
  basis: "Settlement basis · USD", tie: "Ties to the daily sales journals", sources: ["Shopify, Amazon, Walmart and Stripe settlements", "Daily sales journals"],
  periodLabel: (m) => LONG[m],
  build: (m) => {
    const rows: Row[] = CH.map((c) => {
      const g = rev[c.k][m], r = refunds[c.k][m], f = fees[c.k][m];
      return { label: c.name, values: [orders[c.k][m], g, -r, -f, g - r - f, (g - r - f) / g] };
    });
    const tot = totalOf(rows, ["int", "money", "money", "money", "money", "pct"]);
    const kept = (r: Row) => (r.values[4] as number) / (r.values[1] as number);
    return [
      { type: "summary", points: [
        `${(tot[0] as number).toLocaleString("en-US")} orders and ${moneyShort(tot[1] as number)} gross across 4 channels.`,
        `Amazon keeps the least: ${pctTxt(kept(rows[1]), false)} of gross after refunds and fees, against ${pctTxt(kept(rows[0]), false)} for Shopify Payments.`,
      ] },
      { type: "kpis", items: [
        { label: "Orders", value: tot[0] as number, fmt: "int", delta: m > 0 ? pctChange(sum(CH.map((c) => orders[c.k][m - 1])), tot[0] as number) : undefined, deltaLabel: vsPrev(m), goodWhenUp: true },
        { label: "Gross sales", value: tot[1] as number, fmt: "money", delta: m > 0 ? pctChange(sum(CH.map((c) => rev[c.k][m - 1])), tot[1] as number) : undefined, deltaLabel: vsPrev(m), goodWhenUp: true },
        { label: "Refunds & fees", value: -((tot[2] as number) + (tot[3] as number)), fmt: "money" },
        { label: "Kept after fees", value: tot[5] as number, fmt: "pct" },
      ] },
      { type: "chart", title: "Gross sales by month", unit: "money", categories: window3(m).map((i) => SHORT[i]), series: CH.map((c) => ({ name: c.name, values: window3(m).map((i) => rev[c.k][i]) })) },
      { type: "table", title: "Channels", rowHeader: "Channel", columns: ["Orders", "Gross sales", "Refunds", "Fees", "Net", "Kept"], fmt: ["int", "money", "money", "money", "money", "pct"], rows: [...rows, { label: "Total", values: tot, kind: "total" }] },
    ];
  },
};

const AGING: [string, number[]][] = [
  ["Shopify Payments", [24_180, 11_640, 2_590, 0, 0]],
  ["Amazon", [31_400, 0, 14_880, 5_900, 0]],
  ["Walmart", [8_210, 4_100, 1_920, 0, 0]],
  ["Stripe", [6_980, 2_890, 0, 0, 0]],
];
const AGING_SCALE = [0.74, 0.79, 0.86, 1];
const payoutAging: Report = {
  ...base, id: "payout-aging", title: "Payout aging", group: "Sales",
  description: "Money processors owed you at month end, by how long it had been waiting.",
  basis: "Clearing accounts 1205–1208", tie: "Ties to clearing account balances", sources: ["Processor settlement reports", "Clearing accounts 1205–1208"],
  periodLabel: (m) => `At ${END[m]}`,
  build: (m) => {
    const cols = ["Not due", "1–3 days", "4–7 days", "8–14 days", "15+ days", "Total"];
    const data = AGING.map(([n, v]) => [n, v.map((x) => Math.round((x * AGING_SCALE[m]) / 10) * 10)] as [string, number[]]);
    const rows: Row[] = data.map(([n, v]) => ({ label: n, values: [...v, sum(v)] }));
    const tot = totalOf(rows, cols.map(() => "money" as Fmt)) as number[];
    const late = tot[2] + tot[3] + tot[4];
    return [
      { type: "summary", points: [`${moneyShort(tot[5])} was waiting to pay out at ${END[m]}; ${moneyShort(late)} of it more than 3 days old.`, "Amazon's oldest amount is a reserve held on a settlement, released after 14 days."] },
      { type: "kpis", items: [{ label: "Waiting to pay out", value: tot[5], fmt: "money" }, { label: "Older than 3 days", value: late, fmt: "money" }, { label: "Older than 7 days", value: tot[3] + tot[4], fmt: "money" }] },
      { type: "chart", title: "Waiting by age", unit: "money", categories: cols.slice(0, 5), series: data.map(([n, v]) => ({ name: n, values: v })) },
      { type: "table", title: "By processor", rowHeader: "Processor", columns: cols, fmt: cols.map(() => "money" as Fmt), rows: [...rows, { label: "Total", values: tot, kind: "total" }] },
    ];
  },
};

const feesRefunds: Report = {
  ...base, id: "fees-refunds", title: "Fees & refunds", group: "Sales",
  description: "What each channel cost in fees and lost to refunds in the month.",
  basis: "Settlement basis · USD", tie: "Ties to fee accounts 6110 and 6120", sources: ["Processor settlement reports", "NetSuite accounts 6110, 6120, 4090"],
  periodLabel: (m) => LONG[m],
  build: (m) => {
    const fmt: Fmt[] = ["money", "money", "pct", "money", "pct"];
    const rows: Row[] = CH.map((c) => ({ label: c.name, values: [rev[c.k][m], -fees[c.k][m], fees[c.k][m] / rev[c.k][m], -refunds[c.k][m], refunds[c.k][m] / rev[c.k][m]] }));
    const g = sum(CH.map((c) => rev[c.k][m])), f = sum(CH.map((c) => fees[c.k][m])), r = sum(CH.map((c) => refunds[c.k][m]));
    return [
      { type: "summary", points: [`Fees took ${pctTxt(f / g, false)} of gross sales; Amazon alone ${pctTxt(fees.amazon[m] / rev.amazon[m], false)}.`, `Refunds ran at ${pctTxt(r / g, false)}, highest on Amazon (${pctTxt(refunds.amazon[m] / rev.amazon[m], false)}).`] },
      { type: "kpis", items: [{ label: "Fees", value: f, fmt: "money" }, { label: "Fee rate", value: f / g, fmt: "pct" }, { label: "Refunds", value: r, fmt: "money" }, { label: "Refund rate", value: r / g, fmt: "pct" }] },
      { type: "chart", title: "Fees by month", unit: "money", categories: window3(m).map((i) => SHORT[i]), series: CH.map((c) => ({ name: c.name, values: window3(m).map((i) => fees[c.k][i]) })) },
      { type: "table", title: "By channel", rowHeader: "Channel", columns: ["Gross sales", "Fees", "Fee rate", "Refunds", "Refund rate"], fmt, rows: [...rows, { label: "Total", values: totalOf(rows, fmt), kind: "total" }] },
    ];
  },
};

const CLOSED = ["Sep 3", "Oct 3", "Nov 4", "Dec 3"];
const monthPack: Report = {
  ...base, id: "month-pack", title: "Month-end pack", group: "Packs", owner: "Romeet Chatterjee", updated: "Dec 3, 17:40",
  description: "The month's close in one place: results, balances and cash.",
  basis: "Accrual · USD", tie: "Every statement ties to the trial balance", sources: ["NetSuite general ledger", "Bank feeds", "Close checklist"],
  periodLabel: (m) => LONG[m],
  build: (m) => {
    const a = bsAt(m + 1), c = cashFlowFor(m);
    return [
      { type: "summary", points: [`${LONG[m].split(" ")[0]} closed on ${CLOSED[m]}. All 5 bank accounts are reconciled and every daily sales journal is posted.`, `Net revenue ${moneyShort(netRevenue[m])}, net income ${moneyShort(netIncome[m])}, ending cash ${moneyShort(opCash[m + 1])}.`] },
      { type: "kpis", items: [
        { label: "Net revenue", value: netRevenue[m], fmt: "money", delta: ch(netRevenue, m), deltaLabel: vsPrev(m), goodWhenUp: true },
        { label: "Net income", value: netIncome[m], fmt: "money", delta: ch(netIncome, m), deltaLabel: vsPrev(m), goodWhenUp: true },
        { label: "Ending cash", value: opCash[m + 1], fmt: "money" }, { label: "Accounts reconciled", value: 5, fmt: "int" },
      ] },
      { type: "table", title: "Results", rowHeader: "Account", columns: momCols(m), fmt: MOM_FMT, rows: [
        { label: "Net revenue", values: mom(netRevenue, m) }, { label: "Gross profit", values: mom(grossProfit, m) },
        { label: "Operating expenses", values: mom(neg(opexTotal), m) }, { label: "Net income", values: mom(netIncome, m), kind: "total" },
      ] },
      { type: "table", title: "Balances", rowHeader: "Account", columns: [END[m]], fmt: ["money"], rows: [
        { label: "Cash & clearing", values: [a.cashT] }, { label: "Inventory", values: [bsx.inventory[m + 1]] },
        { label: "Accounts payable", values: [-bsx.ap[m + 1]] }, { label: "Term loan", values: [-bsx.loan[m + 1]] },
        { label: "Equity", values: [a.equity], kind: "total" },
      ] },
      { type: "table", title: "Cash", rowHeader: "Activity", columns: [MONTHS[m]], fmt: ["money"], rows: [
        { label: `Cash at 1 ${SHORT[m]}`, values: [opCash[m]] }, { label: "Operating activities", values: [c.cfo] },
        { label: "Investing activities", values: [c.capex] }, { label: "Financing activities", values: [c.loan] },
        { label: `Cash at ${END[m].replace(" 2026", "")}`, values: [opCash[m + 1]], kind: "total" },
      ] },
    ];
  },
};

/** A total row for a channel table: sums for money and counts, recomputed ratios where the table has the parts. */
export function totalOf(rows: Row[], fmt: Fmt[]): (number | null)[] {
  const t = fmt.map((f, i) => (f === "money" || f === "int" ? sum(rows.map((r) => (r.values[i] as number) ?? 0)) : null));
  fmt.forEach((f, i) => {
    if (f !== "pct" || i === 0) return;
    const num = t[i - 1], den = t.find((v, j) => fmt[j] === "money" && j < i - 1) ?? null;
    if (num != null && den) t[i] = Math.abs(num) / Math.abs(den);
  });
  return t;
}

/* ---------- Ronin's custom reports ----------
   The prototype has no live agent: Ronin picks the closest of a few report shapes from the request's words.
   A custom report covers the selected month and the two before it. */

export function buildCustom(prompt: string, id: string): Report {
  const p = prompt.toLowerCase();
  const only = CH.find((c) => p.includes(c.name.toLowerCase().split(" ")[0]));
  const chans = only ? [only] : CH;
  const meta = {
    id, group: "Custom" as const, kind: "custom" as const, owner: "Romeet Chatterjee", updated: "Just now", prompt, ops: [] as Op[], basis: "Settlement basis · USD",
    periodLabel: (m: number) => (m > 0 ? `${SHORT[window3(m)[0]]} – ${MONTHS[m]}` : LONG[m]),
  };
  const cols = (m: number) => window3(m).map((i) => MONTHS[i]);
  const across = (m: number, pick: (k: ChKey, i: number) => number): Row[] => chans.map((c) => ({ label: c.name, values: window3(m).map((i) => pick(c.k, i)) }));
  const chart = (m: number, title: string, pick: (k: ChKey, i: number) => number): ChartBlock => ({ type: "chart", title, unit: "money", categories: window3(m).map((i) => SHORT[i]), series: chans.map((c) => ({ name: c.name, values: window3(m).map((i) => pick(c.k, i)) })) });
  const table = (m: number, title: string, f: Fmt, rows: Row[]): TableBlock => ({ type: "table", title, rowHeader: "Channel", columns: cols(m), fmt: cols(m).map(() => f), rows });
  const who = only ? only.name : "4 channels";

  if (/fee/.test(p) && !/margin|profit|keep/.test(p)) {
    const rate = (k: ChKey, i: number) => fees[k][i] / rev[k][i];
    return { ...meta, title: titleFrom(prompt, "Fees as a share of sales"), description: prompt, tie: "Fee totals tie to accounts 6110 and 6120", sources: ["NetSuite accounts 6110, 6120", "Processor settlement reports"],
      steps: ["Reading the request: fees as a share of sales, by month", `Finding fees in accounts 6110 and 6120 and gross sales for ${who}`, "Dividing fees by gross sales for each month", "Checking fee totals against the ledger: they tie"],
      build: (m) => {
        const now = only ? rate(only.k, m) : 0, before = only && m > 0 ? rate(only.k, m - 1) : null;
        const trend = before == null ? "" : `, ${Math.abs(now - before) < 0.0005 ? "about the same as" : now > before ? "up from" : "down from"} ${pctTxt(before, false)} the month before`;
        return [
          { type: "summary", points: [only ? `${only.name} fees were ${pctTxt(now, false)} of gross sales in ${LONG[m]}${trend}.` : `Amazon's fee rate (${pctTxt(rate("amazon", m), false)}) is about five times the store processors' (${pctTxt((fees.shopifyPay[m] + fees.walmart[m] + fees.stripe[m]) / storeRev[m], false)}).`] },
          chart(m, "Fees by month", (k, i) => fees[k][i]),
          table(m, "Fee rate", "pct", across(m, rate)),
          table(m, "Fees", "money", across(m, (k, i) => -fees[k][i])),
        ];
      } };
  }
  if (/refund|return/.test(p)) {
    return { ...meta, title: titleFrom(prompt, "Refund rate by channel"), description: prompt, tie: "Refund totals tie to account 4090", sources: ["NetSuite account 4090", "Processor settlement reports"],
      steps: ["Reading the request: refunds and refund rate by month", `Finding refunds in account 4090 for ${who}`, "Dividing refunds by gross sales for each month", "Checking refund totals against the ledger: they tie"],
      build: (m) => [
        { type: "summary", points: [`Refunds were ${pctTxt(sum(chans.map((c) => refunds[c.k][m])) / sum(chans.map((c) => rev[c.k][m])), false)} of gross sales in ${LONG[m]}.`] },
        chart(m, "Refunds by month", (k, i) => refunds[k][i]),
        table(m, "Refund rate", "pct", across(m, (k, i) => refunds[k][i] / rev[k][i])),
        table(m, "Refunds", "money", across(m, (k, i) => -refunds[k][i])),
      ] };
  }
  if (/margin|profit|keep|net/.test(p)) {
    const net = (k: ChKey, i: number) => rev[k][i] - refunds[k][i] - fees[k][i];
    return { ...meta, title: titleFrom(prompt, "What each channel keeps"), description: prompt, tie: "Ties to the daily sales journals", sources: ["Daily sales journals", "NetSuite accounts 4090, 6110, 6120"],
      steps: ["Reading the request: what each channel keeps after refunds and fees", "Finding gross sales, refunds (4090) and fees (6110, 6120)", "Working out net and the share kept for each month", "Checking totals against the daily sales journals: they tie"],
      build: (m) => [
        { type: "summary", points: [`In ${LONG[m]} the online store kept about ${pctTxt(net("shopifyPay", m) / rev.shopifyPay[m], false)} of each sale after refunds and fees; Amazon kept ${pctTxt(net("amazon", m) / rev.amazon[m], false)}.`] },
        chart(m, "Net after refunds and fees", net),
        table(m, "Share kept", "pct", across(m, (k, i) => net(k, i) / rev[k][i])),
        table(m, "Net", "money", across(m, net)),
      ] };
  }
  return { ...meta, title: titleFrom(prompt, "Sales by channel by month"), description: prompt, tie: "Ties to revenue accounts 4010 and 4020", sources: ["Daily sales journals", "NetSuite accounts 4010, 4020"],
    steps: ["Reading the request: sales by channel by month", `Finding gross sales for ${who} in the daily sales journals`, "Grouping by month", "Checking totals against accounts 4010–4020: they tie"],
    build: (m) => {
      const rows = across(m, (k, i) => rev[k][i]);
      if (chans.length > 1) rows.push({ label: "Total", values: window3(m).map((i) => sum(chans.map((c) => rev[c.k][i]))), kind: "total" });
      return [
        { type: "summary", points: [`Gross sales ${only ? `on ${only.name} ` : ""}were ${moneyShort(sum(chans.map((c) => rev[c.k][m])))} in ${LONG[m]}.`] },
        chart(m, "Gross sales by month", (k, i) => rev[k][i]),
        table(m, "Gross sales", "money", rows),
      ];
    } };
}

function titleFrom(prompt: string, fallback: string) {
  const t = prompt.trim().replace(/[.?!]+$/, "");
  if (t.length < 8 || t.length > 60) return fallback;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* ---------- Edits Ronin makes (kept as ops, applied in every month) ---------- */

function applyOps(blocks: Block[], ops: Op[]): Block[] {
  return ops.reduce((bs, op) => {
    if (op.kind === "only") {
      return bs.map((b): Block => {
        if (b.type === "chart") return { ...b, series: b.series.filter((x) => x.name === op.ch) };
        if (b.type === "table" && b.rows.some((x) => x.label === op.ch)) return { ...b, rows: b.rows.filter((x) => x.label === op.ch) };
        if (b.type === "summary") return { ...b, points: [`Showing ${op.ch} only. Undo to see every channel again.`] };
        return b;
      });
    }
    if (op.kind === "pct") {
      return bs.map((b): Block => {
        if (b.type !== "table" || !b.fmt.includes("money") || b.rows.length < 2 || b.columns.some((c) => c.startsWith("% of"))) return b;
        const ci = b.fmt.indexOf("money");
        const baseRow = b.rows[0];
        const baseVal = Math.abs((baseRow.values[ci] as number) || 1);
        const add = (row: Row): Row => ({ ...row, values: [...row.values, row.values[ci] == null ? null : (row.values[ci] as number) / baseVal], children: row.children?.map(add) });
        return { ...b, columns: [...b.columns, `% of ${baseRow.label.toLowerCase()}`], fmt: [...b.fmt, "pct"], rows: b.rows.map(add) };
      });
    }
    return bs;
  }, blocks);
}
export const titleOf = (r: Report) => [...r.ops].reverse().find((o): o is Extract<Op, { kind: "rename" }> => o.kind === "rename")?.title ?? r.title;
export const blocksOf = (r: Report, m: number) => applyOps(r.build(m), r.ops);
export const tablesOf = (r: Report, m: number) => blocksOf(r, m).filter((b): b is TableBlock => b.type === "table");

/** Turn what the user said into an edit, or an honest reply when the prototype can't do it. */
export function refine(r: Report, m: number, said: string): { op: Op; did: string } | { reply: string } {
  const s = said.toLowerCase();
  const tables = tablesOf(r, m);
  const rename = said.match(/(?:rename(?: it)?|call it|title it)\s+(?:to\s+)?["“]?(.+?)["”]?$/i);
  if (rename) return { op: { kind: "rename", title: rename[1] }, did: `Renamed the report to “${rename[1]}”.` };
  const c = CH.find((x) => s.includes(x.name.toLowerCase().split(" ")[0]));
  if (c && /(only|just|filter)/.test(s)) {
    if (!tables.some((t) => t.rows.some((x) => x.label === c.name))) return { reply: `This report isn't split by channel, so there's nothing to keep to ${c.name}.` };
    return { op: { kind: "only", ch: c.name }, did: `Kept only ${c.name} in this report, for every month. (To look at one channel without changing the report, use Filter › Channel.)` };
  }
  if (/(%|percent|share|ratio)/.test(s)) {
    const t = tables.find((x) => x.fmt.includes("money") && x.rows.length > 1);
    if (!t) return { reply: "There's no money table here to add a percentage to." };
    if (t.columns.some((x) => x.startsWith("% of"))) return { reply: "This report already has a percentage column." };
    return { op: { kind: "pct" }, did: `Added a column showing each line as a share of ${t.rows[0].label.toLowerCase()}, for every month.` };
  }
  return { reply: "I can't do that in this prototype yet. I can add a percentage column, keep one channel (“only Amazon”), rename the report, or make a deck from it." };
}

/* ---------- Decks ---------- */

export type Slide =
  | { kind: "title"; title: string; subtitle: string }
  | { kind: "block"; title: string; period: string; block: Block }
  | { kind: "overview"; title: string; period: string; kpis?: KpiBlock; summary?: SummaryBlock };
export type Deck = { id: string; title: string; template: string; reports: string[]; slides: Slide[]; updated: string; owner: string; kind: "premade" | "yours" };

export const DECK_STYLES = [
  { key: "board", name: "Board update", desc: "Summary, headline numbers, one chart and the main table. Up to 5 slides." },
  { key: "full", name: "Every section", desc: "One slide for each part of the report." },
  { key: "onepage", name: "One slide", desc: "Headline numbers and Ronin's summary on a single slide." },
] as const;
export type DeckStyle = (typeof DECK_STYLES)[number]["key"];

const blockTitle = (b: Block, fallback: string) => (b.type === "summary" ? "What happened" : b.type === "kpis" ? "Headline numbers" : b.title || fallback);

/** Slides a report would turn into for month m, before the user picks which to keep. */
export function slidesFor(r: Report, m: number, style: DeckStyle): Slide[] {
  const blocks = blocksOf(r, m), title = titleOf(r), period = r.periodLabel(m);
  const pick = (t: Block["type"]) => blocks.find((b) => b.type === t);
  const one = (b: Block | undefined): Slide[] => (b ? [{ kind: "block", title: blockTitle(b, title), period, block: b }] : []);
  if (style === "onepage") return [{ kind: "overview", title: `${title} · ${period}`, period, kpis: pick("kpis") as KpiBlock | undefined, summary: pick("summary") as SummaryBlock | undefined }];
  const cover: Slide = { kind: "title", title, subtitle: `${period} · Coastline Goods` };
  if (style === "full") return [cover, ...blocks.flatMap((b) => one(b))];
  return [cover, ...one(pick("summary")), ...one(pick("kpis")), ...one(pick("chart")), ...one(pick("table"))];
}

/* ---------- Store ---------- */

type State = { reports: Report[]; decks: Deck[] };
let state: State;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function premadeDecks(rs: Report[]): Deck[] {
  const m = LATEST;
  const get = (id: string) => rs.find((r) => r.id === id)!;
  const from = (id: string, picks: Block["type"][]) => picks.flatMap((t): Slide[] => {
    const r = get(id); const b = blocksOf(r, m).find((x) => x.type === t);
    return b ? [{ kind: "block", title: `${r.title} · ${blockTitle(b, r.title)}`, period: r.periodLabel(m), block: b }] : [];
  });
  return [
    { id: "board-nov", title: "Board update · November", template: "Monthly board update", reports: ["pnl", "cash-flow", "sales-channel"], owner: "Ronin", updated: "Dec 4", kind: "premade",
      slides: [{ kind: "title", title: "November 2026", subtitle: "Board update · Coastline Goods" }, ...from("pnl", ["summary", "kpis", "chart"]), ...from("sales-channel", ["chart"]), ...from("cash-flow", ["kpis", "table"]), ...from("pnl", ["table"])] },
    { id: "close-nov", title: "Close review · November", template: "Month-end close review", reports: ["month-pack", "balance-sheet", "payout-aging"], owner: "Ronin", updated: "Dec 3", kind: "premade",
      slides: [{ kind: "title", title: "November close", subtitle: "Close review · Coastline Goods" }, ...from("month-pack", ["summary", "kpis", "table"]), ...from("balance-sheet", ["kpis"]), ...from("payout-aging", ["summary", "chart"])] },
    { id: "sales-nov", title: "Sales review · November", template: "Sales performance review", reports: ["sales-channel", "fees-refunds"], owner: "Ronin", updated: "Dec 2", kind: "premade",
      slides: [{ kind: "title", title: "Sales in November", subtitle: "Sales review · Coastline Goods" }, ...from("sales-channel", ["summary", "kpis", "chart", "table"]), ...from("fees-refunds", ["summary", "chart", "table"])] },
    { id: "investor-q4", title: "Investor update · Q4 to date", template: "Investor update", reports: ["pnl", "balance-sheet", "cash-flow"], owner: "Ronin", updated: "Dec 1", kind: "premade",
      slides: [{ kind: "title", title: "Q4 to date", subtitle: "Investor update · Coastline Goods" }, ...from("pnl", ["summary", "kpis", "chart"]), ...from("balance-sheet", ["kpis"]), ...from("cash-flow", ["summary"])] },
  ];
}

/* ---------- Section tabs ----------
   Like the balance sheet's Assets / Liabilities / Equity, each report splits into views of one part, each with
   its own total. They're cut from the report's main table, so a tab always agrees with the full statement. */

const findRow = (t: TableBlock, label: string) => t.rows.find((r) => r.label === label);
/** One section of a statement as its own table: the section's lines, then its total pinned at the bottom. */
function sectionTab(t: TableBlock, title: string, label: string, totalLabel?: string): TableBlock[] {
  const row = findRow(t, label);
  if (!row?.children) return [];
  return [{ ...t, title, rows: [...row.children, { label: totalLabel ?? row.totalLabel ?? `Total ${label.charAt(0).toLowerCase()}${label.slice(1)}`, values: row.values, kind: "total" }] }];
}
/** Some of a table's columns. */
function pickColumns(t: TableBlock, title: string, idx: number[]): TableBlock {
  const pick = (r: Row): Row => ({ ...r, values: idx.map((i) => r.values[i]), children: r.children?.map(pick) });
  return { ...t, title, columns: idx.map((i) => t.columns[i]), fmt: idx.map((i) => t.fmt[i]), rows: t.rows.map(pick) };
}
/** Some of a table's rows, with the total worked out again from them. */
function pickRows(t: TableBlock, title: string, labels: string[]): TableBlock {
  const rows = t.rows.filter((r) => labels.includes(r.label));
  return { ...t, title, rows: rows.length > 1 ? [...rows, { label: "Total", values: totalOf(rows, t.fmt), kind: "total" }] : rows };
}

const TABS: Record<string, (main: TableBlock) => TableBlock[]> = {
  pnl: (t) => {
    const rev = findRow(t, "Revenue"), ret = findRow(t, "Returns & refunds"), net = findRow(t, "Net revenue");
    const revenue: TableBlock[] = rev?.children && ret && net
      ? [{ ...t, title: "Revenue", rows: [...rev.children, { label: "Gross sales", values: rev.values, kind: "subtotal" }, ret, { label: "Net revenue", values: net.values, kind: "total" }] }]
      : [];
    return [...revenue, ...sectionTab(t, "Cost of sales", "Cost of sales"), ...sectionTab(t, "Operating expenses", "Operating expenses"), ...sectionTab(t, "Other expense", "Other expense")];
  },
  "cash-flow": (t) => [
    ...sectionTab(t, "Operating", "Operating activities"),
    ...sectionTab(t, "Investing", "Investing activities"),
    ...sectionTab(t, "Financing", "Financing activities"),
  ],
  "sales-channel": (t) => [pickRows(t, "Online store", ["Shopify Payments", "Stripe"]), pickRows(t, "Amazon", ["Amazon"]), pickRows(t, "Walmart", ["Walmart"])],
  "payout-aging": (t) => {
    const due = pickColumns(t, "Due", [0, 1]), over = pickColumns(t, "Overdue", [2, 3, 4]);
    // The Total column of the full table covers every age, so each cut gets its own.
    const withTotal = (x: TableBlock): TableBlock => {
      const add = (r: Row): Row => ({ ...r, values: [...r.values, (r.values as number[]).reduce((s, v) => s + (v ?? 0), 0)] });
      return { ...x, columns: [...x.columns, "Total"], fmt: [...x.fmt, "money"], rows: x.rows.map(add) };
    };
    return [withTotal(due), withTotal(over)];
  },
  "fees-refunds": (t) => [pickColumns(t, "Fees", [0, 1, 2]), pickColumns(t, "Refunds", [0, 3, 4])],
};
/** A template's blocks with its section tabs after the main table. */
function withTabs(r: Report): Report {
  const tabs = TABS[r.id];
  if (!tabs) return r;
  const build = r.build;
  return { ...r, build: (m) => { const bs = build(m); const main = bs.find((b): b is TableBlock => b.type === "table"); return main ? [...bs, ...tabs(main)] : bs; } };
}

function init() {
  if (state) return;
  const reports = [pnl, balanceSheet, cashFlow, salesByChannel, payoutAging, feesRefunds, monthPack].map(withTabs);
  const sample = buildCustom("Amazon fees as a share of sales, by month", "c-1");
  sample.updated = "Dec 12";
  reports.push(sample);
  state = { reports, decks: premadeDecks(reports) };
}

export const TEMPLATE_IDS = ["pnl", "balance-sheet", "cash-flow", "sales-channel", "payout-aging", "fees-refunds", "month-pack"] as const;

export function getState() { init(); return state; }
export function getReport(id: string) { return getState().reports.find((r) => r.id === id); }
export function getDeck(id: string) { return getState().decks.find((d) => d.id === id); }
export function useStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getState, getState);
}
export function putReport(r: Report) {
  const s = getState();
  state = { ...s, reports: s.reports.some((x) => x.id === r.id) ? s.reports.map((x) => (x.id === r.id ? r : x)) : [...s.reports, r] };
  emit();
}
export function putDeck(d: Deck) {
  const s = getState();
  state = { ...s, decks: s.decks.some((x) => x.id === d.id) ? s.decks.map((x) => (x.id === d.id ? d : x)) : [d, ...s.decks] };
  emit();
}
let seq = 2;
export const newId = (p: string) => `${p}-${seq++}`;
