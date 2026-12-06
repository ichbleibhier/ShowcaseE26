/* LANE A: THE PHONE'S SESSION WITH A LEFT/RIGHT PAIR AND A SUPERSET, AS A FILE THE WEB APP IS
   TESTED WITH. mobile/__tests__/workout2-session.json is what this phone writes for Push A with
   its last movement (the superset's second half) planned as a pair, every set logged in the
   order the session runs, one minute apart, through the same functions the screen calls
   (logSet, logSide, tickPair), so the rests are the phone's own. tests/specs/workout2parity.mjs
   has the real web app start the same day, type the same numbers and finish it, and requires
   the same rows, sides, grade and records. If the shape changes this fails until the file is
   rewritten (UPDATE_GOLDEN=1 npx jest workout2golden). */
import { readFileSync, writeFileSync } from "fs";
import { finishWorkout, isPair, logSet, logSide, pairWanted, sessionOrder, startWorkout, tickPair } from "../src/lib/workout";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const OUT = __dirname + "/workout2-session.json";
export const NOW = Date.parse("2026-12-09T12:00:00Z");
export const PATCH = [{ day: "pushA", i: 5, set: { perSide: true } }];
afterEach(() => jest.useRealTimers());

test("the phone's paired superset session matches the file the web app is tested with", () => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });
  const st = JSON.parse(JSON.stringify(FX));
  for (const p of PATCH) Object.assign(st.program[p.day][p.i], p.set);
  const t0 = NOW - 3600000;
  let a = startWorkout(st, "pushA", t0, { sides: true });
  sessionOrder(a).forEach(({ ei, si }, k) => {
    const at = t0 + (k + 1) * 60000;
    const e = a.entries[ei];
    if (isPair(e)) {
      pairWanted(e, si).forEach((sd, j) => {
        const w = e.sets[si].sides![sd]!.weight || "20";
        a = logSide(a, ei, si, sd, { weight: w, reps: j ? "9" : "10", rpe: j ? "8.5" : "8" });
      });
      a = tickPair(a, ei, si, at, true).active;
    } else {
      a = logSet(a, ei, si, { weight: e.sets[si].weight || "20", reps: String(6 + ((ei + si) % 3)), rpe: "8", done: true }, at);
    }
  });
  const s: any = finishWorkout(a, NOW, "lb", () => 0.5);
  const pair = s.entries.find((e: any) => e.perSide);
  expect(pair && pair.sets.every((x: any) => x.sides && Object.values(x.sides).every((v: any) => v.done))).toBe(true);
  expect(s.entries[4].superset).toBe(true);
  expect(s.entries.some((e: any) => e.sets.some((x: any) => x.rest === 60))).toBe(true);
  const doc = { now: NOW, patch: PATCH, session: s };
  if (process.env.UPDATE_GOLDEN) writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
  expect(JSON.parse(readFileSync(OUT, "utf8"))).toEqual(JSON.parse(JSON.stringify(doc)));
});
