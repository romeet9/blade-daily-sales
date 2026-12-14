"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ACCOUNT, dateOfDay, dayLabel, daysOf, money, sumOf, type Month, type Run } from "./bankRecData";
import { short } from "./BankGrid";
import { GROUPS, SOURCES, bucketOf, leftText, plural, status, type GroupKey, type Row } from "./bankRecParts";

/* The chart views. All but Scatter pick a part of the lines (a day, an age, a source, a flow) and the page lists that
   part beside them. Colours: indigo = money in, orange = money out; status colours always come with their icon. */

export function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
const dayMark = (d: number) => dateOfDay(d).getDate(); // a whole month fits only as numbers
const isOpen = (r: Row) => r.l.status !== "matched";
const sum = (rows: Row[]) => sumOf(rows.map((r) => r.l));
const weigh = (rows: Row[]) => rows.reduce((t, r) => t + Math.abs(r.l.amount), 0);

/* ---------- Cash flow: money in and out per day, matched and still open ---------- */

export function BankCash({ month, rows, day, onDay }: { month: Month; rows: Row[]; day: number; onDay: (d: number) => void }) {
  const [tip, setTip] = useState<number | null>(null);
  const data = daysOf(month).map((d, i) => {
    const own = rows.filter((r) => r.l.day === d), part = (way: 1 | -1, open: boolean) => Math.abs(sum(own.filter((r) => r.l.amount * way > 0 && isOpen(r) === open)));
    return { d, i, n: own.length, inDone: part(1, false), inOpen: part(1, true), outDone: part(-1, false), outOpen: part(-1, true) };
  });
  const up = Math.max(1, ...data.map((x) => x.inDone + x.inOpen)), down = Math.max(up * 0.08, ...data.map((x) => x.outDone + x.outOpen)), all = up + down;
  const pct = (v: number) => (v / all) * 100, zero = pct(down);
  return (
    <div className="bv">
      <div className={"bv-plot many"}>
        {data.map((x) => {
          const inn = x.inDone + x.inOpen, out = x.outDone + x.outOpen;
          return (
            <button key={x.d} data-step={`day-${x.d}`} className={`bv-col cf${day === x.d ? " on" : ""}`} aria-pressed={day === x.d} aria-label={`${dayLabel(x.d)}, ${money(inn)} in, ${money(out)} out`} onClick={() => onDay(x.d)} onMouseEnter={() => setTip(x.d)} onMouseLeave={() => setTip(null)}>
              <span className="bv-area">
                <i className="cf-zero" style={{ bottom: `${zero}%` }} />
                {x.inDone > 0 && <i className="bv-bar in done" style={{ bottom: `${zero}%`, height: `max(2px, ${pct(x.inDone)}%)` }} />}
                {x.inOpen > 0 && <i className="bv-bar in" style={{ bottom: `calc(${zero + pct(x.inDone)}% + ${x.inDone ? 2 : 0}px)`, height: `max(2px, ${pct(x.inOpen)}%)` }} />}
                {x.outDone > 0 && <i className="bv-bar out done" style={{ top: `${100 - zero}%`, height: `max(2px, ${pct(x.outDone)}%)` }} />}
                {x.outOpen > 0 && <i className="bv-bar out" style={{ top: `calc(${100 - zero + pct(x.outDone)}% + ${x.outDone ? 2 : 0}px)`, height: `max(2px, ${pct(x.outOpen)}%)` }} />}
                {tip === x.d && x.n > 0 && <span className={`bm-tip bv-tip${x.i > data.length / 2 ? " left" : ""}`} style={{ bottom: "45%" }}><b>{dayLabel(x.d)}</b><span>In: {money(inn)}, {money(x.inOpen)} open</span><span>Out: {money(out)}, {money(x.outOpen)} open</span></span>}
              </span>
              <span className="bv-label"><b>{dayMark(x.d)}</b></span>
            </button>
          );
        })}
      </div>
      <ul className="bm-key bv-key"><li><i className="bv-bar in" />Money in, open</li><li><i className="bv-bar in done" />Money in, matched</li><li><i className="bv-bar out" />Money out, open</li><li><i className="bv-bar out done" />Money out, matched</li></ul>
    </div>
  );
}

