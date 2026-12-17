/* LANE A: WORKOUT DEPTH, ON THE SCREEN (Jest only; the iPhone checks are in handoff/lanes/A.md).
   Push A from the fixture, its last movement planned as a left/right pair: the superset card
   of rounds (A1/A2), the pair's gated tick, the rest clock's controls, a switch, a note, and
   the finished session in the web's shape. Then the rest alarm on its own. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { render } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { RestControls } from "../src/ui/workout/RestControls";
import { noRamp } from "../test-helpers/noRamp";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => "n1"),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: "timeInterval" },
}));
const N = require("expo-notifications");
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const active = () => JSON.parse(kv.get("e26.native.active")!);
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

async function startWorkout(state: any) {
  kv.set("e26.state", JSON.stringify(noRamp(state)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  return r;
}
const paired = () => { const st = clone(FX); st.program.pushA[5].perSide = true; return st; };
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };

test("a superset is one card of rounds, labelled A1 and A2, with the rest after each round", async () => {
  await startWorkout(paired());
  await press("lift-4");   /* gym mode (decision 20): bring the superset into focus first */
  const card = screen.getByTestId("superset-4");
  expect(card).toHaveTextContent(/Superset A · alternate, then rest/);
  expect(screen.getAllByText(/^A1 /).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/^A2 /).length).toBeGreaterThan(0);
  expect(screen.getByTestId("round-4-0")).toHaveTextContent(/Round 1 of 4/);
  expect(screen.getByTestId("roundrest-4-0")).toHaveTextContent("Rest after this round");
  /* the triceps have three sets, the raise four: the fourth round is the raise alone, and the
     session's last */
  expect(screen.getByTestId("round-4-3")).toHaveTextContent(/no set this round/);
  expect(screen.getByTestId("roundrest-4-3")).toHaveTextContent("Last round of the session, no rest needed");
  /* the first movement of a round starts no rest; its partner does */
  await type("r-4-0", "12"); await type("p-4-0", "8");
  await press("d-4-0");
  expect(screen.queryByTestId("rest")).toBeNull();
  expect(active().restTimer).toBeFalsy();
});

test("a pair: two sides, the tick waits for both, then the rest clock with +30s and I'm ready", async () => {
  await startWorkout(paired());
  await press("lift-4");   /* gym mode: the pair shares its unit with the raise */
  expect(screen.getByTestId("side-5-0-L")).toBeTruthy();
  expect(screen.getByTestId("side-5-0-R")).toBeTruthy();
  expect(screen.getByTestId("pair-5-0")).toHaveTextContent(/Left first, then right/);
  expect(screen.getByTestId("sr-5-0-L").props.accessibilityLabel).toBe("Overhead Cable Triceps Extension set 1 left, reps");
  await press("pd-5-0");
  await waitFor(() => expect(screen.getByTestId("notice")).toHaveTextContent("Needs L reps, R reps before this set is done"));
  await type("sr-5-0-L", "10"); await type("sp-5-0-L", "8");
  /* the second side aims at the first side's reps */
  expect(screen.getByTestId("sr-5-0-R").props.placeholder).toBe("10");
  await type("sr-5-0-R", "9"); await type("sp-5-0-R", "9");
  /* the raise's first set before it, so the pair ends the round */
  await type("r-4-0", "12"); await type("p-4-0", "8"); await press("d-4-0");
  await press("pd-5-0");
  await waitFor(() => expect(screen.getByTestId("pairsum-5-0")).toHaveTextContent(/90 lb · L 10 @8\s+R 9 @9/));
  expect(active().entries[5].sets[0].sides).toMatchObject({ L: { reps: "10", rpe: "8", done: true }, R: { reps: "9", rpe: "9", done: true } });
  expect(screen.getByTestId("rest")).toHaveTextContent(/rest after Overhead Cable Triceps Extension/);
  await press("rest-plus");
  await waitFor(() => expect(active().restTimer.target).toBeGreaterThanOrEqual(45));
  expect(screen.getByTestId("notice")).toHaveTextContent("Thirty seconds more");
  await press("rest-stop");
  await waitFor(() => expect(screen.queryByTestId("rest")).toBeNull());
  expect(active().restTimer).toBeNull();
  /* finished: the web's shape */
  await press("finish");
  await waitFor(() => expect(kv.get("e26.native.active")).toBeUndefined());
  const s = JSON.parse(kv.get("e26.state")!).sessions.at(-1);
  const e = s.entries.find((x: any) => x.perSide);
  expect(e.sets[0].sides.R).toMatchObject({ weight: "90", reps: "9", rpe: "9", done: true });
});

