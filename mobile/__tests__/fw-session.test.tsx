/* LANE FW 3: CHANGING TODAY'S SESSION ON THE PHONE. Add a movement mid-workout (the web's
   suggestion fills the shape), move a lift earlier or later (a done lift keeps its place, the
   rest clock follows), and say what the room has (the web's travel switch: only movements not
   started, today only, the plan untouched). */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { moveLift, travelApply, travelPreview, type ActiveWorkout } from "../src/lib/workout";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const active = () => JSON.parse(kv.get("e26.native.active")!);
const names = () => active().entries.map((e: any) => e.name);
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); });

async function startWorkout(state: any) {
  kv.set("e26.state", JSON.stringify(noRamp(state)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  return r;
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };
const PUSH_A = ["Smith Flat Bench Press", "Incline Dumbbell Bench Press", "Weighted Chest Dips", "Mid Cable Fly (on bench)",
  "Dumbbell Lateral Raise", "Overhead Cable Triceps Extension"];

test("add a movement: the web's suggestion, the sets changed, on the end of today only", async () => {
  await startWorkout(clone(FX));
  await press("add-ex");
  await type("add-name", "Cable Crossover");
  expect(screen.getByTestId("add-shape")).toHaveTextContent("3 × 12-18 @ 8-9");
  expect(screen.getByTestId("add-sug")).toHaveTextContent(/Matches the isolation work already on this day/);
  await press("add-more");
  expect(screen.getByTestId("add-shape")).toHaveTextContent("4 × 12-18 @ 8-9");
  await press("add-go");
  await waitFor(() => expect(names()).toEqual([...PUSH_A, "Cable Crossover"]));
  const added = active().entries[6];
  expect(added.sets).toHaveLength(4);
  expect(added.frozen).toMatchObject({ reps: "12-18", rpe: "8-9" });
  /* the web's rule: the suggested rest window comes along only while the shape is the suggested one */
  expect(added.frozen.rest).toBeUndefined();
  expect(screen.getByTestId("notice")).toHaveTextContent("Added Cable Crossover to this workout");
  /* the screen goes to it, and the plan is not touched */
  expect(screen.getByTestId("w-6-0")).toBeTruthy();
  expect(JSON.parse(kv.get("e26.state")!).program.pushA.map((e: any) => e.name)).toEqual(PUSH_A);
});

test("the picker offers the movements you already do", async () => {
  await startWorkout(clone(FX));
  await press("add-ex");
  await type("add-name", "curl");
  expect(screen.getByTestId("add-pick-Preacher Curl")).toBeTruthy();
  await press("add-pick-Preacher Curl");
  expect(screen.getByTestId("add-name").props.value).toBe("Preacher Curl");
});

test("move a lift: earlier and later, the screen stays on it, a done lift keeps its place", async () => {
  await startWorkout(clone(FX));
  await press("lift-2");
  await press("mv-up-2");
  await waitFor(() => expect(names()[1]).toBe("Weighted Chest Dips"));
  expect(screen.getByTestId("notice")).toHaveTextContent("Weighted Chest Dips moved earlier");
  expect(screen.getByTestId("mv-up-1")).toBeTruthy();         // still in focus, now 2nd
  /* finish the bench, then try to move the dips above it */
  await press("lift-0");
  for (let si = 0; si < active().entries[0].sets.length; si++) { await type(`r-0-${si}`, "10"); await type(`p-0-${si}`, "8"); await press(`d-0-${si}`); }
  expect(screen.queryByTestId("mv-up-0")).toBeNull();          // done: no move buttons on it
  await press("lift-1");
  await press("mv-up-1");
  await waitFor(() => expect(screen.getByTestId("notice")).toHaveTextContent("That one's done. Its place in the session is set"));
  expect(names()[0]).toBe("Smith Flat Bench Press");
});

test("moveLift carries the rest clock with its lift", () => {
  const a: ActiveWorkout = { workoutId: "pushA", startedAt: 1, entries: ["A", "B", "C"].map((n) => ({ name: n, plan: { name: n }, sets: [{ weight: "", reps: "", rpe: "", done: false }] })),
    restTimer: { e: 2, s: 0, start: 5 } };
  const r = moveLift(a, 2, -1);
  expect(r.active.entries.map((e) => e.name)).toEqual(["A", "C", "B"]);
  expect(r.active.restTimer!.e).toBe(1);
  expect(moveLift(a, 0, -1).ok).toBe(false);
});

test("somewhere else: dumbbells only switches the cable work, keeps the rest, leaves the plan", async () => {
  await startWorkout(clone(FX));
  await press("travel");
  await press("tv-p-dumbbell");
  expect(screen.getByTestId("tv-head")).toHaveTextContent("Today's session, 2 changes");
  expect(screen.getByTestId("tv-r-3").props.accessibilityLabel).toBe("Mid Cable Fly (on bench) becomes Dumbbell Fly");
  expect(screen.getByTestId("tv-r-0").props.accessibilityLabel).toBe("Smith Flat Bench Press, nothing here for it");
  expect(screen.getByTestId("tv-stuck")).toHaveTextContent(/^One movement has nothing in this room/);
  await press("tv-go");
  await waitFor(() => expect(names()[3]).toBe("Dumbbell Fly"));
  expect(names()[5]).toBe("Dumbbell Overhead Extension");
  expect(active().entries[3].frozen).toMatchObject({ swapFrom: "Mid Cable Fly (on bench)", swapWhy: { code: "nogym", text: null } });
  expect(active().travelGear).toEqual(["dumbbell", "bodyweight", "band"]);
  expect(screen.getByTestId("notice")).toHaveTextContent("Switched 2 for today. Your plan is unchanged");
  expect(JSON.parse(kv.get("e26.state")!).program.pushA.map((e: any) => e.name)).toEqual(PUSH_A);
});

test("the travel switch leaves a started movement alone", () => {
  const st = clone(FX);
  const { startWorkout: begin } = require("../src/lib/workout");
  let a: ActiveWorkout = begin(st, "pushA", 1, { sides: true });
  a = { ...a, entries: a.entries.map((e, i) => (i === 3 ? { ...e, sets: e.sets.map((s, j) => (j === 0 ? { ...s, reps: "12", done: true } : s)) } : e)) };
  const rows = travelPreview(st, a, ["dumbbell", "bodyweight", "band"], "lb");
  expect(rows.find((r) => r.i === 3)).toMatchObject({ keep: true, started: true });
  const r = travelApply(st, a, ["dumbbell", "bodyweight", "band"], "lb");
  expect(r.active.entries[3].name).toBe("Mid Cable Fly (on bench)");
  expect(r.active.entries[3].sets[0]).toMatchObject({ reps: "12", done: true });
  expect(r.swaps.map((x) => x.to)).toEqual(["Dumbbell Overhead Extension"]);
});
