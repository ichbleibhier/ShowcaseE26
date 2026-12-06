/* L5: THE REST OF THE FINISH, THE LOGIC. The web's own code (packages/core, generated from
   index.html) does all of it; these prove the phone hands it over and takes the answers back:
   * Start: every row is the web's own (index.html planEntry through activeEntriesFor), so
     the frozen prescription (setReps, setLoads, setPcts, warmups, sideMode, superset...) is
     on the session; pairs are left off until the phone can log them.
   * askConfirm: the web's question for a load that looks wrong comes back word for word;
     no leaves the plan alone, yes writes it into the plan AS IT IS NOW.
   * flushHeldCycleReview / releaseHeldCycleReview: a cycle that closes with a rest still
     owed holds its review, and the review is released once that rest has come.
   * the celebration's timing and words, and the review's slides. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import { finishWorkout, hostedEngine, releaseHeldReview, settle, startWorkout, webRows, type ActiveWorkout } from "../src/lib/workout";
import { CYCLE, QUIET, celeContent, cycleVolume, quietCount } from "../src/ui/finish/celebration";
import { simpleReview, wrappedSlides } from "../src/ui/finish/review";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const T0 = Date.parse("2026-11-25T12:00:00Z");
const timers = (now: number) => jest.useFakeTimers({ now, doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });
afterEach(() => jest.useRealTimers());

/* Push A with a 5/3/1 wave on its first lift, a warm-up ramp the plan prescribes on the
   second, a side mode on the third and a pair on the last. */
function richer() {
  const st = clone(FX);
  st.program.pushA[0].wave = "531";
  st.program.pushA[1].warmups = [{ pct: 50, reps: 8 }, { pct: 70, reps: 4 }];
  st.program.pushA[1].warmupNote = "light";
  st.program.pushA[2].sideMode = "both";
  st.program.pushA[5].perSide = true;
  return st;
}
function logAll(a: ActiveWorkout, t: number) {
  a.entries.forEach((e, ei) => e.sets.forEach((s, i) => { s.reps = String(5 + (i % 3)); s.rpe = "8"; s.done = true; s.at = t + (ei * 10 + i) * 60000; }));
}
function cycleDay(st: any, wid: string, t: number) {
  const a = startWorkout(st, wid, t);
  logAll(a, t);
  return settle(st, finishWorkout(a, t + 3600000, "lb", () => 0.5));
}

