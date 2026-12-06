/* LANE A: WORKOUT DEPTH, THE LOGIC. Each rule is the web's own (the engine, generated from
   index.html); these prove the phone hands it the right things and keeps the web's shape:
   * pairs: a one-limb movement is started as left/right pairs; the tick waits for both
     sides, in the web's words; the finished session holds the sides where the web keeps
     them, and the web's own code reads it (entryPerSide, pairSidesOf, sessVolume).
   * supersets: the pair, its rounds and its letter; the rest starts only when a round ends.
   * the rest clock: stopped, the rest is written on the set; untick and re-tick resumes it.
   * per-set targets: a 5/3/1 week's reps, loads and the as-many-as-you-can reason.
   * swaps: renamed in place, split once sets are logged, refused on half a superset.
   * notes: on the exercise and on a set, carried into the session. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import {
  adjustRest, endsRound, sessionOrder, finishWorkout, logSet, logSide, pairFacts, pairWanted, setIsDone, setNote, startWorkout, stopRest,
  supersetGroups, swapChoices, swapMovement, swapPairSides, tickPair, type ActiveWorkout,
} from "../src/lib/workout";
import { Coach } from "../src/lib/coach";
import { restAlertMode, restTargetSec, restUpWords } from "../src/ui/workout/restAlarm";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const T0 = Date.parse("2026-11-25T12:00:00Z");
/* Push A with its last movement (the second half of the lateral raise superset) as a pair */
function paired() { const st = clone(FX); st.program.pushA[5].perSide = true; return st; }
const PAIR = 5, SS = 4;

describe("left/right pairs", () => {
  test("a pair is started as pairs in the web's shape: both sides, in order, the plan's load filled in", () => {
    const a = startWorkout(paired(), "pushA", T0, { sides: true });
    const e = a.entries[PAIR];
    expect(e.frozen).toMatchObject({ perSide: true });
    expect(e.sets.length).toBe(3);
    expect(e.sets[0]).toMatchObject({ weight: "", reps: "", rpe: "", done: false, sides: { L: { weight: "90", reps: "", rpe: "" }, R: { weight: "90", reps: "", rpe: "" } } });
    expect(pairWanted(e, 0)).toEqual(["L", "R"]);
    /* the web's own code agrees which sides set 0 holds */
    expect(createEngine({}).pairSidesOf({ ...e.frozen, sets: e.sets } as any, 0)).toEqual(["L", "R"]);
    /* without the option the old flat start is kept (finish2.test.tsx) */
    expect(startWorkout(paired(), "pushA", T0).entries[PAIR].sets[0].sides).toBeUndefined();
  });
  test("the tick waits for both sides, and says what is missing in the web's words", () => {
    let a = startWorkout(paired(), "pushA", T0, { sides: true });
    let r = tickPair(a, PAIR, 0, T0, true);
    expect(r.said).toBe("Needs L reps, R reps before this set is done");
    expect(r.active).toBe(a);
    a = logSide(a, PAIR, 0, "L", { reps: "10" });
    a = logSide(a, PAIR, 0, "R", { reps: "9" });
    expect(tickPair(a, PAIR, 0, T0, true).said).toBe("Needs L effort, R effort before this set is done");
    /* with RPE turned off the reps are enough */
    expect(tickPair(a, PAIR, 0, T0, false).said).toBeNull();
    a = logSide(a, PAIR, 0, "L", { rpe: "8" });
    a = logSide(a, PAIR, 0, "R", { rpe: "9" });
    expect(pairFacts(a.entries[PAIR], 0, true)).toMatchObject({ ready: true, sharedLoad: "90", allDone: false });
    r = tickPair(a, PAIR, 0, T0 + 1000, true);
    expect(r.said).toBeNull();
    const st = r.active.entries[PAIR].sets[0];
    expect(st.sides).toEqual({ L: { weight: "90", reps: "10", rpe: "8", done: true, at: T0 + 1000 }, R: { weight: "90", reps: "9", rpe: "9", done: true, at: T0 + 1000 } });
    expect(st.at).toBe(T0 + 1000);
    expect(setIsDone(r.active.entries[PAIR], 0)).toBe(true);
    /* tapped again: the tick is taken back from both sides */
    const back = tickPair(r.active, PAIR, 0, T0 + 2000, true).active.entries[PAIR].sets[0];
    expect(back.sides!.L!.done).toBeUndefined();
    expect(back.at).toBeUndefined();
  });
  test("swap sides moves the numbers for a set logged on the wrong side", () => {
    let a = startWorkout(paired(), "pushA", T0, { sides: true });
    a = logSide(a, PAIR, 1, "L", { reps: "7" });
    a = swapPairSides(a, PAIR, 1);
    expect(a.entries[PAIR].sets[1].sides!.R!.reps).toBe("7");
    expect(a.entries[PAIR].sets[1].sides!.L!.reps).toBe("");
  });
  test("the finished session keeps the sides where the web keeps them, and the web's code reads them", () => {
    let a = startWorkout(paired(), "pushA", T0, { sides: true });
    for (const si of [0, 1]) {
      a = logSide(a, PAIR, si, "L", { reps: "10", rpe: "8" });
      a = logSide(a, PAIR, si, "R", { reps: "8", rpe: "9", weight: "85" });
      a = tickPair(a, PAIR, si, T0 + si * 60000, true).active;
    }
    const s: any = finishWorkout(a, T0 + 3600000, "lb", () => 0.5);
    const e = s.entries.find((x: any) => x.perSide);
    expect(e.sets.length).toBe(2);                         // the untouched third pair is not kept
    /* rest 60: the second pair's tick wrote the rest taken after the first */
    expect(e.sets[0]).toEqual({ weight: "", reps: "", rpe: "", done: false, at: T0, rest: 60,
      sides: { L: { weight: "90", reps: "10", rpe: "8", done: true, at: T0 }, R: { weight: "85", reps: "8", rpe: "9", done: true, at: T0 } } });
    const E = createEngine({});
    E.setState({ ...clone(FX), sessions: [] });
    expect(E.entryPerSide(e)).toBe(true);
    expect(E.sessVolume({ entries: [e] } as any)).toBe(2 * (90 * 10 + 85 * 8));
  });
});

