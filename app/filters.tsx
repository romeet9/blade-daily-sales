"use client";

import { useEffect, useRef, useState } from "react";
import type { Day, Line } from "./data";
import { PLogo } from "./logos";

/* ---------- model ---------- */

export type Op = "is" | "not";
export type Filter = { field: string; op: Op; values: string[] };

export type Opt = { key: string; label: string; icon?: React.ReactNode };
export type Field = {
  key: string;
  label: string;
  plural: string;
  icon: React.ReactNode;
  single?: boolean; // dates: pick one range
  unit: "day" | "row" | "line";
  options: Opt[];
  /** Line-level fields test a row; day-level fields test the whole day. */
  testLine?: (l: Line, v: string) => boolean;
  testDay?: (d: Day, v: string) => boolean;
};

const svg = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" as const };

const stIcon = {
  "not-built": <svg {...svg} stroke="#BB4D00" strokeDasharray="2 1.6"><circle cx="7" cy="7" r="5" /></svg>,
  draft: <svg {...svg} stroke="#8A8A8E"><circle cx="7" cy="7" r="5" /><path d="M7 2a5 5 0 0 1 0 10z" fill="#8A8A8E" stroke="none" /></svg>,
  posted: <svg {...svg} stroke="none"><circle cx="7" cy="7" r="6" fill="#008236" /><path d="M4.4 7.2l1.8 1.8 3.4-3.6" stroke="#fff" strokeWidth="1.4" fill="none" /></svg>,
  reconciled: <svg {...svg} stroke="none"><circle cx="7" cy="7" r="6" fill="#5E6AD2" /><path d="M4.4 7.2l1.8 1.8 3.4-3.6" stroke="#fff" strokeWidth="1.4" fill="none" /></svg>,
};
const tieIcon = {
  ok: <svg {...svg} stroke="#008236" strokeWidth="1.6"><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
  amber: <svg {...svg} stroke="#BB4D00"><circle cx="7" cy="7" r="5" /><path d="M7 4.3V7l1.8 1.2" /></svg>,
  muted: <svg {...svg} stroke="#8A8A8E"><circle cx="7" cy="7" r="5" /><path d="M4.8 7h4.4" /></svg>,
};

const RANGES: Record<string, string[]> = {
  today: ["dec-8"],
  "3d": ["dec-8", "dec-7", "dec-6"],
  week: ["dec-8", "dec-7"],
  "7d": ["dec-8", "dec-7", "dec-6", "dec-5", "dec-4", "dec-3", "dec-2"],
  mtd: ["dec-8", "dec-7", "dec-6", "dec-5", "dec-4", "dec-3", "dec-2", "dec-1"],
  lastweek: ["dec-6", "dec-5", "dec-4", "dec-3", "dec-2", "dec-1"],
};

