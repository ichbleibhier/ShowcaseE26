/* THE PLAN BUILDER'S LIBRARY (lane FG): the web's own EX_LIBRARY from the shared engine, not a rebuilt pool. */
import { createEngine } from "@element26/core";
import { libraryPool, searchLibrary } from "../src/ui/plan/build/library";

const canon = (n: string) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

test("every movement in the web's library, once, with its gear and cue", () => {
  const e = createEngine({});
  const lib = e.EX_LIBRARY;
  const want = new Set<string>();
  Object.values(lib).forEach((rows) => rows.forEach((x) => { if (!/round 2/i.test(x.name)) want.add(canon(x.name)); }));
  const pool = libraryPool();
  expect(new Set(pool.map((r) => canon(r.name)))).toEqual(want);
  expect(pool.length).toBe(want.size);
  expect(pool.length).toBeGreaterThan(200);
  const bench = pool.find((r) => r.name === "Barbell Bench Press")!;
  expect(bench).toEqual({ name: "Barbell Bench Press", gear: "barbell", cue: "Touch the chest under control, no bounce." });
});
test("it holds everything a swap shortlist can offer", () => {
  const e = createEngine({});
  const have = new Set(libraryPool().map((r) => canon(r.name)));
  ["Barbell Bench Press", "Barbell Back Squat", "Lat Pulldown", "Dumbbell Curl"].forEach((n) =>
    e.swapOptionsFor(n).forEach((o) => expect(have.has(canon(o.name))).toBe(true)));
});
test("search still finds by every word typed, the person's own names included", () => {
  expect(searchLibrary("bench incline", null).every((r) => /incline/i.test(r.name) && /bench/i.test(r.name))).toBe(true);
  const st: any = { program: { a: [{ name: "Zercher Carry Thing", sets: 3, reps: "8" }] }, sessions: [] };
  expect(searchLibrary("zercher carry", st).map((r) => r.name)).toContain("Zercher Carry Thing");
});
