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
   cycle. NOT ON THE PHONE YET: per-side pairs (see PAIR_FIELDS) and supersets drawn as
   one group (their plan fields are carried).
   The web app recomputes its cycle from the log on open, so a native session counts there. */
import { createEngine, todayStr, type Engine, type EngineHost, type Session, type State } from "@element26/core";
import { htmlRuns } from "./richtext";

export interface PlanExercise { name: string; sets?: number; reps?: string; rpe?: string; rpes?: number[]; weight?: number | string; note?: string; rest?: number[] }
export interface ActiveSet { weight: string; reps: string; rpe: string; done: boolean; at?: number }
/* warmDone: the warm-up rungs ticked off, by position. A checklist only, as on the web:
   never counted, never synced, gone when the workout is finished.
   frozen: the row the web's own startWorkout() builds for this slot (index.html planEntry,
   through the engine's activeEntriesFor), without its sets: every prescription frozen at
   Start (setReps, setLoads, setPcts, amrapLast, waves, warm, warmups, pct, pctOf,
   planWeight, rest, superset, sideMode, tech, planKey...). Finish copies it into the
   session, so a native session is graded on what the web would have graded. Missing on a
   workout started before this existed; then the plain plan fields are used. */
export interface ActiveEntry { name: string; plan: PlanExercise; sets: ActiveSet[]; warmDone?: boolean[]; frozen?: Record<string, unknown> }
export interface ActiveWorkout { workoutId: string; startedAt: number; entries: ActiveEntry[] }

/* planKey is "<exercise>#<n>". The web canonicalises the name through its alias table
   (canonEx); this lower-cases only. The key ties a row to its plan slot while a workout is
   open; a finished session does not depend on it for any figure. Used only when the web's
   own row (frozen.planKey) is missing. */
const canon = (n: string) => String(n || "").toLowerCase().replace(/\s+/g, " ").trim();
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/* The web's uid(): base-36 time + five base-36 random characters. */
export function newId(now: number, rnd: () => number = Math.random): string {
  return now.toString(36) + rnd().toString(36).slice(2, 7);
}
export function planFor(state: State, workoutId: string): PlanExercise[] {
  const p = (state.program as Record<string, PlanExercise[]> | undefined) || {};
  return Array.isArray(p[workoutId]) ? p[workoutId] : [];
}
/* NOT ON THE PHONE YET: a set logged as a left/right PAIR. The web keeps both sides inside
   one set; the phone logs a set as one row. So for a movement the plan wants as pairs the
   pair fields are left off (and the extra set for the weaker side), and the session is an
   ordinary one, which the web reads as such. handoff/lanes/L5.md lists this. */
const PAIR_FIELDS = ["perSide", "sideRest", "startSide", "altStyle"];

/* The web's rows for this day, built by the web's own code on a copy of the state. Null if
   the engine cannot build them (then the plain plan is used, as before). */
export function webRows(state: State, workoutId: string): Record<string, any>[] | null {
  try {
    const doc: State = clone(state || {});
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    (doc as any).active = null;
    const engine = createEngine({});
    engine.setState(doc);
    const rows = engine.activeEntriesFor(engine.planSlotList(workoutId), engine.startSideFor(workoutId));
    engine.applyRememberedBodyweight(rows);
    return Array.isArray(rows) ? clone(rows) : null;
  } catch (e) { console.warn("Element 26: building the rows with the web's code failed; using the plain plan", e); return null; }
}
export function startWorkout(state: State, workoutId: string, now: number): ActiveWorkout {
  const plain = planFor(state, workoutId);
  const rows = webRows(state, workoutId);
  if (!rows || !rows.length) return {
    workoutId, startedAt: now,
    entries: plain.map((ex) => ({
      name: ex.name, plan: ex,
      sets: Array.from({ length: Math.max(1, Number(ex.sets) || 1) }, () => ({
        weight: ex.weight != null && ex.weight !== "" ? String(ex.weight) : "", reps: "", rpe: "", done: false })),
    })),
  };
  return {
    workoutId, startedAt: now,
    entries: rows.map((r) => {
      const pair = !!r.perSide;
      /* the sets the web made: the plan's count, plus the weaker side's set on a pair */
      const webSets = (Array.isArray(r.sets) ? r.sets : []).filter((st: any) => !(pair && st && st.oneSide));
      const frozen: Record<string, unknown> = {};
      for (const k of Object.keys(r)) if (k !== "sets" && r[k] !== undefined && !(pair && PAIR_FIELDS.includes(k))) frozen[k] = r[k];
      const loads: unknown[] = Array.isArray(r.setLoads) ? r.setLoads : [];
      const pw = r.planWeight;
      const plan: PlanExercise = { name: r.name, sets: Math.max(1, webSets.length), reps: r.reps, rpe: r.rpe, rpes: r.rpes, note: r.note,
        weight: pw, rest: r.rest };
      /* The phone fills each row with the load it asks for (the web shows it as a hint):
         the week's own load for that set on a waved plan, the plan's load otherwise. */
      return {
        name: r.name, plan, frozen,
        sets: Array.from({ length: Math.max(1, webSets.length) }, (_, i) => {
          const w = loads[i] != null && loads[i] !== "" ? loads[i] : pw;
          return { weight: w != null && w !== "" ? String(w) : "", reps: "", rpe: "", done: false };
        }),
      };
    }),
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
      const sets = typed.map((s) => ({ weight: s.weight, reps: s.reps, rpe: s.rpe, done: !!s.done, ...(s.at ? { at: s.at } : {}) }));
      /* everything the web copied at Start, then what was logged */
      if (e.frozen) return { ...clone(e.frozen), name: e.name, planKey: (e.frozen.planKey as string) || k + "#" + i, sets };
      return {
        name: e.name, reps: e.plan.reps, rpe: e.plan.rpe, rpes: e.plan.rpes, note: e.plan.note,
        planWeight: e.plan.weight, rest: e.plan.rest, planKey: k + "#" + i, sets,
      };
    }).filter((e) => e.sets.length > 0),
  };
}
export function unitsOf(state: State | null): "lb" | "kg" {
  return state && state.prefs && (state.prefs as any).units === "kg" ? "kg" : "lb";
}

