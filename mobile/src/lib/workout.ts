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
   cycle. Left/right pairs and supersets: see LANE A at the end of this file.
   The web app recomputes its cycle from the log on open, so a native session counts there. */
import { createEngine, todayStr, type Engine, type EngineHost, type Session, type State } from "@element26/core";
import { htmlRuns } from "./richtext";
import { toWebActive } from "./coach";

export interface PlanExercise { name: string; sets?: number; reps?: string; rpe?: string; rpes?: number[]; weight?: number | string; note?: string; rest?: number[] }
export type Side = "L" | "R";
/* One side of a left/right pair, as the web keeps it (index.html sideTarget): its own load,
   reps, effort and tick. */
export interface SideSet { weight: string; reps: string; rpe: string; done?: boolean; at?: number; gap?: number }
/* A set in the web's own shape. A plain set carries its numbers at the top. A PAIR (a
   one-limb movement, index.html entryPerSide) keeps them in sides.L / sides.R and nothing at
   the top; oneSide marks the weaker side's extra set. rest: the seconds rested after it
   (index.html recordRestIfRunning). unote: a note in your own words (index.html openExNote). */
export interface ActiveSet {
  weight: string; reps: string; rpe: string; done: boolean; at?: number;
  sides?: Partial<Record<Side, SideSet>>; oneSide?: Side; rest?: number; restFrom?: number; unote?: string;
  [k: string]: unknown;
}
/* warmDone: the warm-up rungs ticked off, by position. A checklist only, as on the web:
   never counted, never synced, gone when the workout is finished.
   frozen: the row the web's own startWorkout() builds for this slot (index.html planEntry,
   through the engine's activeEntriesFor), without its sets: every prescription frozen at
   Start (setReps, setLoads, setPcts, amrapLast, waves, warm, warmups, pct, pctOf,
   planWeight, rest, superset, sideMode, tech, planKey...). Finish copies it into the
   session, so a native session is graded on what the web would have graded. Missing on a
   workout started before this existed; then the plain plan fields are used. */
export interface ActiveEntry { name: string; plan: PlanExercise; sets: ActiveSet[]; warmDone?: boolean[]; frozen?: Record<string, unknown>; unote?: string }
/* The rest clock, as the web's S.active.restTimer: started by the tick that ends a round
   (index.html startRest), for entry e set s; target is a +30s / -30s override for this
   rest only; alerted once the alarm has gone off. */
export interface RestTimer { e: number; s: number; start: number; target?: number; alerted?: boolean }
/* gymId / gymName (lane FW): where today's session is, as the web's S.active and session
   carry them; the plates and the kit are that gym's (index.html kitNow). */
export interface ActiveWorkout { workoutId: string; startedAt: number; entries: ActiveEntry[]; restTimer?: RestTimer | null; gymId?: string | null; gymName?: string;
  /* the kit picked in the travel sheet, so it opens on it again (index.html a.travelGear) */
  travelGear?: string[];
  /* the start check was answered or skipped, so it is not asked again for this workout */
  gymAsked?: boolean }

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
  const b = buildRows(state, workoutId);
  return b ? b.rows : null;
}
/* The rows, and (lane FW) the load each set of a lift on a belt opens with: the web's own
   planLoadPh, which reads the stored total back as the belt it was written with and puts that
   belt, on the plates, on you as you weigh today (owner decision 23). null: the plan's load. */
function buildRows(state: State, workoutId: string): { rows: Record<string, any>[]; fill: (string | null)[][] } | null {
  try {
    const doc: State = clone(state || {});
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    (doc as any).active = null;
    const engine = createEngine({});
    engine.setState(doc);
    const rows = engine.activeEntriesFor(engine.planSlotList(workoutId), engine.startSideFor(workoutId));
    engine.applyRememberedBodyweight(rows);
    if (!Array.isArray(rows)) return null;
    const seen: Record<string, number> = {};
    const fill = rows.map((r: any) => {
      const k = canon(r.name); const occ = seen[k] = (seen[k] ?? -1) + 1;
      const n = Array.isArray(r.sets) ? r.sets.length : 0;
      try {
        if (r.perSide || !(engine.bwBoxOn(r) > 0) || !engine.onBeltMove(r.name)) return [];
        const last = engine.lastSetsFor(workoutId, r.name, !!r.fin || !!engine.sharedAcrossDays(r.name), occ, r.startSide);
        return Array.from({ length: n }, (_, si) => {
          const v = String(engine.planLoadPh(r, last, si) ?? "");
          return Number(v) > 0 ? v : null;
        });
      } catch { return []; }
    });
    return { rows: clone(rows), fill };
  } catch (e) { console.warn("Element 26: building the rows with the web's code failed; using the plain plan", e); return null; }
}
/* opts.sides: log a one-limb movement as left/right pairs, in the web's shape (lane A). The
   app starts every workout this way (AppState.begin). Without it a pair is started as plain
   sets, the shape the phone wrote before (finish2.test.tsx describes that one). */
export function startWorkout(state: State, workoutId: string, now: number, opts: { sides?: boolean } = {}): ActiveWorkout {
  const plain = planFor(state, workoutId);
  const built = buildRows(state, workoutId);
  const rows = built ? built.rows : null;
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
    entries: rows.map((r, ri) => rowEntry(r, (built && built.fill[ri]) || [], !!opts.sides)),
  };
}
/* One web row as the phone's entry: a pair (opts.sides) in its sides, else plain sets filled
   with the load each asks for (a belt's own fill first, then the week's set load, the plan's). */
