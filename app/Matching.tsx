"use client";

import { useState } from "react";
import { MatchByDay } from "./MatchByDay";
import { SalesMatch } from "./SalesMatch";

/* Matching has two views of the same data: By day (sales days × payouts) and By payout (one row per payout). */
export function Matching({ onOpenJournal, ...p }: {
  active: boolean; sidebarHidden: boolean; toggleSidebar: () => void;
  onOpen: (id: string, newTab: boolean) => void; onOpenJournal: (dayId: string | null) => void;
}) {
  const [mode, setMode] = useState<"day" | "payout">("day");
  const modeSwitch = (
    <div className="vtabs" role="group" aria-label="View">
      {([["day", "By day"], ["payout", "By payout"]] as const).map(([k, label]) => (
        <button key={k} className={`vtab${mode === k ? " on" : ""}`} aria-pressed={mode === k} onClick={() => setMode(k)}>{label}</button>
      ))}
    </div>
  );
  return mode === "day" ? <MatchByDay {...p} onOpenJournal={onOpenJournal} modeSwitch={modeSwitch} /> : <SalesMatch {...p} modeSwitch={modeSwitch} />;
}
