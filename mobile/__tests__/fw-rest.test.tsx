/* LANE FW 5: THE REST GLASS HEAD IN THE REST DOCK (lane RS hero-rest-drop). A small, quiet drop at
   the dock's top right while you rest; hidden from VoiceOver (the clock is the information); the
   loop plays only with Reduce Motion off, the still otherwise. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act, within } from "expo-router/testing-library";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
afterEach(() => { jest.restoreAllMocks(); });

async function restAfterSet(reduce: boolean) {
  kv.clear(); keychain.clear();
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => reduce);
  const st = JSON.parse(JSON.stringify(FX)); st.gyms = st.gyms.slice(0, 1);    // one gym: no start check
  kv.set("e26.state", JSON.stringify(noRamp(st)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  expect(screen.queryByTestId("rest-glass", { includeHiddenElements: true })).toBeNull();
  await act(async () => { await fireEvent.changeText(screen.getByTestId("r-0-0"), "10"); });
  await act(async () => { await fireEvent.changeText(screen.getByTestId("p-0-0"), "8"); });
  await act(async () => { await fireEvent.press(screen.getByTestId("d-0-0")); });
  await waitFor(() => expect(screen.getByTestId("rest")).toBeTruthy());
}

test("the drop sits in the rest dock, hidden from VoiceOver", async () => {
  await restAfterSet(false);
  const g = screen.getByTestId("rest-glass", { includeHiddenElements: true });
  expect(g.props.accessibilityElementsHidden).toBe(true);
  expect(g.props.pointerEvents).toBe("none");
  await waitFor(() => expect(within(g).queryByTestId("hero-video", { includeHiddenElements: true })).toBeTruthy());
  /* the clock still says everything */
  expect(screen.getByTestId("rest").props.accessibilityLabel).toMatch(/^Rest after Smith Flat Bench Press/);
});

test("Reduce Motion: the still, no loop", async () => {
  await restAfterSet(true);
  const g = screen.getByTestId("rest-glass", { includeHiddenElements: true });
  await waitFor(() => expect(g).toBeTruthy());
  expect(within(g).getByTestId("glass-head-still", { includeHiddenElements: true })).toBeTruthy();
  expect(within(g).queryByTestId("hero-video", { includeHiddenElements: true })).toBeNull();
});

/* The dock reads solid (as WB's web fix 72bc125): the base under the tint is opaque, so set rows
   behind it are not legible even where the blur does not run. */
test("the rest dock has a near-opaque base under its glass", async () => {
  await restAfterSet(false);
  const base = screen.getByTestId("dock-base", { includeHiddenElements: true });
  const bg = [].concat(base.props.style).map((x: any) => x && x.backgroundColor).filter(Boolean).pop() as string;
  const alpha = Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(bg)![1]);
  expect(alpha).toBe(1);
});
