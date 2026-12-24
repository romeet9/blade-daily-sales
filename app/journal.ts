import { days, type Day } from "./data";

/* Sales journal for one day, built from the day's processor lines.
   Dec 7 uses the exact figures from the Paper design; other days split net sales the same way. */

export type JLine = { account: string; memo: string; debit: number | null; credit: number | null; indent?: boolean };
export type JGroup = { processor: string; orders: number; note: string; lines: JLine[]; sales: number; tax: number | null; ship: number; net: number; clearing: string };
export type Journal = { day: Day; id: string; groups: JGroup[]; total: number; orders: number; lineCount: number };

const n = (v: string | null) => (v ? Number(v.replace(/,/g, "")) : 0);
const r2 = (v: number) => Math.round(v * 100) / 100;

const EXACT: Record<string, [number, number | null, number][]> = {
  "dec-7": [[16820, 1000.4, 370], [3980, 248.44, 90], [4301.16, null, 190], [4709.6, 270, 235]],
};

const NOTES: Record<string, string> = {
  "Shopify Payments": "paid out in SP-784",
  Walmart: "held in Walmart balance, not yet paid out",
  Amazon: "settles Dec 16 · sales tax collected and remitted by Amazon",
  Stripe: "paid out on Stripe's 2-day rolling schedule",
};

const CLEARING: Record<string, string> = { "Shopify Payments": "Shopify Payments clearing", Walmart: "Walmart clearing", Amazon: "Amazon clearing", Stripe: "Stripe clearing" };

export function journalFor(dayId: string): Journal | null {
  const day = days.find((d) => d.id === dayId);
  if (!day || day.total.net === null) return null;
  const exact = EXACT[dayId];
  const groups: JGroup[] = day.lines.map((l, i) => {
    const net = n(l.net);
    const amazon = l.processor === "Amazon";
    let sales: number, tax: number | null, ship: number;
    if (exact) [sales, tax, ship] = exact[i];
    else {
      ship = Math.round(net * 0.02);
      tax = amazon ? null : r2(net * 0.055);
      sales = r2(net - ship - (tax ?? 0));
    }
    const orders = n(l.orders);
    const lines: JLine[] = [
      { account: `${l.account} · ${CLEARING[l.processor]}`, memo: `Due from ${l.processor} · ${day.date} orders`, debit: net, credit: null },
      { account: "4000 · Sales", memo: `Gross sales · ${day.date} orders`, debit: null, credit: sales, indent: true },
      ...(tax !== null ? [{ account: "2200 · Sales tax payable", memo: "Sales tax collected", debit: null, credit: tax, indent: true }] : []),
      { account: "4050 · Shipping income", memo: "Shipping charged to customers", debit: null, credit: ship, indent: true },
    ];
    return { processor: l.processor, orders, note: NOTES[l.processor], lines, sales, tax, ship, net, clearing: l.account };
  });
  const id = `BLD-DS-12${day.date.replace("Dec ", "").padStart(2, "0")}`;
  return {
    day,
    id,
    groups,
    total: n(day.total.net),
    orders: n(day.total.orders),
    lineCount: groups.reduce((s, g) => s + g.lines.length, 0),
  };
}
