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
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/* THE ENGINE'S CLOCK. Every "now" the copied code reads (Date.now(), new Date()) comes from
   nowMs when it is given: weeks into the plan, today's day key, the stamp on an undo. Pass
   it at creation or change it with engine.setClock(); without one the engine reads the
   device clock, as the web app does. The local day is the runtime's own time zone. */
export interface EngineClock {
  nowMs?: (() => number) | null;
}
/* index.html convertPairsPlan(): plain sets read as left/right pairs, "alt" (each row was
   one side, taken in turn) or "both" (each row was both sides). */
export interface PairsPlan {
  mode: "alt" | "both";
  startSide: "L" | "R";
  wasSets: number;
  nowSets: number;
  pairs: Any[];
  notes: Any[];
  [k: string]: Any;
}
/* Return shapes are the web app's own; they are documented where each function lives in
   index.html, and kept loose here so a change there is not a compile error here first. */
export interface Engine {
  setState(state: State): void;
  getState(): State;
  /* the clock for every later call (null: the device clock) */
  setClock(nowMs: (() => number) | null): void;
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

  /* ---- E0 family 1: session rules (tests/specs/sessionparity.mjs) ---- */
  /* One row of a session built from a plan slot, every prescription frozen (index.html
     planEntry; activeEntriesFor calls it per slot). side: the session's opening side. */
  planEntry(slot: Any, isFinisher: boolean, wi: number, chosenList: Any[], side: string): Any;
  /* What set si of a row asks for: {reps, rpe, match, why, tech, ...} (the set's own
     target, a wave's week, a percentage, a rebuild's restart). Reads the plan and history. */
  setPrescription(entry: Entry, setIndex: number): Any;
  /* Is this row logged left and right (a one-limb movement)? */
  entryPerSide(entry: Entry): boolean;
  /* The sides set si holds, in the order they are done: [], ["L"], ["R"], ["L","R"], ["R","L"]. */
  pairSidesOf(entry: Entry, setIndex: number): ("L" | "R")[];
  /* Should the session editor offer to turn this row's plain sets into pairs? */
  pairsConvertDue(entry: Entry, session: Session): boolean;
  /* Both readings of plain sets as pairs, before either is chosen (nothing is written). */
  convertPairsPlan(entry: Entry, mode: "alt" | "both", startSide: "L" | "R"): PairsPlan;
  /* Write a reading into the row (mutates entry; keeps the old sets in entry.preConvert,
     stamped with the clock, for undoPairsPlan). */
  applyPairsPlan(entry: Entry, plan: PairsPlan): boolean;
  undoPairsPlan(entry: Entry): boolean;
  /* Swap row ei of S.active for another movement. Logged sets stay with the old movement
     and the rest move to a new row after it (then S.active.focusIdx points at it); a half
     of a superset with logged sets, or a row with every set logged, is refused (false,
     with the web's words through the toast cut). Mutates S.active. */
  applySwap(entryIndex: number, newName: string, cue?: string | null, why?: string | null): boolean;
  supersetInfo(entries: Entry[], index: number): { role: "first" | "second"; partner: string | null } | null;
  /* the two rows of a superset as indices, or null */
  supersetPair(entries: Entry[], index: number): { a: number; b: number } | null;
  /* rounds of the superset starting at row i (the longer of the two) */
  supersetRounds(session: { entries: Entry[] }, index: number): number;
  /* The plan's rows for comparing a session against: planSnapOf(planSlotList(workoutId)). */
  planSnapOf(slots: Any[]): Any[];
  /* Put a live session's rows in the plan's order and repair superset pairs (mutates the
     session, its focusIdx and restTimer.e; appends {k:"edit"|"order",...} to news).
     true when anything moved. */
  planOrderFix(session: Any, planRows: Any[], news: Any[], catchUp?: boolean): boolean;
  /* The stored session the web's editor opens (the same object, edited in place), or null. */
  sessionForEditor(id: string): Session | null;