/* FINISHING: the session goes into the log and the web app's own settleSession() (from the
   shared engine) does the rest, exactly as index.html finishWorkout() does after the same
   point (tests/specs/finishparity.mjs). It works on a copy: the caller stores the copy.

   Two of the web's side effects are hosted here, as the web does them:
   * askConfirm, the yes/no sheet for a load that looks wrong (index.html applyProgression:
     "Write 300 lb into your plan?"). The web declines on the spot, asks, and on yes writes
     it with `force`. Here each question is handed back in `asks`; answer(ok, current) gives
     the web's code its answer with the engine pointed at the state as it is NOW (the person
     may answer a while later), and returns the state with the load written, or null.
   * flushHeldCycleReview, which the web calls when the rest day that held a finished
     cycle's review has come. The state half is the web's own releaseHeldCycleReview();
     `reviewReleased` tells the phone to show the review. */
export interface Ask {
  title: string; body: string; yes: string; no: string;
  answer(ok: boolean, current: State): Promise<{ state: State; said: string | null } | null>;
}
export interface Settled { state: State; session: Session; cycleFinished: boolean; reviewReleased: boolean; asks: Ask[] }
/* the web's sheet text is HTML (escaped); the phone shows plain text */
const plain = (html: unknown) => htmlRuns(String(html ?? "")).map((r) => r.text).join("").trim();
/* The engine with the two hosted side effects, on `doc`. settle() uses it; so can a test. */
export function hostedEngine(doc: State): { engine: Engine; asks: Ask[]; released: () => boolean } {
  const asks: Ask[] = [];
  let reviewReleased = false;
  let wrote = false, said: string | null = null;
  // eslint-disable-next-line prefer-const
  let engine: Engine;
  const host: EngineHost = {
    askConfirm: (q) => new Promise<boolean>((resolve) => {
      asks.push({
        title: plain(q.title), body: plain(q.body), yes: plain(q.yes || "Yes"), no: plain(q.no || "Cancel"),
        async answer(ok, current) {
          const now: State = clone(current || {});
          if (!Array.isArray(now.sessions)) now.sessions = [];
          const keep = "active" in now, act = (now as any).active;
          (now as any).active = null;
          engine.setState(now);
          wrote = false; said = null;
          resolve(ok);
          /* the web's .then runs on the next turn of the queue; give it that turn */
          await new Promise((r) => setTimeout(r, 0));
          if (keep) (now as any).active = act; else delete (now as any).active;
          return ok && wrote ? { state: now, said } : null;
        },
      });
    }),
    /* the web redraws after a forced write that took, then says so */
    render: () => { wrote = true; },
    toast: (m: string) => { said = String(m); },
    flushHeldCycleReview: () => {
      if (!engine.releaseHeldCycleReview()) return false;
      reviewReleased = true;
      return true;
    },
  };
  engine = createEngine(host);
  engine.setState(doc);
  return { engine, asks, released: () => reviewReleased };
}
export function settle(state: State, sess: Session): Settled {
  const doc: State = clone(state || {});
  if (!Array.isArray(doc.sessions)) doc.sessions = [];
  const hadActive = "active" in doc;
  (doc as any).active = null;
  const { engine, asks, released } = hostedEngine(doc);
  const s: Session = clone(sess);
  doc.sessions!.push(s);
  doc.sessions!.sort((x, y) => (x.startedAt as number) - (y.startedAt as number));
  let cycleFinished = false;
  try { cycleFinished = !!engine.settleSession(s); }
  catch (e) { console.warn("Element 26: settling the session failed; it is saved as logged", e); }
  if (!hadActive) delete (doc as any).active;
  return { state: doc, session: s, cycleFinished, reviewReleased: released(), asks };
}

/* ON OPEN: the web runs recomputeCycle() every time it opens, which releases a review held
   for the cycle's last rest day once that day has come. The phone does the same part of
   it: the new state if a review was released (show S.lastReview), else null. */
export function releaseHeldReview(state: State): State | null {
  if (!state || !(state as any).reviewPending) return null;
  try {
    const doc: State = clone(state);
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    const hadActive = "active" in doc, act = (doc as any).active;
    (doc as any).active = null;
    const engine = createEngine({});
    engine.setState(doc);
    if (!engine.releaseHeldCycleReview()) return null;
    if (hadActive) (doc as any).active = act; else delete (doc as any).active;
    return doc;
  } catch { return null; }
}