describe("supersets", () => {
  test("the pair, its rounds and its letter come from the web's rules", () => {
    const a = startWorkout(FX, "pushA", T0, { sides: true });
    expect(supersetGroups(a)).toEqual([{ a: SS, b: SS + 1, rounds: 4, letter: "A" }]);
  });
  test("the first movement does not start the rest; the second ends the round and does", () => {
    let a = startWorkout(FX, "pushA", T0, { sides: true });
    expect(endsRound(a, SS, 0)).toBe(false);
    a = logSet(a, SS, 0, { reps: "12", rpe: "8", done: true }, T0);
    expect(a.restTimer).toBeFalsy();
    a = logSet(a, SS + 1, 0, { reps: "10", rpe: "8", done: true }, T0 + 30000);
    expect(a.restTimer).toEqual({ e: SS + 1, s: 0, start: T0 + 30000 });
    /* round 4: the triceps have only three sets, so the raise ends that round alone */
    expect(endsRound(a, SS, 3)).toBe(true);
  });
  test("a superset leg that is a pair ends its round only when both sides are done", () => {
    let a = startWorkout(paired(), "pushA", T0, { sides: true });
    a = logSet(a, SS, 0, { reps: "12", rpe: "8", done: true }, T0);
    a = logSide(a, PAIR, 0, "L", { reps: "10", rpe: "8" });
    expect(endsRound(a, PAIR, 0)).toBe(false);   // one side typed is not a finished pair
    a = logSide(a, PAIR, 0, "R", { reps: "10", rpe: "8" });
    a = tickPair(a, PAIR, 0, T0 + 40000, true).active;
    expect(a.restTimer).toMatchObject({ e: PAIR, s: 0, start: T0 + 40000 });
  });
});

