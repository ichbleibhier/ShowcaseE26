/* RELEVANT TO YOUR TRAINING (lane FG): the web's researchPicks on the phone, from the engine. Computed from the
   log on this device; the switch in Settings turns it off; at most three, each with its reason. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import { researchPicksFor } from "../src/ui/research/picks";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 10, 18, 12).getTime();
const paper = (id: string, topics: string[], title: string) => ({ id, topics, title, quickTakeaway: "", forLifters: "", type: "rct", publishedAt: NOW - 864e5 }) as any;
const FEED = [
  paper("a", ["nutrition"], "Protein timing in older adults"),
  paper("b", ["hypertrophy"], "Training volume and muscle growth: a dose-response study"),
  paper("c", ["strength"], "Load and frequency for strength"),
  paper("d", ["hypertrophy"], "Proximity to failure and hypertrophy"),
  paper("e", ["programming"], "Specialising one muscle at a time"),
];

test("the phone's picks are exactly the engine's (the web's code), with their reasons", () => {
  const picks = researchPicksFor(FX, FEED, NOW);
  const e: any = createEngine({}, { nowMs: () => NOW }); e.setState(JSON.parse(JSON.stringify(FX)));
  const web = e.researchPicks(FEED).map((x: any) => ({ id: x.p.id, why: x.why }));
  expect(picks.map((x) => ({ id: x.p.id, why: x.why }))).toEqual(web);
  expect(picks.length).toBeGreaterThan(0);
  expect(picks.length).toBeLessThanOrEqual(3);
  picks.forEach((x) => expect(x.why).toMatch(/^You/));
  expect(new Set(picks.map((x) => x.p.id)).size).toBe(picks.length);
});
test("off when the Settings switch is off; nothing without a feed or a state", () => {
  const off = { ...FX, prefs: { ...FX.prefs, researchPicks: false } };
  expect(researchPicksFor(off, FEED, NOW)).toEqual([]);
  expect(researchPicksFor(FX, [], NOW)).toEqual([]);
  expect(researchPicksFor(null, FEED, NOW)).toEqual([]);
});
test("the given state is not changed", () => {
  const s = JSON.parse(JSON.stringify(FX)); const before = JSON.stringify(s);
  researchPicksFor(s, FEED, NOW);
  expect(JSON.stringify(s)).toBe(before);
});
test("the Research screen puts the picks first, only with no search and no topic or type filter", () => {
  const src = readFileSync(__dirname + "/../src/ui/research/ResearchScreen.tsx", "utf8");
  expect(src).toMatch(/!q && !f\.topics\.length && !f\.types\.length \? researchPicksFor\(app\.state, sorted\)/);
  expect(src).toMatch(/testID="research-picks"/);
  expect(src).toMatch(/<Sec t="Relevant to your training" \/>/);
});
