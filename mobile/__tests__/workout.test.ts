/* A workout logged on the phone becomes a session in the web's shape, and the shared core
   reads it to the same figures the web would. */
import { readFileSync } from "fs";
import { sessVolume, sessSets, e1rmOfSet } from "@element26/core";
import { startWorkout, finishWorkout, newId } from "../src/lib/workout";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));

test("start builds one row per planned set, carrying the planned load", () => {
  const a = startWorkout(FX, "pushA", 1_800_000_000_000);
  expect(a.entries.length).toBe(FX.program.pushA.length);
  a.entries.forEach((e, i) => {
    expect(e.sets.length).toBe(Math.max(1, Number(FX.program.pushA[i].sets) || 1));
    expect(e.sets[0].weight).toBe(String(FX.program.pushA[i].weight ?? ""));
  });
});
test("finish writes the web's session shape; untouched rows and exercises are left out", () => {
  const a = startWorkout(FX, "pushA", Date.UTC(2026, 11, 6, 10));
  a.entries[0].sets[0] = { weight: "100", reps: "10", rpe: "8", done: true, at: 5 };
  a.entries[0].sets[1] = { weight: "100", reps: "9", rpe: "9", done: true, at: 6 };
  a.entries[1].sets[0] = { ...a.entries[1].sets[0], reps: "12", done: true };
  const s = finishWorkout(a, Date.UTC(2026, 11, 6, 11), "lb", () => 0.123456789);
  expect(s).toMatchObject({ workoutId: "pushA", unit: "lb", by: "native", startedAt: a.startedAt });
  expect(s.id).toBe(newId(Date.UTC(2026, 11, 6, 11), () => 0.123456789));
  expect(s.id).toMatch(/^[0-9a-z]{9,}$/);
  expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(s.entries!.length).toBe(2);
  expect(s.entries![0]).toMatchObject({ name: FX.program.pushA[0].name, planWeight: FX.program.pushA[0].weight, reps: FX.program.pushA[0].reps });
  expect(s.entries![0].planKey).toMatch(/#0$/);
  expect(s.entries![0].sets).toEqual([{ weight: "100", reps: "10", rpe: "8", done: true, at: 5 }, { weight: "100", reps: "9", rpe: "9", done: true, at: 6 }]);
  // the shared core reads it to the expected figures
  expect(sessVolume(s)).toBe(100 * 10 + 100 * 9 + Number(a.entries[1].sets[0].weight || 0) * 12);
  expect(sessSets(s)).toBe(3);
  expect(e1rmOfSet(s.entries![0].sets![0])).toBeCloseTo(100 * (1 + 12 / 30), 10);
});

/* THE GOLDEN NATIVE SESSION. tests/fixtures/native-session.json is what this phone writes
   for a known workout; tests/specs/nativesession.mjs feeds that file to the real web app.
   If the native shape changes this test fails until the fixture is regenerated
   (UPDATE_GOLDEN=1 npx jest workout), so the web check always sees today's shape. */
test("the native session matches the golden fixture the web app is tested with", () => {
  const { writeFileSync } = require("fs");
  const path = __dirname + "/../../tests/fixtures/native-session.json";
  const t0 = new Date(2026, 10, 18, 12, 0, 0).getTime();
  const a = startWorkout(FX, "pushA", t0);
  a.entries[0].sets[0] = { weight: "102.5", reps: "10", rpe: "8", done: true, at: t0 + 60_000 };
  a.entries[0].sets[1] = { weight: "102.5", reps: "9", rpe: "9", done: true, at: t0 + 300_000 };
  a.entries[2].sets[0] = { weight: "154.8", reps: "6", rpe: "8.5", done: true, at: t0 + 900_000 };
  const s = finishWorkout(a, t0 + 3_600_000, "lb", () => 0.5);
  /* time zone-free: the clock fields are fixed, the rest is the code's own output */
  const norm = { ...s, id: "native-golden-1", startedAt: 1795003200000, finishedAt: 1795006800000, date: "2026-11-18",
    entries: s.entries!.map((e) => ({ ...e, sets: e.sets!.map((x: any) => ({ ...x, at: x.at - t0 + 1795003200000 })) })) };
  if (process.env.UPDATE_GOLDEN) writeFileSync(path, JSON.stringify(norm, null, 1) + "\n");
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(JSON.parse(JSON.stringify(norm)));
});

test("diagnostics mask account IDs and keys before keeping a message", () => {
  const d = require("../src/lib/diagnostics");
  d.clearProblems();
  d.record("error", new Error("401 for E26-AB2C-XY9Z with key 0123456789abcdef0123456789abcdef"));
  const m = d.problems()[0].msg;
  expect(m).not.toMatch(/AB2C|0123456789abcdef/);
  expect(m).toMatch(/E26-••••-••••/);
  expect(d.reportText("0.1.0")).toMatch(/ERROR/);
});