describe("the rest clock", () => {
  test("a tick starts it, the next tick writes the rest on the set before; stopping writes it too", () => {
    let a = startWorkout(FX, "pushA", T0, { sides: true });
    a = logSet(a, 0, 0, { reps: "5", rpe: "8", done: true }, T0);
    expect(a.restTimer).toEqual({ e: 0, s: 0, start: T0 });
    a = logSet(a, 0, 1, { reps: "5", rpe: "8", done: true }, T0 + 150000);
    expect(a.entries[0].sets[0].rest).toBe(150);
    expect(a.restTimer).toEqual({ e: 0, s: 1, start: T0 + 150000 });
    a = stopRest(a, T0 + 150000 + 95000);
    expect(a.restTimer).toBeNull();
    expect(a.entries[0].sets[1].rest).toBe(95);
  });
  test("untick keeps where the clock started, so a re-tick resumes it; +30s is this rest only", () => {
    let a = startWorkout(FX, "pushA", T0, { sides: true });
    a = logSet(a, 0, 0, { reps: "5", rpe: "8", done: true }, T0);
    a = adjustRest(a, 30, 120);
    expect(a.restTimer!.target).toBe(150);
    expect(adjustRest(a, -300, 150).restTimer!.target).toBe(15);
    a = logSet(a, 0, 0, { done: false }, T0 + 20000);
    expect(a.restTimer).toBeNull();
    expect(a.entries[0].sets[0]).toMatchObject({ restFrom: T0, done: false });
    expect(a.entries[0].sets[0].at).toBeUndefined();
    a = logSet(a, 0, 0, { done: true }, T0 + 30000);
    expect(a.restTimer).toEqual({ e: 0, s: 0, start: T0 });
    expect(a.entries[0].sets[0].restFrom).toBeUndefined();
  });
  test("no rest after the last set of the session; the session keeps each set's rest", () => {
    let a = startWorkout(FX, "pushA", T0, { sides: true });
    /* the session ends on the raise's fourth set: the superset partner has only three */
    expect(sessionOrder(a).slice(-1)[0]).toEqual({ ei: SS, si: 3 });
    a = logSet(a, SS, 3, { reps: "8", rpe: "9", done: true }, T0);
    expect(a.restTimer).toBeFalsy();
    /* ticking a set already behind a done one is catching the log up: no rest (doneAfter) */
    expect(logSet(a, 0, 0, { reps: "5", rpe: "8", done: true }, T0).restTimer).toBeFalsy();
    a = startWorkout(FX, "pushA", T0, { sides: true });
    a = logSet(a, 0, 0, { reps: "5", rpe: "8", done: true }, T0);
    a = logSet(a, 0, 1, { reps: "5", rpe: "8", done: true }, T0 + 100000);
    const s: any = finishWorkout(a, T0 + 3600000, "lb");
    expect(s.entries[0].sets[0]).toEqual({ weight: a.entries[0].sets[0].weight, reps: "5", rpe: "8", done: true, at: T0, rest: 100 });
  });
  test("the alarm follows the web's setting and target", () => {
    expect(restAlertMode(FX)).toBe("off");
    expect(restAlertMode({ prefs: { restAlert: "notify" } } as any)).toBe("notify");
    expect(restTargetSec(undefined, 120)).toBe(120);
    expect(restTargetSec(150, 120)).toBe(150);
    expect(restTargetSec(undefined, null)).toBe(90);
    expect(restUpWords("Bench")).toBe("Rest is up: Bench");
  });
});

