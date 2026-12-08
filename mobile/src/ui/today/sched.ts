/* LANE AS: ADAPTIVE SCHEDULING ON THE PHONE. Every rule and every sentence is the shared engine's
   (index.html schedOffer, schedApply, schedUndo, fillMissedRestDays, ...; docs/native/scheduling/DESIGN.md),
   run on a copy of the state at the given time, exactly as rest.ts does for the rest-day rules. Nothing
   here decides anything itself. */
import type { State } from "@element26/core";
import { withEngine } from "./rest";

export interface SchedOption { k: string; label: string }
export interface SchedOffer {
  kind: "rest" | "train"; missed: { date: string; workoutId: string }; name: string; today: string | null;
  restDay: boolean; best: string; title: string; body: string; options: SchedOption[]; why: string[];
  caution: string | null;
}
export interface SchedRow { id: string; kind: string; date: string; workoutId: string; from?: string; toDow?: number }
export interface Coverage { [muscle: string]: { planned: number; done: number; band: "ok" | "light" | "short"; name: string } }
export interface Pattern { key: string; kind: string; n: number; title: string; body: string; action?: { k: string; label: string; dow?: number } }
export interface PreviewRow { date: string; day: string; now: string; after: string; changed: boolean }

const has = (st: State) => !!(st && (st as any).program && Object.keys((st as any).program).length);

/* What Today shows: the offer (or null), the row that can still be undone today, and the next training day. */
export interface SchedTodayView { mode: "days" | "order"; offer: SchedOffer | null; undo: SchedRow | null; undoSay: string;
  next: { day: string; wid: string; name: string; weekday: string; tomorrow: boolean } | null }
export function schedToday(st: State, now: Date): SchedTodayView {
  if (!has(st)) return { mode: "order", offer: null, undo: null, undoSay: "", next: null };
  const { result } = withEngine(st, now, (e) => {
    const undo = e.schedUndoable();
    const nx = e.schedNextTraining();
    return {
      mode: e.schedMode(), offer: e.schedOffer(), undo,
      undoSay: undo ? (undo.kind === "letgo"
        ? e.dayName(undo.workoutId) + " from " + e.schedWeekday(undo.from) + " is let go."
        : undo.kind === "move" ? "" : e.dayName(undo.workoutId) + " is today, moved from " + e.schedWeekday(undo.from) + ".") : "",
      next: nx && nx.wid ? { day: nx.day, wid: nx.wid, name: e.dayName(nx.wid), weekday: e.schedWeekday(nx.day),
        tomorrow: nx.day === e.schedDayAdd(e.todayStr(), 1) } : null,
    };
  });
  return result as any;
}
export function schedPreview(st: State, now: Date, k: string): { rows: PreviewRow[]; missed: { day: string; name: string } | null } {
  return withEngine(st, now, (e) => e.schedPreview(k)).result as any;
}
/* Apply an option: the new state, or null when the engine wrote nothing ("keep the rest", "do today's"). */
export function schedApply(st: State, now: Date, k: string): State | null {
  const { state, result } = withEngine(st, now, (e) => e.schedApply(k));
  return result ? state : null;
}
export function schedUndo(st: State, now: Date, id: string): State | null {
  const { state, result } = withEngine(st, now, (e) => e.schedUndo(id));
  return result ? state : null;
}
/* ON OPEN AND ON RETURN: the web records the days that went by (fillMissedRestDays), rolls a same-days week
   over (recomputeCycle) and, for "let it go" / "fit it in", acts by itself (schedAuto). The phone never did
   the first, which is half of why a missed workout could not be offered. Returns the new state, or null when
   nothing changed. Never while a workout is running. */
export function schedOnOpen(st: State, now: Date): State | null {
  if (!has(st) || (st as any).active) return null;
  const before = JSON.stringify(st);
  /* Not a full recomputeCycle: the phone's cycle is settled when a session is (settleSession), and a
     recompute here would move the rotation for plans the web has not opened since. Only a same-days
     week that has turned over is rolled, which is the one thing that cannot wait for a session. */
  const { state } = withEngine(st, now, (e) => {
    e.fillMissedRestDays(now.getTime());
    if (e.schedMode() === "days" && e.schedCloseWeek()) e.recomputeCycle(false);
    e.schedAuto();
  });
  return JSON.stringify(state) === before ? null : state;
}
/* Settings > Your week */
export function schedSettings(st: State, now: Date): { mode: "days" | "order"; canPin: boolean; habit: string; help: boolean; coverage: Coverage; patterns: Pattern[]; week: { planned: number; done: number; say: string } } {
  return withEngine(st, now, (e) => ({ mode: e.schedMode(), canPin: e.schedCanPin(), habit: e.schedHabit(), help: e.schedHelpOn(), week: e.schedWeekReport(),
    coverage: e.schedHelpOn() ? e.schedCoverage() : {}, patterns: e.schedPatterns() })).result as any;
}
export function schedSetMode(st: State, now: Date, mode: "days" | "order"): State | null {
  const { state, result } = withEngine(st, now, (e) => { const ok = e.schedSetMode(mode); if (ok) e.recomputeCycle(false); return ok; });
  return result ? state : null;
}
export function schedMove(st: State, now: Date, dow: number): { state: State; row: SchedRow } | null {
  const { state, result } = withEngine(st, now, (e) => e.schedApplyMove(dow));
  return result ? { state, row: result as SchedRow } : null;
}
export function schedDismiss(st: State, now: Date, key: string, n: number): State {
  return withEngine(st, now, (e) => e.schedDismiss(key, n)).state;
}
export const COVER_WORD = { ok: "on track", light: "a bit light", short: "short" } as const;
