/* A WORKOUT ON THE PHONE, WRITTEN IN THE WEB APP'S OWN SESSION SHAPE.

   The session this builds is the same object index.html's finishWorkout() stores: id,
   workoutId, date, startedAt, finishedAt, entries[] with name, reps, rpe, rpes, note,
   planWeight, rest, planKey and sets[] of {weight, reps, rpe, done, at}. Loads stay strings
   as typed. `unit` records the unit it was logged in (docs/UNIT-CONVERSION.md). `by`
   marks it as logged natively. tests/specs/nativesession.mjs feeds one of these to the web
   app and checks History, Today and the volume figure read it without an error.

   The cards' advice (Beat line, warm-ups, PRs, rest window) comes from the web's own code
   through lib/coach.ts. Once finished, settle() runs the web's own settleSession() on it:
   records, stall counters, next loads (written into the plan on "auto"), the grade, the
   cycle. NOT ON THE PHONE YET: per-side pairs, supersets, the cycle strip, the end-of-cycle
   review screen.
   The web app recomputes its cycle from the log on open, so a native session counts there. */
import { createEngine, todayStr, type Session, type State } from "@element26/core";

export interface PlanExercise { name: string; sets?: number; reps?: string; rpe?: string; rpes?: number[]; weight?: number | string; note?: string; rest?: number[] }
export interface ActiveSet { weight: string; reps: string; rpe: string; done: boolean; at?: number }
/* warmDone: the warm-up rungs ticked off, by position. A checklist only, as on the web:
   never counted, never synced, gone when the workout is finished. */
export interface ActiveEntry { name: string; plan: PlanExercise; sets: ActiveSet[]; warmDone?: boolean[] }
export interface ActiveWorkout { workoutId: string; startedAt: number; entries: ActiveEntry[] }

/* planKey is "<exercise>#<n>". The web canonicalises the name through its alias table
   (canonEx); this lower-cases only. The key ties a row to its plan slot while a workout is
   open; a finished session does not depend on it for any figure. */
const canon = (n: string) => String(n || "").toLowerCase().replace(/\s+/g, " ").trim();

/* The web's uid(): base-36 time + five base-36 random characters. */
export function newId(now: number, rnd: () => number = Math.random): string {
  return now.toString(36) + rnd().toString(36).slice(2, 7);
}
export function planFor(state: State, workoutId: string): PlanExercise[] {
  const p = (state.program as Record<string, PlanExercise[]> | undefined) || {};
  return Array.isArray(p[workoutId]) ? p[workoutId] : [];
}
export function startWorkout(state: State, workoutId: string, now: number): ActiveWorkout {
  return {
    workoutId, startedAt: now,
    entries: planFor(state, workoutId).map((ex) => ({
      name: ex.name, plan: ex,
      sets: Array.from({ length: Math.max(1, Number(ex.sets) || 1) }, () => ({
        weight: ex.weight != null && ex.weight !== "" ? String(ex.weight) : "", reps: "", rpe: "", done: false })),
    })),
  };
}
export function finishWorkout(a: ActiveWorkout, now: number, units: "lb" | "kg", rnd?: () => number): Session {
  const seen: Record<string, number> = {};
  return {
    id: newId(now, rnd), workoutId: a.workoutId, date: todayStr(new Date(a.startedAt)),
    startedAt: a.startedAt, finishedAt: now, unit: units, by: "native",
    entries: a.entries.map((e) => {
      const k = canon(e.name); const i = seen[k] = (seen[k] ?? -1) + 1;
      const typed = e.sets.filter((s) => s.done || s.reps !== "" || s.rpe !== "");
      return {
        name: e.name, reps: e.plan.reps, rpe: e.plan.rpe, rpes: e.plan.rpes, note: e.plan.note,
        planWeight: e.plan.weight, rest: e.plan.rest, planKey: k + "#" + i,
        sets: typed.map((s) => ({ weight: s.weight, reps: s.reps, rpe: s.rpe, done: !!s.done, ...(s.at ? { at: s.at } : {}) })),
      };
    }).filter((e) => e.sets.length > 0),
  };
}
export function unitsOf(state: State | null): "lb" | "kg" {
  return state && state.prefs && (state.prefs as any).units === "kg" ? "kg" : "lb";
}

/* FINISHING: the session goes into the log and the web app's own settleSession() (from the
   shared engine) does the rest, exactly as index.html finishWorkout() does after the same
   point (tests/specs/finishparity.mjs). It works on a copy: the caller stores the copy. */
export interface Settled { state: State; session: Session; cycleFinished: boolean }
export function settle(state: State, sess: Session): Settled {
  const doc: State = JSON.parse(JSON.stringify(state || {}));
  if (!Array.isArray(doc.sessions)) doc.sessions = [];
  const hadActive = "active" in doc;
  (doc as any).active = null;
  const engine = createEngine({});
  engine.setState(doc);
  const s: Session = JSON.parse(JSON.stringify(sess));
  doc.sessions!.push(s);
  doc.sessions!.sort((x, y) => (x.startedAt as number) - (y.startedAt as number));
  let cycleFinished = false;
  try { cycleFinished = !!engine.settleSession(s); }
  catch (e) { console.warn("Element 26: settling the session failed; it is saved as logged", e); }
  if (!hadActive) delete (doc as any).active;
  return { state: doc, session: s, cycleFinished };
}