/* ---------- Trend: both balances day by day ---------- */

export function BankTrend({ run, day, onDay }: { run: Run; day: number; onDay: (d: number) => void }) {
  const [ref, { w, h }] = useSize();
  const [hover, setHover] = useState<number | null>(null);
  const opening = run.statement - sumOf(run.lines);
  const days = daysOf(run.month), from = run.month.from;
  const data = days.map((d) => { const upTo = run.lines.filter((l) => l.day <= d); return { d, bank: opening + sumOf(upTo), books: opening + sumOf(upTo.filter((l) => l.status === "matched")) }; });
  const vals = data.flatMap((x) => [x.bank, x.books]), hi = Math.max(...vals), lo = Math.min(...vals), span = hi - lo || 1;
  const step = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 2e6, 5e6].find((s) => span / s <= 7) ?? 1e7;
  const min = Math.floor(lo / step) * step, max = Math.ceil(hi / step) * step;
  const L = 52, R = 12, x = (d: number) => L + ((d - from + 0.5) / days.length) * Math.max(0, w - L - R), y = (v: number) => 12 + (1 - (v - min) / (max - min || 1)) * Math.max(0, h - 24);
  const path = (k: "bank" | "books") => data.map((p, i) => `${i ? "L" : "M"}${x(p.d)} ${y(p[k])}`).join("");
  const at = data[(hover ?? day) - from], last = data[data.length - 1];
  return (
    <div className="bv">
      <div className="tr-now"><b>{dayLabel(at.d)}</b><span><i className="tr-dot bank" />{ACCOUNT.bank} <b>{money(at.bank)}</b></span><span><i className="tr-dot books" />NetSuite <b>{money(at.books)}</b></span><span>Gap <b>{money(Math.round((at.bank - at.books) * 100) / 100)}</b></span></div>
      <div className="tr-plot" ref={ref}>
        {w > 0 && (
          <svg width={w} height={h} role="img" aria-label={`${ACCOUNT.bank} and NetSuite balance by day. The gap on ${dayLabel(last.d)} is ${money(Math.round((last.bank - last.books) * 100) / 100)}.`}>
            {Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step).map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="#e9e9ec" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{short(v).replace(".0", "")}</text></g>)}
            <path d={`${path("bank")}${[...data].reverse().map((p) => `L${x(p.d)} ${y(p.books)}`).join("")}Z`} fill="#5f8f1c" opacity=".1" />
            <line x1={x(at.d)} x2={x(at.d)} y1={y(at.bank)} y2={y(at.books)} stroke="#5f8f1c" strokeDasharray="3 3" />
            <path d={path("books")} className="tr-line books" /><path d={path("bank")} className="tr-line bank" />
            {data.map((p) => <g key={p.d}><circle cx={x(p.d)} cy={y(p.books)} r={p.d === at.d ? 5 : 3} className="tr-pt books" /><circle cx={x(p.d)} cy={y(p.bank)} r={p.d === at.d ? 5 : 3} className="tr-pt bank" /></g>)}
          </svg>
        )}
        <div className="tr-days" style={{ left: L, right: R }}>{days.map((d) => <button key={d} data-step={`day-${d}`} className={day === d ? "on" : ""} aria-pressed={day === d} aria-label={dayLabel(d)} onClick={() => onDay(d)} onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)} />)}</div>
      </div>
      <div className="tr-labels" style={{ marginLeft: L, marginRight: R }}>{days.map((d) => <span key={d} className={day === d ? "on" : ""}>{dayMark(d)}</span>)}</div>
      <ul className="bm-key bv-key"><li><i className="tr-dot bank" />{ACCOUNT.bank} balance</li><li><i className="tr-dot books" />Matched in NetSuite</li></ul>
    </div>
  );
}

/* ---------- Aging: how long the open lines have waited ---------- */

export const AGES = [{ key: "age-0", label: "Under 3 days", lo: 0, hi: 2 }, { key: "age-2", label: "3 to 7 days", lo: 3, hi: 7 }, { key: "age-4", label: "8 to 14 days", lo: 8, hi: 14 }, { key: "age-6", label: "15 days or more", lo: 15, hi: 999 }];
export const inAge = (r: Row, key: string, to: number) => { const a = AGES.find((x) => x.key === key), d = to - r.l.day; return !!a && d >= a.lo && d <= a.hi; };

