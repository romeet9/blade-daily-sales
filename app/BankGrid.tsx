"use client";

import { dateOfDay, dayLabel, daysOf, money, sumOf, type Month } from "./bankRecData";
import { SOURCES, bucketOf, status, type Row } from "./bankRecParts";

/* Source by day: where the difference sits. One hue, darker = more money still open. A cell, a source, a day or the
   total can be picked; its lines sit beside the grid. The totals add up to the Difference. */

export type Spot = { src?: string; day?: number }; // nothing set = everything
export const inSpot = (r: Row, s: Spot) => (!s.src || bucketOf(r.l, "source") === s.src) && (s.day === undefined || r.l.day === s.day);
export const gridSources = (rows: Row[]) => SOURCES.filter((s) => rows.some((r) => bucketOf(r.l, "source") === s.key));
const isOpen = (r: Row) => r.l.status !== "matched";

/** Open spots, most money first. */
export function openSpots(rows: Row[]): Required<Spot>[] {
  const sums = new Map<string, { s: Required<Spot>; v: number }>();
  for (const r of rows.filter(isOpen)) {
    const s = { src: bucketOf(r.l, "source"), day: r.l.day }, k = `${s.src}|${s.day}`;
    sums.set(k, { s, v: (sums.get(k)?.v ?? 0) + Math.abs(r.l.amount) });
  }
  return [...sums.values()].sort((a, b) => b.v - a.v).map((x) => x.s);
}
export const short = (v: number) => {
  const a = Math.abs(v);
  return `${v < 0 ? "−" : ""}$${a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1000 ? `${(a / 1000).toFixed(1)}k` : Math.round(a)}`;
};

export function BankGrid({ month, rows, spot, onSpot }: { month: Month; rows: Row[]; spot: Spot; onSpot: (s: Spot) => void }) {
  const days = daysOf(month);
  const sources = gridSources(rows);
  const at = (s: Spot) => rows.filter((r) => inSpot(r, s));
  const weight = (rs: Row[]) => rs.filter(isOpen).reduce((t, r) => t + Math.abs(r.l.amount), 0);
  const max = Math.max(1, ...sources.flatMap((s) => days.map((d) => weight(at({ src: s.key, day: d })))));
  const same = (s: Spot) => s.src === spot.src && s.day === spot.day;
  const sum = (s: Spot) => sumOf(at(s).filter(isOpen).map((r) => r.l));

  return (
    <div className="bg many">
      <table>
        <thead>
          <tr>
            <th className="bg-corner" scope="col">Still open</th>
            {days.map((d) => <th key={d} scope="col"><button className={same({ day: d }) ? "on" : ""} onClick={() => onSpot({ day: d })} aria-label={`All sources, ${dayLabel(d)}`}>{dateOfDay(d).getDate()}</button></th>)}
            <th scope="col" className="bg-total">Total</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.key}>
              <th scope="row"><button className={same({ src: s.key }) ? "on" : ""} onClick={() => onSpot({ src: s.key })}><span className="br-group-ico">{s.icon}</span><span className="bg-name">{s.label}</span></button></th>
              {days.map((d) => {
                const here = { src: s.key, day: d }, mine = at(here), open = mine.filter(isOpen);
                if (!mine.length) return <td key={d}><span className="bg-cell none" /></td>;
                const v = sumOf(open.map((r) => r.l));
                const text = open.length ? `${open.length} to review, ${money(v)}` : `${mine.length} matched`;
                return (
                  <td key={d}>
                    <button className={`bg-cell${same(here) ? " on" : ""} s${open.length ? Math.max(1, Math.ceil((weight(mine) / max) * 5)) : 0}`} data-cell={`${s.key}|${d}`} aria-pressed={same(here)} onClick={() => onSpot(here)} title={`${s.label}, ${dayLabel(d)}\n${text}`} aria-label={`${s.label}, ${dayLabel(d)}: ${text}`}>
                      {open.length ? <><b>{short(v)}</b><small>{open.length}<i>{open.length === 1 ? " line" : " lines"}</i></small></> : status("fixed")}
                    </button>
                  </td>
                );
              })}
              <td className="bg-total">{money(sum({ src: s.key }))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row"><button className={same({}) ? "on" : ""} onClick={() => onSpot({})}>All sources</button></th>
            {days.map((d) => <td key={d} />)}
            <td className="bg-total">{money(sum({}))}</td>
          </tr>
        </tfoot>
      </table>
      <p className="bg-key"><span>Less open</span>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`s${i}`} />)}<span>More open</span><span className="bg-key-done">{status("fixed")}All matched</span></p>
    </div>
  );
}