test("switch an exercise for today, with why; and a note in your own words", async () => {
  await startWorkout(FX);
  const was = FX.program.pushA[1].name;
  await press("lift-1");   /* gym mode: focus the lift first */
  await press("swap-1");
  expect(screen.getByTestId("swap-sheet")).toHaveTextContent(new RegExp(`Just for today\\. Your plan still asks for ${was.replace(/[()]/g, ".")} next time\\.`));
  await type("swap-search", "Hack Squat Machine");
  await press("swap-raw");
  expect(screen.getByTestId("swap-why")).toHaveTextContent(/Doing Hack Squat Machine instead/);
  await press("why-busy");
  await waitFor(() => expect(screen.getByTestId("notice")).toHaveTextContent("Switched to Hack Squat Machine"));
  expect(screen.getByTestId("swapfrom-1")).toHaveTextContent(`Instead of ${was} today`);
  expect(active().entries[1].frozen).toMatchObject({ swapFrom: was, swapWhy: { code: "busy", text: null } });
  /* the way back is offered first */
  await press("swap-1");
  await press("swap-back");
  await waitFor(() => expect(screen.getByTestId("notice")).toHaveTextContent(`Back to ${was}`));
  expect(active().entries[1].name).toBe(was);

  await press("lift-0");   /* gym mode */
  await press("note-0");
  await type("note-text", "grip went on the last rep");
  await press("note-save");
  await waitFor(() => expect(screen.getByTestId("exnote-0")).toHaveTextContent("Note: grip went on the last rep"));
  await press("note-0");
  await press("ns-1");
  await type("note-text", "felt heavy");
  await press("note-save");
  await waitFor(() => expect(screen.getByTestId("setnote-0-1")).toHaveTextContent("Note: felt heavy"));
  expect(active().entries[0]).toMatchObject({ unote: "grip went on the last rep" });
});

describe("the rest alarm", () => {
  const base = { lo: 60, name: "Bench Press", onStop: () => {}, onAdjust: () => {} };
  test("off: nothing goes off", async () => {
    const onAlerted = jest.fn();
    await render(<RestControls {...base} start={Date.now() - 120000} mode="off" onAlerted={onAlerted} />);
    expect(screen.queryByTestId("rest-up")).toBeNull();
    expect(onAlerted).not.toHaveBeenCalled();
  });
  test("buzz: once the target is reached, a buzz and the web's words, once", async () => {
    const onAlerted = jest.fn();
    const buzz = jest.spyOn(Haptics, "notificationAsync");
    await render(<RestControls {...base} start={Date.now() - 120000} mode="buzz" onAlerted={onAlerted} />);
    await waitFor(() => expect(screen.getByTestId("rest-up")).toHaveTextContent("Rest is up: Bench Press"));
    expect(onAlerted).toHaveBeenCalledTimes(1);
    expect(buzz).toHaveBeenCalled();
  });
  test("notify: a notification is scheduled for the moment the rest is up, and cancelled when it stops", async () => {
    const r = await render(<RestControls {...base} start={Date.now()} target={150} mode="notify" onAlerted={() => {}} />);
    await waitFor(() => expect(N.scheduleNotificationAsync).toHaveBeenCalled());
    const req = N.scheduleNotificationAsync.mock.calls.at(-1)[0];
    expect(req.content).toEqual({ title: "Rest is up", body: "Bench Press" });
    expect(req.trigger.type).toBe("timeInterval");
    expect(req.trigger.seconds).toBeGreaterThanOrEqual(149);
    expect(req.trigger.seconds).toBeLessThanOrEqual(150);
    r.unmount();
    await waitFor(() => expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith("n1"));
  });
});
