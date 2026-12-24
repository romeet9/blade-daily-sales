export type Tone = "muted" | "amber" | "green" | "ref" | "refLink";

export type Line = {
  processor: string;
  account: string;
  paidOut: { text: string; tone: Tone };
  orders: string | null;
  net: string | null;
  tie: { text: string; tone: "muted" | "amber" | "ok" };
};

export type JournalState = "not-built" | "draft" | "posted" | "reconciled";

export type Day = {
  id: string;
  weekday: string;
  date: string;
  state: JournalState;
  chip: string;
  lines: Line[];
  total: { orders: string | null; net: string | null; tie: Line["tie"] };
};

const ties = { text: "Ties out", tone: "ok" as const };
const walmartBalance = { text: "In Walmart balance", tone: "muted" as const };
const amazonNext = { text: "Next settlement · Dec 16", tone: "muted" as const };
const shopifyMatches = { text: "Matches after posting", tone: "muted" as const };
const sp778 = { text: "SP-778 not posted", tone: "amber" as const };
const wmt9921 = { text: "WMT-9921 not posted", tone: "amber" as const };

function day(
  id: string,
  weekday: string,
  date: string,
  state: JournalState,
  chip: string,
  rows: [Line["paidOut"], string, string][],
): Day {
  const meta = [
    { processor: "Shopify Payments", account: "1205" },
    { processor: "Walmart", account: "1207" },
    { processor: "Amazon", account: "1206" },
    { processor: "Stripe", account: "1208" },
  ];
  const sum = (k: 1 | 2) => rows.reduce((t, r) => t + Number(r[k].replace(/,/g, "")), 0);
  return {
    id,
    weekday,
    date,
    state,
    chip,
    lines: rows.map(([paidOut, orders, net], i) => ({ ...meta[i], paidOut, orders, net, tie: ties })),
    total: {
      orders: sum(1).toLocaleString("en-US"),
      net: sum(2).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      tie: ties,
    },
  };
}

export const days: Day[] = [
  {
    id: "dec-8",
    weekday: "Tue",
    date: "Dec 8",
    state: "not-built",
    chip: "Not built",
    lines: [
      { processor: "Shopify Payments", account: "1205", paidOut: { text: "Due Dec 10", tone: "muted" }, orders: "201", net: "11,020.40", tie: { text: "Report in", tone: "muted" } },
      { processor: "Walmart", account: "1207", paidOut: walmartBalance, orders: "70", net: "3,890.12", tie: { text: "Report in", tone: "muted" } },
      { processor: "Amazon", account: "1206", paidOut: { text: "Waiting on report", tone: "muted" }, orders: null, net: null, tie: { text: "Waiting on report", tone: "amber" } },
      { processor: "Stripe", account: "1208", paidOut: { text: "Due Dec 10", tone: "muted" }, orders: "61", net: "5,402.18", tie: { text: "Report in", tone: "muted" } },
    ],
    total: { orders: null, net: null, tie: { text: "Not built", tone: "amber" } },
  },
  day("dec-7", "Mon", "Dec 7", "draft", "Journal draft",
    [[shopifyMatches, "216", "18,190.40"], [walmartBalance, "34", "4,318.44"], [amazonNext, "36", "4,491.16"], [{ text: "Due Dec 9", tone: "muted" }, "58", "5,214.60"]]),
  day("dec-6", "Sun", "Dec 6", "draft", "Journal draft",
    [[shopifyMatches, "304", "17,880.25"], [walmartBalance, "109", "6,068.77"], [amazonNext, "76", "3,894.23"], [{ text: "Due Dec 8", tone: "muted" }, "72", "6,401.15"]]),
  day("dec-5", "Sat", "Dec 5", "draft", "Journal draft",
    [[shopifyMatches, "320", "15,180.60"], [walmartBalance, "114", "6,399.02"], [amazonNext, "100", "5,089.04"], [{ text: "In bank Dec 7 · ST-5524", tone: "muted" }, "65", "5,880.30"]]),
  day("dec-4", "Fri", "Dec 4", "posted", "Journal posted · JE-2238",
    [[sp778, "253", "16,848.48"], [walmartBalance, "90", "5,050.17"], [amazonNext, "85", "4,317.38"], [{ text: "ST-5521 not posted", tone: "amber" }, "61", "5,377.92"]]),
  day("dec-3", "Thu", "Dec 3", "posted", "Journal posted · JE-2234",
    [[sp778, "184", "14,706.10"], [wmt9921, "66", "3,676.68"], [amazonNext, "61", "3,110.06"], [{ text: "ST-5519 not posted", tone: "amber" }, "49", "4,105.44"]]),
  day("dec-2", "Wed", "Dec 2", "posted", "Journal posted · JE-2230",
    [[sp778, "202", "18,830.00"], [wmt9921, "78", "4,358.64"], [amazonNext, "71", "3,611.78"], [{ text: "ST-5516 not posted", tone: "amber" }, "55", "4,962.08"]]),
  day("dec-1", "Tue", "Dec 1", "reconciled", "Reconciled to bank",
    [[{ text: "SP-776 · in bank Dec 3", tone: "refLink" }, "204", "20,994.75"], [wmt9921, "73", "4,052.34"], [{ text: "AMZ-0412", tone: "ref" }, "66", "3,340.24"], [{ text: "ST-5512", tone: "ref" }, "52", "4,688.71"]]),
];

export const footer = { label: "Dec 1 – 7", orders: "2,742", net: "184,408.53" };

export const tabs = [
  { key: "all", label: "All", count: 8 },
  { key: "not-built", label: "Not built", count: 1 },
  { key: "draft", label: "Draft", count: 3 },
  { key: "posted", label: "Posted", count: 4 },
] as const;
