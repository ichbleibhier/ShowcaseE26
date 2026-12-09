/* EVERY SESSION ON A LIFT (lane FG): the Record Book lift page's chart and list, from the engine's liftSessions
   (index.html liftHistoryHTML / liftChartHTML). The points follow the web's formula: time across, top set up. */
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { RecordBook } from "../src/ui/records/RecordBook";
import { liftChart, liftHistory } from "../src/ui/records/model";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(20000);
const day = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
const sess = (n: number, w: number, reps = "5") => ({ id: "s" + n, workoutId: "pushA", date: day(n), startedAt: Date.parse(day(n) + "T12:00:00Z"), finishedAt: Date.parse(day(n) + "T13:00:00Z"),
  entries: [{ name: "Back Squat", sets: [{ weight: String(w - 20), reps, done: true }, { weight: String(w), reps, done: true }] }] });
const STATE: any = { prefs: { units: "lb" }, program: {}, sessions: [sess(1, 100), sess(5, 110), sess(8, 105), sess(15, 120)] };

test("every session on the lift, oldest first, with its top set", () => {
  const l = liftHistory(STATE, "Back Squat");
  expect(l.map((x) => x.date)).toEqual([day(1), day(5), day(8), day(15)]);
  expect(l.map((x) => x.top.w)).toEqual([100, 110, 105, 120]);
  expect(l[0].sets).toBe(2);
  expect(liftHistory(STATE, "Nothing Like It")).toEqual([]);
});
test("the chart's points are the web's: ends at the padding, lowest at the bottom, highest at the top", () => {
  const c = liftChart(liftHistory(STATE, "Back Squat"), false, 320, 92)!;
  expect(c.pts[0]).toEqual(expect.objectContaining({ x: 6, y: 86, v: 100, last: false }));
  expect(c.pts[3]).toEqual(expect.objectContaining({ x: 314, y: 6, v: 120, last: true }));
  /* 5 Nov sits 4/14 of the way across; 110 is half way up */
  expect(c.pts[1].x).toBe(Math.round((6 + (4 / 14) * 308) * 10) / 10);
  expect(c.pts[1].y).toBe(46);
  expect(c.rising).toBe(true);
  expect(liftChart(liftHistory(STATE, "Back Squat").slice(0, 1), false)).toBeNull();   // one session draws no line
});
test("a movement with no load charts its reps", () => {
  const st = { ...STATE, sessions: [1, 3, 5].map((n, i) => ({ ...sess(n, 0, String(8 + i)), entries: [{ name: "Pull-up", sets: [{ weight: "", reps: String(8 + i), done: true }] }] })) };
  const c = liftChart(liftHistory(st, "Pull-up"), true)!;
  expect(c.pts.map((p) => p.v)).toEqual([8, 9, 10]);
});
test("on the lift page: the chart, its words, and the sessions newest first", async () => {
  kv.clear();
  kv.set("e26.state", JSON.stringify(STATE));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  await render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}><AppProvider><RecordBook /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("records-screen"));
  const row = await waitFor(() => screen.getByTestId(/^records-row-/));
  await fireEvent.press(row);
  await waitFor(() => screen.getByTestId("lift-chart"));
  expect(screen.getByTestId("lift-chart").props.accessibilityLabel).toBe("Top set over 4 sessions, from 100 lb on Nov 1 to 120 lb on Nov 15");
  expect(screen.getByTestId("lift-session-0").props.accessibilityLabel).toMatch(/^Nov 15, top set 120 lb × 5, 2 sets/);
  expect(screen.getByText("Every session on this lift · 4")).toBeTruthy();
});
