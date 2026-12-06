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
export interface ActiveWorkout { workoutId: string; startedAt: number; entries: ActiveEntry[]; restTimer?: RestTimer | null }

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
/* opts.sides: log a one-limb movement as left/right pairs, in the web's shape (lane A). The
   app starts every workout this way (AppState.begin). Without it a pair is started as plain
   sets, the shape the phone wrote before (finish2.test.tsx describes that one). */
export function startWorkout(state: State, workoutId: string, now: number, opts: { sides?: boolean } = {}): ActiveWorkout {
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
      if (opts.sides && r.perSide) return pairEntry(r);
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

   The rules come from the engine (index.html's own code): entryPerSide, pairSidesOf,
   supersetInfo, supersetPair, supersetRounds, setPrescription, applySwap. A few small
   helpers the web keeps beside its screen code are not in the engine yet, so they are
   copied here line for line, each named after its web original: pairSidesWanted,
   pairFacts, sessionOrder, endsRound, setsRemainAfter, doneAfter. handoff/lanes/A.md asks
   the lead to root them.
   ====================================================================================== */

/* the engine for the rules that read nothing but their arguments */
let PURE: Engine | null = null;
const pure = () => (PURE = PURE || createEngine({}));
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
/* index.html pairSidesWanted: the sides this set asks for, in the order they are done
   (only an explicit oneSide narrows it). */
export function pairWanted(e: ActiveEntry, si: number): Side[] {
  if (!isPair(e)) return [];
  const st = e.sets[si];
  if (st && st.oneSide) return [st.oneSide];
  const first: Side = (e.frozen && e.frozen.startSide) === "R" ? "R" : "L";
  return [first, first === "L" ? "R" : "L"];
}
/* index.html pairFacts: what each side holds, what is missing before the pair can be
   ticked (reps on both sides; an effort on both where RPE is tracked), and the one load
   when the sides agree. */
export interface PairFacts { per: { sd: Side; reps: string; rpe: string; weight: string; done: boolean }[]; ready: boolean; missing: string[];
  sharedLoad: string | null; anyDone: boolean; allDone: boolean }
export function pairFacts(e: ActiveEntry, si: number, rpeOn: boolean): PairFacts {
  const sides = pairWanted(e, si);
  const out: PairFacts = { per: [], ready: true, missing: [], sharedLoad: null, anyDone: false, allDone: true };
  if (!sides.length) return out;
  const loads: string[] = [];
  const st = e.sets[si] || ({} as ActiveSet);
  for (const sd of sides) {
    const v = (st.sides && st.sides[sd]) || ({} as SideSet);
    const reps = v.reps == null ? "" : String(v.reps).trim();
    const rpe = v.rpe == null ? "" : String(v.rpe).trim();
    const w = v.weight == null ? "" : String(v.weight).trim();
    loads.push(w);
    if (v.done) out.anyDone = true; else out.allDone = false;
    if (!reps) out.missing.push(sd + " reps");
    else if (rpeOn && !rpe) out.missing.push(sd + " effort");
    out.per.push({ sd, reps, rpe, weight: w, done: !!v.done });
  }
  out.ready = out.missing.length === 0;
  const given = loads.filter((x) => x !== "");
  out.sharedLoad = given.length && given.every((x) => x === given[0]) ? given[0] : null;
  return out;
}
/* the web's rpeTracked(): effort is asked for unless the person turned it off */
export const rpeTracked = (state: State | null) => !(state && state.prefs && (state.prefs as any).rpe === false);
/* Is this set finished? A pair: every side it asks for is ticked. */
export function setIsDone(e: ActiveEntry, si: number): boolean {
  const st = e.sets[si];
  if (!st) return true;
  if (!isPair(e)) return !!st.done;
  const want = pairWanted(e, si);
  return want.length > 0 && want.every((sd) => !!(st.sides && st.sides[sd] && st.sides[sd]!.done));
}
/* index.html pairDone: a pair is over once every side it holds is ticked */
function pairDone(e: ActiveEntry, si: number): boolean {
  const st = e.sets[si];
  if (!st || !isPair(e) || !st.sides) return true;
  const have = (["L", "R"] as Side[]).filter((sd) => st.sides![sd]);
  if (!have.length) return true;
  return have.every((sd) => !!st.sides![sd]!.done);
}

/* ---------- supersets and the running order ---------- */
const webList = (a: ActiveWorkout) => a.entries.map(webShape) as any[];
/* index.html sessionOrder: the sets in the order they are done, a superset round by round */
export function sessionOrder(a: ActiveWorkout): { ei: number; si: number }[] {
  const out: { ei: number; si: number }[] = [];
  const L = a.entries;
  for (let i = 0; i < L.length; i++) {
    const en = L[i];
    if (!en || !en.sets.length) continue;
    const partner = en.frozen && en.frozen.superset && L[i + 1] && L[i + 1].sets.length ? L[i + 1] : null;
    if (partner) {
      const rounds = Math.max(en.sets.length, partner.sets.length);
      for (let r = 0; r < rounds; r++) {
        if (en.sets[r]) out.push({ ei: i, si: r });
        if (partner.sets[r]) out.push({ ei: i + 1, si: r });
      }
      i++;
    } else en.sets.forEach((_, si) => out.push({ ei: i, si }));
  }
  return out;
}
/* index.html endsRound: does ticking this set start the rest? Not the first side of a pair,
   not the first movement of a superset while its partner has a set this round. */
export function endsRound(a: ActiveWorkout, ei: number, si: number): boolean {
  const en = a.entries[ei];
  if (en && isPair(en) && !pairDone(en, si)) return false;
  const info = pure().supersetInfo(webList(a), ei);
  if (!info) return true;
  if (info.role === "second") return true;
  const partner = a.entries[ei + 1];
  return !(partner && partner.sets && partner.sets[si]);
}
function orderAt(a: ActiveWorkout, ei: number, si: number) {
  const order = sessionOrder(a);
  return { order, at: order.findIndex((x) => x.ei === ei && x.si === si) };
}
/* index.html setsRemainAfter / doneAfter (the web's doneAfter reads the top-level tick) */
export function setsRemainAfter(a: ActiveWorkout, ei: number, si: number): boolean {
  const { order, at } = orderAt(a, ei, si);
  return at >= 0 && at < order.length - 1;
}
export function doneAfter(a: ActiveWorkout, ei: number, si: number): boolean {
  const { order, at } = orderAt(a, ei, si);
  if (at < 0) return false;
  return order.slice(at + 1).some((o) => !!(a.entries[o.ei] && a.entries[o.ei].sets[o.si] && a.entries[o.ei].sets[o.si].done));
}
/* A superset as the card draws it: {a, b} for the first row of a pair (the engine's
   supersetPair), its rounds, and the web's letters (index.html supersetMap: A1/A2, B1/B2). */
export interface SupersetGroup { a: number; b: number; rounds: number; letter: string }
export function supersetGroups(a: ActiveWorkout): SupersetGroup[] {
  const list = webList(a);
  const out: SupersetGroup[] = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] && list[i].superset && list[i + 1] ? pure().supersetPair(list, i) : null;
    if (!p || p.a !== i) continue;
    out.push({ a: p.a, b: p.b, rounds: pure().supersetRounds({ entries: list }, i), letter: String.fromCharCode(65 + (out.length % 26)) });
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
/* The names a switch can pick from on the phone today: the way back to what the plan asked
   for (index.html openSwapModal puts it first), then the movements already in your plan and
   log. The web's library shortlist (swapOptionsFor) is not in the engine yet. */
export function swapChoices(state: State, e: ActiveEntry): { back: string | null; mine: string[] } {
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
  return { back: from && canon(from) !== canon(e.name) ? from : null, mine: mine.sort((x, y) => x.localeCompare(y)) };
}
