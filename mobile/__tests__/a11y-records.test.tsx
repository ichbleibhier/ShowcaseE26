/* Record Book accessibility (audit: focus on page change, empty search, large text). Not a device test. */
import { readFileSync } from "fs";
import { AccessibilityInfo, PixelRatio } from "react-native";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { RecordBook } from "../src/ui/records/RecordBook";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(20000);
beforeEach(() => { kv.clear(); });
const day = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
const ent = (name: string, w: number) => ({ name, reps: "5", rpe: "8", note: "", sets: [{ weight: String(w), reps: "5", rpe: "8", done: true }] });
const sess = (n: number, w: number) => ({ id: "s" + n, workoutId: "pushA", date: day(n), startedAt: Date.parse(day(n) + "T12:00:00Z"), finishedAt: Date.parse(day(n) + "T13:00:00Z"),
  entries: ["Back Squat", "Bench Press", "Deadlift", "Overhead Press", "Barbell Row"].map((n2, i) => ent(n2, w + i * 10)) });
async function show() {
  kv.set("e26.state", JSON.stringify({ prefs: { units: "lb" }, program: {}, sessions: [sess(1, 100), sess(8, 105), sess(15, 110)] }));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}><AppProvider><RecordBook /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("records-screen"));
  await waitFor(() => screen.getByTestId("records-search"));
}

test("the heading is a header; the count sits in a wrapping row", async () => {
  await show();
  expect(screen.getByText("Record book").props.accessibilityRole).toBe("header");
  expect(screen.getByTestId("records-count").parent!.props.style.flexWrap).toBe("wrap");
});

test("search with no match shows a message and announces it after a pause", async () => {
  const a = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
  await show();
  await fireEvent.changeText(screen.getByTestId("records-search"), "zzzz");
  expect(screen.getByTestId("records-no-match")).toHaveTextContent("No matching movements");
  expect(a).not.toHaveBeenCalled();                               // not on every keystroke
  await waitFor(() => expect(a).toHaveBeenCalledWith("No matching movements", expect.anything()), { timeout: 3000 });
  await fireEvent.changeText(screen.getByTestId("records-search"), "squat");
  expect(screen.queryByTestId("records-no-match")).toBeNull();
  await waitFor(() => expect(a).toHaveBeenLastCalledWith("1 movement", expect.anything()), { timeout: 3000 });
  a.mockRestore();
});

test("opening a lift announces the page and moves focus", async () => {
  const a = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
  const f = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => {});
  await show();
  await fireEvent.press(screen.getAllByRole("button").find((b: any) => /^Back Squat, best/.test(b.props.accessibilityLabel))!);
  await waitFor(() => screen.getByTestId("lift-name"));
  await waitFor(() => expect(f).toHaveBeenCalled(), { timeout: 3000 });
  expect(a).toHaveBeenCalledWith("Back Squat, record page", expect.anything());
  expect(f).toHaveBeenCalledWith(expect.anything(), "focus");
  a.mockRestore(); f.mockRestore();
});

test("large text: the other bands stack (band, value, date), nothing fixed at 56 wide", async () => {
  jest.spyOn(require("react-native").useWindowDimensions ? require("react-native") : {}, "useWindowDimensions").mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 2.5 });
  kv.set("e26.state", JSON.stringify({ prefs: { units: "lb" }, program: {}, sessions: [{ ...sess(1, 100), entries: [{ name: "Back Squat", reps: "5", sets: [{ weight: "100", reps: "5", done: true }, { weight: "80", reps: "10", done: true }] }] },
    { ...sess(8, 100), entries: [{ name: "Back Squat", reps: "5", sets: [{ weight: "110", reps: "5", done: true }, { weight: "85", reps: "10", done: true }] }] }] }));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}><AppProvider><RecordBook /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("records-screen"));
  await waitFor(() => screen.getAllByRole("button"));
  await fireEvent.press(screen.getAllByRole("button").find((b: any) => /^Back Squat, best/.test(b.props.accessibilityLabel))!);
  await waitFor(() => screen.getByTestId("lift-name"));
  const band = screen.queryAllByLabelText(/^\d+.* reps, best/);
  for (const b of band) expect(JSON.stringify(b.props.style)).toContain('"flexDirection":"column"');
  expect(screen.toJSON() && JSON.stringify(screen.toJSON())).not.toContain('"width":56');
});
