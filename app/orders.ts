import type { JGroup } from "./journal";

/* The orders behind one processor's lines in a day's sales journal.
   Generated deterministically from the day and processor, and split so every column
   (sales, tax, shipping, total) adds up exactly to the journal's figures. */

export type Order = { id: string; time: string; customer: string; sales: number; tax: number | null; ship: number; total: number };

function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const cents = (v: number) => Math.round(v * 100);

/** Split `total` into parts proportional to `w`, in whole cents, summing exactly. */
function split(total: number, w: number[]) {
  const T = cents(total), W = w.reduce((s, x) => s + x, 0);
  const out = w.map((x) => Math.floor((T * x) / W));
  let rest = T - out.reduce((s, x) => s + x, 0);
  const take = w.map((x, i) => (x > 0 ? i : -1)).filter((i) => i >= 0);
  for (let k = 0; rest > 0; k = (k + 1) % take.length, rest--) out[take[k]]++;
  return out.map((c) => c / 100);
}

const FIRST = ["Maya", "Liam", "Ava", "Noah", "Zoe", "Ethan", "Priya", "Lucas", "Chloe", "Omar", "Grace", "Mateo", "Hana", "Leo", "Isla", "Arjun", "Nora", "Felix", "Sofia", "Kai", "Elena", "Jonah", "Amara", "Theo", "Ruby", "Dev", "Clara", "Sam", "Mina", "Owen"];
const LAST = ["Patel", "Nguyen", "Garcia", "Kim", "Okafor", "Rossi", "Chen", "Silva", "Müller", "Haddad", "Brooks", "Tanaka", "Lopez", "Novak", "Reyes", "Shah", "Walsh", "Costa", "Ibrahim", "Larsen", "Mendes", "Ward", "Sato", "Ahmed", "Fischer", "Diaz", "Cole", "Rao", "Byrne", "Moreau"];
const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";

const cache = new Map<string, Order[]>();

export function ordersFor(dayId: string, g: JGroup): Order[] {
  const key = `${dayId}|${g.processor}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = rng(key);
  const n = g.orders;
  const w = Array.from({ length: n }, () => 0.35 + r() ** 2 * 3.2);
  const sales = split(g.sales, w);
  const tax = g.tax === null ? null : split(g.tax, w);
  const shipW = Array.from({ length: n }, () => (r() < 0.22 ? 0 : 0.6 + r()));
  const ship = split(g.ship, shipW);
  const times = Array.from({ length: n }, () => Math.floor(r() * 1440)).sort((a, b) => a - b);
  const dayNo = Number(dayId.replace(/\D/g, "")) || 1;
  const base = 50000 + dayNo * 260;
  const out: Order[] = [];
  for (let i = 0; i < n; i++) {
    let id: string;
    if (g.processor === "Amazon") id = `11${1 + Math.floor(r() * 4)}-${String(Math.floor(r() * 1e7)).padStart(7, "0")}-${String(Math.floor(r() * 1e7)).padStart(7, "0")}`;
    else if (g.processor === "Stripe") id = `ch_3Q${Array.from({ length: 8 }, () => ALNUM[Math.floor(r() * ALNUM.length)].toLowerCase()).join("")}`;
    else if (g.processor === "Walmart") id = `2000${String(Math.floor(r() * 1e11)).padStart(11, "0")}`;
    else id = `#${base + i}`;
    const customer = g.processor === "Amazon" || g.processor === "Walmart" ? `${g.processor} customer` : `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    const t = times[i];
    const tx = tax ? tax[i] : null;
    out.push({
      id,
      time: `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`,
      customer,
      sales: sales[i],
      tax: tx,
      ship: ship[i],
      total: Math.round((sales[i] + (tx ?? 0) + ship[i]) * 100) / 100,
    });
  }
  cache.set(key, out);
  return out;
}
