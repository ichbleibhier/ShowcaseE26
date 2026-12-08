/* LANE RM: the Reminders sheet and the keeper, on the screen (expo-notifications mocked). Off with one
   plain explanation and one cream button; on with the three switches, the hour and what each will
   say; refused in iOS Settings with what to change there; VoiceOver labels and the largest text. */
import { readFileSync } from "fs";
import * as RN from "react-native";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

jest.mock("expo-notifications", () => {
  const pending = new Map<string, any>();
  const st = { perm: { granted: false, status: "undetermined", canAskAgain: true } as any, answer: { granted: true, status: "granted" } as any };
  return {
    __pending: pending, __st: st,
    getPermissionsAsync: jest.fn(async () => st.perm),
    requestPermissionsAsync: jest.fn(async () => { st.perm = st.answer; return st.answer; }),
    scheduleNotificationAsync: jest.fn(async (req: any) => { pending.set(req.identifier, { identifier: req.identifier, content: req.content, trigger: req.trigger }); return req.identifier; }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => { pending.delete(id); }),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...pending.values()]),
    SchedulableTriggerInputTypes: { DATE: "date" },
  };
});
import { AppProvider, useApp } from "../src/state/AppState";
import { RemindersSheet, ReminderKeeper } from "../src/ui/reminders";
import { resetNotifyMemo } from "../src/ui/reminders/notify";
import { KEEP_DEBOUNCE_MS } from "../src/ui/reminders/ReminderKeeper";

const N = require("expo-notifications");
const pending: Map<string, any> = N.__pending;
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 10, 18, 7, 5).getTime();
const now = () => NOW;
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
jest.setTimeout(30000);

let live: any = null;
function Probe() { live = useApp().state; return null; }
async function show(extra?: any) {
  kv.set("e26.state", JSON.stringify({ ...FX, ...(extra || {}) }));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><RemindersSheet visible onClose={() => {}} now={now} /><Probe /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("rm-sheet"));
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
beforeEach(() => {
  kv.clear(); pending.clear(); resetNotifyMemo(); live = null;
  N.__st.perm = { granted: false, status: "undetermined", canAskAgain: true };
  N.__st.answer = { granted: true, status: "granted" };
  jest.clearAllMocks();
});
afterEach(() => { jest.restoreAllMocks(); });

test("off: the display word, what you get, one cream button, and nothing asked until it is pressed", async () => {
  await show();
  await waitFor(() => expect(screen.getByTestId("rm-state")).toHaveTextContent("Off"));
  expect(screen.getByTestId("rm-word")).toHaveTextContent("reminders.");
  expect(screen.getByTestId("rm-word").props.accessibilityRole).toBe("header");
  expect(screen.getByText(/Nothing is sent to a server/)).toBeTruthy();
  expect(screen.getByTestId("rm-on")).toBeTruthy();
  expect(screen.queryByTestId("rm-train")).toBeNull();
  expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
});

test("turning on: iOS asked, the web's defaults stored, three switches with what each will say", async () => {
  await show();
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => expect(screen.getByTestId("rm-state")).toHaveTextContent("On, on this phone"));
  expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect([live.remindAt, live.remindBed, live.remindWake]).toEqual(["18:00", true, true]);
  expect(screen.getByTestId("rm-msg")).toHaveTextContent(/^Reminders on\./);
  for (const id of ["rm-train", "rm-bed", "rm-wake"]) expect(screen.getByTestId(id).props.accessibilityRole).toBe("switch");
  expect(screen.getByTestId("rm-train").props.accessibilityState.checked).toBe(true);
  expect(screen.getByTestId("rm-preview-train")).toHaveTextContent(/^Today at 6:00\sPM: “/);
  expect(screen.getByTestId("rm-preview-bed")).toHaveTextContent(/^Today at 10:30\sPM: “/);
  expect(screen.getByTestId("rm-off")).toBeTruthy();
  expect(screen.queryByTestId("rm-on")).toBeNull();   // the one cream button is gone once on
  await waitFor(() => expect([...pending.keys()].sort()).toEqual(expect.arrayContaining(["e26-rem-bed", "e26-rem-train"])));
});

