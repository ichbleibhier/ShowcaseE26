/* LANE FW 4: THE START CHECK. With more than one gym, a fresh workout asks where you are
   training, once. Picking a gym puts the session there (its plates and kit), switches what
   that gym taught the app it lacks, and the finished session says where it was done. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { atGym, finishWorkout, startCheckDue, startWorkout as begin } from "../src/lib/workout";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const active = () => JSON.parse(kv.get("e26.native.active")!);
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
const LOTUS = "mv8r12s2a8ntm";

test("asked once at the start: the gyms, home first, with their kit", async () => {
  await startWorkout(clone(FX));
  expect(screen.getByTestId("gym-sheet")).toBeTruthy();
  const first = screen.getAllByTestId(/^gym-m/)[0];
  expect(first.props.accessibilityLabel).toMatch(/^Palma Vista Gym\. home gym/);
  await press(`gym-${LOTUS}`);
  await waitFor(() => expect(active()).toMatchObject({ gymId: LOTUS, gymName: "Lotus Gym", gymAsked: true }));
  expect(screen.getByTestId("notice")).toHaveTextContent("At Lotus Gym");
  expect(screen.queryByTestId("gym-sheet")).toBeNull();
  const lotus = JSON.parse(kv.get("e26.state")!).gyms.find((g: any) => g.id === LOTUS);
  expect(lotus.n).toBe(2);
});

test("skip, and it is not asked again", async () => {
  await startWorkout(clone(FX));
  await press("gym-skip");
  await waitFor(() => expect(active().gymAsked).toBe(true));
  expect(screen.queryByTestId("gym-sheet")).toBeNull();
  expect(active().gymId).toBeUndefined();
});

test("somewhere else opens the travel sheet", async () => {
  await startWorkout(clone(FX));
  await press("gym-elsewhere");
  await waitFor(() => expect(screen.getByTestId("travel-sheet")).toBeTruthy());
});

test("one gym: nothing to ask; a set logged: too late to ask", () => {
  const one = clone(FX); one.gyms = one.gyms.slice(0, 1);
  const a = begin(one, "pushA", 1, { sides: true });
  expect(startCheckDue(one, a)).toBe(false);
  const a2 = begin(FX, "pushA", 1, { sides: true });
  expect(startCheckDue(FX, a2)).toBe(true);
  a2.entries[0].sets[0] = { ...a2.entries[0].sets[0], reps: "8" };
  expect(startCheckDue(FX, a2)).toBe(false);
});

test("a gym's own swaps are applied, and the session says where it was done", () => {
  const a = begin(FX, "pullB", 1, { sides: true });
  const r = atGym(FX, a, "mvd5ige6gqrsl", "lb")!;
  expect(r.swaps.map((s) => [s.from, s.to])).toEqual([
    ["Cable Face Pull (two D-handles)", "Cable Face Pull"], ["Bayesian Cable Curl", "Incline Dumbbell Curl"]]);
  const i = r.swaps[0].i;
  expect(r.active.entries[i].frozen).toMatchObject({ swapFrom: "Cable Face Pull (two D-handles)", swapWhy: { code: "nogym", text: null } });
  /* only the gym record changed in the state */
  expect(r.state.program).toEqual(FX.program);
  const s = finishWorkout(r.active, 2, "lb");
  expect(s).toMatchObject({ gymId: "mvd5ige6gqrsl", gymName: "Uptown Gym" });
});
