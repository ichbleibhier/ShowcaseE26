/* L5: THE REST OF THE FINISH, ON SCREEN. Finish → the web's celebration (none with Reduce
   Motion) → the grade card → when the cycle closed, the end-of-cycle review; and a review
   held for the cycle's last rest day shown when the app opens. Not a device test. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { finishWorkout, settle, startWorkout } from "../src/lib/workout";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
jest.setTimeout(30000);
let reduce = false;
beforeEach(() => {
  reduce = false;
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => reduce);
});
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const clockAt = (iso: string) => jest.useFakeTimers({ now: Date.parse(iso), doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });

async function open(state: any) {
  kv.clear();
  kv.set("e26.state", JSON.stringify(noRamp(state)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  return renderRouter("./src/app");
}
async function finishOneSet(r: any, reduceAtFinish?: boolean) {
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  await fireEvent.changeText(screen.getByTestId("r-0-0"), "10");
  await fireEvent.press(screen.getByTestId("d-0-0"));
  /* switched on here: the screens before this are not under test (their own heroes read it) */
  if (reduceAtFinish) reduce = true;
  await act(async () => { await fireEvent.press(screen.getByTestId("finish")); });
  await waitFor(() => expect(r.getPathname()).toBe("/finished"));
}

test("a workout ends quietly: day and date, the score, then the grade card; Done closes it", async () => {
  const r = await open(FX);
  await finishOneSet(r);
  const mine = JSON.parse(kv.get("e26.state")!).sessions.at(-1);
  await waitFor(() => screen.getByTestId("celebrate"));
  expect(screen.queryByTestId("cele-plate")).toBeNull();            // no plate, no confetti for a workout
  expect(screen.getByTestId("cele-score")).toBeTruthy();
  const pct = Math.round(mine.quality.pct * 100);
  await waitFor(() => expect(Number(screen.getByTestId("cele-score").props.children)).toBe(pct), { timeout: 4000 });
  await act(async () => { await fireEvent.press(screen.getByTestId("celebrate-tap")); });
  await waitFor(() => expect(screen.queryByTestId("celebrate")).toBeNull(), { timeout: 3000 });
  expect(screen.getByTestId("grade").props.children).toBe(mine.quality.grade);
  await act(async () => { await fireEvent.press(screen.getByTestId("finished-done")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/finished"));
  expect(r.getPathname()).not.toBe("/cycle-review");
});

test("with Reduce Motion there is no celebration: straight to the grade card", async () => {
  const r = await open(FX);
  await finishOneSet(r, true);
  await waitFor(() => screen.getByTestId("grade"));
  expect(screen.queryByTestId("celebrate")).toBeNull();
  expect(screen.queryByTestId("cele-score")).toBeNull();
});

/* rests floating, Pull B logged: Today offers Legs B, the last day of the cycle */
function lastDayOfCycle() {
  clockAt("2026-11-19T12:00:00Z");
  const st = clone(FX); st.prefs.restMode = "floating";
  const t = Date.parse("2026-11-18T18:00:00Z");
  const a = startWorkout(st, "pullB", t);
  a.entries.forEach((e) => e.sets.forEach((s, i) => { s.reps = "8"; s.done = true; s.at = t + i * 60000; }));
  return settle(st, finishWorkout(a, t + 3600000, "lb", () => 0.5)).state;
}

test("the workout that closes the cycle: the full celebration, the grade card, then the review", async () => {
  const r = await open(lastDayOfCycle());
  await finishOneSet(r);
  const st = JSON.parse(kv.get("e26.state")!);
  expect(st.sessions.at(-1).workoutId).toBe("legsB");
  expect(st.lastReview && st.lastReview.cur).toBeTruthy();
  await waitFor(() => screen.getByTestId("cele-plate"));
  expect(screen.getByTestId("cele-text").props.children).toBe("FULL CYCLE\nCOMPLETE");
  await act(async () => { await fireEvent.press(screen.getByTestId("celebrate-tap")); });
  await waitFor(() => expect(screen.queryByTestId("celebrate")).toBeNull(), { timeout: 3000 });
  await act(async () => { await fireEvent.press(screen.getByTestId("finished-done")); });
  await waitFor(() => expect(r.getPathname()).toBe("/cycle-review"));
  await waitFor(() => screen.getByTestId("slide-intro"));
  expect(screen.getByText("Your cycle,\nwrapped")).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByTestId("review-next")); });
  await waitFor(() => screen.getByTestId("slide-vol"));
  expect(screen.getByText("You moved a total of")).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByTestId("review-x")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/cycle-review"));
});

test("a review held for the cycle's last rest day is shown when the app opens, once that day has come", async () => {
  clockAt("2026-11-20T12:00:00Z");
  const st = clone(FX);
  /* the cycle closed on Legs B with its rest owed; today is that rest */
  const r1 = (() => {
    let s: any = st;
    for (const [wid, day] of [["pullB", 18], ["legsB", 19]] as const) {
      const t = Date.parse(`2026-11-${day}T18:00:00Z`);
      const a = startWorkout(s, wid, t);
      a.entries.forEach((e) => e.sets.forEach((x, i) => { x.reps = "8"; x.done = true; x.at = t + i * 60000; }));
      s = settle(s, finishWorkout(a, t + 3600000, "lb", () => 0.5)).state;
    }
    return s;
  })();
  expect(r1.reviewPending).toBe(true);
  r1.restDays = [...(r1.restDays || []), "2026-11-20"];
  reduce = true;                                                     // and the plain review
  const r = await open(r1);
  await waitFor(() => expect(r.getPathname()).toBe("/cycle-review"));
  await waitFor(() => screen.getByTestId("review-simple"));
  expect(screen.getByTestId("review-held")).toBeTruthy();
  expect(screen.getByText("Cycle review")).toBeTruthy();
  expect(JSON.parse(kv.get("e26.state")!).reviewPending).toBeUndefined();   // released and stored
  await act(async () => { await fireEvent.press(screen.getByTestId("review-close")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/cycle-review"));
});

test("the yes/no sheet shows the web's question and answers yes, no, or no when tapped outside", async () => {
  const { render } = require("@testing-library/react-native");
  const { AskSheet } = require("../src/app/finished");
  const said: boolean[] = [];
  const q = { title: "Write 2000 lb into your plan?", body: "2000 lb is a long way past anything on record.", yes: "Write it anyway", no: "Leave the plan" };
  await render(<AskSheet {...q} onAnswer={(ok: boolean) => said.push(ok)} />);
  const r = screen;
  expect(r.getByTestId("ask-title").props.children).toBe(q.title);
  expect(r.getByTestId("ask-body").props.children).toBe(q.body);
  expect(r.getByText("Write it anyway")).toBeTruthy();
  await fireEvent.press(r.getByTestId("ask-yes"));
  await fireEvent.press(r.getByTestId("ask-no"));
  await fireEvent.press(r.getByTestId("ask-bg"));
  expect(said).toEqual([true, false, false]);
});
