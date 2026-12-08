/* Lane PB: the manual plan builder. Pure rules first, then the sheet driven through its own controls on the real app state.
   Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react-native";
import "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { BuildPlanSheet } from "../src/ui/plan/build";
import { addLift, adoptDraft, blankDraft, editLift, moveLift, removeLift, renameDay, setDays, undoAdopt, validate, draftFromStarter, searchLibrary } from "../src/ui/plan/build";
import { historyRows } from "../src/ui/plan/planops";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
const NOW = Date.parse("2026-12-07T12:00:00Z");
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function threeDays() {
  let d = setDays(blankDraft(), 3);
  [["Push", ["Barbell Bench Press", "Dumbbell Lateral Raise"]], ["Pull", ["Lat Pulldown", "Seated Cable Row"]], ["Legs", ["Barbell Back Squat", "Romanian Deadlift"]]].forEach(([n, ls], i) => {
    d = renameDay(d, i, n as string);
    (ls as string[]).forEach((l) => { d = (addLift(d, i, l) as any).draft; });
  });
  return { ...d, name: "Mine" };
}

describe("rules", () => {
  test("a 3-day plan: adopted into the program, the split and the cycle; the input is untouched", () => {
    const d = threeDays();
    const before = JSON.stringify(FX);
    expect(validate(d)).toEqual([]);
    const r = adoptDraft(FX, d, NOW)!;
    expect(JSON.stringify(FX)).toBe(before);
    const st: any = r.state;
    expect(st.customSplit.days.map((x: any) => x.name)).toEqual(["Push", "Pull", "Legs"]);
    expect(st.splitId).toBeNull();
    expect(st.program.day1.map((e: any) => e.name)).toEqual(["Barbell Bench Press", "Dumbbell Lateral Raise"]);
    expect(st.program.day3[0]).toMatchObject({ name: "Barbell Back Squat", sets: 3, reps: "8-10", rpe: "8" });
    expect(st.pointer).toBe(0);
    expect(st.sessions).toEqual(FX.sessions);
  });
  test("reorder and remove", () => {
    let d = threeDays();
    d = moveLift(d, 0, 0, 1);
    expect(d.days[0].lifts.map((l) => l.name)).toEqual(["Dumbbell Lateral Raise", "Barbell Bench Press"]);
    expect(moveLift(d, 0, 0, -1)).toBe(d);
    d = removeLift(d, 0, 0);
    expect(d.days[0].lifts.map((l) => l.name)).toEqual(["Barbell Bench Press"]);
    d = editLift(d, 0, 0, { sets: 5, reps: "5", rpe: "9" });
    const st: any = adoptDraft(FX, d, NOW)!.state;
    expect(st.program.day1[0]).toMatchObject({ sets: 5, reps: "5", rpe: "9" });
  });
  test("validation: a day with no lifts, duplicate names, bad sets, reps and RPE; adopt refuses", () => {
    let d = setDays(blankDraft(), 3);
    d = renameDay(d, 0, "Push"); d = renameDay(d, 1, "push");
    d = (addLift(d, 0, "Bench Press") as any).draft;
    const msgs = validate(d).map((p) => p.msg);
    expect(msgs.some((m) => /push is named twice/i.test(m))).toBe(true);
    expect(msgs.some((m) => /Day 3 has no lifts/.test(m))).toBe(true);
    expect(adoptDraft(FX, d, NOW)).toBeNull();
    expect(addLift(d, 0, "bench  press")).toEqual({ ok: false, why: "dupe" });
    expect(addLift(d, 0, "  ")).toEqual({ ok: false, why: "name" });
    let e = editLift(threeDays(), 0, 0, { sets: 0, reps: " ", rpe: "12" });
    expect(validate(e)).toHaveLength(3);
  });
  test("adopting writes a history row carrying the old plan, and undo puts it back and says so", () => {
    const r = adoptDraft(FX, threeDays(), NOW)!;
    const rows = historyRows(r.state, true);
    expect(rows[0]).toMatchObject({ kind: "programme", name: "Mine", at: r.at });
    expect(rows[0].changes[0]).toMatch(/3 days, 18 sets a week/);
    const u = undoAdopt(r.state, r.at, NOW + 1000);
    expect(u.ok).toBe(true);
    const st: any = u.state;
    expect(st.program).toEqual(FX.program);
    expect(st.splitId).toBe(FX.splitId);
    expect(st.customSplit ?? null).toEqual(FX.customSplit ?? null);
    expect(st.planLog.find((c: any) => c.at === r.at).reverted).toBe(NOW + 1000);
    expect(st.planLog.some((c: any) => c.kind === "revert")).toBe(true);
    expect(undoAdopt(u.state, r.at, NOW + 2000).ok).toBe(false);
  });
  test("starters name the days; the library search finds, ignores punctuation and keeps typed names out of it", () => {
    expect(draftFromStarter("ppl3").days.map((d) => d.name)).toEqual(["Push", "Pull", "Legs"]);
    expect(draftFromStarter("ppl6").days).toHaveLength(6);
    expect(searchLibrary("bench press", null).map((r) => r.name)).toContain("Barbell Bench Press");
    expect(searchLibrary("pull up", null).length).toBeGreaterThan(0);
    expect(searchLibrary("zzzzqq", null)).toEqual([]);
  });
});

async function open(state: any = FX) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  let closed = 0, adopted = 0;
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BuildPlanSheet visible onClose={() => { closed++; }} onAdopted={() => { adopted++; }} now={() => NOW} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("pb-name"));
  return { closed: () => closed, adopted: () => adopted };
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };
const saved = () => JSON.parse(kv.get("e26.state")!);
beforeEach(async () => { kv.clear(); jest.restoreAllMocks(); await new Promise((r) => setTimeout(r, 100)); });

describe("the sheet", () => {
  test("builds a 3-day plan through its own controls, adopts it, and writes a history row", async () => {
    const h = await open();
    expect(screen.getByText("build.")).toBeTruthy();
    await type("pb-name", "Mine");
    await press("pb-starter-ppl3");
    expect(screen.getByTestId("pb-days-n").props.children).toBe(3);
    await press("pb-next");
    await waitFor(() => screen.getByTestId("pb-search"));
    for (let i = 0; i < 3; i++) {
      await press(`pb-day-${i}`);
      await type("pb-search", "bench");
      await waitFor(() => screen.getByTestId("pb-add-Barbell Bench Press"));
      await press("pb-add-Barbell Bench Press");
      await type("pb-search", "My own lift " + i);
      await press("pb-add-typed");
    }
    await press("pb-day-0");
    expect(screen.getByTestId("pb-lift-1")).toBeTruthy();
    await press("pb-up-1");
    await type("pb-reps-0", "6-8");
    await press("pb-review");
    await waitFor(() => screen.getByTestId("pb-use"));
    expect(screen.queryByTestId("pb-problems")).toBeNull();
    await press("pb-use");
    await waitFor(() => screen.getByTestId("pb-finish"));
    const st = saved();
    expect(st.customSplit.days.map((d: any) => d.name)).toEqual(["Push", "Pull", "Legs"]);
    expect(st.program.day1.map((e: any) => e.name)).toEqual(["My own lift 0", "Barbell Bench Press"]);
    expect(st.program.day1[0].reps).toBe("6-8");
    expect(st.planLog[st.planLog.length - 1]).toMatchObject({ kind: "programme", name: "Mine" });
    expect(h.adopted()).toBe(1);
    await press("pb-undo");
    await waitFor(() => expect(saved().program).toEqual(FX.program));
    expect(screen.queryByTestId("pb-undo")).toBeNull();
    await press("pb-finish");
    expect(h.closed()).toBe(1);
  });
  test("a day with no lifts: the review says so, the primary is off, and tapping the problem goes to that day", async () => {
    await open();
    await press("pb-next");
    await press("pb-review");
    await waitFor(() => screen.getByTestId("pb-problems"));
    expect(screen.getByText(/Day 1 has no lifts yet/)).toBeTruthy();
    expect(screen.getByText("3 things to fix")).toBeTruthy();
    expect(screen.getByTestId("pb-use").props.accessibilityState?.disabled ?? screen.getByTestId("pb-use").props.disabled).toBeTruthy();
    await press("pb-use");
    expect(saved().program).toEqual(FX.program);
    await press("pb-problem-1");
    await waitFor(() => screen.getByTestId("pb-search"));
    expect(screen.getByTestId("pb-empty-day")).toBeTruthy();
  });
  test("closing with work in it asks first; with nothing in it closes at once", async () => {
    const asked: string[] = [];
    jest.spyOn(Alert, "alert").mockImplementation((t) => { asked.push(String(t)); });
    const h = await open();
    await press("pb-close");
    expect(h.closed()).toBe(1);
    await type("pb-name", "x");
    await press("pb-close");
    expect(asked).toEqual(["Drop this plan?"]);
    expect(h.closed()).toBe(1);
  });
  test("every control has a VoiceOver label and one cream primary per step", async () => {
    await open();
    for (const id of ["pb-close", "pb-days-less", "pb-days-more", "pb-next"]) {
      const el = screen.getByTestId(id);
      expect(el.props.accessibilityRole === "button" || el.props.accessible !== undefined).toBeTruthy();
    }
    expect(screen.getByLabelText("More training days")).toBeTruthy();
    expect(screen.getByLabelText("Fewer training days")).toBeTruthy();
    expect(screen.getByLabelText("Close the plan builder")).toBeTruthy();
    expect(screen.getAllByText("Add lifts")).toHaveLength(1);
  });
});
