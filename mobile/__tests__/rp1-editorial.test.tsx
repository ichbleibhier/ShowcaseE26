/* RP1: the restyled screens use the editorial tokens, not the old lit-glass ones (no gradient washes, no glow). */
import { readFileSync } from "fs";
import path from "path";

const src = (f: string) => readFileSync(path.join(__dirname, "../src", f), "utf8");
const FILES = ["app/workout.tsx", "app/finished.tsx", "app/cycle-review.tsx", "ui/records/RecordBook.tsx", "ui/workout/RestControls.tsx", "ui/finish/Celebration.tsx"];

test.each(FILES)("%s has no gradient bloom, glow or prism", (f) => {
  const s = src(f);
  expect(s).not.toMatch(/bloomA|bloomB|C\.prism|ELEV\.glow|textShadowRadius/);
});

test("the screens read E / ETYPE, and keep the testIDs they had", () => {
  expect(src("app/workout.tsx")).toMatch(/ETYPE\.num\b/);
  expect(src("app/finished.tsx")).toMatch(/testID="grade"/);
  expect(src("app/finished.tsx")).toMatch(/StatTriplet/);
  expect(src("app/finished.tsx")).toMatch(/testID="finished-done"/);
  expect(src("ui/records/RecordBook.tsx")).toMatch(/DisplayWord word="records"/);
  expect(src("app/workout.tsx")).toMatch(/testID="finish"/);
});

test("one cream primary button per screen: Finish workout, Done, Done / Let's go", () => {
  expect((src("app/workout.tsx").match(/<PrimaryButton/g) || []).length).toBe(1);
  expect((src("app/finished.tsx").match(/<PrimaryButton/g) || []).length).toBe(1);
});
