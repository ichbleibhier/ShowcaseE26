/* RP1: the restyled screens use the editorial tokens, not the old lit-glass ones (no gradient washes, no glow). */
import { readFileSync } from "fs";
import path from "path";

const src = (f: string) => readFileSync(path.join(__dirname, "../src", f), "utf8");
const FILES = ["app/workout.tsx", "app/finished.tsx", "app/cycle-review.tsx", "ui/records/RecordBook.tsx", "ui/workout/RestControls.tsx", "ui/finish/Celebration.tsx"];

/* RB, owner decision 26 (9 Dec 2026): asked "May I update the two tests that currently say 'no rainbow anywhere' so they check for that single
   rim instead?"; owner: "Yes do what's recommended". Was: no bloom, glow or C.prism in these files. Now: bloom, glow and text-shadow stay banned
   here, and C.prism is allowed ONLY in the editorial kit's primary button (ui/kit.tsx PrismRim), so these screens never paint it themselves. */
test.each(FILES)("%s has no gradient bloom, glow or text shadow", (f) => {
  const s = src(f);
  expect(s).not.toMatch(/bloomA|bloomB|ELEV\.glow|textShadowRadius/);
});
test.each(FILES)("%s paints no prism itself (the one rim lives in the kit's primary button)", (f) => {
  expect(src(f)).not.toMatch(/C\.prism/);
});
test("C.prism in the editorial kit sits only in PrismRim, which only the primary button uses", () => {
  const k = src("ui/kit.tsx");
  const uses = k.match(/<PrismRim /g) || [];
  expect(uses).toHaveLength(2);                                   /* Button primary, PillButton primary */
  expect(k).toMatch(/kind === "primary" \? <PrismRim/);
  expect(k).toMatch(/cream \? <PrismRim/);
});

test("the screens read E / ETYPE, and keep the testIDs they had", () => {
  expect(src("app/workout.tsx")).toMatch(/ETYPE\.num\b/);
  expect(src("app/finished.tsx")).toMatch(/testID="grade"/);
  expect(src("app/finished.tsx")).toMatch(/StatTriplet/);
  expect(src("app/finished.tsx")).toMatch(/testID="finished-done"/);
  expect(src("ui/records/RecordBook.tsx")).toMatch(/GlassHead head="records"/);
  expect(src("app/workout.tsx")).toMatch(/testID="finish"/);
});

test("one cream primary button per screen: Finish workout, Done, Done / Let's go", () => {
  expect((src("app/workout.tsx").match(/<PrimaryButton/g) || []).length).toBe(1);
  expect((src("app/finished.tsx").match(/<PrimaryButton/g) || []).length).toBe(1);
});
