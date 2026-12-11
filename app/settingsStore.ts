import { useSyncExternalStore } from "react";

/* User preferences from Settings. Kept in localStorage so they survive reloads. */
export type Prefs = {
  columnHelp: boolean; // ⓘ beside status columns explaining what they mean
  homeView: "last" | "today" | "daily-sales";
  weekStart: "monday" | "sunday";
  numberFormat: "1,234.56" | "1.234,56";
  negatives: "minus" | "parens";
  shortcutHints: boolean;
  confirmPost: boolean;
  sounds: boolean;
  soundVolume: "quiet" | "normal";
};
const DEFAULTS: Prefs = { columnHelp: false, homeView: "last", weekStart: "monday", numberFormat: "1,234.56", negatives: "minus", shortcutHints: true, confirmPost: true, sounds: true, soundVolume: "normal" };
const KEY = "blade.prefs";

let prefs: Prefs = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { prefs = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { /* keep defaults */ }
}
export const getPrefs = () => (load(), prefs);

export function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) {
  prefs = { ...prefs, [k]: v };
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export const usePrefs = () =>
  useSyncExternalStore(
    (f) => { load(); subs.add(f); f(); return () => { subs.delete(f); }; },
    () => (load(), prefs),
    () => DEFAULTS,
  );