test("the hour moves in 15 minute steps, by button and by VoiceOver's adjust, and the reminder follows", async () => {
  await show();
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => screen.getByTestId("rm-hour"));
  const hour = screen.getByTestId("rm-hour");
  expect(hour.props.accessibilityRole).toBe("adjustable");
  expect(hour.props.accessibilityLabel).toBe("Training reminder time");
  await act(async () => { await fireEvent.press(screen.getByTestId("rm-hour-plus", { includeHiddenElements: true })); });
  await waitFor(() => expect(live.remindAt).toBe("18:15"));
  await act(async () => { await fireEvent(screen.getByTestId("rm-hour"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } }); });
  await waitFor(() => expect(live.remindAt).toBe("18:00"));
  await act(async () => { await fireEvent(screen.getByTestId("rm-hour"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } }); });
  await waitFor(() => expect(live.remindAt).toBe("17:45"));
  await waitFor(() => {
    const d = pending.get("e26-rem-train").trigger.date as Date;
    expect([d.getHours(), d.getMinutes()]).toEqual([17, 45]);
  });
  expect(screen.getByTestId("rm-hour").props.accessibilityValue.text).toMatch(/5:45\sPM/);
});

test("switches: training off stores null and drops it; the morning one waits for logged mornings", async () => {
  /* no wake samples at all */
  const checkins: any = {};
  Object.keys(FX.checkins).forEach((d) => { const c = { ...FX.checkins[d] }; delete c.wokeAt; checkins[d] = c; });
  await show({ checkins });
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => screen.getByTestId("rm-wake-wait"));
  expect(screen.getByTestId("rm-wake").props.accessibilityState.checked).toBe(false);
  await press("rm-wake");
  await waitFor(() => expect(screen.getByTestId("rm-msg")).toHaveTextContent("Not enough logged mornings yet. It won't guess a time."));
  await press("rm-train");
  await waitFor(() => expect(live.remindAt).toBeNull());
  await waitFor(() => expect(pending.has("e26-rem-train")).toBe(false));
  expect(pending.has("e26-rem-bed")).toBe(true);
  expect(screen.getByTestId("rm-count")).toHaveTextContent(/^1 of 3 on\./);
});

test("refused in iOS: says where to change it, offers Settings, and stores nothing", async () => {
  N.__st.answer = { granted: false, status: "denied", canAskAgain: false };
  const open = jest.spyOn(RN.Linking, "openSettings").mockResolvedValue(undefined as any);
  await show();
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => screen.getByTestId("rm-denied"));
  expect(screen.getByTestId("rm-denied")).toHaveTextContent(/Open Settings, tap Notifications, then Element 26, and turn on Allow Notifications\./);
  expect(screen.getByTestId("rm-state")).toHaveTextContent("Blocked in iOS Settings");
  expect(live.remindAt).toBeUndefined();
  expect(pending.size).toBe(0);
  await press("rm-settings");
  expect(open).toHaveBeenCalled();
});

test("turning off cancels ours and says so", async () => {
  await show();
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => expect(pending.size).toBeGreaterThan(0));
  pending.set("rest-1", { identifier: "rest-1", content: { title: "Rest is up", data: {} }, trigger: {} });
  await press("rm-off");
  await waitFor(() => expect(screen.getByTestId("rm-state")).toHaveTextContent("Off"));
  expect([...pending.keys()]).toEqual(["rest-1"]);
  expect(screen.getByTestId("rm-msg")).toHaveTextContent("Reminders off. Nothing is scheduled on this phone.");
});

test("largest text: rows stack so nothing is cut off", async () => {
  jest.spyOn(RN, "useWindowDimensions").mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 3 });
  await show();
  await waitFor(() => screen.getByTestId("rm-on"));
  await press("rm-on");
  await waitFor(() => screen.getByTestId("rm-train"));
  let p: any = screen.getByTestId("rm-train").parent;
  let found = false;
  for (let i = 0; i < 8 && p; i++, p = p.parent) { const s = RN.StyleSheet.flatten(p.props && p.props.style); if (s && s.flexDirection === "column") { found = true; break; } }
  expect(found).toBe(true);
});

test("the keeper: schedules on start when on, follows a change, cancels on sign-out", async () => {
  kv.set("e26.native.reminders", JSON.stringify({ on: true }));
  N.__st.perm = { granted: true, status: "granted" };
  kv.set("e26.state", JSON.stringify({ ...FX, remindAt: "18:00", remindBed: true, remindWake: true }));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  let app: any = null;
  function Grab() { app = useApp(); return null; }
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><ReminderKeeper now={now} /><Grab /></AppProvider></SafeAreaProvider>);
  await waitFor(() => expect(pending.has("e26-rem-train")).toBe(true), { timeout: KEEP_DEBOUNCE_MS * 10 });
  expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  await act(async () => { await app.replaceState((s: any) => ({ ...s, remindAt: "20:30" })); });
  await waitFor(() => expect((pending.get("e26-rem-train").trigger.date as Date).getHours()).toBe(20), { timeout: KEEP_DEBOUNCE_MS * 10 });
  await act(async () => { await app.signOut(); });
  await waitFor(() => expect([...pending.keys()].filter((k) => k.startsWith("e26-rem-"))).toEqual([]), { timeout: KEEP_DEBOUNCE_MS * 10 });
});
