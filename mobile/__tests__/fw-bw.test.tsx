/* LANE FW 1: A LIFT THAT COUNTS YOU, ON THE PHONE (owner decision 23, lane WB on the web).
   Weighted dips were planned at 154.8 lb, written at 139.8 lb with 15 lb on the belt. After a
   new weigh-in of 138.4 lb the belt stays 15 (plates), the total follows you (153.4), and every
   number on the card says the belt: the box under "bw+" and the hint. */
import { readFileSync } from "fs";
const RN = require("react-native");
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { bwBoxKeep, bwBoxShow, hintText } from "../src/lib/workout";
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
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };
const lighter = () => { const st = clone(FX); st.bodyLog["2026-11-16"] = { w: 138.4, t: "07:30" }; return st; };

const normalText = () => jest.spyOn(RN, "useWindowDimensions").mockReturnValue({ width: 393, height: 852, scale: 3, fontScale: 1 });

test("the box holds the belt, the set keeps the total, at today's weight", async () => {
  normalText();
  await startWorkout(lighter());
  await press("lift-2");
  /* the belt on the plates, not 154.8 - 138.4 = 16.4 */
  expect(active().entries[2].sets.map((s: any) => s.weight)).toEqual(["153.4", "153.4", "153.4"]);
  expect(screen.getByTestId("w-2-0").props.value).toBe("15");
  expect(screen.getByTestId("bwpre-2-0", { includeHiddenElements: true })).toHaveTextContent("bw+");
  expect(screen.getByTestId("w-2-0").props.accessibilityLabel).toBe("Weighted Chest Dips set 1 load added to your bodyweight, in pounds");
  /* typing the belt stores you plus the belt */
  await type("w-2-1", "20");
  expect(active().entries[2].sets[1].weight).toBe("158.4");
  expect(screen.getByTestId("w-2-1").props.value).toBe("20");
  await type("w-2-1", "");
  expect(active().entries[2].sets[1].weight).toBe("");
});

/* The warm-up ramp is the engine's (warmupPlan, rungs "7.5 lb on the belt" since lane WB); this
   fixture's dips have no ramp, so the card's own words are checked here. */
test("the hint says the belt", async () => {
  await startWorkout(lighter());
  await press("lift-2");
  /* last time is said at the weight it was logged at (139.8 + 15), today at today's */
  expect(screen.getByTestId("hint-2")).toHaveTextContent("bw+15 lb · last time bw+15 × 6, 7, 7");
});

test("large text: the caption over the box says bw+", async () => {
  await startWorkout(lighter());
  await press("lift-2");
  expect(screen.getByTestId("set-stacked-2-0", { includeHiddenElements: true })).toHaveTextContent(/bw\+ lb/);
  expect(screen.getByTestId("w-2-0").props.value).toBe("15");
});

test("a plain lift keeps a plain box", async () => {
  normalText();
  await startWorkout(clone(FX));
  expect(screen.queryByTestId("bwpre-0-0", { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId("w-0-0").props.value).toBe("105");
});

test("the conversions, both ways", () => {
  expect(bwBoxShow(139.8, "154.8")).toBe("15");
  expect(bwBoxShow(0, "105")).toBe("105");
  expect(bwBoxKeep(139.8, "15")).toBe("154.8");
  expect(bwBoxKeep(139.8, "")).toBe("");
  expect(bwBoxKeep(0, "105")).toBe("105");
  expect(hintText('<summary><span><b>bw+15 lb</b> <span>· last time bw+15 × 6</span></span><span class="ex-hint-why">Why?</span></summary>x')).toBe("bw+15 lb · last time bw+15 × 6");
});
