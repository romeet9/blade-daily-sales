"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePrefs } from "./settingsStore";
import { Icon } from "./icons";

/* Small ⓘ beside a column heading. Hover or focus shows what the column means.
   Only shown when Settings → General → "Column explanations" is on. */

export type TipRow = { term: string; text: string };

export function InfoTip({ title, intro, rows }: { title: string; intro: string; rows: TipRow[] }) {
  const { columnHelp } = usePrefs();
  const btn = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  if (!columnHelp) return null;

  const show = () => {
    window.clearTimeout(timer.current);
    const r = btn.current!.getBoundingClientRect();
    const w = 320;
    setPos({ x: Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12)), y: r.bottom + 8 });
  };
  const hide = () => { timer.current = window.setTimeout(() => setPos(null), 80); };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`info-tip${pos ? " on" : ""}`}
        aria-label={`What is ${title}?`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => { e.stopPropagation(); if (pos) setPos(null); else show(); }}
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
          <circle cx="7" cy="7" r="5.6" /><path d="M7 6.3v3.4" /><circle cx="7" cy="4.4" r=".35" fill="currentColor" />
        </svg>
      </button>
      {pos && createPortal(
        <div className="info-pop" role="tooltip" style={{ left: pos.x, top: pos.y }} onMouseEnter={show} onMouseLeave={hide}>
          <div className="info-pop-title">{title}</div>
          <p className="info-pop-intro">{intro}</p>
          <dl className="info-pop-rows">
            {rows.map((r) => (
              <div key={r.term} className="info-pop-row"><dt>{r.term}</dt><dd>{r.text}</dd></div>
            ))}
          </dl>
          <div className="info-pop-foot">Turn off in Settings{Icon.linkArrow}General</div>
        </div>,
        document.body,
      )}
    </>
  );
}
