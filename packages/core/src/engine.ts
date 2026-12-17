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
export interface BodyT3 {
  rec: number; recNote: string; fat: number; fatWord: string; ready: string[]; readyN: number; total: number;
  sentence: { l1: string; l2: string }; sub: string[]; workouts: string; nextName: string;
  next: { name: string; line: string; rows: { g: string; name: string; pct: number }[] } | null;
  week: { days: { label: string; sets: number; on: boolean }[]; sets: number; workouts: number };
  fatSeries: number[];
  weight: { latest: number; unit: string; delta: number | null; since: string; series: number[] } | null;
}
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
  /* the person's name where the web reads its profile list (the plan document's title); "Me" without it */
  profileName?: () => string;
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
  /* LANE AS, adaptive scheduling (index.html, docs/native/scheduling/DESIGN.md). Shapes are the web's. */
  fillMissedRestDays(now?: number): number;
  recomputeCycle(announce: boolean): boolean;
  schedMode(): "days" | "order";
  schedHelpOn(): boolean;
  schedHabit(): "ask" | "letgo" | "fit";
  schedMissed(): { date: string; workoutId: string }[];
  schedOffer(): Any;
  schedPreview(k: string): Any;
  schedApply(k: string): Any;
  schedUndo(id: string): boolean;
  schedUndoable(): Any;
  schedCanUndo(row: Any): boolean;
  schedAuto(): Any;
  schedCoverage(): Any;
  schedPatterns(): Any[];
  schedDismiss(key: string, n?: number): void;
  schedMovePlan(dow: number): Any;
  schedApplyMove(dow: number): Any;
  schedSetMode(mode: "days" | "order"): boolean;
  schedCanPin(): boolean;
  schedMainMuscles(workoutId: string): string[];
  schedRows(): Any[];
  schedWeekday(day: string): string;
  schedCloseWeek(): boolean;
  schedNextTraining(): { day: string; wid: string } | null;
  schedDayAdd(day: string, n: number): string;
  /* decision 22b: one calendar week planned against done; the dry run for existing data */
  schedWeekReport(mondayDay?: string): { week: string; planned: number; done: number; missed: Any[]; say: string; madeUp: number };
  schedReconcilePreview(): Any;
  schedRevertRepair(id: string): boolean;
  schedRepairNow(): boolean;
  schedMondayMs(at?: number): number;
  /* lane FG: the rest-day soreness check and the weigh-in line on Today (index.html soreDueHTML, weighDueHTML) */
  domsDueToday(): string[];                    // muscle keys whose check is due today (not yet answered or skipped)
  domsCheckOpen(): boolean;                    // the hour's window has opened
  domsCheckTime(): string;                     // "HH:MM", learned from the first answer
  domsCheckTimeLearn(): string | null;         // the first answer sets the hour; null when it was already known
  domsCheckMin(): number;
  domsRemindFor(day: string, strict?: boolean): string[];
  soreWrite(g: string, v: number | null, by?: string): void;
  soreSkipMark(list: string[]): number | void;
  bodyLogDue(kind: "weight" | "tape"): null | { kind: "weight" | "tape"; every: number; since?: number; first?: boolean; due: boolean; over: number; learned?: boolean; last?: Any };
  bodyDueLine(d: Any): string;
  rbDays(n: number): string;
  gName(g: string): string;
  /* the muscle groups themselves, keyed as the app keys them (chest, lats, quads...) */
  GROUPS: Record<string, Any>;
  reminderText(forTomorrow?: boolean): { title: string; body: string };
  sessionNameFor(forTomorrow?: boolean): string | null;
  SORE_WORDS: string[];
  SORE_BY_PEAK: string;
  /* lane FG: fixing a past session (index.html setEditSaved, renderSessEditor, the History delete) */
  sweepSessionPRs(sess: Session): Any;
  scoreWorkout(sess: Session): Any;
  suppressFromSession(sess: Session): { flags: number; reverted: number; stuck: number };
  unsuppressFromSession(sess: Session): number;
  sideTarget(entry: Entry, setIndex: number, side?: "L" | "R"): Any;
  bwSeedSet(entry: Entry, set: Any): void;
  /* lane FG: every session on a lift, oldest first: {at, date, gym, add, top {w, reps, rpe}, sets, reps, vol, hurt, why, from} */
  liftSessions(name: string): Any[];
  /* lane FG: the whole plan as one HTML document (index.html buildPlanHTML; downloadPlanDoc saves it as .doc) */
  buildPlanHTML(): string;
  /* lane FG: research picked for this reader, from the log on this device (index.html researchPicks); [] when the switch is off */
  researchPicks(sorted: Any[], sig?: Any): { p: Any; why: string }[];
  researchSignals(): Any;
  researchPersonalOn(): boolean;
  /* lane FG: the web's whole exercise library, {slot: [{name, gear, cue}]} */
  EX_LIBRARY: Record<string, { name: string; gear: string; cue: string }[]>;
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
  /* The web's starter programme for a new profile: buildProgram(DEFAULT_SPLIT, "full",
     "intermediate"). */
  defaultProgram(): Any;
  /* Reorder the rotation: every training day once plus at most 5 "rest". false (state
     untouched) when a day is missing or too many rests. clearSplitLayout: back to the
     split's own order. */
  setSplitLayout(layout: string[]): boolean;
  clearSplitLayout(): void;
  /* Put back the S.planLog change stamped `at` (its .at): {ok, done, missing} or
     {ok:false, why:"gone"|"missing"}. Logs the revert. */
  planRevert(at: number): { ok: boolean; done?: number; missing?: number; why?: string };

  /* ---- E0 family 4: Body (tests/specs/bodyparity.mjs) ----
     Read-only, except that hurtLog()/trainPrefs create an empty S.hurts / S.prefs as the
     web does. Pass the engine clock's own time to computeBodyAnalysisAt: its check-in,
     niggle and week reads take "now" from the clock (setClock). Group keys are the web's
     muscle keys (Object.keys(analysis.lm)). */
  /* The Body tab's whole reading at `now` (ms), no draw cache: {now, win, lm, wk, prevWk,
     fat, rec, grow, inj, vol, projected, midCycle, planDays, state, totals, modInfo, rwk,
     cyc, weak}. The web's bodyAnalysis() is this at its draw time. */
  computeBodyAnalysisAt(now: number): BodyAnalysis;
  /* A muscle's landmark calibration (S.lmCal, off with prefs.lmNoCal): factors 1 when none. */
  landmarkCalibration(group: string): {
    mev: number; mav: number; mrv: number; blocks: number; w: number; off?: boolean; label?: string; note?: string };
  /* How far to trust that muscle's landmarks: k "population" | "partial" | "personal". */
  landmarkConfidence(group: string): { k: string; w: number; blocks: number; pct: number; label: string; note: string };
  /* The verdict line at the top ({level, dot, title, line, advice, ...}); bodyStatusNow
     also knows today was trained or is a rest (trained / resting, other advice). */
  bodyStatus(A: BodyAnalysis): Any;
  bodyStatusNow(A: BodyAnalysis): Any;
  /* The four number tiles ({key, label, val, note?}) and the recovery/tiredness/load tiles
     ({key, label, val, pct, color, note, sub?, term}). */
  bodyTiles(A: BodyAnalysis): Array<{ key: string; label: string; val: string; note?: string }>;
  bodyRecoveryTiles(A: BodyAnalysis): Any[];
  /* The fact rows the tab can jump to, and the (at most three) things to know from them.
     notices: the reminders' HTML on the web; pass "" (or a string with data-n="N"). */
  bodyFactRows(A: BodyAnalysis): BodyFactRow[];
  bodyKnowRows(rows: BodyFactRow[], notices?: string): BodyFactRow[];
  bodyTrends(): { key: string; at: number; fat: number; sets: number; sleep: number | null }[];
  trendWord(vals: (number | null)[], goodDown?: boolean): { word: string; arrow: string; color: string };
  bodyT3Model(A: unknown, st?: unknown): BodyT3;
  /* The newest weigh-in in the user's unit, or null; every reading, newest first
     ({d, w?, t?, measurements...}); the weekly-mean trend ({now, then, delta, pct, n}) or null. */
  bodyWeightNow(): number | null;
  bodyLogList(): Array<{ d: string; w?: number; [k: string]: Any }>;
  weightTrend(): { now: number; then: number; delta: number; pct: number; n: number } | null;
  /* The check-ins of the last n local days, newest first; the recovery modifier the
     landmarks use ({mod, why[], days, window} or {thin:true, have, need}). */
  checkinsOver(nDays: number): Any[];
  recoveryModifier(): Any;
  /* Today's readiness for one muscle (suggests dropping sets; changes no landmark). */
  readinessToday(A: BodyAnalysis, group: string): Any;
  /* Open niggles (not settled, mentioned in the last four weeks), newest first; the whole log. */
  activeHurts(): Any[];
  hurtLog(): Any[];
  /* Which week of the plan the clock is in ({week, of, raw, cycle}) or null. */
  planWeekNow(): { week: number; of: number | null; raw: number; cycle: number } | null;
  unitWord(): "kg" | "lb";

  /* ---- E0 family 5: share snapshot (tests/specs/shareparity.mjs) ----
     Only the snapshot. Making, listing and revoking a link stay outside the engine. */
  /* The share options in force (S.shareOpts, defaults filled): days and each extra. */
  shareOpts(): ShareOpts;
  /* Store one option (S.shareOpts[k] = v; the host saves and syncs: save/queueSync cuts). */
  setShareOpt(k: keyof ShareOpts, v: boolean | number): void;
  /* What a coach link carries, built from the allowlist. opts override shareOpts();
     displayName is used only when S.setup.name is empty (never an account id); analysis
     is a computeBodyAnalysisAt result, a function returning one, or null (then read at
     `at`). body/sleep/injuries/notes are present only when switched on. */
  buildShareSnapshot(opts: Partial<ShareOpts> | null, at: number, displayName: string,
    analysis?: BodyAnalysis | (() => BodyAnalysis) | null): ShareSnapshot;

  /* ---- E0c: the workout screen's helpers (tests/specs/engine3parity.mjs) ----
     `en`/`entries` are rows in the web's session shape (index.html S.active.entries): the
     plan's fields at the top (perSide, startSide, superset...), sets[] of {weight, reps,
     rpe, done, at, sides?: {L?, R?}, oneSide?}. */
  /* The sides this set is to be logged on, in order ([] for a two-limb movement; only an
     explicit oneSide narrows it). */
  pairSidesWanted(en: Any, si: number): Array<"L" | "R">;
  /* What each wanted side holds, what is missing before the pair can be ticked ("L reps",
     "R effort": effort only while rpeTracked()), and the one load when the sides agree.
     NOTE: like the web it creates an empty sides.L / sides.R on `en` (sideTarget); pass a copy. */
  pairFacts(en: Any, si: number): PairFacts;
  /* Every side the set holds is ticked (true for a set that is not a pair). */
  pairDone(en: Any, si: number): boolean;
  /* Anything typed or ticked on either side of a paired set. */
  setPairHasAnything(en: Any, si: number): boolean;
  /* The sets in the order they are done: a superset round by round. */
  sessionOrder(entries: Any[]): Array<{ ei: number; si: number }>;
  /* Does ticking this set start the rest? Not the first side of a pair, not the first
     movement of a superset round while its partner has a set that round. */
  endsRound(entries: Any[], ei: number, si: number): boolean;
  /* Something follows this set in the running order; a later set is already ticked
     (the top-level tick, as the web reads it). */
  setsRemainAfter(entries: Any[], ei: number, si: number): boolean;
  doneAfter(entries: Any[], ei: number, si: number): boolean;
  /* Per row: null, or {letter "A".., pos 1|2, of 2, partner name}. */
  supersetMap(entries: Any[]): Array<{ letter: string; pos: 1 | 2; of: 2; partner: string } | null>;
  /* Effort is asked for unless prefs.rpe is false. */
  rpeTracked(): boolean;
  /* The pause between the sides of a pair (en.sideRest, 0 to 180 s; 0 = none). */
  sideRestFor(en: Any): number;
  /* "LEFT arm", "RIGHT leg", "LEFT side", "LEFT arm on top" (style "cross"); limbWord:
     "arm" | "leg" | "side" for a movement's name. */
  sideFull(style: string | null, side: "L" | "R", name: string): string;
  limbWord(name: string): string;
  /* The rule a set is held to, stamped on the set as `gov` when it is ticked:
     "lp" | "weaker" | "deload" | "rebuild" | "ease" | null. */
  setGovernor(entry: Any, si: number): "lp" | "weaker" | "deload" | "rebuild" | "ease" | null;

  /* ---- E0c: the plate line ----
     total: the load in the box (string or number) in the user's unit. sess: the session
     (its gymId picks the gym's own plates); omit for S.active. */
  /* null when it does not apply or cannot be said; else the plates on ONE side, heaviest
     first. platesOnly: the box holds the plates only (prefs.barMode not "total"). */
  plateBreakdown(total: number | string, name: string, sess?: Any): PlateBreakdown | null;
  /* "45 lb bar + 2×45 + 10 a side" (with " (1.2 lb a side short)" when inexact), or "". */
  plateLine(total: number | string, name: string): string;
  /* What the app still needs to count plates ({miss: ["what your bar weighs", ...], eq})
     or null (nothing missing, or nothing to count). */
  plateGapFor(name: string, total: number | string): { miss: string[]; eq: string } | null;
  /* The web's sentence for that gap, plain text: "No plate count for 135 lb yet." */
  plateGapSay(gap: { miss: string[]; eq: string } | null, total: number | string, name: string): string;

  /* ---- E0c: switching a movement ---- */
  /* The library's shortlist for a station movement (free weights first, then other
     stations; [] for free weights or a name it does not know). Rows of EX_LIBRARY. */
  swapOptionsFor(name: string): Array<{ name: string; gear: string; cue?: string; [k: string]: Any }>;
  /* The key two names are the same movement by, for the shortlist (case, spacing,
     punctuation and aliases folded). */
  swapSquash(name: string): string;
  /* The library's coaching line / gear for a movement, or "". */
  libraryCueFor(name: string): string;
  libraryGearFor(name: string): string;
  /* Every movement in your plan (alternates too) and log, sorted, "round 2" rows left out. */
  allExerciseNames(): string[];
  /* "This gym doesn't have it": marks fromName absent at the gym and remembers toName
     (S.gyms; save/queueSync cuts). Nothing for an unknown gym. */
  rememberGymSwap(gymId: string, fromName: string, toName: string): void;

  /* ---- E0c: notes about an exercise (S.exNotes; the Body tab and the grade read them) ---- */
  /* The note kinds the picker offers: {code, weight "hold"|"watch"|"note", label, icon (SVG),
     grade, toPlan?}. */
  exNotePickable(): Array<{ code: string; weight: string; label: string; icon: string; grade: string; toPlan?: boolean }>;
  /* Append a note ({ex, code, text, sessionId, workoutId, set?}); id, at and date from the
     clock. Keeps the newest 800. */
  addExNote(rec: Any): void;
  /* Drop the note on this session's exercise (si null: the whole exercise) or set. */
  removeExNote(sessionId: string, exName: string, si: number | null): void;
  notesForSession(sessionId: string): Any[];

  /* ---- E0c: the plan editor and its log (tests/specs/planlogparity.mjs) ---- */
  /* A row in S.planLog ({at, date, day, kind, name, changes, rule, ...extra}): nothing for
     a no-op, the same row twice inside 10 minutes, or a setting tapped back to its start;
     taps on one setting inside 30 s become one row. Keeps 500. */
  logPlanChange(kind: string, wid: string | null, name: string, changes: Any[], extra?: Any): void;
  /* Every line of `changes` is "a → b" with a and b the same (or the same number). */
  planChangeIsNoOp(changes: Any[] | null | undefined): boolean;
  /* What differs between two versions of an exercise ({field, key, from, to}), its
     alternating partner included. */
  planDiff(a: Any, b: Any): Array<{ field: string; key: string; from: string; to: string }>;
  /* The photographs a revert puts back: one exercise's fields, a movement added, one removed. */
  planSnapOne(wid: string, e: Any, keyAfter?: string): Any;
  planSnapAdd(wid: string, name: string): Any;
  /* Where a movement sat ({wid, key, pos}): what a reorder puts back. */
  planSnapPos(wid: string, name: string, i: number): Any;
  planSnapGone(wid: string, e: Any, i: number): Any;
  /* The exercise editor's Save: idx < 0 adds `ne` to the day; else replaces the exercise
     `e` (as the editor opened it) at idx. A rename sweeps the log and registers an alias.
     Logs "add"/"edit" with a photograph. The host saves. */
  commitExEdit(wid: string, idx: number, e: Any | null, ne: Any): void;
  /* The editor's Delete: photographed, spliced out, logged "remove". */
  removePlanEx(wid: string, idx: number): void;
  /* Up (-1) or down (+1) one place; logs "move" ({dir, pos, of}; no photograph on the web).
     idx must name an exercise of the day. */
  moveEx(wid: string, idx: number, dir: -1 | 1): void;

  /* ---- E0c: the advice stack (tests/specs/notesparity.mjs) ----
     Each is null (nothing to say) or {k, act, label, line, body}: label is plain text; line
     is plain text unless raw is true (focusNote: a <button> or <b> around the exercise
     name, and the grade chip in tag); body is the web's HTML (buttons included).
     ruleNotes gives a list. act: the note asks something of you. */
  deloadNote(): TodayNote | null;
  sleepNote(workoutId: string): TodayNote | null;
  asymNote(): TodayNote | null;
  focusNote(workoutId: string): TodayNote | null;
  ruleNotes(): TodayNote[];
  /* The whole stack in the web's order: deloadNote, sleepNote, asymNote, focusNote, then
     ruleNotes, empty ones left out. */
  todayNotes(workoutId: string): TodayNote[];
  /* ---- the plan reader (lane PI, owner decision 8). index.html "THE IMPORTER" ----
     The proxy's address and the model the app asks for; the request is built by
     mobile/src/lib/planimport.ts exactly as index.html aiCall builds it. */
  AI_PROXY: string;
  AI_MODEL: string;
  /* stage 1, screening: is this a usable training plan at all */
  aiCheckPrompt(): string;
  AI_CHECK_SCHEMA: Any;
  /* stage 2, reading the plan into the schema's document */
  aiSystemPrompt(): string;
  AI_PLAN_SCHEMA: Any;
  /* the quiet third pass: names the database did not know, matched to its own */
  aiMatchPrompt(): string;
  AI_MATCH_SCHEMA: Any;
  /* the reading screen's stages, {k, s}: step 0 is the screening call */
  AI_STEPS: Array<{ k: string; s: string }>;
  /* retries of a transient failure (a dropped connection, a 5xx; never a 429), and the wait before each */
  AI_RETRY_MAX: number;
  AI_RETRY_DELAYS: number[];
  /* the proxy's own per-address limit (as opposed to the provider's quota) */
  aiOwnRateLimit(body: Any): boolean;
  /* the document and the answers to the questions -> {program, customSplit, splitId, warnings,
     attention, matches, meta, prefs, stated, ...}; throws "There were no training days in that." */
  aiPlanToProgram(doc: Any, answers?: Record<string, Any>): ImportResult;
  /* the questions this document leaves open, each {id, title, sub, detected, type?, options?,
     rec?, def?, picks?, when?(answers)} */
  aiBuildQuestions(doc: Any, result: ImportResult): ImportQuestion[];
  aiQNum(v: Any, fallback: Any): Any;
  aiCleanName(n: Any): string;
  aiKnownName(n: Any): boolean;
  aiSnapName(n: Any): string;
  canonEx(n: Any): string;
  aiApplyPrefs(p: Any): void;
  /* onboarding's adoption of an imported plan or a bare program / export file */
  adoptImportedPlan(d: Any): boolean;
  notePriorWeeks(weeks: number): boolean;
  levelToWeeks(level: Any): number;
  invalidateTableOrigin(): void;
  invalidateMultiDay(): void;
  applySplit(): void;
  todayStr(): string;
  dayName(id: string): string;
  /* lane DT, Your data (owner decision 10): the web's history CSV (buildCSV), the backup
     object and its file text (backupObject, payload: BACKUP_FIELDS, no sync token, the e26
     stamp), the import check and merge (backupLooksReal, mergeBackup), and the pieces of
     adoptBackup the phone repeats (defaultState, inferCycleStart, recomputeCycle,
     rebuildStalls). adoptBackup itself cannot be copied: its migrate() reaches btoa. */
  buildCSV(): string;
  backupObject(): Any;
  payload(): string;
  backupLooksReal(d: unknown): boolean;
  mergeBackup(into: Any, d: Any): { added: number; updated: number; kept: number };
  defaultState(): Any;
  inferCycleStart(newestMs: number): number;
  recomputeCycle(announce?: boolean): void;
  rebuildStalls(): void;
  /* ---- lane FW, the workout screen ----
     A lift that counts you: the figure the box adds (0 for a plain box or assisted work),
     the stored total said as what you add ("15"), a total said as "bw+15", where the added
     load goes ("on the belt" | "in your hands"), the dumbbell a hand, a lift on a belt. */
  bwBoxOn(entry: Any): number;
  bwBoxText(bw: number, total: Any): string;
  bwTotalOf(bw: number, n: Any): number;
  entryBwOn(entry: Any): number;
  bwLoadText(bw: number, total: Any, withUnit?: boolean): string;
  addedLoadWhere(name: string): string;
  handLoadSay(name: string, added: number, short?: boolean, sess?: Any): string;
  onBeltMove(name: string): boolean;
  /* The load set si offers (a belt on the plates at today's weight), from the row and last
     time's sets (lastSetsFor). */
  planLoadPh(entry: Any, last: Any, si: number): string;
  lastEntryFor(workoutId: string, name: string, anyDay: boolean, occ: number): Any;
  lastSetsFor(workoutId: string, name: string, anyDay: boolean, occ: number, startSide?: Any): Any;
  sharedAcrossDays(name: string): boolean;
  /* The card's hint line, HTML ("bw+15 lb · last time bw+15 × 6, 7, 7" then "Why?" and why). */
  exHintHTML(entry: Any, last: Any, why: string): string;
  /* Adding a movement to today's session: the web's suggestion ({sets, reps, rpe, rest, why})
     for a name at position atIdx of a day; counting you on it (bwRemembered / isBodyweightMove,
     then bwApply(row, true, 0, {seedBlank: false})). */
  suggestProgramming(wid: string, name: string, atIdx: number): { sets: number; reps: string; rpe: string; rest: number[] | null; why: string };
  bwRemembered(name: string): boolean;
  isBodyweightMove(name: string): boolean;
  bwApply(entry: Any, on: boolean, wNow: number, opts?: { seedBlank?: boolean }): boolean;
  /* The session's order after moving row i one place (dir -1 / +1), a superset as one block:
     old indexes in their new order, or null when it is already at that end. */
  entryOrderAfterMove(list: Any[], i: number, dir: number): number[] | null;
  entryIsDone(entry: Any): boolean;
  /* The travel sheet: each row of S.active against the kit in the room ({i, en, keep,
     started?, need, to?, stuck?}), and applying it (rows switched; S.active.gymPlan,
     travelGear written). */
  travelPlan(gear: string[]): Any[];
  applyTravel(gear: string[], rows: Any[]): Array<{ i: number; from: string; to: string }>;
  trainPrefs(): Any;
  TRAVEL_GEAR: Array<{ k: string; t: string }>;
  TRAVEL_PRESETS: Array<{ k: string; t: string; g: string[] }>;
  GEAR_TIERS: Record<string, string[]>;
  /* The start check: today's session is at gym g (S.active.gymId/gymName; the gym's count and
     lastAt), and the movements that gym does not have switched for what you did there before
     (only rows with nothing logged; S.active.gymPlan). g is the gym object inside S.gyms. */
  setSessionGym(g: Any): void;
  applyGymPlan(g: Any): Array<{ i: number; from: string; to: string }>;

  /* ---- COMING BACK FROM A BREAK ("ramp-back", tests/specs/rampback.mjs) ----
     Nothing here changes a program or a past log. A started plan only changes the loads and
     sets prefilled into upcoming sessions, through resolvedProgram, and ends by itself.
     The reading: rmpGlobalGap is days since the last logged session, rmpTier the tier that
     earns (0 nothing, 4 a fresh start), and rmpDetect the whole reading as
     {days, tier, groups, key, trigger} or null when there is nothing to offer.
     rmpShouldPrompt is rmpDetect plus "and this break has not been offered or refused yet";
     rmpBreakDuringRamp is the same for a break taken while a plan was already running, and
     it ends that plan before it answers. */
  rmpEnabled(): boolean;
  rmpGlobalGap(today?: Any): number;
  rmpTier(days: number): number;
  rmpDetect(today?: Any): Any;
  rmpShouldPrompt(today?: Any): Any;
  rmpBreakDuringRamp(today?: Any): Any;
  /* The baseline a lift comes back to: the median top working set of its last three
     sessions in the eight weeks before the break, or null when there is no record. */
  rmpBaseline(exerciseName: string, breakFrom?: Any): Any;
  rmpPrimary(exerciseName: string): string | null;
  rmpCovers(exerciseName: string): boolean;
  /* an exercise name as the app keys it (the plan's baselines are stored under this) */
  nrm(exerciseName: string): string;
  /* The plan. rmpBuild works one out from a reading, a reason ("vacation" | "busy" |
     "sick" | "injured" | "unspecified") and the muscle groups to leave out; it writes
     nothing. rmpStart is the opt-in, and the only call that commits one. */
  rmpBuild(detect: Any, reason: string, excludedGroups?: string[]): Any;
  rmpStart(plan: Any): boolean;
  rmpEnd(status: string): void;
  rmpActive(): boolean;
  rmpWeek(): number;
  /* Finishes a plan whose time is up, or that has nothing left to ramp. Call it where the
     app ticks over; it writes only when something actually changed. */
  rmpTick(): void;
  /* What a finished session does to the plan: stamps it (session.rampBack), moves the
     rotation on and marks the lifts that have reached their baseline. */
  rmpNoteSession(session: Session): void;
  /* The sentences the sheet and the banner say, so the phone and the web cannot describe
     the same plan differently. */
  rmpLede(detect: Any): string;
  rmpPitch(detect: Any): string;
  rmpPreview(plan: Any): string;

  /* =================== THE RELEASE MIGRATION (17 Dec) ===================
     The web sheets the phone had not yet grown, each one's arithmetic rather than its
     markup. Typed loosely where the web's own shape is a plain record the screen walks;
     the point of the surface is that the names exist and are spelled once. */

  /* A NIGGLE. hurtFor reads the open one for a movement, hurtAdd logs or updates it,
     hurtSettle ends it and keeps the record, hurtRemove deletes one written by mistake,
     and clearEntryHurt takes the copy off the running session's entry. */
  HURT_AREAS: Array<{ k: string; t: string }>;
  HURT_LEVELS: Array<{ k: string; t: string; d: string }>;
  HURT_AREA_BY: Record<string, { k: string; t: string }>;
  HURT_LEVEL_BY: Record<string, { k: string; t: string; d: string }>;
  hurtFor(exerciseName: string): Any;
  hurtAdd(exerciseName: string, where: string, level: string, note?: string): Any;
  hurtSettle(id: Any): void;
  hurtRemove(id: Any): void;
  clearEntryHurt(exerciseName: string): void;
  /* The injury question, asked once per gap rather than every launch. It answers with the session
     it is about and the words in its note that looked like an injury, or null when there is nothing
     to ask. It was declared `boolean` here, which is a thing nothing in index.html ever returns. */
  injuryAskDue(): { sess: Session; hit: Any } | null;
  /* The SESSION and whether it is being marked, not one optional answer: it writes the flag onto
     that session and onto the day. Declared here as markInjuryAnswer(answer?), which no caller
     could have got right. */
  markInjuryAnswer(session: Session, marked: boolean): void;

  /* THE BAR UNDER THE LOAD. barAddendFor is what a logged number has to have added to it
     to be a true load; the choices are the racks a person can say they have. */
  BAR_CHOICES_LB: Any[]; BAR_CHOICES_KG: Any[];
  SMITH_CHOICES_LB: Any[]; SMITH_CHOICES_KG: Any[];
  barAddendFor(exerciseName: string): number;
  barDefault(exerciseName: string): number;
  smithBarDefault(): number;
  smithWeight(): number;
  rememberGymGear(patch: Any): void;
  /* A movement logged with the body's weight in it, and putting that right after. */
  /* The keys are the movements picked in the sheet (bwFixMoves names them), not a plan object: both
     of these were declared as taking none and taking a plan, and take the same list of keys. */
  bwFixCandidates(keys: string[]): Any[];
  bwFixMoves(): Any[];
  /* A date string, "YYYY-MM-DD", not a timestamp: it looks for the weigh-in nearest that DAY. */
  bwFixWeightAt(day: string): number | null;
  bwFixApply(keys: string[]): Any;
  bwRemember(exerciseName: string, on: boolean): void;
  /* An extra set, and what kind it is (straight, drop, myo, lengthened partial...). */
  TECHNIQUES: Any;
  setKindOptions(entry: Any): Any[];
  addSetOfKind(entryIndex: number, kind: string, session?: Any): Any;
  lengthenedWhere(exerciseName: string): Any;

  /* VOLUME: what a muscle is getting, whether that is too much, and the cut that fixes
     it. volAck* is the "I know, leave it" acknowledgement and its expiry. */
  MESO_RIR: Any; MAX_SETS_PER_EXERCISE_GEN: number;
  volEntriesFor(muscle: string): Any[];
  volOverSignal(muscle: string): Any;
  volCutRanked(muscle: string): Any[];
  volCutEffect(muscle: string, cuts: Any): Any;
  volEffectSay(effect: Any): string;
  volAckGet(muscle: string): Any;
  volAckSet(muscle: string, value?: Any): void;
  volAckClear(muscle: string): void;
  volAckActive(muscle: string): boolean;
  /* How good the plan is, as the Plan tab's card says it. */
  planQuality(opts?: Any): Any;
  planCheckOpts(): Any;
  buildMinSets(muscle: string): number;
  groupSym(group: string): Any;
  inferExperience(): Any;
  muscleFrac(exerciseName: string, muscle: string): number;

  /* A TRAINING MAX, the wave it drives and the test week that resets it. */
  TM_DEFAULT: Any;
  tmFor(exerciseName: string): number | null;
  setTmFor(exerciseName: string, value: Any): void;
  tmStepFor(exerciseName: string): number;
  tmWanted(exerciseName: string): boolean;
  tmStore(): Record<string, Any>;
  maxStore(): Record<string, Any>;
  setMaxFor(exerciseName: string, value: Any): void;
  est1RM(weight: number, reps: number): number;
  programWeek(): number;
  waveCycleOf(entry: Any): Any;
  testWeeksNow(): Any;
  saveTestWeek(value: Any): void;

  /* RECORDS THAT CANNOT BE RIGHT, and the redaction a report goes out with. */
  badRecordsReport(): Any;
  rescueRedact(text: string): string;

  /* The training week as marks, and the week behind the streak number. */
  streakNow(): Any;
  /* The marks are kept against the week's own date-string key, not a timestamp, and streakMarks
     takes nothing: it hands back the whole map. Both were declared with a weekStartMs. */
  streakMarks(): Record<string, string>;
  markStreakWeek(weekKey: string, kind: "ill" | "away" | "" | null): boolean;

  /* One session as a document. */
  workoutExport(session: Session): Any;
  workoutExportText(session: Session): string;

  /* A paper against this person's own training. (researchById is NOT here: it reads the
     web's cache from localStorage, and the phone has its own.) */
  RESEARCH_APPLY: Any;
  researchApplicable(paper: Any): Any;
  researchMyNumbers(paper: Any): Any;

  /* LANDMARKS: the measured chain, its history, and the words for one. */
  LM_WHY_WORD: Any;
  adjustedLandmarks(atMs?: number): Any;
  landmarkHistory(key: string): Any[];
  landmarkWithoutManual(key: string): Any;
  fmtLandmark(key: string, value: Any): string;
  fmtLandmarkRange(key: string, lo: Any, hi: Any): string;

  /* WHICH MUSCLES A MOVEMENT TRAINS, and a person's own correction to that. */
  MKEYS: string[]; MUSCLES: Any; REGIONS: Any; GROUP_REGIONS: Any;
  muscleSourceOf(exerciseName: string): Any;
  exMuscleRec(exerciseName: string): Any;
  exMuscleStore(): Record<string, Any>;
  exmKey(exerciseName: string): string;
  cleanMuscleMap(map: Any): Any;

  /* A WEAK POINT: the finding, the plan that answers it, and leaving it alone. */
  QUIET_DAYS: number; SEV_WORD: Any;
  muscleMetric(muscle: string, analysis?: Any): Any;
  findingPlan(finding: Any): Any;
  planAnswersFinding(finding: Any): boolean;
  planFixesFor(muscle: string): Any[];
  planFixAnswers(fix: Any, finding: Any): boolean;
  planFixLine(fix: Any): string;
  planFixUntested(fix: Any): boolean;
  applyFinding(finding: Any, choice?: Any): Any;
  easeMap(): Record<string, Any>;
  activeEases(): Any[];
  quietKey(finding: Any): string;
  quietMap(): Record<string, Any>;
  isQuiet(finding: Any): boolean;
  declineCase(finding: Any): Any;
  declinedMap(): Record<string, Any>;

  /* HOW LONG THEY TRAINED BEFORE THIS APP, and what that seeds. */
  PRIOR_CHOICES: Any; DEFAULT_PRIOR_WEEKS: number;
  trainingAgeWeeks(): number;
  experienceWhy(): Any;
  decideForMuscle(muscle: string): Any;
  resnapVolHold(): void;
  seedCalibrationFromHistory(): Any;

  /* A tape measurement in the other unit, and a bar mode changed after the fact. */
  tapeConvertPlan(to: string): Any;
  tapeConvertApply(plan: Any): Any;
  /* The plan is for the whole log, not for one movement: it takes the mode being switched TO and
     nothing else. Applying it needs to know both ends, because what is added one way is taken off
     the other. Declared here as (exerciseName, mode) and (plan), which is neither. */
  barModeConvertPlan(to: string): Any;
  barModeConvertApply(plan: Any, to: string, from: string): number;

  /* A load in the log the plan disagrees with. */
  logFixCandidates(): Any[];
  logFixPlanCandidates(): Any[];
  logFixApply(plan: Any): Any;

  /* THE PLAN FIXES BODY OFFERS, and what each one would do before it is taken. */
  SESSION_SETS_INFO: Any; SESSION_SETS_MAX: number;
  fixCandidates(muscle: string): Any[];
  fixGap(muscle: string): Any;
  fixPlanLabel(fix: Any): string;
  fixProjection(fix: Any): Any;
  balanceProjection(fix: Any): Any;
  /* THIS ONE CANNOT BE CALLED FROM OUTSIDE THE WEB, and the signature said otherwise. It takes the
     INDEX of a weak point, and then reads the chosen route from a module-level `FIX` that only the
     web's own sheet sets, so from anywhere else it finds nothing and does nothing. The function that
     does the work is applyFixPlan(muscle, FIX), which is not extracted. Until it is, a caller outside
     index.html uses applyFinding(idx), which writes the same plan for an under or balance finding. */
  applyOwnFix(weakIndex: number): Any;
  musclesFor(exerciseName: string): string[];
  planEntriesForMuscle(muscle: string): Any[];
  planSessionSets(workoutId: string): Any;
  suggestedDaysFor(muscle: string): Any;
  spreadPlan(muscle: string): Any;
  spreadWhy(muscle: string): string;
  swapCollateral(fix: Any): Any;
  widName(workoutId: string): string;
  deloadDaysLeft(): number;
  deloadHoldsVolume(): boolean;
  queueAfterDeload(fix: Any): void;
  setFixSlot(slot: Any, value: Any): void;
  fracWordsFor(exerciseName: string): string;

  /* One limb or two. */
  sidesOf(entry: Any): Any;
  /* The ENTRY, not its name: it writes cross / uni onto the object it is handed. */
  setSidesFor(entry: Any, want: "" | "side" | "cross"): void;
  sidesLine(entry: Any): string;

  /* SWAPPING A MOVEMENT: the siblings it could become, and the ramp it keeps. */
  slotSiblingsFor(exerciseName: string): Any[];
  suggestRpeRamp(entry: Any): Any;
  rpeSugSkipped(entry: Any): boolean;
  rpeSummary(entry: Any): string;

  /* A PROBLEM REPORT: what is wrong, and what the app can say about itself. */
  REPORT_KINDS: Any; REPORT_WHY: Any; BACKUP_FIELDS: Any;
  reportBlocker(): Any;
  reportDiag(): Any;

  /* The words behind every underlined term. */
  GLOSSARY: Record<string, Any>;

  /* WHAT CHANGED (index.html openWhatsNew). Each entry is {k: the heading, s: the paragraphs},
     and a paragraph may carry <b> markup, so a reader has to run it through rich text rather
     than print it. NEWS_FOR is the version the notes are ABOUT, not the build you are on. */
  NEWS: { k: string; s: string[] }[];
  NEWS_FOR: string;

  /* =================== PRIORITY BLOCKS (index.html openSpecPage) ===================
     A block of weeks spent pushing one or two muscles, with everything else held at a level
     you choose. Every spec* name ending in HTML is the web's own markup and is not here: what
     is here is the judgement, which is arithmetic, and the writes.

     The flow, in the order a person meets it: which muscles are allowed, whether each has
     earned a block, what a pair costs together, what the body says before starting, what each
     setting would do to the rest of the week, the plan that comes out, and then the block
     itself, running, pausable and endable. */
  SPEC_SETTINGS: string[];
  SPEC_SETTING_LABEL: Record<string, string>;
  SPEC_STEPS: string[];
  SPEC_SYSTEMIC_COST: Record<string, number>;
  SPEC_NOT_ALLOWED: Record<string, Any>;
  SPEC_BLOCK_WEEKS: number; SPEC_BLOCK_WEEKS_MIN: number; SPEC_BLOCK_WEEKS_MAX: number;
  SPEC_COOLDOWN_WEEKS: number; SPEC_PER_SESSION_LIMIT: number;
  SPEC_PAIR_KEEP_ALL_MAX: number; SPEC_DRAFT_DAYS: number;
  /* Step 1: the muscles a block may be run on, and whether this one has earned one. `A` is a
     body analysis (computeBodyAnalysisAt). `ok` false comes with `miss`, each entry saying why. */
  specAllowedMuscles(): string[];
  specEligibility(muscle: string, A: Any): { ok: boolean; miss: Any[]; cycles: number; rpe: Any };
  specCooldownLeft(muscle: string): number;
  specRpeCoverage(muscle: string, since: number): Any;
  /* Two at once: what they cost together, and what the body says before you start. */
  /* `why` is one sentence when the pair cannot be run at all; `warns` is a list when it can be run
     but is worth saying something about. One muscle answers with `warn: null` and no `warns`, so a
     caller reads both. `override` marks the one case the owner's prefs.specOverride can force. */
  specPairCheck(muscles: string[]): { ok: boolean; cost?: number; warns?: Any[]; warn?: null; why?: string; blocked?: boolean; override?: boolean };
  specCost(muscles: string[]): number;
  specOverlaps(a: string, b: string): Any;
  specPreCheck(muscles: string[], A: Any): Any[];
  specAvgRir(muscle: string): number | null;
  /* The level everything else trains at: what each setting would do to the week, and the one
     the app would choose. `specApplySetting` changes a block that is already running. */
  specDefaultSetting(n: number, goal: Any): string;
  specSettingPreview(muscles: string[], goal: Any, A: Any): Any[];
  specKeepAllCheck(muscles: string[], goal: Any, A: Any): { ok: boolean; why: string[] };
  specApplySetting(to: string, why: string): Any;
  specBaselineWeekly(muscle: string): number;
  specStartWeekly(baseline: number, n: number, chain: Any, setting: string): number;
  specOtherWeekly(baseline: number, setting: string, chain: Any, opts?: Any): number;
  specStepFor(n: number, goal: Any, setting: string): number;
  specCeiling(n: number, over: number, setting: string): number;
  /* The plan itself, and the days it needs. `opts` takes {setting, weeks, goal}. */
  specPlan(muscles: string[], A: Any, opts?: Any): Any;
  specSessionsNeeded(weekly: number): number;
  /* `st` is that muscle's entry in a running block's `per`, not null: it reads st.target. */
  specSuggestDays(muscle: string, st: Any, A: Any): Any[];
  specCanAddSession(muscle: string, st: Any): boolean;
  specBlockWeeks(weeks?: number): number;
  /* A block that is running, how it is going, and ending it. specActive is null when none is.
     specEnd clears it, so specActive answers null straight after. */
  specActive(): Any | null;
  specIsSpecialized(muscle: string): boolean;
  specSummary(block: Any): Any;
  specStart(plan: Any): Any | null;
  specPause(why: string): Any;
  specResume(): Any;
  specEnd(why: string): Any;
  specGoalChanged(goal: Any): Any;
  specActualVsTarget(muscle: string): Any;
  specDecisionLine(muscle: string, history: Any): string;
  /* The draft, so six steps and a phone ringing cost nothing. Load returns null when there is
     none, and a restarted draft carries `restarted` with the reason: "expired" past a week, or
     "moved" when a cycle closed underneath it and the numbers it was built on went stale.

     There is no specDraftSave here on purpose. The web's reads SPEC_UI, a module-level variable
     only index.html sets, so it would be a function that silently did nothing; the phone writes
     the same S.specDraft shape itself. */
  specDraftLoad(): Any | null;
  specDraftClear(): void;
}
export interface ImportResult {
  program: Record<string, Any>;
  customSplit: { name: string; tag?: string; days: Array<{ id: string; name: string; short?: string }>; layout?: string[]; [k: string]: Any };
  splitId: string | null;
  warnings: string[];
  attention: Any[];
  matches: Array<{ dayId: string; idx: number; given: string; name: string; matched: boolean; auto?: boolean; [k: string]: Any }>;
  meta: Any;
  prefs: Any;
  doc: Any;
  answers: Record<string, Any>;
  [k: string]: Any;
}
export interface ImportQuestion {
  id: string; title: string; sub?: string; detected?: string; type?: string;
  options?: Array<{ v: Any; t: string; s?: string }>;
  rec?: { v: Any; why?: string } | null; def?: Any; picks?: Any[];
  when?: (answers: Record<string, Any>) => boolean;
  [k: string]: Any;
}
export interface PairFacts {
  per: Array<{ sd: "L" | "R"; reps: string; rpe: string; weight: string; done: boolean }>;
  ready: boolean; missing: string[]; sharedLoad: string | null; anyDone: boolean; allDone: boolean;
}
export interface PlateBreakdown { bar: number; plates: number[]; perSide: number; exact: boolean; short?: number; platesOnly?: boolean }
export interface TodayNote { k: string; act: boolean; label: string; line: string; body: string; raw?: boolean; tag?: string; [k: string]: Any }
export interface BodyAnalysis {
  now: number;
  win: Any; lm: Record<string, Any>; wk: Record<string, Any>; prevWk: Record<string, Any>;
  fat: Record<string, number>; rec: Record<string, number>; grow: Record<string, Any>;
  inj: Record<string, Any>; vol: Record<string, number>; projected: Record<string, number>;
  midCycle: boolean; planDays: number; state: Record<string, Any>;
  totals: { setsWk: number; setsPrev: number; fat: number; rec: number; inj: number; acwr: number | null };
  modInfo: Any; rwk: Any; cyc: Any; weak: Any;
}
export interface BodyFactRow { label: string; section: string; value: string }
export interface ShareOpts { days: number; body: boolean; sleep: boolean; injuries: boolean; notes: boolean }
export interface ShareSnapshot {
  v: 1; at: number; app: string; unit: string;
  of: { body: boolean; sleep: boolean; injuries: boolean; notes: boolean };
  who: { name: string; level: string | null; goal: string | null; weeks: number | null };
  plan: Any; volume: Any; lifts: Any[]; records: Any[]; grades: Any[]; streak: Any; quality: Any;
  body?: Array<{ d: string; w: number | null }>;
  sleep?: Array<{ d: string; sleep: number | null; energy: number | null }>;
  injuries?: Any[];
  notes?: Array<{ at: number; ex: string | null; text: string }>;
}
export const ENGINE_ROOTS: readonly string[] = ROOTS;
export function createEngine(host: EngineHost = {}, clock: EngineClock = {}): Engine { /* the generated JS infers plain strings where Engine names literal unions */ return create(host, clock) as unknown as Engine; }