export const FIELDS: Field[] = [
  {
    key: "channel", label: "Channel", plural: "channels", unit: "day",
    icon: <svg {...svg}><rect x="2" y="3.5" width="10" height="7" rx="1.5" /><path d="M2 6h10" /></svg>,
    options: [
      { key: "Shopify Payments", label: "Shopify Payments", icon: PLogo["Shopify Payments"] },
      { key: "Walmart", label: "Walmart", icon: PLogo.Walmart },
      { key: "Amazon", label: "Amazon", icon: PLogo.Amazon },
      { key: "Stripe", label: "Stripe", icon: PLogo.Stripe },
    ],
    testLine: (l, v) => l.processor === v,
  },
  {
    key: "account", label: "Settles to", plural: "accounts", unit: "row",
    icon: <svg {...svg}><path d="M2 5.5L7 2.5l5 3M3 6v5M7 6v5M11 6v5M2 11.5h10" /></svg>,
    options: [
      { key: "1205", label: "1205 · Shopify clearing" },
      { key: "1206", label: "1206 · Amazon clearing" },
      { key: "1207", label: "1207 · Walmart clearing" },
      { key: "1208", label: "1208 · Stripe clearing" },
    ],
    testLine: (l, v) => l.account === v,
  },
  {
    key: "tie", label: "Tie-out", plural: "states", unit: "row",
    icon: <svg {...svg}><path d="M3 7.3l2.6 2.6L11 4.2" /></svg>,
    options: [
      { key: "Ties out", label: "Ties out", icon: tieIcon.ok },
      { key: "Waiting on report", label: "Waiting on report", icon: tieIcon.amber },
      { key: "Report in", label: "Report in", icon: tieIcon.muted },
    ],
    testLine: (l, v) => l.tie.text === v,
  },
  {
    key: "journal", label: "Journal", plural: "states", unit: "day",
    icon: <svg {...svg}><rect x="3" y="2" width="8" height="10" rx="1" /><path d="M5 5h4M5 7.2h4M5 9.4h2" /></svg>,
    options: [
      { key: "not-built", label: "Not built", icon: stIcon["not-built"] },
      { key: "draft", label: "Draft", icon: stIcon.draft },
      { key: "posted", label: "Posted", icon: stIcon.posted },
      { key: "reconciled", label: "Reconciled", icon: stIcon.reconciled },
    ],
    testDay: (d, v) => d.state === v,
  },
  {
    key: "date", label: "Date", plural: "ranges", unit: "day", single: true,
    icon: <svg {...svg}><rect x="2" y="2.8" width="10" height="9" rx="1.5" /><path d="M2 5.8h10M4.8 1.6v2.2M9.2 1.6v2.2" /></svg>,
    options: [
      { key: "today", label: "Today" },
      { key: "3d", label: "Last 3 days" },
      { key: "week", label: "This week" },
      { key: "7d", label: "Last 7 days" },
      { key: "lastweek", label: "Last week" },
      { key: "mtd", label: "Month to date" },
    ],
    testDay: (d, v) => RANGES[v]?.includes(d.id) ?? true,
  },
];

export const fieldOf = (k: string) => FIELDS.find((f) => f.key === k)!;

/** Apply filters: drop days, then drop rows inside the days that remain. */
export function applyFilters(all: Day[], filters: Filter[]) {
  return all
    .filter((d) =>
      filters.every((f) => {
        const fd = fieldOf(f.field);
        if (!fd.testDay || !f.values.length) return true;
        const hit = f.values.some((v) => fd.testDay!(d, v));
        return f.op === "is" ? hit : !hit;
      }),
    )
    .map((d) => ({
      ...d,
      lines: d.lines.filter((l) =>
        filters.every((f) => {
          const fd = fieldOf(f.field);
          if (!fd.testLine || !f.values.length) return true;
          const hit = f.values.some((v) => fd.testLine!(l, v));
          return f.op === "is" ? hit : !hit;
        }),
      ),
    }))
    .filter((d) => d.lines.length > 0 || filters.every((f) => !fieldOf(f.field).testLine));
}

function countFor(all: Day[], f: Field, v: string) {
  if (f.testDay) return all.filter((d) => f.testDay!(d, v)).length;
  if (f.unit === "day") return all.filter((d) => d.lines.some((l) => f.testLine!(l, v))).length;
  return all.reduce((n, d) => n + d.lines.filter((l) => f.testLine!(l, v)).length, 0);
}
/** Another page's filter set: its fields and how many rows each value matches. */
export type Kit = { fields: Field[]; count: (f: Field, v: string) => number };

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/* ---------- popover primitives ---------- */

function useDismiss(open: boolean, close: () => void, refs: React.RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (refs.every((r) => !r.current?.contains(e.target as Node))) close();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, close, refs]);
}

type Row = { id: string; node: React.ReactNode; onPick: (e: React.MouseEvent | React.KeyboardEvent) => void; onCheck?: () => void; sub?: boolean; divider?: boolean };