  /* ---- E0 family 2: rest days and check-ins (tests/specs/restparity.mjs) ----
     "Today" is the engine clock's local day (setClock). Dates are "YYYY-MM-DD". */
  /* Spend one of this cycle's rest credits on a date (S.restDays, S.restLog; lifts a
     tombstone). false when already a rest or no credit is left. */
  takeRestDay(date: string): boolean;
  /* Give the credit back; alsoUnlog: "I did not rest that day" (also out of S.restLog,
     tombstoned in S.restDeleted so a sync does not bring it back). */
  releaseRestDay(date: string, alsoUnlog?: boolean): void;
  /* A training day nobody trained (S.skipLog), and taking that back. */
  takeSkipDay(date: string): boolean;
  releaseSkipDay(date: string): void;
  /* Is one of the cycle's rests owed right now? (floating plan: any credit left) */
  restOwedNow(): boolean;
  /* Does the plan put a rest on today (pinned week or the rotation), not trained yet? */
  scheduledRestToday(): boolean;
  /* a rest taken today, or one scheduled */
  isRestToday(): boolean;
  /* a rest is due but today is already trained: it is due tomorrow */
  restDueNotToday(): boolean;
  restCreditsLeft(): number;
  restDaysThisCycle(): string[];
  /* rests are credits to spend any day (prefs.restMode "floating") rather than positions */
  restsFloat(): boolean;
  /* Tonight against a fixed wake time (S.wakeTime, S.sleepTarget): times are ms. startAt
     defaults to the clock. Needs S.wakeTime (else see sleepProjection). */
  sleepWindow(workoutId: string, startAt?: number): {
    wake: number; bedtime: number; latestEnd: number; latestStart: number; dur: number; fits: boolean; overBy: number };
  /* Is it the hour to ask about sleep (prefs.sleepTime to 04:00, unless turned off)? */
  sleepWindowNow(): boolean;
  /* No wake time: when you would get up if you started now (or at startAt). */
  sleepProjection(workoutId: string, startAt?: number): Any;
  /* What to drop, from the end, so a session fits the window. */
  trimForSleep(workoutId: string, win: Any): { keep: Any[]; drop: Any[] };
  /* No energy check-in for today yet. */
  energyDue(): boolean;

  /* ---- E0 family 3: plan editing (tests/specs/planparity.mjs) ----
     Each writes S as the web does; the host saves (the save/queueSync/render cuts). */
  /* The plan builder (writes nothing): answers {goal, days 2-6, minutes, gear, level,
     eat, trainingWeeks, priority[], protect[], sex, bodyweight} -> {program, split,
     meso (start = the clock), report}. */
  buildPlan(answers: Any): { program: Any; split: Any; meso: Any; report: Any };
  /* Put a built plan in force: program, custom split, meso, cycle restarted, setup from
     the answers, a "built" row in S.planLog. false when it is not a built plan. */
  adoptBuiltPlan(built: Any): boolean;
  /* A split of nDays training days and nRests rests spread through the rotation. */
  buildCustomSplit(nDays: number, nRests: number, names?: string[] | null): Any;
  /* the split in force ({id?, name, days:[{id,name}], layout?, ...}) and its name */
  currentSplit(): Any;
  splitName(): string;
  /* Switch to a built-in split (SPLITS id, e.g. "ppl6", "ul4"): days present in both
     keep their exercises, the cycle restarts, the change is logged. */
  switchSplit(id: string): void;
  /* Reorder the rotation: every training day once plus at most 5 "rest". false (state
     untouched) when a day is missing or too many rests. clearSplitLayout: back to the
     split's own order. */
  setSplitLayout(layout: string[]): boolean;
  clearSplitLayout(): void;
  /* Put back the S.planLog change stamped `at` (its .at): {ok, done, missing} or
     {ok:false, why:"gone"|"missing"}. Logs the revert. */
  planRevert(at: number): { ok: boolean; done?: number; missing?: number; why?: string };
}
export const ENGINE_ROOTS: readonly string[] = ROOTS;
export function createEngine(host: EngineHost = {}, clock: EngineClock = {}): Engine { /* the generated JS infers plain strings where Engine names literal unions */ return create(host, clock) as unknown as Engine; }
