/* L5: THE NATIVE SESSION FOR A WAVED PLAN, AS A FILE THE WEB APP IS TESTED WITH.

   packages/core/test/native-waved-session.json is what this phone writes for Push A with a
   5/3/1 wave on its first lift (setReps, setLoads, setPcts, amrap), a warm-up ramp from the
   plan, a side mode, a superset and two techniques (myo-reps, a drop set), every set logged. (Not a left/right pair: the phone cannot
   log one yet; finish2.test.tsx checks how it is left off.) tests/specs/finish2parity.mjs
   has the real web app start and log the same workout with its own startWorkout() and
   finishWorkout(), and requires the frozen plan fields and the grade to be the same.
   If the native shape changes this fails until the file is rewritten
   (UPDATE_GOLDEN=1 npx jest finish2golden), so the web check always sees today's shape. */
import { readFileSync, writeFileSync } from "fs";
import { finishWorkout, startWorkout } from "../src/lib/workout";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const OUT = __dirname + "/../../packages/core/test/native-waved-session.json";
/* the wave's third week: 5, 3 and 1+ reps, so a set's own target is not the day's summary */
export const NOW = Date.parse("2026-12-09T12:00:00Z");
/* the plan changes, applied the same way by the spec */
export const PATCH = [
  { day: "pushA", i: 0, set: { wave: "531" } },
  { day: "pushA", i: 1, set: { warmups: [{ pct: 50, reps: 8 }, { pct: 70, reps: 4 }], warmupNote: "light" } },
  { day: "pushA", i: 2, set: { sideMode: "both" } },
  /* techniques: a myo-rep and a drop set are not worth what a straight set is */
  { day: "pushA", i: 3, set: { tech: [{ k: "myoreps" }] } },
  { day: "pushA", i: 5, set: { tech: [{ k: "drop" }] } },
];
afterEach(() => jest.useRealTimers());

test("the native waved session matches the file the web app is tested with", () => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });
  const st = JSON.parse(JSON.stringify(FX));
  for (const p of PATCH) Object.assign(st.program[p.day][p.i], p.set);
  /* started an hour before NOW and finished at NOW: the web's Finish in the spec runs on a
     clock fixed at NOW, so both end at the same moment */
  const t0 = NOW - 3600000;
  const a = startWorkout(st, "pushA", t0);
  /* a fixed log: the loads the rows ask for, reps 5-7, RPE 8, every set ticked */
  a.entries.forEach((e, ei) => e.sets.forEach((s, i) => {
    s.reps = String(5 + ((ei + i) % 3)); s.rpe = "8"; s.done = true; s.at = t0 + (ei * 8 + i + 1) * 60000;
    if (s.weight === "") s.weight = "20";
  }));
  /* the waved lift: 3 reps on the set that asked for 5. Only the per-set targets (setReps)
     see that as short; the day's summary ("1") does not. */
  a.entries[0].sets.forEach((s, i) => { s.reps = ["3", "3", "4"][i] ?? "3"; });
  const s = finishWorkout(a, NOW, "lb", () => 0.5);
  const doc = { now: NOW, patch: PATCH, session: s };
  expect((s.entries![0] as any).waved).toBe("531");
  expect((s.entries![0] as any).amrapLast).toBe(true);           // a week with an as-many-as-you-can set
  expect((s.entries![0] as any).setReps).toEqual(["5", "3", "1+"]);
  if (process.env.UPDATE_GOLDEN) writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
  expect(JSON.parse(readFileSync(OUT, "utf8"))).toEqual(JSON.parse(JSON.stringify(doc)));
});