export function BankAging({ to, rows, at, onAt }: { to: number; rows: Row[]; at: string; onAt: (k: string) => void }) {
  const data = AGES.map((a) => { const own = rows.filter((r) => isOpen(r) && inAge(r, a.key, to)); return { ...a, own, v: weigh(own) }; });
  const max = Math.max(1, ...data.map((x) => x.v));
  return (
    <div className="ag">
      <p>Days since the bank cleared the line, up to {dayLabel(to)}.</p>
      {data.map((x, i) => (
        <button key={x.key} data-step={x.key} className={`ag-row${at === x.key ? " on" : ""}`} aria-pressed={at === x.key} disabled={!x.own.length} onClick={() => onAt(x.key)}>
          <span className="ag-top"><b>{x.label}</b><span>{x.own.length ? leftText(x.own) : "Nothing open"}</span><b>{money(sum(x.own))}</b></span>
          <span className="ag-bar"><i className={`a${i}`} style={{ width: x.own.length ? `max(4px, ${(x.v / max) * 100}%)` : 0 }} /></span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Progress: a ring per source ---------- */

export function BankProgress({ rows, at, onAt }: { rows: Row[]; at: string; onAt: (k: string) => void }) {
  const ring = (own: Row[], size: number) => {
    const done = own.filter((r) => !isOpen(r)).length, r = size / 2 - 5, c = 2 * Math.PI * r, f = own.length ? done / own.length : 0;
    return (
      <span className="pg-ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} stroke="#e6e6ea" />{f > 0 && <circle cx={size / 2} cy={size / 2} r={r} stroke="#5f8f1c" strokeDasharray={`${c * f} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap={f < 1 ? "round" : "butt"} />}</svg>
        <b>{f > 0 && f < 1 ? Math.min(99, Math.max(1, Math.round(f * 100))) : Math.round(f * 100)}%</b>
      </span>
    );
  };
  const tile = (key: string, label: string, icon: React.ReactNode, own: Row[]) => {
    const left = own.filter(isOpen);
    return (
      <button key={key} data-step={key} className={`pg-tile${at === key ? " on" : ""}`} aria-pressed={at === key} onClick={() => onAt(key)}>
        {ring(own, 84)}
        <span><span className="pg-name">{icon && <span className="br-group-ico">{icon}</span>}<b>{label}</b></span><small>{own.length - left.length} of {own.length} matched</small><small>{left.length ? `${money(sum(left))} open` : "Done"}</small></span>
      </button>
    );
  };
  return <div className="pg">{tile("all", "All sources", null, rows)}{SOURCES.map((s) => ({ s, own: rows.filter((r) => bucketOf(r.l, "source") === s.key) })).filter((x) => x.own.length).map(({ s, own }) => tile(s.key, s.label, s.icon, own))}</div>;
}

/* ---------- Flow: from each source to what its lines need next ---------- */

/** "source|step"; either side can be empty. */
export const inFlow = (r: Row, key: string) => { const [s, g] = key.split("|"); return (!s || bucketOf(r.l, "source") === s) && (!g || r.n.group === g); };
export const flowLabel = (key: string) => { const [s, g] = key.split("|"); return [s && SOURCES.find((x) => x.key === s)?.label, g && GROUPS[g as GroupKey].label].filter(Boolean).join(" · "); };

export function BankFlow({ rows, at, onAt }: { rows: Row[]; at: string; onAt: (k: string) => void }) {
  const [ref, { w, h }] = useSize();
  const [hover, setHover] = useState<{ key: string; x: number; y: number } | null>(null);
  const total = weigh(rows) || 1, floor = total * 0.012;
  const srcs = SOURCES.filter((s) => rows.some((r) => inFlow(r, `${s.key}|`))), steps = (Object.keys(GROUPS) as GroupKey[]).filter((g) => rows.some((r) => r.n.group === g));
  const links = srcs.flatMap((s) => steps.map((g) => { const own = rows.filter((r) => inFlow(r, `${s.key}|${g}`)); return { s: s.key, g, own, v: own.length ? Math.max(floor, weigh(own)) : 0 }; })).filter((x) => x.v);
  const sumV = links.reduce((t, x) => t + x.v, 0) || 1, GAP = 26, narrow = w < 560;
  const scale = Math.max(0, h - 8 - GAP * Math.max(srcs.length, steps.length)) / sumV;
  const side = narrow ? 108 : 180, x0 = side, x1 = Math.max(x0 + 40, w - side);
  const place = (keys: string[], k: "s" | "g") => {
    const free = h - 8 - sumV * scale, gap = free / Math.max(1, keys.length);
    let y = 4 + gap / 2;
    return new Map(keys.map((key) => { const v = links.filter((l) => l[k] === key).reduce((t, l) => t + l.v, 0) * scale, box = { y, h: v }; y += v + gap; return [key, box]; }));
  };
  const L = place(srcs.map((s) => s.key), "s"), R = place(steps, "g"), usedL = new Map<string, number>(), usedR = new Map<string, number>();
  const lit = (s: string, g: string) => { const [a, b] = (hover?.key ?? at).split("|"); return (!a || a === s) && (!b || b === g); };
  const about = hover && rows.filter((r) => inFlow(r, hover.key));
  const move = (key: string) => (e: React.MouseEvent) => { const a = ref.current!.getBoundingClientRect(); setHover({ key, x: e.clientX - a.left, y: e.clientY - a.top }); };
  const node = (key: string, box: { y: number; h: number }, left: boolean, icon: React.ReactNode, label: string) => {
    const own = rows.filter((r) => inFlow(r, key));
    return (
      <button key={key} data-step={key} className={`fl-node${left ? " left" : ""}${at === key ? " on" : ""}`} aria-pressed={at === key} style={{ top: box.y + box.h / 2 - 20, width: side - 12, [left ? "left" : "right"]: 0 }} onClick={() => onAt(key)} onMouseMove={move(key)} onMouseLeave={() => setHover(null)}>
        <span className="br-group-ico">{icon}</span><span><b>{label}</b><small>{plural(own.length, "line")}{narrow ? "" : ` · ${short(sum(own))}`}</small></span>
      </button>
    );
  };
  return (
    <div className="fl" ref={ref}>
      {w > 0 && (
        <>
          <svg width={w} height={h} aria-hidden="true">
            {links.map((l) => {
              const t = l.v * scale, a = L.get(l.s)!, b = R.get(l.g)!, ya = a.y + (usedL.get(l.s) ?? 0), yb = b.y + (usedR.get(l.g) ?? 0), m = (x0 + x1) / 2;
              usedL.set(l.s, (usedL.get(l.s) ?? 0) + t); usedR.set(l.g, (usedR.get(l.g) ?? 0) + t);
              const key = `${l.s}|${l.g}`;
              return <path key={key} data-step={key} className={`fl-link ${l.g}${lit(l.s, l.g) ? " lit" : ""}`} d={`M${x0 + 6} ${ya}C${m} ${ya} ${m} ${yb} ${x1 - 6} ${yb}V${yb + t}C${m} ${yb + t} ${m} ${ya + t} ${x0 + 6} ${ya + t}Z`} onClick={() => onAt(key)} onMouseMove={move(key)} onMouseLeave={() => setHover(null)} />;
            })}
            {[...L.values()].map((b, i) => <rect key={`l${i}`} x={x0} y={b.y} width="4" height={b.h} rx="2" fill="#8a8a93" />)}
            {[...R.values()].map((b, i) => <rect key={`r${i}`} x={x1 - 4} y={b.y} width="4" height={b.h} rx="2" fill="#8a8a93" />)}
          </svg>
          {srcs.map((s) => node(`${s.key}|`, L.get(s.key)!, true, s.icon, s.label))}
          {steps.map((g) => node(`|${g}`, R.get(g)!, false, status(g), GROUPS[g].label))}
          {hover && about && <div className={`bm-tip${hover.x > w - 260 ? " flip" : ""}`} style={{ left: hover.x, top: Math.min(hover.y, h - 60) }}><b>{money(sum(about))}</b><span>{flowLabel(hover.key)}</span><span>{plural(about.length, "line")}</span></div>}
        </>
      )}
    </div>
  );
}

/* ---------- Scatter: every line by day and size ---------- */

export function BankScatter({ month, rows, at, picked, onAt, onOpen }: { month: Month; rows: Row[]; at?: string; picked: string[]; onAt: (id: string) => void; onOpen: (id: string, newTab: boolean) => void }) {
  const [ref, { w, h }] = useSize();
  const [tip, setTip] = useState<string | null>(null);
  const days = daysOf(month);
  const logs = rows.map((r) => Math.log10(Math.max(1, Math.abs(r.l.amount))));
  const lo = Math.floor(Math.min(...logs)), hi = Math.max(lo + 1, Math.ceil(Math.max(...logs)));
  const L = 52, col = Math.max(0, w - L - 8) / days.length, y = (v: number) => 14 + (1 - (Math.log10(Math.max(1, Math.abs(v))) - lo) / (hi - lo)) * Math.max(0, h - 28);
  // Dots on the same day that would overlap step sideways, as far as the day's column allows;
  // when it is full they take the spot with the most room.
  const dots = days.flatMap((d, i) => {
    const set: { r: Row; x: number; y: number }[] = [], room = Math.max(0, Math.floor((col / 2 - 8) / 15));
    for (const r of rows.filter((x) => x.l.day === d).sort((a, b) => Math.abs(b.l.amount) - Math.abs(a.l.amount))) {
      const cy = y(r.l.amount), cx = L + (i + 0.5) * col;
      let dx = 0, best = -1;
      for (let k = 0; k <= 2 * room && best < 14.5; k++) {
        const to = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 15, near = Math.min(99, ...set.map((s) => Math.hypot(s.x - cx - to, s.y - cy)));
        if (near > best) { best = near; dx = to; }
      }
      set.push({ r, x: cx + dx, y: cy });
    }
    return set;
  });
  const over = dots.find((d) => d.r.l.id === tip);
  return (
    <div className="sc">
      <div className="sc-plot" ref={ref}>
        {w > 0 && (
          <>
            <svg width={w} height={h} aria-hidden="true">
              {days.map((d, i) => i % 2 === 0 && <rect key={d} x={L + i * col} y={0} width={col} height={h} fill="#f3f3f4" rx="6" />)}
              {Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i)).map((v) => <g key={v}><line x1={L} x2={w - 8} y1={y(v)} y2={y(v)} stroke="#e4e4e8" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v >= 1000 ? `$${v / 1000}k` : `$${v}`}</text></g>)}
            </svg>
            {dots.map(({ r, x, y: cy }) => (
              <button key={r.l.id} data-line={r.l.id} data-route={`bank:${r.l.id}`} data-route-label={r.l.id} tabIndex={r.l.id === at ? 0 : -1} aria-pressed={r.l.id === at} aria-label={`${r.l.party}, ${r.l.id}, ${money(r.l.amount)}, ${dayLabel(r.l.day)}, ${GROUPS[r.n.group].label}`}
                className={`sc-dot${r.l.id === at ? " on" : ""}${picked.includes(r.l.id) ? " picked" : ""}`} style={{ left: x, top: cy }} onMouseEnter={() => setTip(r.l.id)} onMouseLeave={() => setTip(null)}
                onClick={(e) => { if (e.metaKey || e.ctrlKey) onOpen(r.l.id, true); else onAt(r.l.id); }} onDoubleClick={() => onOpen(r.l.id, false)}>{status(r.n.group)}</button>
            ))}
            {over && <div className={`bm-tip${over.x > w - 240 ? " flip" : ""}`} style={{ left: over.x, top: Math.min(over.y, h - 70) }}><b>{money(over.r.l.amount)}</b><span>{over.r.l.party} · {over.r.l.id}</span><span>{status(over.r.n.group)}{GROUPS[over.r.n.group].label}</span></div>}
          </>
        )}
      </div>
      <div className="tr-labels" style={{ marginLeft: L, marginRight: 8 }}>{days.map((d) => <span key={d}>{dayMark(d)}</span>)}</div>
    </div>
  );
}
