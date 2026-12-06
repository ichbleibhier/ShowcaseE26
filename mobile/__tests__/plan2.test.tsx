/* PLAN EDITING ON THE PHONE (lane C): the split picker and switch, the custom split builder, the rest-day
   layout, the exercise editor, and plan history with put back. The rules are the engine's, held against
   the web by tests/specs/planparity.mjs; these check the phone's wiring and that every edit can be put
   back. Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { customSplitFrom, formFor, exFromForm, historyRows, layoutNow, moveExercise, parsePctSpec, planChangeBig, planRevertable,
  removeExercise, revertChange, saveExercise, setLayout, switchSplitTo } from "../src/ui/plan/planops";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
const NOW = Date.parse("2026-12-06T12:00:00Z");
const saved = () => JSON.parse(kv.get("e26.state")!);
let alerts: string[] = [];
beforeEach(() => {
  kv.clear(); keychain.clear(); alerts = []; jest.restoreAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation((t, m, b) => { alerts.push(String(t) + "\n" + String(m)); const y = (b || [])[(b || []).length - 1]; if (y && y.onPress) y.onPress(); });
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })) as any;
});
async function openPlan(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Plan"));
  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => expect(r.getPathname()).toBe("/plan"));
  return r;
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const type = async (id: string, v: string) => { await act(async () => { await fireEvent.changeText(screen.getByTestId(id), v); }); };

describe("exercise edits, pure", () => {
  const base = { program: { pushA: [{ name: "Bench", sets: 3, reps: "8-10", rpe: "8", weight: 100, note: "" }, { name: "Row", sets: 3, reps: "10", rpe: "", weight: null, note: "" }] }, planLog: [] } as any;
  test("an edit writes the fields, one log row with a photograph, and put back restores it; the input is untouched", () => {
    const before = JSON.stringify(base);
    const f = { ...formFor(base.program.pushA[0]), reps: "6-8", weight: "85% TM", ramp: "7, 8", restLo: "120", restHi: "90" };
    const r = saveExercise(base, "pushA", 0, f, NOW) as any;
    expect(JSON.stringify(base)).toBe(before);
    const e = r.state.program.pushA[0];
    expect(e).toMatchObject({ name: "Bench", reps: "6-8", pct: 0.85, pctOf: "tm", weight: null, rest: [90, 120], rpes: [7, 8, 8], rpe: "7-8" });
    const row = r.state.planLog[0];
    expect(row).toMatchObject({ kind: "edit", day: "pushA", name: "Bench" });
    expect(row.changes.map((c: any) => c.key)).toEqual(expect.arrayContaining(["reps", "weight", "rpe"]));
    expect(planRevertable(row)).toBe(true);
    const back: any = revertChange(r.state, row.at, NOW + 1000);
    expect(back.res.ok).toBe(true);
    expect(back.state.program.pushA[0]).toMatchObject({ reps: "8-10", weight: 100, rpe: "8", sets: 3 });
    expect(back.state.program.pushA[0].rpes).toBeUndefined();
    expect((back.state as any).planLog.some((c: any) => c.kind === "revert")).toBe(true);
  });
  test("add, remove and move are each logged and each put back", () => {
    let st: any = base;
    const add = saveExercise(st, "pushA", -1, { ...formFor(null), name: "Dips", sets: "4", reps: "8" }, NOW) as any;
    expect(add.state.program.pushA.map((e: any) => e.name)).toEqual(["Bench", "Row", "Dips"]);
    expect(saveExercise(add.state, "pushA", -1, { ...formFor(null), name: "dips" }, NOW)).toEqual({ ok: false, why: "dupe" });
    expect(saveExercise(st, "pushA", -1, { ...formFor(null), name: " " }, NOW)).toEqual({ ok: false, why: "name" });
    let r: any = revertChange(add.state, add.state.planLog[0].at, NOW + 20 * 60e3);
    expect(r.state.program.pushA.map((e: any) => e.name)).toEqual(["Bench", "Row"]);
    const mv = moveExercise(st, "pushA", 0, 1, NOW) as any;
    expect(mv.state.program.pushA.map((e: any) => e.name)).toEqual(["Row", "Bench"]);
    expect(moveExercise(st, "pushA", 0, -1, NOW).ok).toBe(false);
    r = revertChange(mv.state, mv.state.planLog[0].at, NOW + 20 * 60e3);
    expect(r.state.program.pushA.map((e: any) => e.name)).toEqual(["Bench", "Row"]);
    const rm = removeExercise(st, "pushA", 0, NOW) as any;
    expect(rm.state.program.pushA.map((e: any) => e.name)).toEqual(["Row"]);
    r = revertChange(rm.state, rm.state.planLog[0].at, NOW + 20 * 60e3);
    expect(r.state.program.pushA.map((e: any) => e.name)).toEqual(["Bench", "Row"]);
  });
  test("fields the form does not show are carried across; an unchanged save logs nothing; a rename is refused", () => {
    const st: any = { program: { d: [{ name: "Curl", sets: 3, reps: "10", rpe: "8", weight: 20, note: "", tech: [{ k: "drop" }], alt: { name: "Hammer" }, sideMode: "both", warmups: [1] }] }, planLog: [] };
    const same = saveExercise(st, "d", 0, formFor(st.program.d[0]), NOW) as any;
    expect(same.state.planLog).toEqual([]);
    expect(same.state.program.d[0]).toMatchObject({ tech: [{ k: "drop" }], alt: { name: "Hammer" }, sideMode: "both", warmups: [1] });
    const ren = saveExercise(st, "d", 0, { ...formFor(st.program.d[0]), name: "Other" }, NOW) as any;
    expect(ren.state.program.d[0].name).toBe("Curl");
  });
  test("percent reading and the form round trip", () => {
    expect(parsePctSpec("75%")).toEqual({ pct: 0.75, of: "1rm" });
    expect(parsePctSpec("85% TM")).toEqual({ pct: 0.85, of: "tm" });
    expect(parsePctSpec("20%")).toBeNull();
    expect(exFromForm(formFor(null), null)).toBeNull();
  });
  test("what is structure", () => {
    expect(planChangeBig({ kind: "weight" })).toBe(false);
    expect(planChangeBig({ kind: "move" })).toBe(false);
    expect(planChangeBig({ kind: "add" })).toBe(true);
    expect(planChangeBig({ kind: "edit", changes: [{ key: "weight" }] })).toBe(false);
    expect(planChangeBig({ kind: "edit", changes: [{ key: "reps" }] })).toBe(true);
  });
});

describe("the split, on a copy of the real fixture", () => {
  test("switching keeps sessions, restarts the cycle, logs it; the input is untouched", () => {
    const before = JSON.stringify(FX);
    const st: any = switchSplitTo(FX, "ppl6", NOW);
    expect(JSON.stringify(FX)).toBe(before);
    expect(st.splitId).toBe("ppl6");
    expect(st.customSplit).toBeNull();
    expect(st.sessions).toEqual(FX.sessions);
    expect(st.planLog[st.planLog.length - 1]).toMatchObject({ kind: "programme", at: NOW });
  });
  test("a custom split builds days and rests, keeps sessions, and its layout can be edited and refused", () => {
    const st: any = customSplitFrom(FX, 3, 2, ["Heavy", "Light", ""], NOW);
    expect(st.customSplit.days.map((d: any) => d.name)).toEqual(["Heavy", "Light", "Day 3"]);
    expect(st.customSplit.layout.filter((k: string) => k === "rest")).toHaveLength(2);
    expect(Object.keys(st.program)).toEqual(expect.arrayContaining(["day1", "day2", "day3", "finisher"]));
    expect(st.sessions).toEqual(FX.sessions);
    const lay = layoutNow(st, NOW);
    const moved = setLayout(st, lay.slice().reverse(), "x", NOW) as any;
    expect(moved.ok).toBe(true);
    expect(layoutNow(moved.state, NOW)).toEqual(lay.slice().reverse());
    expect(moved.state.planLog[moved.state.planLog.length - 1]).toMatchObject({ kind: "schedule" });
    expect(setLayout(st, ["day1", "rest"], "x", NOW).ok).toBe(false);
    expect(setLayout(st, [...lay, "rest", "rest", "rest", "rest"], "x", NOW).ok).toBe(false);
  });
  test("history rows come newest first and filter structure", () => {
    const rows = historyRows(FX, true);
    expect(rows.length).toBe(FX.planLog.length);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].at).toBeGreaterThanOrEqual(rows[i].at);
    expect(historyRows(FX, false).length).toBeLessThan(rows.length);
  });
});

describe("the Plan tab", () => {
  test("edit an exercise through the screen, see it in the plan, put it back from history", async () => {
    await openPlan(FX);
    const wid = Object.keys(FX.program)[0];
    await press(`plan-edit-${wid}`);
    const name = FX.program[wid][0].name;
    await press("ex-edit-0");
    expect(screen.getByTestId("f-name-fixed").props.children).toBe(name);
    await type("f-reps", "3-5");
    await press("f-save");
    await waitFor(() => expect(saved().program[wid][0].reps).toBe("3-5"));
    await waitFor(() => expect(screen.getByTestId("plan-msg").props.children).toBe("Saved."));
    await press("plan-back");
    await press("plan-history");
    const row = saved().planLog[saved().planLog.length - 1];
    await press(`ph-undo-${row.at}`);
    await waitFor(() => expect(saved().program[wid][0].reps).toBe(FX.program[wid][0].reps));
    expect(screen.getByTestId("plan-msg").props.children).toBe("Put back.");
  });
  test("add, then move, then remove; every one asks only where the web asks", async () => {
    await openPlan(FX);
    const wid = Object.keys(FX.program)[0];
    const n = FX.program[wid].length;
    await press(`plan-edit-${wid}`);
    await press("ex-add");
    await press("f-save");
    expect(screen.getByTestId("f-err").props.children).toBe("Name it first.");
    await type("f-name", "Zottman Curl");
    await press("f-save");
    await waitFor(() => expect(saved().program[wid]).toHaveLength(n + 1));
    await press(`ex-up-${n}`);
    await waitFor(() => expect(saved().program[wid][n - 1].name).toBe("Zottman Curl"));
    await press(`ex-edit-${n - 1}`);
    await press("f-del");
    await waitFor(() => expect(saved().program[wid]).toHaveLength(n));
    expect(alerts.some((a) => /^Remove this exercise from your plan\?/.test(a))).toBe(true);
  });
  test("pick a split: it asks, switches, and keeps the logged workouts", async () => {
    await openPlan(FX);
    await press("plan-split");
    await press("split-ppl6");
    await waitFor(() => expect(saved().splitId).toBe("ppl6"));
    expect(alerts[0]).toMatch(/^Switch to .*\?\n/);
    expect(saved().sessions).toHaveLength(FX.sessions.length);
    expect(screen.getByTestId("plan-msg").props.children).toMatch(/^Schedule changed to /);
  });
  test("build your own split and arrange its rest days", async () => {
    await openPlan(FX);
    await press("plan-split");
    await press("split-custom");
    await press("cs-days-less");
    await type("cs-name-0", "Heavy");
    await press("cs-go");
    await waitFor(() => expect(saved().customSplit.days[0].name).toBe("Heavy"));
    expect(saved().customSplit.days).toHaveLength(3);
    await press("split-layout");
    await press("rl-add-0");
    await waitFor(() => expect(saved().splitLayout.layout.filter((k: string) => k === "rest").length).toBe(3));
    await press("rl-reset");
    await waitFor(() => expect(saved().splitLayout).toBeUndefined());
  });
});
