/* Lead wiring for owner decision #8: the Plan tab opens the manual builder, and a plan built by
   hand can be put back from "What changed your plan" (its row carries a photograph of the plan
   before it, which the engine's per-exercise planRevert does not handle). */
import { readFileSync } from "fs";
import { addLift, adoptDraft, blankDraft, renameDay, setDays } from "../src/ui/plan/build";
import { planRevertable } from "../src/ui/plan/planops";
import { undoAdopt } from "../src/ui/plan/build/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-12-07T12:00:00Z");

test("the Plan tab has a 'Build a plan by hand' entry wired to the builder", () => {
  const src = readFileSync(__dirname + "/../src/app/(tabs)/plan.tsx", "utf8");
  expect(src).toMatch(/testID="plan-build"/);
  expect(src).toMatch(/<BuildPlanSheet visible=\{building\}/);
});

test("a hand-built plan's history row is put back through its photograph, and only once", () => {
  let d = setDays(blankDraft(), 2);
  d = renameDay(d, 0, "Upper"); d = (addLift(d, 0, "Barbell Bench Press") as any).draft;
  d = renameDay(d, 1, "Lower"); d = (addLift(d, 1, "Barbell Back Squat") as any).draft;
  const r = adoptDraft(FX, { ...d, name: "Mine" }, NOW)!;
  const row = (r.state as any).planLog.find((c: any) => c.at === r.at);
  expect(row.before).toBeTruthy();
  expect(planRevertable(row)).toBe(false);          /* the engine path would show no button */
  const u = undoAdopt(r.state, r.at, NOW + 1000);
  expect(u.ok).toBe(true);
  expect(JSON.stringify((u.state as any).program)).toBe(JSON.stringify(FX.program));
  expect(undoAdopt(u.state, r.at, NOW + 2000).ok).toBe(false);
  const src = readFileSync(__dirname + "/../src/ui/plan/PlanHistory.tsx", "utf8");
  expect(src).toMatch(/row\.before && !planRevertable\(row\)/);
});

test("the Plan tab has an 'Import a plan' entry wired to the AI import sheet", () => {
  const src = readFileSync(__dirname + "/../src/app/(tabs)/plan.tsx", "utf8");
  expect(src).toMatch(/testID="plan-import"/);
  expect(src).toMatch(/<ImportPlanSheet visible=\{importing\}/);
});