describe("per-set targets from the web's setPrescription", () => {
  test("a 5/3/1 week: each set's reps and load, and why the last is different", () => {
    jest.useFakeTimers({ now: Date.parse("2026-12-09T12:00:00Z"), doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });
    try {
      const st = clone(FX); st.program.pushA[0].wave = "531";
      const a = startWorkout(st, "pushA", Date.now(), { sides: true });
      const v = new Coach().view(st, a, "lb");
      const rx = v[0].rx;
      expect(rx.map((r) => r.reps)).toEqual((a.entries[0].frozen as any).setReps);
      expect(rx.map((r) => r.load)).toEqual((a.entries[0].frozen as any).setLoads);
      expect(rx[2].tag).toBe("as many as you have, stopping one short of a missed rep");
      /* a set with nothing special says nothing */
      expect(v[1].rx[0].tag).toBe("");
    } finally { jest.useRealTimers(); }
  });
});

describe("swapping a movement, by the web's applySwap", () => {
  const state = FX;
  test("nothing logged: renamed in place, the old name kept as swapFrom, its warm-up and load dropped", () => {
    const a = startWorkout(state, "pushA", T0, { sides: true });
    const was = a.entries[1].name;
    const r = swapMovement(state, a, 1, "Machine Chest Press", null, { code: "busy", text: null }, "lb");
    expect(r.ok).toBe(true);
    const e = r.active.entries[1];
    expect(e.name).toBe("Machine Chest Press");
    expect(e.frozen).toMatchObject({ swapFrom: was, swapWhy: { code: "busy", text: null } });
    expect(e.frozen!.warm).toBeUndefined();
    expect(e.frozen!.planWeight).toBeUndefined();
    expect(r.active.entries.length).toBe(a.entries.length);
    /* and the way back is offered first */
    expect(swapChoices(state, e).back).toBe(was);
    const s: any = finishWorkout(logSet(r.active, 1, 0, { reps: "10", rpe: "8", done: true }, T0), T0 + 3600000, "lb");
    expect(s.entries.find((x: any) => x.name === "Machine Chest Press")).toMatchObject({ swapFrom: was });
  });
  test("sets logged: they stay with the old movement and the rest move to a new row after it", () => {
    let a = startWorkout(state, "pushA", T0, { sides: true });
    a = logSet(a, 1, 0, { reps: "10", rpe: "8", done: true }, T0);
    const r = swapMovement(state, a, 1, "Machine Chest Press", null, null, "lb");
    expect(r.ok).toBe(true);
    expect(r.active.entries.length).toBe(a.entries.length + 1);
    expect(r.active.entries[1].name).toBe(a.entries[1].name);
    expect(r.active.entries[1].sets.length).toBe(1);
    expect(r.active.entries[2]).toMatchObject({ name: "Machine Chest Press" });
    expect(r.active.entries[2].sets.length).toBe(2);
    expect(r.active.entries[3].name).toBe(a.entries[2].name);
    /* the rest clock follows its row when rows move */
    expect(r.active.restTimer).toEqual(a.restTimer);
  });
  test("half of a superset with sets logged is refused, in the web's words", () => {
    let a = startWorkout(state, "pushA", T0, { sides: true });
    a = logSet(a, SS, 0, { reps: "12", rpe: "8", done: true }, T0);
    const r = swapMovement(state, a, SS, "Cable Lateral Raise", null, null, "lb");
    expect(r.ok).toBe(false);
    expect(r.said).toBe("Already logged sets on this one. It's half of a superset, so it can't be split");
    expect(r.active).toBe(a);
  });
});

describe("notes in your own words", () => {
  test("on the exercise and on a set, kept with the session; empty removes", () => {
    let a: ActiveWorkout = startWorkout(FX, "pushA", T0, { sides: true });
    a = setNote(a, 0, null, "  bar felt slippery  ");
    a = setNote(a, 0, 1, "grip went");
    a = logSet(a, 0, 1, { reps: "5", rpe: "9", done: true }, T0);
    let s: any = finishWorkout(a, T0 + 3600000, "lb");
    expect(s.entries[0].unote).toBe("bar felt slippery");
    expect(s.entries[0].sets[0].unote).toBe("grip went");
    a = setNote(a, 0, null, "");
    s = finishWorkout(a, T0 + 3600000, "lb");
    expect(s.entries[0].unote).toBeUndefined();
  });
});
