/* GYM MODE (owner decision 20): one lift in focus, jump via the strip, Previous / Next, auto-advance. */
import { AccessibilityInfo } from "react-native";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { readFileSync } from "fs";
import { nextUnfinished } from "../src/ui/workout/gym/Gym";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); });
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };
async function start() {
  kv.set("e26.state", JSON.stringify(FX)); kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await press("start");
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
}

test("nextUnfinished wraps and skips done units", () => {
  const u = [{ ei: 0, name: "a", done: true }, { ei: 1, name: "b", done: false }, { ei: 2, name: "c", done: false }];
  expect(nextUnfinished(u, 0)).toBe(1);
  expect(nextUnfinished(u, 2)).toBe(1);
  expect(nextUnfinished([{ ei: 0, name: "a", done: true }], 0)).toBe(-1);
});

test("one lift is in focus; the strip jumps to any other with one tap", async () => {
  await start();
  expect(screen.getByTestId("set-0-0")).toBeTruthy();
  expect(screen.queryByTestId("set-1-0")).toBeNull();
  expect(screen.getByTestId("lift-strip")).toBeTruthy();
  await press("lift-2");
  expect(screen.getByTestId("set-2-0")).toBeTruthy();
  expect(screen.queryByTestId("set-0-0")).toBeNull();
});

test("Previous and Next say where they go, and move the focus", async () => {
  await start();
  const name1 = FX.program.pushA[1].name;
  expect(screen.getByTestId("lift-prev").props.accessibilityLabel).toMatch(/none, this is the first/);
  expect(screen.getByTestId("lift-next").props.accessibilityLabel).toBe(`Next lift, ${name1}`);
  await press("lift-next");
  expect(screen.getByTestId("set-1-0")).toBeTruthy();
  expect(screen.getByTestId("lift-prev").props.accessibilityLabel).toBe(`Previous lift, ${FX.program.pushA[0].name}`);
  await press("lift-prev");
  expect(screen.getByTestId("set-0-0")).toBeTruthy();
});

test("the last set of a lift moves the focus to the next unfinished lift", async () => {
  await start();
  const n = JSON.parse(kv.get("e26.native.active")!).entries[0].sets.length;
  for (let si = 0; si < n; si++) { await type(`r-0-${si}`, "10"); await press(`d-0-${si}`); }
  await waitFor(() => expect(screen.getByTestId("set-1-0")).toBeTruthy());
  expect(screen.queryByTestId("set-0-0")).toBeNull();
});
