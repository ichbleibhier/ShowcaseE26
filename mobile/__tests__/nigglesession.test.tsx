/* SOMETHING HURT, MID-SESSION. Body has the same sheet, but a niggle is noticed with a bar
   in your hands, and an open one is what stops the app adding weight to that movement. The
   whole path through the real router: start a session, open the sheet off the exercise, say
   where and how bad, and find it in the saved state attached to that movement.

   Its own file because this suite drives the router, and the model's own checks (niggle.test.tsx)
   render a screen directly; the two render helpers do not share a screen. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => "n1"),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: "timeInterval" },
}));
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); });
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const saved = () => JSON.parse(kv.get("e26.state")!);

test("the workout offers Something hurt, and it reaches the log on that movement", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));

  await waitFor(() => screen.getByTestId("hurt-0"));
  expect(screen.queryByTestId("hurt-sheet")).toBeNull();        // CONTROL: nothing is open yet
  const before = (saved().hurts || []).length;

  await press("hurt-0");
  await waitFor(() => screen.getByTestId("hurt-sheet"));
  await press("hurt-where-shoulder");
  await press("hurt-level-sore");
  await press("hurt-save");

  await waitFor(() => {
    const open = (saved().hurts || []).filter((h: any) => h && !h.settled && h.where === "shoulder");
    expect(open.length).toBe(1);
    // CONTROL: attached to the movement whose button it was, not to nothing and not to all of them
    expect(String(open[0].ex || "").length).toBeGreaterThan(0);
    expect((saved().hurts || []).length).toBe(before + 1);
  });
});
