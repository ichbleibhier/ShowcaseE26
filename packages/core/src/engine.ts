/* THE WEB APP'S TRAINING ENGINE, FOR THE NATIVE APP.

   engine.generated.js is index.html's own code, cut out by tools/native/extract-engine.mjs
   and proven equal to the web app by tests/specs/engineparity.mjs. This file only gives it
   types. Use it for anything the web app decides: today's workout, targets, warm-ups, rest,
   records, grades, stalls, deloads. The hand ports beside it (strength.ts, sets.ts,
   schedule.ts) stay for the small pure helpers the app already uses.

   const engine = createEngine({ saveQuiet: () => store.markDirty() });
   engine.setState(state);              // after every load, pull or edit
   engine.overloadTarget("pushA", entry);

   The engine reads and may tidy the state you hand it, exactly as the web app does (it
   creates an empty S.quiet, for one). The host's save then keeps that. */
// @ts-ignore: generated plain JavaScript, typed below
import { createEngine as create, ENGINE_ROOTS as ROOTS } from "./engine.generated.js";
import type { Entry, Session, SetRecord, State } from "./types.ts";

/* Side effects the web performs while it computes. Each is called if given, else skipped. */
export interface EngineHost {
  persist?: () => void;
  save?: () => void;
  saveQuiet?: () => void;
  toast?: (message: string, ...rest: unknown[]) => void;
  render?: () => void;
  queueSync?: () => void;
  /* the web's yes/no sheet, when a load about to be written looks wrong. Without it the
     answer is no: the plan is left alone. */
  askConfirm?: (q: { title: string; body: string; yes: string; no: string }) => Promise<boolean>;
  /* the web shows a held end-of-cycle review here; without it the review stays pending */
  flushHeldCycleReview?: () => boolean;
}
/* Return shapes are the web app's own; they are documented where each function lives in
   index.html, and kept loose here so a change there is not a compile error here first. */
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Engine {
  setState(state: State): void;
  getState(): State;
  todaysWorkoutId(): string | undefined;
  cycleSlots(): Any;
  cycleProgress(): Any;
  overloadTarget(workoutId: string, entry: Entry, anyDay?: boolean, occurrence?: number): Any;
  /* The web's "Beat" line as HTML (<div>, <span class>, <b>, entities); "" when there is
     nothing to beat or the person turned tips off. */
  overloadTipHTML(workoutId: string, entry: Entry, anyDay?: boolean, occurrence?: number): string;
  rpeTargetFor(entry: Entry, setIndex: number): Any;
  entryWarmups(entry: Entry): boolean[];
  setIsWarmup(entry: Entry, setIndex: number): boolean;
  warmupKindFor(entries: Entry[], index: number): string | null;
  warmupPlan(entry: Entry, kind: string | null, ctx?: Any): Any[];
  buildRecordBook(): Any[];
  recordsInReach(book: Any[]): Any[];
  bestEverFor(exerciseName: string, upToEntry?: Entry, upToSet?: SetRecord): Any;
  detectPR(exerciseName: string, set: SetRecord, entryIndex: number, setIndex: number): Any;
  sessionPRs(session: Session): Any[];
  lastGradedFor(workoutId: string): Session | null;
  gradeFor(fraction: number): string;
  gradeBand(): { up: number; hold: number };
  stallVerdict(exerciseName: string, workoutId: string): Any;
  deloadActive(): boolean;
  deloadDue(): Any;
  restTargetFor(entry: Entry, set: SetRecord): Any;
  /* Everything index.html's finishWorkout() does once the session is in S.sessions and no
     longer active: records (set.pr), stalls, session.progression (msg and sub are the web's
     own words; auto true when it was written into the plan), loadCuts, planSync, flags,
     session.quality (the grade card) and the cycle. Returns true if it finished the cycle.
     tests/specs/finishparity.mjs proves it leaves the state exactly as the web app does. */
  settleSession(session: Session): boolean;
  sessVolume(session: Session): number;
  /* Starting a workout, as index.html startWorkout() builds S.active.entries: the plan's
     slots for a day (alternatives chosen, waves and percentages resolved) and the rows made
     from them, every prescription frozen (setReps, setLoads, setPcts, warmups, sideMode...). */
  planSlotList(workoutId: string): Any[];
  activeEntriesFor(slots: Any[], side: string): Any[];
  /* the remembered bodyweight switch on those rows (bwOn, and the load it adds) */
  applyRememberedBodyweight(entries: Any[]): void;
  startSideFor(workoutId: string): string;
  /* The one line the web's finish celebration puts under the score ({kind, title, sub}),
     or null when the session produced nothing worth a headline. */
  sessionHeadline(session: Session, quality: Any): { kind: string; title: string; sub: string } | null;
  /* the colour the web gives a score (0..1): its ramp of the three verdict colours */
  gradeColor(pct: number): string;
  /* A held end-of-cycle review (S.reviewPending) whose rest day has now come: clears the
     flag and returns true. The web then shows S.lastReview; the phone shows its own. */
  releaseHeldCycleReview(): boolean;
  /* Write a load into the plan (index.html applyProgression). A load more than 2.5x what is
     on record is not written: askConfirm is asked, and on yes it is written with force. */
  applyProgression(name: string, to: number | string, why: string | null, reason: Any, opts?: Any): boolean;
  /* The words the web's end-of-cycle review uses for its figures. */
  fmtLoad(v: number | null): string;
  fmtDateShort(d: Any): string;
  fmtHours(h: number): string;
  hurtDays(h: Any): string;
  hurtAreaName(where: string): string;
  aiTrim(s: string, n?: number): string;
  tracksWeight(): boolean;
}
export const ENGINE_ROOTS: readonly string[] = ROOTS;
export function createEngine(host: EngineHost = {}): Engine { return create(host); }
