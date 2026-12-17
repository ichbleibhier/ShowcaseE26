/* LANE FW 2: PLATE MATHS IN THE WORKOUT. The Smith bench at 105 lb with a 25 lb carriage and the
   fixture's plates (45, 35, 25, 10, 5, 2.5): one line under the set you are on, the full
   breakdown behind it, the line following the box, the bw line on dips, and the gap sentence
   with the plates answered on the spot. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const stored = () => JSON.parse(kv.get("e26.state")!);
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

test("one line under the set you are on, the breakdown behind it", async () => {
  await startWorkout(clone(FX));
  expect(screen.getByTestId("plate-0")).toHaveTextContent("105 lb = 25 lb bar + 35 + 5 a side Plates");
  /* under set 1, not under the others */
  expect(screen.getAllByTestId("plate-0")).toHaveLength(1);
  await press("plate-0");
  expect(screen.getByTestId("plate-sheet")).toBeTruthy();
  expect(screen.getByTestId("plate-bar").props.accessibilityLabel).toBe("Bar: 25 lb");
  expect(screen.getByTestId("plate-side").props.accessibilityLabel).toBe("Each side: 35 lb + 5 lb");
  expect(screen.queryByTestId("plate-short")).toBeNull();
});

test("the line follows the box and the set you are on", async () => {
  await startWorkout(clone(FX));
  await type("w-0-0", "225");
  expect(screen.getByTestId("plate-0")).toHaveTextContent(/^225 lb = 25 lb bar \+ 2×45 \+ 10 a side/);
  /* set 1 done: the line moves to set 2's box */
  await type("r-0-0", "8"); await type("p-0-0", "8");
  await press("d-0-0");
  expect(screen.getByTestId("plate-0")).toHaveTextContent(/^105 lb = 25 lb bar \+ 35 \+ 5 a side/);
  await press("plate-0");
  expect(screen.getByTestId("plate-side").props.accessibilityLabel).toBe("Each side: 35 lb + 5 lb");
});

test("a load the plates cannot make says how short it is", async () => {
  await startWorkout(clone(FX));
  await type("w-0-0", "106");
  await press("plate-0");
  expect(screen.getByTestId("plate-short")).toHaveTextContent(/a side short/);
});

test("dips: the line says you and the belt, with nothing to open", async () => {
  await startWorkout(clone(FX));
  await press("lift-2");
  expect(screen.getByTestId("plate-2")).toHaveTextContent("you 139.8 + 15 lb on the belt");
});

test("nothing to count yet: the web's sentence, and the plates answered on the spot", async () => {
  const st = clone(FX); st.prefs.plates = []; st.prefs.plateStep = null;
  for (const g of st.gyms || []) { delete g.plates; delete g.plateStep; }
  await startWorkout(st);
  expect(screen.getByTestId("plate-0")).toHaveTextContent(/^No plate count for 105 lb yet/);
  await press("plate-0");
  await press("plate-step-2.5");
  await waitFor(() => expect(stored().prefs.plateStep).toBe(2.5));
  await waitFor(() => expect(screen.getByTestId("notice")).toHaveTextContent("Smallest plate 2.5 lb a side, so the bar moves in 5 lb"));
  await waitFor(() => expect(screen.getByTestId("plate-0")).toHaveTextContent(/^105 lb = 25 lb bar \+/));
});
