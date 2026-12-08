/* Which workout is today. Ports of index.html: currentSplit, splitKeyOf, todaysWorkoutId,
   weekPinnedDow, weekPinnedSlotToday, weekPinnedToday, todayStr. The web versions read
   globals (S, ROTATION, CYCLE_LAYOUT, the clock); these take them as arguments, which is
   the only difference, and test/schedule.test.ts runs both against each other. */
import { SPLITS, DEFAULT_SPLIT } from "./splits.generated.ts";
import type { State } from "./types.ts";

export interface SplitDay { id: string; name: string; short: string }
export interface Split {
  name?: string; tag?: string; days: SplitDay[]; layout?: string[] | null; startDow?: number;
  custom?: boolean; imported?: boolean; [k: string]: unknown;
}
type S = State & { customSplit?: Split; splitId?: string | null; splitLayout?: { key?: string; layout?: string[] };
  pointer?: number; override?: { date?: string; workoutId?: string } | null };

/* The local calendar date as YYYY-MM-DD, as the web's toLocaleDateString("en-CA"). */
export function todayStr(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return now.getFullYear() + "-" + p(now.getMonth() + 1) + "-" + p(now.getDate());
}
export function splitKeyOf(st: S | null, sp: Split | null): string {
  if (!sp) return "";
  if (sp.custom || sp.imported) return "custom:" + sp.days.map((d) => d.id).join(",");
  return "split:" + ((st && st.splitId) || DEFAULT_SPLIT);
}
export function currentSplit(st: S | null): Split {
  const sp: Split = st && st.customSplit && Array.isArray(st.customSplit.days) && st.customSplit.days.length
    ? st.customSplit
    : SPLITS[(st && st.splitId) as string] || SPLITS[DEFAULT_SPLIT];
  const own = st && st.splitLayout;
  if (own && Array.isArray(own.layout) && own.layout.length && own.key === splitKeyOf(st, sp)) {
    const ids = sp.days.map((d) => d.id);
    const clean = own.layout.filter((k) => k === "rest" || ids.indexOf(k) > -1);
    const seen = new Set(clean.filter((k) => k !== "rest"));
    if (seen.size === ids.length) return Object.assign({}, sp, { layout: clean });
  }
  return sp;
}
/* What applySplit() derives: the rotation and the cycle layout. */
export function rotationOf(sp: Split): { rotation: string[]; layout: string[] } {
  const days = sp.days.map((d) => d.id);
  return { rotation: days.slice(), layout: (sp.layout && sp.layout.length ? sp.layout : days).slice() };
}
/* migrate()'s repair: a pointer outside the rotation goes back to 0. */
export function repairPointer(st: S): boolean {
  const { rotation } = rotationOf(currentSplit(st));
  if (!((st.pointer as number) >= 0 && (st.pointer as number) < rotation.length)) { st.pointer = 0; return true; }
  return false;
}
export function weekPinnedToday(st: S | null, now: Date = new Date()): string | null {
  const sp = currentSplit(st);
  const { layout } = rotationOf(sp);
  if (!sp || sp.startDow == null || layout.length !== 7) return null;
  /* "In order" chosen in Settings (index.html weekPinnedDow, lane AS) */
  if (st && (st as any).prefs && (st as any).prefs.schedMode === "order") return null;
  const i = (now.getDay() - sp.startDow + 7) % 7;
  return layout[i] || null;
}
export function todaysWorkoutId(st: S, now: Date = new Date()): string | undefined {
  if (st.override && st.override.date === todayStr(now)) return st.override.workoutId;
  const pinned = weekPinnedToday(st, now);
  if (pinned && pinned !== "rest") return pinned;
  return rotationOf(currentSplit(st)).rotation[st.pointer as number];
}
export function dayName(st: S, id: string): string {
  const d = currentSplit(st).days.find((x) => x.id === id);
  if (d) return d.name;
  return String(id).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();
}
