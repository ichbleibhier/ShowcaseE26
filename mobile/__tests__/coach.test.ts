/* THE PHONE'S WORKOUT CARDS SAY WHAT THE WEB APP'S SAY.

   tests/specs/nativecoach.mjs had the web app start each scripted workout with its own
   startWorkout(), log the scripted sets and record every card (packages/core/test/
   coach-answers.json). Here the phone starts the same workouts with its own startWorkout(),
   logs the same sets, asks the coach, and must give the same answer on every card: the
   Beat line word for word, the warm-up ramp, the PR on each set, the rest window. */
import { readFileSync } from "fs";
import { Coach } from "../src/lib/coach";
import { htmlRuns, plainText } from "../src/lib/richtext";
import { startWorkout } from "../src/lib/workout";

process.env.TZ = "UTC";
const ROOT = __dirname + "/../../";
const FX = JSON.parse(readFileSync(ROOT + "tests/fixtures/state-2026-11-17.json", "utf8"));
const GOLD = JSON.parse(readFileSync(ROOT + "packages/core/test/coach-answers.json", "utf8"));
const AT = Date.parse(GOLD.at);
afterEach(() => jest.useRealTimers());

describe.each(Object.keys(GOLD.script))("%s, as the web app would draw it", (wid) => {
  jest.useFakeTimers({ now: AT });
  const a = startWorkout(FX, wid, AT);
  (GOLD.script[wid] as [number, number, string, string, string][]).forEach(([ei, si, w, r, p], n) => {
    a.entries[ei].sets[si] = { weight: w, reps: r, rpe: p, done: !!(w || r), at: AT + (n + 1) * 60000 };
  });
  const view = new Coach().view(FX, a, "lb");
  jest.useRealTimers();
  const web = GOLD.answers[wid];
  test("same exercises in the same order", () => expect(a.entries.map((e) => e.name)).toEqual(web.map((c: any) => c.name)));
  web.forEach((c: any, i: number) => {
    test(`${c.name}: Beat line, word for word`, () => expect(view[i].tip).toEqual(htmlRuns(c.tipHTML)));
    test(`${c.name}: warm-up`, () => { expect(view[i].warmKind).toBe(c.warmKind); expect(view[i].warm).toEqual(c.warm); });
    test(`${c.name}: PRs`, () => expect(view[i].prs).toEqual(c.prs));
    test(`${c.name}: rest window`, () => expect(view[i].rest).toEqual(c.rest));
  });
});

test("the web's markup never reaches the screen as text", () => {
  for (const cs of Object.values(GOLD.answers) as any[]) for (const c of cs) {
    const t = plainText(c.tipHTML);
    expect(t).not.toMatch(/[<>]|&[a-z#0-9]+;/i);
    if (c.tipHTML) expect(t.length).toBeGreaterThan(20);
  }
  expect(htmlRuns('<b>a &times; b</b> <span class="po-sub">c&nbsp;d</span><br>e')).toEqual([
    { text: "a × b", bold: true, cls: "" }, { text: " ", bold: false, cls: "" }, { text: "c d", bold: false, cls: "po-sub" },
    { text: "\n", bold: false, cls: "" }, { text: "e", bold: false, cls: "" }]);
});
