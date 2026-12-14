import { useSyncExternalStore } from "react";
import type { Filter } from "./filters";
import type { GroupBy } from "./bankRecParts";

/* Views the person saved on Bank reconciliation: a tab, layout, grouping, filters and search under one name.
   Kept in localStorage so they survive reloads (the matches themselves don't). */
export type Layout = "reconcile" | "list" | "board" | "calendar" | "grid" | "map" | "inbox" | "pairs" | "balance" | "focus" | "table" | "statement" | "timeline" | "largest" | "cash" | "trend" | "aging" | "progress" | "flow" | "scatter";
export type TabKey = "open" | "matched" | "all";
export type ViewConfig = { tab: TabKey; layout: Layout; by: GroupBy; tight: boolean; filters: Filter[]; q: string };
export type SavedView = { id: string; name: string; config: ViewConfig };

const KEY = "blade.bankViews";
const NONE: SavedView[] = [];
let views: SavedView[] = NONE;
let loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) views = v.filter((x) => x?.id && x?.name && Array.isArray(x?.config?.filters)); } catch { /* start empty */ }
}
export function setViews(next: SavedView[]) {
  views = next;
  try { localStorage.setItem(KEY, JSON.stringify(views)); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export const getViews = () => (load(), views);
export const useViews = () => useSyncExternalStore((f) => (subs.add(f), () => { subs.delete(f); }), getViews, () => NONE);