/** A Linear menu body: search input on top, keyboard-navigable rows. */
function MenuBody({ placeholder, kbd, rows, query, setQuery, onRight }: {
  placeholder: string; kbd?: string; rows: Row[]; query: string; setQuery: (q: string) => void; onRight?: (r: Row) => void;
}) {
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => setActive(0), [query]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, rows.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && rows[active]) { e.preventDefault(); rows[active].onPick(e); }
    else if (e.key === "ArrowRight" && rows[active]?.sub) { e.preventDefault(); onRight?.(rows[active]); }
  }

  return (
    <>
      <div className="lm-search">
        <input ref={input} value={query} placeholder={placeholder} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey} />
        {kbd && <kbd className="lm-kbd">{kbd}</kbd>}
      </div>
      <div className="lm-list">
        {rows.length === 0 && <div className="lm-empty">No results</div>}
        {rows.map((r, i) => (
          <div key={r.id}>
            {r.divider && <div className="lm-sep" />}
            <div
              className={`lm-item${i === active ? " active" : ""}`}
              onMouseEnter={() => { setActive(i); if (r.sub) onRight?.(r); }}
              onClick={(e) => r.onPick(e)}
            >
              {r.node}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const Caret = () => <svg className="lm-caret" width="8" height="8" viewBox="0 0 8 8"><path d="M2.5 1.5L6 4 2.5 6.5z" fill="currentColor" /></svg>;
const Check = () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#1A250B" strokeWidth="1.6"><path d="M2 5.2l2 2 4-4.4" /></svg>;

/** Value list for one field: checkbox on hover/selected, icon, label, count; selected first. */
function ValueMenu({ field, count, selected, onToggle, onOnly, groupSelected }: {
  field: Field; count: (f: Field, v: string) => number; selected: string[]; onToggle: (v: string) => void; onOnly: (v: string) => void; groupSelected?: boolean;
}) {
  const [q, setQ] = useState("");
  let opts = field.options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  if (groupSelected) opts = [...opts.filter((o) => selected.includes(o.key)), ...opts.filter((o) => !selected.includes(o.key))];
  const firstUnselected = opts.findIndex((o) => !selected.includes(o.key));

  const rows: Row[] = opts.map((o, i) => {
    const on = selected.includes(o.key);
    return {
      id: o.key,
      divider: groupSelected && i === firstUnselected && i > 0,
      onPick: () => onOnly(o.key),
      node: (
        <>
          {!field.single && (
            <span
              className={`lm-cb${on ? " on" : ""}`}
              onClick={(e) => { e.stopPropagation(); onToggle(o.key); }}
            >
              {on && <Check />}
            </span>
          )}
          {o.icon && <span className="lm-icon">{o.icon}</span>}
          <span className="lm-label">{o.label}</span>
          <span className="lm-count">{plural(count(field, o.key), field.unit)}</span>
          {field.single && on && <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 6.3l2.2 2.2 4.8-5" /></svg>}
        </>
      ),
    };
  });

  return (
    <MenuBody
      placeholder={groupSelected ? field.label : field.key === "date" ? "Try: last 3 days, this week…" : "Filter…"}
      rows={rows}
      query={q}
      setQuery={setQ}
    />
  );
}

/* ---------- Add-filter menu (button + menu + side submenu) ---------- */

export function AddFilterMenu({ open, setOpen, anchor, scope, filters, setValues, children, align = "right", kit }: {
  open: boolean; setOpen: (o: boolean) => void; anchor: React.ReactNode; scope: Day[]; filters: Filter[]; kit?: Kit;
  setValues: (field: string, values: string[], mode: "toggle" | "only") => void; children?: never; align?: "left" | "right";
}) {
  const root = useRef<HTMLDivElement>(null);
  const FS = kit?.fields ?? FIELDS;
  const count = kit?.count ?? ((f: Field, v: string) => countFor(scope, f, v));
  const [q, setQ] = useState("");
  const [sub, setSub] = useState<{ field: string; top: number } | null>(null);
  const close = () => { setOpen(false); setSub(null); setQ(""); };
  useDismiss(open, close, [root]);

  const selected = (k: string) => filters.find((f) => f.field === k)?.values ?? [];
  const item = (f: Field) => (
    <>
      <span className="lm-icon muted">{f.icon}</span>
      <span className="lm-label">{f.label}</span>
      <Caret />
    </>
  );

  let rows: Row[];
  if (!q) {
    rows = FS.map((f, i) => ({
      id: f.key,
      sub: true,
      divider: i === 3 && !kit,
      node: item(f),
      onPick: (e) => openSub(f.key, e),
    }));
  } else {
    // Flattened search, as in Linear: "Channel › Walmart".
    const ql = q.toLowerCase();
    rows = FS.flatMap((f) =>
      f.options
        .filter((o) => o.label.toLowerCase().includes(ql) || f.label.toLowerCase().includes(ql))
        .map((o) => ({
          id: `${f.key}:${o.key}`,
          node: (
            <>
              {o.icon ? <span className="lm-icon">{o.icon}</span> : <span className="lm-icon muted">{f.icon}</span>}
              <span className="lm-label"><span className="lm-path">{f.label}</span><span className="lm-chev">›</span>{o.label}</span>
              <span className="lm-count">{plural(count(f, o.key), f.unit)}</span>
            </>
          ),
          onPick: () => { setValues(f.key, [o.key], "only"); close(); },
        })),
    );
  }

  function openSub(field: string, e?: React.MouseEvent | React.KeyboardEvent) {
    const idx = FS.findIndex((f) => f.key === field);
    setSub({ field, top: 49 + idx * 32 + (idx >= 3 && !kit ? 9 : 0) });
    void e;
  }

  return (
    <div className="lm-root" ref={root}>
      {anchor}
      {open && (
        <div className={`lm-menu lm-main ${align}`}>
          <MenuBody
            placeholder="Add filter…"
            kbd="F"
            rows={rows}
            query={q}
            setQuery={(v) => { setQ(v); setSub(null); }}
            onRight={(r) => openSub(r.id)}
          />
          {sub && (
            <div className={`lm-menu lm-side ${align}`} style={{ top: sub.top - 6 }} key={sub.field}>
              <ValueMenu
                field={FS.find((f) => f.key === sub.field)!}
                count={count}
                selected={selected(sub.field)}
                onToggle={(v) => setValues(sub.field, [v], "toggle")}
                onOnly={(v) => { setValues(sub.field, [v], "only"); close(); }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Chip: Field | op | values | × ---------- */

export function FilterChip({ f, scope, onOp, onValues, onRemove, kit }: {
  f: Filter; scope: Day[]; kit?: Kit; onOp: (op: Op) => void; onValues: (v: string[], mode: "toggle" | "only") => void; onRemove: () => void;
}) {
  const field = (kit?.fields ?? FIELDS).find((x) => x.key === f.field)!;
  const count = kit?.count ?? ((fd: Field, v: string) => countFor(scope, fd, v));
  const [menu, setMenu] = useState<"op" | "val" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(menu !== null, () => setMenu(null), [root]);

  const multi = f.values.length > 1;
  const opLabel = field.single ? (f.op === "is" ? "is" : "is not") : f.op === "is" ? (multi ? "is any of" : "is") : multi ? "is not any of" : "is not";
  const opts = f.values.map((v) => field.options.find((o) => o.key === v)!).filter(Boolean);
  const valueLabel = opts.length > 2 ? `${opts.length} ${field.plural}` : opts.map((o) => o.label).join(", ");

  return (
    <div className="chip-root" ref={root}>
      <div className="fchip">
        <span className="fseg field"><span className="lm-icon muted">{field.icon}</span>{field.label}</span>
        <button className="fseg op" onClick={() => setMenu(menu === "op" ? null : "op")}>{opLabel}</button>
        <button className="fseg val" onClick={() => setMenu(menu === "val" ? null : "val")}>
          <span className="fstack">{opts.slice(0, 3).map((o) => o.icon && <span key={o.key} className="lm-icon">{o.icon}</span>)}</span>
          {valueLabel}
        </button>
        <button className="fseg x" onClick={onRemove} aria-label={`Remove ${field.label} filter`}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M3 3l6 6M9 3l-6 6" /></svg>
        </button>
      </div>
      {menu === "op" && (
        <div className="lm-menu below op-menu">
          <div className="lm-list">
            {(["is", "not"] as Op[]).map((o) => (
              <div key={o} className={`lm-item${f.op === o ? " active" : ""}`} onClick={() => { onOp(o); setMenu(null); }}>
                <span className="lm-label">{o === "is" ? (multi ? "is any of" : "is") : multi ? "is not any of" : "is not"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {menu === "val" && (
        <div className="lm-menu below val-menu">
          <ValueMenu
            field={field}
            count={count}
            selected={f.values}
            groupSelected
            onToggle={(v) => onValues([v], "toggle")}
            onOnly={(v) => { onValues([v], "only"); setMenu(null); }}
          />
        </div>
      )}
    </div>
  );
}
