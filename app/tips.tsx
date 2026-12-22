"use client";

import { InfoTip, type TipRow } from "./InfoTip";

/* What every status and jargon column means. One place, so the wording stays the same across pages.
   Shown as an ⓘ beside the heading when Settings → General → Column explanations is on. */

const TIPS: Record<string, { title: string; intro: string; rows: TipRow[] }> = {
  bank: {
    title: "Bank status",
    intro: "Where the payout's money is: has it reached your bank, and is it tied to the bank statement?",
    rows: [
      { term: "Due Dec 10", text: "The processor scheduled the payout. It hasn't landed yet." },
      { term: "Settles Dec 16", text: "Amazon only. The settlement period is still open, so sales are still being added." },
      { term: "In bank · not posted", text: "The deposit is in the bank feed, but the payout journal isn't in NetSuite yet. Post it." },
      { term: "Matched", text: "The deposit is tied to the payout. Bank reconciliation is done." },
    ],
  },
  orderStatus: {
    title: "Order status",
    intro: "Whether Ronin can account for every dollar in the payout: orders, refunds, fees and adjustments.",
    rows: [
      { term: "All explained", text: "Every line traced to a sale, refund or fee. Nothing to do." },
      { term: "1 unexplained", text: "A line, usually a fee or adjustment, has no account. Classify it so the payout journal can post." },
    ],
  },
  bankDiff: {
    title: "Difference",
    intro: "The statement balance minus everything already matched in NetSuite. It equals the sum of the open lines.",
    rows: [
      { term: "Chase says", text: "The ending balance on the bank statement." },
      { term: "NetSuite cleared", text: "The opening balance plus every bank line tied to a books entry." },
      { term: "0.00", text: "Every bank line is matched or closed. The period can be approved." },
    ],
  },
  settlesTo: {
    title: "Settles to",
    intro: "The clearing account the day's sales are booked to until the processor pays them out.",
    rows: [
      { term: "1205", text: "Shopify clearing. 1206 Amazon, 1207 PayPal, 1208 Stripe." },
      { term: "Why clearing", text: "The money is owed by the processor, not in your bank yet. Clearing holds it until the payout journal moves it to the bank." },
    ],
  },
  paidOutIn: {
    title: "Paid out in",
    intro: "Which payout carries the day's sales to your bank, and where it is now.",
    rows: [
      { term: "Due Dec 10", text: "The payout is scheduled but hasn't arrived." },
      { term: "In PayPal balance", text: "PayPal is holding the money until someone withdraws it." },
      { term: "Next settlement · Dec 16", text: "Amazon pays in 14-day settlements. These sales go in the next one." },
      { term: "SP-778 not posted", text: "The payout arrived, but its journal isn't posted, so the day can't be matched yet." },
      { term: "SP-776 · in bank Dec 3", text: "Paid out and in the bank." },
    ],
  },
  netSales: {
    title: "Net sales",
    intro: "What customers paid for the day's orders, after discounts.",
    rows: [
      { term: "Includes", text: "Product sales, sales tax and shipping charged to customers." },
      { term: "Doesn't include", text: "Processor fees. They come out later, in the payout." },
    ],
  },
  tieOut: {
    title: "Tie-out",
    intro: "Whether the day's figures agree with the processor's own report.",
    rows: [
      { term: "Ties out", text: "Orders and amounts match the processor report exactly." },
      { term: "Report in", text: "The report arrived. The check runs once the day's journal is built." },
      { term: "Waiting on report", text: "The processor hasn't sent the report yet, so there's nothing to compare." },
    ],
  },
  journalStatus: {
    title: "Status",
    intro: "Where the payout journal is. It books the payout's fees, refunds and deposit in NetSuite.",
    rows: [
      { term: "Not built", text: "The payout hasn't arrived. The journal builds when it does." },
      { term: "Ready to post", text: "Every line has an account. It can go to NetSuite." },
      { term: "Blocked · 1 line", text: "A line has no account yet. Open the journal and choose one." },
      { term: "Posted", text: "In NetSuite." },
    ],
  },
  postedTo: {
    title: "Posted to NetSuite",
    intro: "When the journal reached NetSuite, and the number NetSuite gave it.",
    rows: [{ term: "Dec 7 · JE-2247", text: "Posted on Dec 7 as journal entry JE-2247. Search that number in NetSuite to find it." }],
  },
  payoutSales: {
    title: "Payout sales",
    intro: "What the payout says it paid for its sales days: orders minus refunds, before fees.",
    rows: [{ term: "Compared with", text: "Daily sales for the same days. They should be equal." }],
  },
  dailySales: {
    title: "Daily sales",
    intro: "What the posted sales journals say the processor sold on those days.",
    rows: [{ term: "Dec 7 not posted", text: "That day's sales journal is still a draft, so there's nothing to compare yet." }],
  },
  difference: {
    title: "Difference",
    intro: "Daily sales minus payout sales. 0.00 means they agree.",
    rows: [
      { term: "Positive", text: "The payout paid less than Daily sales shows, often a charge captured late and paid in a later payout." },
      { term: "Negative", text: "The payout paid more, often a sale added after the day's journal was posted." },
    ],
  },
  matchStatus: {
    title: "Status",
    intro: "Whether the payout pays for exactly what Daily sales says was sold on its days.",
    rows: [
      { term: "Waiting on Dec 7 sales", text: "That day's sales journal is still a draft." },
      { term: "Payout journal blocked", text: "The payout journal has a line with no account, so the match can't be final." },
      { term: "Payout not posted", text: "The days tie, but the payout journal isn't posted yet." },
      { term: "Matched", text: "Both journals are posted and every day ties." },
      { term: "Matched with a difference", text: "Posted, but at least one day doesn't tie. Open it to see why." },
    ],
  },
  dayResult: {
    title: "Result",
    intro: "Whether the payout paid what Daily sales says was sold that day.",
    rows: [
      { term: "Green", text: "The day is inside this payout. Orders and amount agree." },
      { term: "Red", text: "The payout paid less, paid more or has a different order count. It needs a reason." },
      { term: "Amber", text: "There's a difference, but it's explained or you've dealt with it." },
      { term: "Grey", text: "Not final yet: the sales journal is a draft, or the payout hasn't arrived." },
    ],
  },
  lineMatch: {
    title: "Match",
    intro: "Whether Ronin could trace this payout line to something it knows.",
    rows: [
      { term: "100%", text: "Traced exactly: an order on Daily sales, a refund or a known fee." },
      { term: "99%", text: "Traced, with a small doubt, like a rounded amount. No action needed." },
      { term: "Unexplained", text: "No match. Classify it to an account so the payout journal can post." },
      { term: "Booked to 6150", text: "You chose the account by hand." },
    ],
  },
  source: {
    title: "Source",
    intro: "Where the journal line's amount comes from. Click to see the lines behind it.",
    rows: [
      { term: "Sales journal", text: "The day's orders from that processor." },
      { term: "Payout journal", text: "The payout's refunds, fees, adjustments and the bank deposit." },
    ],
  },
  dayMatch: {
    title: "Match",
    intro: "Whether this sales day ties to the payout.",
    rows: [
      { term: "✓", text: "Orders and amount agree, and the day's journal is posted." },
      { term: "⚠", text: "The order count or amount differs. See the note under the table." },
      { term: "Dashed circle", text: "Not checked yet: waiting on a journal or on the payout." },
    ],
  },
};

export function Tip({ k }: { k: keyof typeof TIPS }) {
  const t = TIPS[k];
  return <InfoTip title={t.title} intro={t.intro} rows={t.rows} />;
}