describe("Start builds the web's rows", () => {
  test("every frozen plan field the web copies at Start is on the row and on the session", () => {
    timers(T0);
    const st = richer();
    const web = webRows(st, "pushA")!;
    const a = startWorkout(st, "pushA", T0);
    expect(a.entries.length).toBe(web.length);
    const wave = a.entries[0].frozen as any;
    expect(wave).toMatchObject({ waved: "531", pctOf: "tm", projected: "wave" });
    expect(Array.isArray(wave.setReps) && Array.isArray(wave.setLoads) && Array.isArray(wave.setPcts)).toBe(true);
    expect(a.entries[0].sets.length).toBe(wave.setReps.length);
    /* each set row asks for the week's own load for that set */
    expect(a.entries[0].sets.map((s) => s.weight)).toEqual(wave.setLoads.map(String));
    expect(a.entries[1].frozen).toMatchObject({ warm: "plan", warmups: [{ pct: 50, reps: 8 }, { pct: 70, reps: 4 }], warmupNote: "light" });
    expect(a.entries[2].frozen).toMatchObject({ sideMode: "both" });
    expect(a.entries[4].frozen).toMatchObject({ superset: true });
    /* a pair is not logged as one on the phone yet: its pair fields are left off */
    expect(web[5].perSide).toBe(true);
    for (const k of ["perSide", "sideRest", "startSide", "altStyle"]) expect(a.entries[5].frozen).not.toHaveProperty(k);

    logAll(a, T0);
    const s: any = finishWorkout(a, T0 + 3600000, "lb", () => 0.5);
    s.entries.forEach((e: any, i: number) => {
      const { sets, ...frozen } = clone(web[i]);
      for (const k of ["perSide", "sideRest", "startSide", "altStyle"]) if (frozen.perSide) delete frozen[k];
      const { sets: _s, ...mine } = e;
      expect(mine).toEqual(frozen);
    });
  });
  test("a workout started before the rows existed still finishes on the plain plan fields", () => {
    const a = startWorkout(FX, "pushA", T0);
    a.entries.forEach((e) => delete e.frozen);
    logAll(a, T0);
    const s: any = finishWorkout(a, T0 + 3600000, "lb", () => 0.5);
    expect(s.entries[0]).toMatchObject({ name: FX.program.pushA[0].name, planWeight: FX.program.pushA[0].weight, rest: FX.program.pushA[0].rest });
    expect(s.entries[0].planKey).toMatch(/#0$/);
  });
});

describe("askConfirm: the web's sheet for a load that looks wrong", () => {
  const name = FX.program.pushA[0].name;
  const weightIn = (st: any) => st.program.pushA[0].weight;
  test("the question is the web's, word for word; nothing is written before it is answered", () => {
    const doc = clone(FX);
    const { engine, asks } = hostedEngine(doc);
    expect(engine.applyProgression(name, 2000, null, null, { wid: "pushA" })).toBe(false);
    expect(asks.length).toBe(1);
    expect(asks[0]).toMatchObject({ title: "Write 2000 lb into your plan?", yes: "Write it anyway", no: "Leave the plan" });
    expect(asks[0].body).toBe(`2000 lb is a long way past anything on record for ${name}. The most you have logged is 125 lb.`);
    expect(weightIn(doc)).toBe(FX.program.pushA[0].weight);
  });
  test("no leaves the plan; yes writes the load into the plan as it is now, and says so", async () => {
    const { engine, asks } = hostedEngine(clone(FX));
    engine.applyProgression(name, 2000, null, null, { wid: "pushA" });
    engine.applyProgression(name, 3000, null, null, { wid: "pushA" });
    expect(await asks[0].answer(false, clone(FX))).toBeNull();
    /* the person changed something else after Finish: it must survive the yes */
    const now = clone(FX); now.sleepTarget = 7.25;
    const before = JSON.stringify(now);
    const r = await asks[1].answer(true, now);
    expect(JSON.stringify(now)).toBe(before);              // the caller's state is not touched
    expect(r).not.toBeNull();
    expect(weightIn(r!.state)).toBe(3000);
    expect((r!.state as any).sleepTarget).toBe(7.25);
    expect(r!.said).toBe(`${name} is now 3000 lb in your plan`);
    expect((r!.state as any).planLog.length).toBe(FX.planLog.length + 1);
  });
  test("settle hands its questions back (none for an ordinary raise)", () => {
    const last = FX.sessions.filter((s: any) => s.workoutId === "pushB").slice(-1)[0];
    const s = clone(last);
    Object.assign(s, { id: "t2", date: "2026-11-18", startedAt: Date.parse("2026-11-18T18:30:00Z"), finishedAt: Date.parse("2026-11-18T19:30:00Z") });
    delete s.quality; delete s.progression;
    const r = settle({ ...FX, prefs: { ...FX.prefs, progression: "auto" } }, s);
    expect(Array.isArray(r.asks)).toBe(true);
    expect(r.asks.length).toBe(0);
  });
});

describe("the end of the cycle", () => {
  test("rests floating: the workout that closes the cycle finishes it, and the review is the web's", () => {
    timers(Date.parse("2026-11-19T12:00:00Z"));
    let st: any = clone(FX); st.prefs.restMode = "floating";
    const one = cycleDay(st, "pullB", Date.parse("2026-11-18T18:00:00Z"));
    expect(one.cycleFinished).toBe(false);
    const two = cycleDay(one.state, "legsB", Date.parse("2026-11-19T18:00:00Z"));
    expect(two.cycleFinished).toBe(true);
    st = two.state;
    const r = st.lastReview;
    expect(r && r.cur && r.cur.n).toBeGreaterThanOrEqual(2);
    expect(st.reviewPending).toBeUndefined();
    const E = createEngine({}); E.setState(clone(st));
    const slides = wrappedSlides(r, "lb", (id) => id, E);
    expect(slides[0]).toMatchObject({ kicker: "Cycle complete", hero: "Your cycle,\nwrapped" });
    expect(slides.find((x) => x.key === "vol")).toMatchObject({ kicker: "You moved a total of", big: { to: r.cur.vol } });
    expect(slides.find((x) => x.key === "n")!.big).toEqual({ to: r.cur.n, dur: 900 });
    expect(slides.at(-2)!.questions).toBe(true);
    expect(slides.at(-1)).toMatchObject({ hero: "Onto the\nnext cycle", last: true });
    const simple = simpleReview(r, "lb", (id) => id)!;
    expect(simple.vol).toBe(r.cur.vol.toLocaleString() + " lb");
  });
  test("a rest still owed holds the review (the web's reviewPending); it is released once that day has come", () => {
    timers(Date.parse("2026-11-19T19:30:00Z"));
    const one = cycleDay(clone(FX), "pullB", Date.parse("2026-11-18T18:00:00Z"));
    const two = cycleDay(one.state, "legsB", Date.parse("2026-11-19T18:00:00Z"));
    expect(two.cycleFinished).toBe(false);
    expect((two.state as any).reviewPending).toBe(true);
    expect((two.state as any).lastReview).toBeTruthy();
    expect(releaseHeldReview(two.state)).toBeNull();            // the rest is still owed: held
    /* the rest day taken (as the web records one): released on the next open */
    timers(Date.parse("2026-11-20T12:00:00Z"));
    const rested: any = clone(two.state); rested.restDays = [...(rested.restDays || []), "2026-11-20"];
    const out: any = releaseHeldReview(rested);
    expect(out).not.toBeNull();
    expect(out.reviewPending).toBeUndefined();
    expect(rested.reviewPending).toBe(true);                      // on a copy
    expect(releaseHeldReview(out)).toBeNull();
    /* or trained through: the next finished workout releases it (the web's
       flushHeldCycleReview, hosted by the phone) */
    const next = cycleDay(two.state, "pushA", Date.parse("2026-11-20T18:00:00Z"));
    expect(next.reviewReleased).toBe(true);
    expect((next.state as any).reviewPending).toBeUndefined();
  });
});

describe("the celebration's timing and words (index.html celebrate / quietFinish)", () => {
  test("the score holds at 0, then climbs in-out to the score in 1.5 s", () => {
    expect(quietCount(87, 0)).toBe(0);
    expect(quietCount(87, QUIET.hold)).toBe(0);
    expect(quietCount(87, QUIET.hold + QUIET.dur / 2)).toBe(44);
    expect(quietCount(87, QUIET.hold + QUIET.dur)).toBe(87);
    expect([QUIET.auto, QUIET.fade]).toEqual([4800, 420]);
    expect(cycleVolume(10000, CYCLE.volAt)).toBe(0);
    expect(cycleVolume(10000, CYCLE.volAt + CYCLE.volDur)).toBe(10000);
    expect([CYCLE.confettiAt, CYCLE.confetti, CYCLE.auto, CYCLE.fade]).toEqual([1220, 130, 6000, 540]);
  });
  test("the words: day and date, score, the headline or the volume, the plate", () => {
    const c = celeContent({ cycle: false, dayName: "Push A", date: "Wed, Nov 25", quality: { pct: 0.874 }, head: null, volume: 12345.6, unit: "lb", rotation: 6 });
    expect(c).toMatchObject({ kind: "workout", kicker: "Push A · Wed, Nov 25", pct: 87, head: null, plainLine: "12,346 lb moved", plate: "6/6" });
    expect(celeContent({ cycle: true, dayName: "x", date: "y", quality: null, head: { title: "T" }, volume: 0, unit: "kg", rotation: 4 }))
      .toMatchObject({ kind: "cycle", pct: null, head: { title: "T", sub: "" }, plainLine: "Logged.", plate: "4/4" });
  });
});