function rowEntry(r: Record<string, any>, belt: (string | null)[], sides: boolean): ActiveEntry {
  {
    {
      if (sides && r.perSide) return pairEntry(r);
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
          const w = belt[i] != null ? belt[i] : loads[i] != null && loads[i] !== "" ? loads[i] : pw;
          return { weight: w != null && w !== "" ? String(w) : "", reps: "", rpe: "", done: false };
        }),
      };
    }
  }
}
export function finishWorkout(a: ActiveWorkout, now: number, units: "lb" | "kg", rnd?: () => number): Session {
  const seen: Record<string, number> = {};
  return {
    id: newId(now, rnd), workoutId: a.workoutId, date: todayStr(new Date(a.startedAt)),
    startedAt: a.startedAt, finishedAt: now, unit: units, by: "native",
    /* where it was done, when that is known (index.html finishWorkout) */
    ...(a.gymId ? { gymId: a.gymId, gymName: a.gymName || "" } : {}),
    entries: a.entries.map((e) => {
      const k = canon(e.name); const i = seen[k] = (seen[k] ?? -1) + 1;
      /* a set is kept once anything happened on it: a tick, reps or an effort (on a pair,
         on either side; the web's setPairHasAnything). The load alone does not count: the
         phone fills it in at Start. */
      const typed = e.sets.filter((s) => setTouched(s));
      const sets = typed.map(sessionSet);
      const note = e.unote ? { unote: e.unote } : {};
      /* everything the web copied at Start, then what was logged */
      if (e.frozen) return { ...clone(e.frozen), name: e.name, planKey: (e.frozen.planKey as string) || k + "#" + i, ...note, sets };
      return {
        name: e.name, reps: e.plan.reps, rpe: e.plan.rpe, rpes: e.plan.rpes, note: e.plan.note,
        planWeight: e.plan.weight, rest: e.plan.rest, planKey: k + "#" + i, ...note, sets,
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

/* ======================================================================================
   LANE A: WORKOUT DEPTH. Left/right pairs, supersets, the rest clock and swaps, on the
   web's own session shape so a session from the phone reads exactly like one from the web.

   The rules come from the engine (index.html's own code): entryPerSide, pairSidesWanted,
   pairFacts, pairDone, sessionOrder, endsRound, setsRemainAfter, doneAfter, supersetInfo,
   supersetPair, supersetRounds, supersetMap, rpeTracked, setPrescription, applySwap. Lane A
   had copied the screen helpers among them by hand; since lane E0c they are generated from
   index.html too (tests/specs/engine3parity.mjs), and the functions below only turn the
   phone's entry (frozen plan fields + sets) into the web's row and back.
   ====================================================================================== */

/* the engine for the rules that read nothing but their arguments */
let PURE: Engine | null = null;
const pure = () => (PURE = PURE || createEngine({}));
/* the same, for the rules that also read a preference (rpeTracked: prefs.rpe), one per answer */
const PREFS: Record<string, Engine> = {};
function prefsEngine(prefs: Record<string, unknown> | null | undefined): Engine {
  const key = JSON.stringify(prefs || {});
  let e = PREFS[key];
  if (!e) {
    e = createEngine({});
    e.setState({ prefs: clone(prefs || {}) } as State);
    PREFS[key] = e;
  }
  return e;
}
const blankSide = (weight: unknown): SideSet => ({ weight: weight != null && weight !== "" ? String(weight) : "", reps: "", rpe: "" });

/* A one-limb movement's row: every set the web made (the weaker side's extra set too), each
   holding its sides in the order they are done, the load the plan asks for filled in. */
function pairEntry(r: Record<string, any>): ActiveEntry {
  const webSets: any[] = Array.isArray(r.sets) ? r.sets : [];
  const frozen: Record<string, unknown> = {};
  for (const k of Object.keys(r)) if (k !== "sets" && r[k] !== undefined) frozen[k] = r[k];
  const loads: unknown[] = Array.isArray(r.setLoads) ? r.setLoads : [];
  const pw = r.planWeight;
  const first: Side = r.startSide === "R" ? "R" : "L";
  const order: Side[] = [first, first === "L" ? "R" : "L"];
  const sets: ActiveSet[] = (webSets.length ? webSets : [{}]).map((st: any, i: number) => {
    const w = loads[i] != null && loads[i] !== "" ? loads[i] : pw;
    const sides: Partial<Record<Side, SideSet>> = {};
    for (const sd of st && st.oneSide ? [st.oneSide as Side] : order) sides[sd] = blankSide(w);
    return { ...clone(st || {}), weight: "", reps: "", rpe: "", done: false, sides };
  });
  const plan: PlanExercise = { name: r.name, sets: sets.length, reps: r.reps, rpe: r.rpe, rpes: r.rpes, note: r.note, weight: pw, rest: r.rest };
  return { name: r.name, plan, frozen, sets };
}

const typed = (v: unknown) => v != null && v !== "";
/* Anything happened on this set (either side of a pair): a tick, reps or an effort. */
export function setTouched(s: ActiveSet): boolean {
  if (s.done || typed(s.reps) || typed(s.rpe)) return true;
  return !!s.sides && (["L", "R"] as Side[]).some((sd) => { const v = s.sides![sd]; return !!v && (!!v.done || typed(v.reps) || typed(v.rpe)); });
}
/* The set as the session stores it: the numbers, the tick, when it happened, then anything
   else the web keeps on a set (sides, oneSide, rest, a note). */
function sessionSet(s: ActiveSet): Record<string, unknown> {
  const { weight, reps, rpe, done, at, ...more } = s;
  const out: Record<string, unknown> = { weight, reps, rpe, done: !!done, ...(at ? { at } : {}) };
  for (const [k, v] of Object.entries(clone(more))) if (v !== undefined && k !== "restFrom") out[k] = v;
  return out;
}

/* ---------- pairs ---------- */
export const isPair = (e: ActiveEntry): boolean => !!pure().entryPerSide(webShape(e) as any);
function webShape(e: ActiveEntry): Record<string, unknown> {
  return { ...(e.frozen || {}), name: e.name, sets: e.sets };
}
/* The engine's pairSidesWanted: the sides this set asks for, in the order they are done
   (only an explicit oneSide narrows it). */
export function pairWanted(e: ActiveEntry, si: number): Side[] {
  return pure().pairSidesWanted(webShape(e), si) as Side[];
}
/* The engine's pairFacts: what each side holds, what is missing before the pair can be
   ticked (reps on both sides; an effort on both where RPE is tracked), and the one load
   when the sides agree. rpeOn stands for the web's rpeTracked() (prefs.rpe). The web's
   reads create empty sides on the row it is given, so it gets a copy. */
export interface PairFacts { per: { sd: Side; reps: string; rpe: string; weight: string; done: boolean }[]; ready: boolean; missing: string[];
  sharedLoad: string | null; anyDone: boolean; allDone: boolean }
export function pairFacts(e: ActiveEntry, si: number, rpeOn: boolean): PairFacts {
  return prefsEngine({ rpe: rpeOn }).pairFacts(clone(webShape(e)), si) as PairFacts;
}
/* the engine's rpeTracked(): effort is asked for unless the person turned it off */
export const rpeTracked = (state: State | null) => prefsEngine({ rpe: !(state && state.prefs && (state.prefs as any).rpe === false) }).rpeTracked();
/* Is this set finished? A pair: every side it asks for is ticked. */
export function setIsDone(e: ActiveEntry, si: number): boolean {
  const st = e.sets[si];
  if (!st) return true;
  if (!isPair(e)) return !!st.done;
  const want = pairWanted(e, si);
  return want.length > 0 && want.every((sd) => !!(st.sides && st.sides[sd] && st.sides[sd]!.done));
}

/* ---------- supersets and the running order ---------- */
const webList = (a: ActiveWorkout) => a.entries.map(webShape) as any[];
/* The engine's sessionOrder: the sets in the order they are done, a superset round by round */
export function sessionOrder(a: ActiveWorkout): { ei: number; si: number }[] {
  return pure().sessionOrder(webList(a));
}
/* The engine's endsRound: does ticking this set start the rest? Not the first side of a
   pair, not the first movement of a superset while its partner has a set this round. */
export function endsRound(a: ActiveWorkout, ei: number, si: number): boolean {
  return !!pure().endsRound(webList(a), ei, si);
}
/* The engine's setsRemainAfter / doneAfter (the web's doneAfter reads the top-level tick) */
export function setsRemainAfter(a: ActiveWorkout, ei: number, si: number): boolean {
  return !!pure().setsRemainAfter(webList(a), ei, si);
}
export function doneAfter(a: ActiveWorkout, ei: number, si: number): boolean {
  return !!pure().doneAfter(webList(a), ei, si);
}
/* A superset as the card draws it: {a, b} for the first row of a pair (the engine's
   supersetPair), its rounds, and the web's letters (the engine's supersetMap: A1/A2, B1/B2). */
export interface SupersetGroup { a: number; b: number; rounds: number; letter: string }
export function supersetGroups(a: ActiveWorkout): SupersetGroup[] {
  const list = webList(a);
  const letters = pure().supersetMap(list);
  const out: SupersetGroup[] = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] && list[i].superset && list[i + 1] ? pure().supersetPair(list, i) : null;
    if (!p || p.a !== i) continue;
    const m = letters[i];
    out.push({ a: p.a, b: p.b, rounds: pure().supersetRounds({ entries: list }, i), letter: m ? m.letter : String.fromCharCode(65 + (out.length % 26)) });
    i++;
  }
  return out;
}

/* ---------- logging a set (pure: each returns a new workout) ---------- */
const withEntry = (a: ActiveWorkout, ei: number, f: (e: ActiveEntry) => ActiveEntry): ActiveWorkout =>
  ({ ...a, entries: a.entries.map((e, i) => (i === ei ? f(e) : e)) });
const withSet = (e: ActiveEntry, si: number, f: (s: ActiveSet) => ActiveSet): ActiveEntry =>
  ({ ...e, sets: e.sets.map((s, j) => (j === si ? f(s) : s)) });

/* index.html recordRestIfRunning: the running rest is written on the set it followed
   (3 seconds or more), and the clock stops. */
export function stopRest(a: ActiveWorkout, now: number): ActiveWorkout {
  const rt = a.restTimer;
  if (!rt) return a;
  const sec = Math.floor((now - rt.start) / 1000);
  let out: ActiveWorkout = { ...a, restTimer: null };
  if (sec >= 3 && out.entries[rt.e] && out.entries[rt.e].sets[rt.s]) out = withEntry(out, rt.e, (e) => withSet(e, rt.s, (s) => ({ ...s, rest: sec })));
  return out;
}
/* index.html startRest: a set ticked again soon after it was unticked resumes its clock */
const REST_RESUME_MAX = 2 * 60 * 60 * 1000;
function startRest(a: ActiveWorkout, ei: number, si: number, now: number): ActiveWorkout {
  let out = stopRest(a, now);
  const st = out.entries[ei].sets[si];
  const was = Number(st && st.restFrom);
  const resume = was > 0 && now - was < REST_RESUME_MAX ? was : 0;
  if (st && st.restFrom != null) out = withEntry(out, ei, (e) => withSet(e, si, ({ restFrom: _r, ...s }) => s as ActiveSet));
  return { ...out, restTimer: { start: resume || now, e: ei, s: si } };
}
/* after a set is finished: the rest starts when it ends a round, something follows it, and
   no later set is already done (index.html, the tick handlers) */
function afterTick(a: ActiveWorkout, ei: number, si: number, now: number): ActiveWorkout {
  if (endsRound(a, ei, si) && setsRemainAfter(a, ei, si) && !doneAfter(a, ei, si)) return startRest(a, ei, si, now);
  return a;
}
/* taking a tick back: its running clock stops (kept in restFrom, so a re-tick resumes) */
function afterUntick(a: ActiveWorkout, ei: number, si: number): ActiveWorkout {
  const rt = a.restTimer;
  let out = a;
  if (rt && rt.e === ei && rt.s === si) {
    out = { ...out, restTimer: null };
    out = withEntry(out, ei, (e) => withSet(e, si, (s) => ({ ...s, restFrom: rt.start })));
  }
  return withEntry(out, ei, (e) => withSet(e, si, ({ rest: _r, pr: _p, ...s }) => s as ActiveSet));
}
/* A plain set: the numbers as typed; the tick stamps `at` and may start the rest. */
export function logSet(a: ActiveWorkout, ei: number, si: number, patch: Partial<ActiveSet>, now: number): ActiveWorkout {
  const was = a.entries[ei] && a.entries[ei].sets[si];
  if (!was) return a;
  let out = withEntry(a, ei, (e) => withSet(e, si, (s) => ({ ...s, ...patch, ...(patch.done ? { at: now } : {}) })));
  if (patch.done === true && !was.done) out = afterTick(out, ei, si, now);
  if (patch.done === false && was.done) {
    out = afterUntick(out, ei, si);
    out = withEntry(out, ei, (e) => withSet(e, si, ({ at: _a, ...s }) => s as ActiveSet));
  }
  return out;
}
/* One side of a pair: its load, reps or effort (the tick is the pair's, tickPair). */
export function logSide(a: ActiveWorkout, ei: number, si: number, sd: Side, patch: Partial<SideSet>): ActiveWorkout {
  if (!a.entries[ei] || !a.entries[ei].sets[si]) return a;
  return withEntry(a, ei, (e) => withSet(e, si, (s) => {
    const sides = { ...(s.sides || {}) };
    sides[sd] = { ...(sides[sd] || blankSide("")), ...patch };
    return { ...s, sides };
  }));
}
/* ONE TICK FOR THE PAIR, GATED ON BOTH SIDES (index.html data-pairdone). Ticks every side it
   asks for and the set, and starts the rest as any set does. On a ticked pair it takes the
   tick back, unless the whole exercise is done (the web's "Already logged" rule).
   said: the web's words when it refuses. */
export function tickPair(a: ActiveWorkout, ei: number, si: number, now: number, rpeOn: boolean): { active: ActiveWorkout; said: string | null } {
  const e = a.entries[ei];
  if (!e || !e.sets[si]) return { active: a, said: null };
  const f = pairFacts(e, si, rpeOn);
  const want = pairWanted(e, si);
  if (f.allDone) {
    if (e.sets.every((_, j) => setIsDone(e, j))) return { active: a, said: "Already logged. Edit the numbers if they're wrong" };
    let out = withEntry(a, ei, (x) => withSet(x, si, (s) => {
      const sides = { ...(s.sides || {}) };
      for (const sd of want) if (sides[sd]) { const { done: _d, at: _t, ...v } = sides[sd]!; sides[sd] = v as SideSet; }
      const { pr: _p, at: _a, why: _w, ...rest } = s;
      return { ...(rest as ActiveSet), sides };
    }));
    out = afterUntick(out, ei, si);
    return { active: out, said: null };
  }
  if (!f.ready) return { active: a, said: "Needs " + f.missing.join(", ") + " before this set is done" };
  let out = withEntry(a, ei, (x) => withSet(x, si, (s) => {
    const sides = { ...(s.sides || {}) };
    for (const sd of want) if (sides[sd]) sides[sd] = { ...sides[sd]!, done: true, ...(sides[sd]!.at == null ? { at: now } : {}) };
    return { ...s, sides, ...(s.at == null ? { at: now } : {}) };
  }));
  out = afterTick(out, ei, si, now);
  return { active: out, said: null };
}
/* SWAP SIDES: for the set logged on the wrong side (index.html data-pairswap). */
export function swapPairSides(a: ActiveWorkout, ei: number, si: number): ActiveWorkout {
  return withEntry(a, ei, (e) => withSet(e, si, (s) => {
    if (!s.sides) return s;
    const { L, R } = s.sides;
    const sides: Partial<Record<Side, SideSet>> = {};
    if (R) sides.L = R;
    if (L) sides.R = L;
    return { ...s, sides };
  }));
}
/* +30s / -30s on the running rest, this rest only (index.html data-restadj): never below 15. */
export function adjustRest(a: ActiveWorkout, delta: number, targetNow: number): ActiveWorkout {
  if (!a.restTimer) return a;
  return { ...a, restTimer: { ...a.restTimer, target: Math.max(15, Math.round(targetNow) + delta) } };
}
export function markRestAlerted(a: ActiveWorkout): ActiveWorkout {
  return a.restTimer ? { ...a, restTimer: { ...a.restTimer, alerted: true } } : a;
}
/* A NOTE IN YOUR OWN WORDS, on the exercise (si null) or on one set: index.html openExNote's
   free-text box, kept as unote on the session. Empty text removes it. */
export function setNote(a: ActiveWorkout, ei: number, si: number | null, text: string): ActiveWorkout {
  const t = String(text || "").trim().slice(0, 140);
  if (!a.entries[ei]) return a;
  if (si == null) return withEntry(a, ei, ({ unote: _u, ...e }) => (t ? { ...e, unote: t } : e) as ActiveEntry);
  if (!a.entries[ei].sets[si]) return a;
  return withEntry(a, ei, (e) => withSet(e, si, ({ unote: _u, ...s }) => (t ? { ...s, unote: t } : s) as ActiveSet));
}

/* ---------- swapping a movement mid-session (the engine's applySwap) ---------- */
/* index.html SWAP_REASONS: why the switch, kept with the session */
export const SWAP_REASONS = [
  { code: "nogym", label: "This gym doesn't have it" },
  { code: "busy", label: "It was taken" },
  { code: "pain", label: "It was bothering me" },
  { code: "pref", label: "Wanted something else" },
] as const;
/* A web row back into the phone's entry: the row's fields become the frozen prescription. */
function fromWeb(r: Record<string, any>, prev?: ActiveEntry): ActiveEntry {
  const frozen: Record<string, unknown> = {};
  for (const k of Object.keys(r)) if (k !== "sets" && k !== "unote" && r[k] !== undefined) frozen[k] = r[k];
  const sets: ActiveSet[] = (r.sets || []).map((s: any) => ({ ...s, weight: s.weight ?? "", reps: s.reps ?? "", rpe: s.rpe ?? "", done: !!s.done }));
  const plan: PlanExercise = { name: r.name, sets: sets.length, reps: r.reps, rpe: r.rpe, rpes: r.rpes, note: r.note, weight: r.planWeight, rest: r.rest };
  const out: ActiveEntry = { name: r.name, plan, frozen, sets };
  if (r.unote) out.unote = r.unote;
  if (prev && prev.name === r.name && prev.warmDone) out.warmDone = prev.warmDone;
  return out;
}
/* Swap row ei for another movement, by the web's own applySwap on a copy: nothing logged,
   it is renamed in place; sets already logged stay with the old movement and the rest move
   to a new row after it. why: {code, text} from SWAP_REASONS, or null. said: the web's words
   when it refuses (half of a superset with sets logged, every set logged). */
export function swapMovement(state: State, a: ActiveWorkout, ei: number, name: string, cue: string | null,
  why: { code: string | null; text: string | null } | null, unit: "lb" | "kg"): { active: ActiveWorkout; ok: boolean; said: string | null } {
  let said: string | null = null;
  try {
    const doc: State = clone(state || {});
    if (!Array.isArray(doc.sessions)) doc.sessions = [];
    (doc as any).active = null;
    const engine = createEngine({ toast: (m: string) => { said = plain(m); } });
    engine.setState(doc);
    /* The phone fills each set with the plan's load at Start, where the web shows it as a
       hint; the web reads a typed load as a set that happened. On the row being switched the
       untouched sets' loads are the old movement's, so they go before the web's code looks. */
    const mine: ActiveWorkout = withEntry(a, ei, (e) => ({ ...e, sets: e.sets.map((st) => setTouched(st) ? st : {
      ...st, weight: "", ...(st.sides ? { sides: Object.fromEntries(Object.entries(st.sides).map(([k, v]) => [k, { ...v, weight: "" }])) } : {}) }) }));
    const web = toWebActive(engine, mine, unit);
    (doc as any).active = web;
    const ok = !!engine.applySwap(ei, name, cue, why as any);
    if (!ok) return { active: a, ok: false, said };
    const rows = JSON.parse(JSON.stringify(web.entries));
    const old = mine.entries;
    /* a split puts one new row after ei: earlier rows and the swapped one keep their place */
    const entries = rows.map((r: any, i: number) => fromWeb(r, i <= ei ? old[i] : old[i - (rows.length - old.length)]));
    let rt = a.restTimer || null;
    if (rt && rows.length > old.length && rt.e > ei) rt = { ...rt, e: rt.e + 1 };
    return { active: { ...a, entries, restTimer: rt }, ok: true, said };
  } catch (e) {
    console.warn("Element 26: the swap failed", e);
    return { active: a, ok: false, said: "That switch did not work. Nothing was changed" };
  }
}
/* The names a switch can pick from: the way back to what the plan asked for (index.html
   openSwapModal puts it first), the movements already in your plan and log (mine), and the
   library's shortlist for the movement the plan asked for (library: the engine's
   swapOptionsFor, free weights first; [] for a free-weight movement or one it does not
   know), each with the library's gear and coaching line, without the one you are on. */
export interface SwapOption { name: string; gear: string; cue: string }
let LIB: { key: string; e: Engine } | null = null;
function libraryEngine(state: State): Engine {
  const key = JSON.stringify((state && (state as any).exAliases) || {});
  if (!LIB || LIB.key !== key) {
    const e = createEngine({});
    e.setState({ exAliases: JSON.parse(key) } as State);
    LIB = { key, e };
  }
  return LIB.e;
}
export function swapChoices(state: State, e: ActiveEntry): { back: string | null; mine: string[]; library: SwapOption[] } {
  const from = (e.frozen && (e.frozen.swapFrom as string)) || null;
  const seen = new Set<string>();
  const mine: string[] = [];
  const add = (n: unknown) => {
    const s = String(n || "").trim();
    const k = canon(s);
    if (!s || seen.has(k) || k === canon(e.name)) return;
    seen.add(k); mine.push(s);
  };
  const prog = (state && (state.program as Record<string, PlanExercise[]>)) || {};
  for (const day of Object.keys(prog)) (prog[day] || []).forEach((x) => add(x && x.name));
  for (const s of ((state && state.sessions) || []) as any[]) for (const en of s.entries || []) add(en && en.name);
  let library: SwapOption[] = [];
  try {
    const lib = libraryEngine(state);
    const here = lib.swapSquash(e.name);
    library = lib.swapOptionsFor(from || e.name).filter((x) => lib.swapSquash(x.name) !== here)
      .map((x) => ({ name: String(x.name), gear: String(x.gear || ""), cue: String(x.cue || "") }));
  } catch (err) { console.warn("Element 26: the library shortlist failed", err); }
  return { back: from && canon(from) !== canon(e.name) ? from : null, mine: mine.sort((x, y) => x.localeCompare(y)), library };
}

/* ======================================================================================
   LANE FW: THE WORKOUT SCREEN'S MISSING PIECES (handoff/lanes/FW-prompt.md). Every rule is
   the web's own code through the engine; this only carries the phone's entry to it and
   back.
   ====================================================================================== */

/* ---------- a lift that counts you: the box holds what you add (index.html bwBoxOn) ----------
   On a lift that counts your bodyweight (weighted dips, a split squat) the set stores the
   total, you plus what you hang on the belt or hold, and the box says only the part you
   choose, after a fixed "bw+": bw+15, not 154.8. 0 where the box is a plain load (assisted
   work, a lift that does not count you). */
export function bwOf(e: ActiveEntry): number {
  try { const v = Number(pure().bwBoxOn(webShape(e))); return v > 0 ? v : 0; } catch { return 0; }
}
/* The stored total as the box reads it (index.html bwBoxText). */
export function bwBoxShow(bw: number, total: string): string {
  if (!(bw > 0)) return total;
  try { return String(pure().bwBoxText(bw, total)); } catch { return total; }
}
/* And back, as index.html bwBoxStore does it: what was typed plus you. A blank box stays a
   blank set ("you, and nothing decided yet" is not the same claim as "you"). */
export function bwBoxKeep(bw: number, typed: string): string {
  const raw = String(typed ?? "").trim();
  if (!(bw > 0)) return typed;
  if (raw === "") return "";
  const n = parseFloat(raw);
  if (!isFinite(n)) return typed;
  return String(Math.round((bw + n) * 10) / 10);
}

/* ---------- what each card says from the log: the hint line ----------
   index.html exHintHTML: "what to load, and what you did last time" on one line,
   "bw+15 lb · last time bw+15 × 6, 7, 7" on a belt (both numbers said as the belt). The
   web's own function writes it; the phone keeps the words and drops the "Why?" (the
   reasoning is the Beat line already on the card). */
export interface CardFacts { hint: string; plate: PlateView }
/* LANE FW 2: THE PLATE LINE, one quiet line under the set you are on (index.html
   plateLineHTML, in words). For the load in the box of that set:
   * "plates": a bar loaded from your plates, "105 lb = 25 lb bar + 35 + 5 a side" (plateLine),
     with the breakdown behind it for the sheet (plateBreakdown: the gym's own plates when the
     workout is at a gym that has a list, the usual ones otherwise);
   * "bw": a lift that counts you, "you 138.4 + 15 lb on the belt" (the web's bw line);
   * "gap": a bar the app cannot count yet, in the web's sentence (plateGapSay), and whether
     the missing answer is the plates (which the sheet can take on the spot);
   * "none": nothing honest to say (dumbbells, machines, an empty box). */
export interface PlateView {
  kind: "plates" | "bw" | "gap" | "none"; si: number; total: number; line: string;
  b: { bar: number; plates: number[]; perSide: number; exact: boolean; short?: number; platesOnly?: boolean } | null;
  needPlates?: boolean;
  /* for the sheet, in the app's own words and unit: the total, the bar, each side's plates
     heaviest first with how many, what the side is short by */
  say?: { total: string; bar: string; side: { w: number; n: number; face: string }[]; short: string };
}
const NO_PLATE: PlateView = { kind: "none", si: -1, total: 0, line: "", b: null };
export class Facts {
  private engine: Engine = createEngine({});
  private docFor: State | null = null;
  private doc: State = {};
  private load(state: State, active: ActiveWorkout, unit: "lb" | "kg") {
    if (state !== this.docFor) { this.docFor = state; this.doc = clone(state || {}); }
    if (!Array.isArray(this.doc.sessions)) this.doc.sessions = [];
    (this.doc as any).active = null;
    this.engine.setState(this.doc);
    const web = toWebActive(this.engine, active, unit) as any;
    if (active.gymId) { web.gymId = active.gymId; web.gymName = active.gymName || ""; }
    (this.doc as any).active = web;
    return web;
  }
  /* the plate line for the set you are on: the first one not done (the first set once all are),
     the load as its box holds it */
  private plateOf(x: ActiveEntry, en: any): PlateView {
    if (isPair(x)) return NO_PLATE;
    const E = this.engine;
    const open = x.sets.findIndex((s) => !s.done);
    const si = open >= 0 ? open : 0;
    const want = parseFloat(String(x.sets[si] && x.sets[si].weight));
    const bw = Number(E.bwBoxOn(en)) || 0;
    if (bw > 0) {
      const total = want > 0 ? want : bw;
      const added = Math.round((total - bw) * 10) / 10;
      if (added < -0.05) return NO_PLATE;      // a load under you: the web offers a fix here; the phone's box says bw+ already
      const hand = added > 0.05 ? String(E.handLoadSay(x.name, added) || "") : "";
      const line = "you " + Math.round(bw * 10) / 10 + " + " + (added > 0.05
        ? E.fmtLoad(added) + " " + E.addedLoadWhere(x.name) + (hand ? " · " + hand : "") : "nothing added");
      return { kind: "bw", si, total, line, b: null };
    }
    if (!(want > 0)) return NO_PLATE;
    const gap = E.plateGapFor(x.name, want);
    if (gap) return { kind: "gap", si, total: want, line: String(E.plateGapSay(gap, want, x.name) || ""), b: null,
      needPlates: gap.miss.some((m: string) => /plates/.test(m)) };
    const line = String(E.plateLine(want, x.name) || "");
    if (!line) return NO_PLATE;
    const b = E.plateBreakdown(want, x.name) as PlateView["b"];
    const side: { w: number; n: number; face: string }[] = [];
    for (const w of (b && b.plates) || []) { const l = side[side.length - 1]; if (l && l.w === w) l.n++; else side.push({ w, n: 1, face: "" }); }
    for (const r of side) r.face = E.fmtLoad(r.w);
    const say = { total: E.fmtLoad(want), bar: b && !b.platesOnly ? E.fmtLoad(b.bar) : "", side, short: b && !b.exact && b.short ? E.fmtLoad(b.short) : "" };
    return { kind: "plates", si, total: want, line: E.fmtLoad(want) + " = " + line, b, say };
  }
  /* last time's sets for row ei, as the web's card reads them (index.html renderWorkout) */
  private lastOf(web: any, ei: number, occ: number): unknown {
    const en = web.entries[ei];
    return this.engine.lastSetsFor(web.workoutId, en.name, !!en.fin || !!this.engine.sharedAcrossDays(en.name), occ, en.startSide);
  }
  cards(state: State, active: ActiveWorkout, unit: "lb" | "kg"): CardFacts[] {
    const web = this.load(state, active, unit);
    const seen: Record<string, number> = {};
    return active.entries.map((x, ei) => {
      const k = canon(x.name); const occ = seen[k] = (seen[k] ?? -1) + 1;
      let hint = "";
      try { hint = hintText(String(this.engine.exHintHTML(web.entries[ei], this.lastOf(web, ei, occ), " ") || "")); } catch { hint = ""; }
      let plate = NO_PLATE;
      try { plate = this.plateOf(x, web.entries[ei]); } catch { plate = NO_PLATE; }
      return { hint, plate };
    });
  }
}
/* the summary of the web's hint, as plain words: "bw+15 lb · last time bw+15 × 6, 7, 7" */
export function hintText(html: string): string {
  const m = /<summary>([\s\S]*?)<\/summary>/.exec(html);
  if (!m) return "";
  const inner = m[1].replace(/<span class="ex-hint-why">[\s\S]*?<\/span>/, "");
  return htmlRuns(inner).map((r) => r.text).join("").replace(/\s+/g, " ").trim();
}

/* ---------- the session's shape: add, move, the room (lane FW 3) ----------
   The web's code works on S.active; it gets the phone's workout in its shape, with the loads
   the phone fills in at Start taken off the sets nothing has happened on (the web shows those
   as hints and reads a typed load as a set that happened), exactly as swapMovement does. */
function untouchedBare(a: ActiveWorkout): ActiveWorkout {
  return { ...a, entries: a.entries.map((e) => ({ ...e, sets: e.sets.map((st) => setTouched(st) ? st : {
    ...st, weight: "", ...(st.sides ? { sides: Object.fromEntries(Object.entries(st.sides).map(([k, v]) => [k, { ...v, weight: "" }])) } : {}) }) })) };
}
function sessionEngine(state: State, a: ActiveWorkout | null, unit: "lb" | "kg", host: EngineHost = {}) {
  const doc: State = clone(state || {});
  if (!Array.isArray(doc.sessions)) doc.sessions = [];
  (doc as any).active = null;
  const engine = createEngine(host);
  engine.setState(doc);
  const web = a ? toWebActive(engine, untouchedBare(a), unit) as any : null;
  if (web && a) { if (a.gymId) { web.gymId = a.gymId; web.gymName = a.gymName || ""; } if (a.travelGear) web.travelGear = a.travelGear.slice(); }
  (doc as any).active = web;
  return { engine, doc, web };
}

/* ADD A MOVEMENT TO THIS WORKOUT (index.html openAddExercise, its session branch). The web's
   suggestion first: the same movement elsewhere in the plan, else the shape of this day's
   other work. Today only; the plan is not touched. */
export interface AddSuggestion { sets: number; reps: string; rpe: string; why: string }
export function suggestFor(state: State, a: ActiveWorkout, name: string, unit: "lb" | "kg"): AddSuggestion | null {
  const nm = String(name || "").trim();
  if (nm.length < 3) return null;
  try {
    const { engine } = sessionEngine(state, a, unit);
    const s = engine.suggestProgramming(a.workoutId, nm, a.entries.length);
    return s ? { sets: Number(s.sets) || 3, reps: String(s.reps || ""), rpe: String(s.rpe || ""), why: String(s.why || "") } : null;
  } catch { return null; }
}
export function addMovement(state: State, a: ActiveWorkout, name: string, want: { sets: number; reps: string; rpe: string } | null, unit: "lb" | "kg"):
  { active: ActiveWorkout; ok: boolean; said: string } {
  const nm = String(name || "").trim();
  if (!nm) return { active: a, ok: false, said: "Name it first" };
  try {
    const { engine, web } = sessionEngine(state, a, unit);
    const s = engine.suggestProgramming(a.workoutId, nm, a.entries.length) || {};
    const sets = Math.max(1, Math.min(12, Math.round(Number(want ? want.sets : s.sets) || 3)));
    const reps = String((want && want.reps) || s.reps || "");
    const rpe = String((want && want.rpe) || s.rpe || "");
    const ne: Record<string, unknown> = { name: nm, sets, reps, rpe, weight: null, note: "" };
    /* the rest window belongs to the suggestion's shape, so it comes along only while the shape is the suggested one */
    if (Array.isArray(s.rest) && sets === Number(s.sets) && reps === String(s.reps || "")) ne.rest = s.rest.slice();
    const list = [...web.entries, ne];
    const row = engine.planEntry(ne, false, list.length - 1, list, engine.startSideFor(a.workoutId));
    if (engine.bwRemembered(row.name) && engine.isBodyweightMove(row.name)) engine.bwApply(row, true, 0, { seedBlank: false });
    const entry = rowEntry(clone(row), [], true);
    return { active: { ...a, entries: [...a.entries, entry] }, ok: true, said: "Added " + nm + " to this workout" };
  } catch (e) {
    console.warn("Element 26: adding the movement failed", e);
    return { active: a, ok: false, said: "That did not work. Nothing was changed" };
  }
}
/* What the picker offers: every movement in your plan and log (the engine's
   allExerciseNames), matching what is typed, the ones already in this workout last. */
export function movementNames(state: State, a: ActiveWorkout, typed: string, max = 30): string[] {
  let all: string[] = [];
  try { const e = createEngine({}); const doc = clone(state || {}); if (!Array.isArray(doc.sessions)) doc.sessions = []; (doc as any).active = null; e.setState(doc); all = e.allExerciseNames(); } catch { all = []; }
  const q = canon(typed);
  const here = new Set(a.entries.map((e) => canon(e.name)));
  const hits = all.filter((n) => !q || canon(n).includes(q));
  return [...hits.filter((n) => !here.has(canon(n))), ...hits.filter((n) => here.has(canon(n)))].slice(0, max);
}

/* MOVE A LIFT EARLIER OR LATER (index.html moveEntry). A superset moves as one block; a lift
   that is done keeps its place, and so does anything a move would push past it. The rest
   clock follows its lift. map[old] = new. */
export function moveLift(a: ActiveWorkout, ei: number, dir: -1 | 1): { active: ActiveWorkout; ok: boolean; said: string | null; map: number[] | null } {
  const list = webList(a);
  if (ei < 0 || ei >= list.length) return { active: a, ok: false, said: null, map: null };
  let idx: number[] | null = null;
  try { idx = pure().entryOrderAfterMove(list, ei, dir); } catch { idx = null; }
  if (!idx) return { active: a, ok: false, said: dir < 0 ? "Already first" : "Already last", map: null };
  const moved = idx.filter((oldI: number, newI: number) => oldI !== newI);
  if (moved.some((k: number) => a.entries[k].sets.length > 0 && a.entries[k].sets.every((_, si) => setIsDone(a.entries[k], si))))
    return { active: a, ok: false, said: "That one's done. Its place in the session is set", map: null };
  const map: number[] = [];
  idx.forEach((oldI: number, newI: number) => { map[oldI] = newI; });
  const rt = a.restTimer ? { ...a.restTimer, e: map[a.restTimer.e] ?? a.restTimer.e } : a.restTimer;
  return { active: { ...a, entries: idx.map((k: number) => a.entries[k]), restTimer: rt }, ok: true, said: null, map };
}

/* THE ROOM YOU ARE IN (index.html openTravel / travelPlan / applyTravel). Pick what the place
   has; each movement it cannot do, and that you have not started, is switched for the
   library's nearest one it can. Today only: the plan is not touched and anything logged
   stays as it is. */
export interface TravelRow { i: number; name: string; keep: boolean; started: boolean; to: string | null; toGear: string; stuck: boolean }
export const travelKit = (): { gear: { k: string; t: string }[]; presets: { k: string; t: string; g: string[] }[] } => {
  try { return { gear: clone(pure().TRAVEL_GEAR), presets: clone(pure().TRAVEL_PRESETS) }; } catch { return { gear: [], presets: [] }; }
};
export function travelStart(state: State, a: ActiveWorkout): string[] {
  if (a.travelGear && a.travelGear.length) return a.travelGear.slice();
  try {
    const e = prefsEngine((state && (state.prefs as Record<string, unknown>)) || {});
    const tiers = e.GEAR_TIERS as Record<string, string[]>;
    return (tiers[(e.trainPrefs() as any).gear] || tiers.full).slice();
  } catch { return []; }
}
export function travelPreview(state: State, a: ActiveWorkout, gear: string[], unit: "lb" | "kg"): TravelRow[] {
  try {
    const { engine } = sessionEngine(state, a, unit);
    return (engine.travelPlan(gear) as any[]).map((r) => ({ i: r.i, name: String(r.en.name), keep: !!r.keep, started: !!r.started,
      to: r.to ? String(r.to.name) : null, toGear: r.to ? String(r.to.gear || "") : "", stuck: !!r.stuck }));
  } catch { return []; }
}
export function travelApply(state: State, a: ActiveWorkout, gear: string[], unit: "lb" | "kg"): { active: ActiveWorkout; swaps: { i: number; from: string; to: string }[] } {
  try {
    const { engine, web } = sessionEngine(state, a, unit);
    const done = engine.applyTravel(gear, engine.travelPlan(gear)) as { i: number; from: string; to: string }[];
    const changed = new Set(done.map((d) => d.i));
    const entries = a.entries.map((e, i) => (changed.has(i) ? fromWeb(clone(web.entries[i])) : e));
    return { active: { ...a, entries, travelGear: gear.slice() }, swaps: done };
  } catch (e) {
    console.warn("Element 26: the travel switch failed", e);
    return { active: a, swaps: [] };
  }
}

/* ---------- the start check: which gym today (lane FW 4) ----------
   index.html openPreflight's gym step, without the location read: asked once, at the top of a
   fresh workout, only when you have more than one gym (with one there is nothing to ask).
   Picking a gym puts today's session there (setSessionGym), so the plates and kit are that
   room's, and switches the movements that gym does not have for what you did there before
   (applyGymPlan: only rows with nothing logged). */
export interface GymChoice { id: string; name: string; home: boolean }
export function gymChoices(state: State): GymChoice[] {
  const gs: any[] = Array.isArray((state as any)?.gyms) ? (state as any).gyms : [];
  const home = (state as any)?.homeGym;
  return gs.filter((g) => g && g.id && g.name).map((g) => ({ id: String(g.id), name: String(g.name), home: g.id === home }))
    .sort((x, y) => Number(y.home) - Number(x.home));
}
export function startCheckDue(state: State, a: ActiveWorkout | null): boolean {
  if (!a || a.gymId || a.gymAsked) return false;
  if (gymChoices(state).length < 2) return false;
  return !a.entries.some((e) => e.sets.some(setTouched));
}
export function atGym(state: State, a: ActiveWorkout, gymId: string, unit: "lb" | "kg"):
  { state: State; active: ActiveWorkout; swaps: { i: number; from: string; to: string }[] } | null {
  try {
    const { engine, doc, web } = sessionEngine(state, a, unit);
    const g = ((doc as any).gyms || []).find((x: any) => x && x.id === gymId);
    if (!g) return null;
    engine.setSessionGym(g);
    const done = engine.applyGymPlan(g) as { i: number; from: string; to: string }[];
    const changed = new Set(done.map((d) => d.i));
    const entries = a.entries.map((e, i) => (changed.has(i) ? fromWeb(clone(web.entries[i])) : e));
    /* only the gym's own record changes (its count, when you were last there); the rest of the
       stored state is kept as it was, not as the engine tidied its copy */
    const next: State = clone(state || {});
    (next as any).gyms = clone((doc as any).gyms);
    return { state: next, active: { ...a, entries, gymId: g.id, gymName: g.name, gymAsked: true }, swaps: done };
  } catch (e) {
    console.warn("Element 26: setting the gym failed", e);
    return null;
  }
}
