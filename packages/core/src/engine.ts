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
}
export const ENGINE_ROOTS: readonly string[] = ROOTS;
export function createEngine(host: EngineHost = {}): Engine { return create(host); }
