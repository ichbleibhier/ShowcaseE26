/* LANE AS: THE MISSED WORKOUT ON THE PHONE (docs/native/scheduling). The reported case: a plan pinned to
   weekdays (Mon Push, Tue Pull, Wed Legs, Thu rest, Fri Upper, Sat Lower, Sun rest), Legs missed on
   Wednesday, Thursday is a rest day. The phone used to record nothing (no gap filler) and show no offer.
   The rules are the engine's; tests/specs/asmissed.mjs checks the web and the engine say the same thing.
   Nothing here ran on an iPhone. */
import { readFileSync } from "fs";
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { todayStr } from "@element26/core";
import { schedApply, schedOnOpen, schedPreview, schedSettings, schedToday, schedUndo, schedSetMode } from "../src/ui/today/sched";
import { restToday } from "../src/ui/today/rest";
import { RestDay } from "../src/ui/today/RestDay";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h, 0);
const THU = at(2026, 12, 3);
const PLAN = { name: "Pinned week", custom: true, startDow: 1,
  days: [{ id: "push", name: "Push", short: "PU" }, { id: "pull", name: "Pull", short: "PL" }, { id: "legs", name: "Legs", short: "LG" },
         { id: "upper", name: "Upper", short: "UP" }, { id: "lower", name: "Lower", short: "LO" }],
  layout: ["push", "pull", "legs", "rest", "upper", "lower", "rest"] };
const PROGRAM: any = {
  push: [{ name: "Barbell Bench Press", sets: 4, reps: "6-8", weight: 80 }],
  pull: [{ name: "Barbell Row", sets: 4, reps: "8", weight: 70 }],
  legs: [{ name: "Back Squat", sets: 4, reps: "6", weight: 100 }, { name: "Leg Press", sets: 3, reps: "10", weight: 150 }],
  upper: [{ name: "Incline Dumbbell Press", sets: 3, reps: "10", weight: 30 }],
  lower: [{ name: "Romanian Deadlift", sets: 3, reps: "8", weight: 90 }],
};
const sess = (id: string, wid: string, d: Date) => ({ id, workoutId: wid, date: todayStr(d), startedAt: d.getTime(), finishedAt: d.getTime() + 3e6, entries: [] });
const base = () => {
  const s = JSON.parse(JSON.stringify(FX));
  Object.assign(s, { customSplit: PLAN, splitLayout: null, program: JSON.parse(JSON.stringify(PROGRAM)), active: null,
    sessions: [sess("s1", "push", at(2026, 11, 30, 17)), sess("s2", "pull", at(2026, 12, 1, 17))],
    cycleStart: at(2026, 11, 30, 6).getTime(), cycleV2: true, lastCycle: { start: at(2026, 11, 23, 6).getTime(), end: at(2026, 11, 30, 6).getTime() },
    cycleManual: false, cycleDone: [0, 1], pointer: 2, restDays: [], restLog: [], skipLog: [], restDeleted: [], override: null, schedLog: [], checkins: {}, hurts: [] });
  s.prefs = Object.assign({}, s.prefs, { restMode: undefined, dayOrder: "fixed" });
  return s;
};

describe("the missed workout, on the phone", () => {
  it("opening the app records Wednesday and offers Legs by name", () => {
    const s1: any = schedOnOpen(base(), THU);
    expect(s1).toBeTruthy();
    expect(s1.skipLog).toContain("2026-12-02");
    const v = schedToday(s1, THU);
    expect(v.mode).toBe("days");
    expect(v.offer && v.offer.missed.workoutId).toBe("legs");
    expect(v.offer!.title).toBe("Legs didn't happen yesterday.");
    expect(v.offer!.best).toBe("makeup");
    expect(v.next && v.next.name).toBe("Upper");
    expect(restToday(s1, THU).restToday).toBe(true);
  });
  it("never edits the state it was given", () => {
    const s0 = base(); const before = JSON.stringify(s0);
    schedOnOpen(s0, THU); schedToday(s0, THU); schedApply(s0, THU, "makeup"); schedPreview(s0, THU, "makeup");
    expect(JSON.stringify(s0)).toBe(before);
  });
  it("preview, apply, undo", () => {
    const s0 = base();
    const pv = schedPreview(s0, THU, "makeup");
    expect(pv.rows.filter((r) => r.changed).map((r) => r.day + ":" + r.after)).toEqual(["Thursday:Legs"]);
    const s1: any = schedApply(s0, THU, "makeup");
    expect(s1.override.workoutId).toBe("legs");
    expect(restToday(s1, THU).restToday).toBe(false);
    expect(s1.sessions).toEqual(s0.sessions);
    const v = schedToday(s1, THU);
    expect(v.undo && v.undoSay).toBe("Legs is today, moved from Wednesday.");
    const s2: any = schedUndo(s1, THU, v.undo!.id);
    expect(s2.override).toBeNull();
    expect(restToday(s2, THU).restToday).toBe(true);
    expect(s2.schedLog.map((r: any) => r.kind)).toEqual(["makeup", "undo"]);
  });
  it("keep the rest and let it go", () => {
    expect(schedApply(base(), THU, "rest")).toBeNull();
    const s1: any = schedApply(base(), THU, "letgo");
    expect(schedToday(s1, THU).offer).toBeNull();
    expect(restToday(s1, THU).restToday).toBe(true);
  });
  it("in order: nothing to offer, the missed workout is simply next", () => {
    const s1: any = schedSetMode(base(), THU, "order");
    expect(schedSettings(s1, THU).mode).toBe("order");
    expect(schedToday(s1, THU).offer).toBeNull();
  });
  it("settings read the engine: two ways, the habit, coverage", () => {
    const v = schedSettings(base(), THU);
    expect(v.canPin).toBe(true);
    expect(v.habit).toBe("ask");
    expect(v.help).toBe(true);
    expect(v.coverage.quads && v.coverage.quads.band).not.toBe("ok");
  });
});

describe("the rest screen", () => {
  it("shows the engine's card, not the old one, and the calendar's next day", async () => {
    const s = schedOnOpen(base(), THU)!;
    const commit = jest.fn();
    await renderRouter({ index: () => <RestDay state={s} view={restToday(s, THU)} commit={commit} now={THU} onTrain={() => {}} dismissed={false} onKeep={() => {}} sched={schedToday(s, THU)} /> });
    expect(screen.getByTestId("sched-title").props.children).toBe("Legs didn't happen yesterday.");
    expect(screen.queryByTestId("rest-train")).toBeNull();
    expect(screen.getByTestId("rest-body").props.children).toMatch(/tomorrow with Upper/);
    await fireEvent.press(screen.getByTestId("sched-makeup"));
    await fireEvent.press(screen.getByTestId("sched-apply"));
    expect(commit).toHaveBeenCalledTimes(1);
    const next: any = commit.mock.calls[0][0](s);
    expect(next.override.workoutId).toBe("legs");
  });
});

/* Settings > Your week, through the real app, and its words through the copy rules (tools/copy/tells.mjs). */
const tells = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint } = new Function(tells + "; return { lint };")();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
describe("Settings > Your week", () => {
  beforeEach(() => kv.clear());
  it("opens, reads plainly, and switching to in order is written", async () => {
    kv.set("e26.state", JSON.stringify(base()));
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("open-settings"));
    await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
    await waitFor(() => expect(r.getPathname()).toBe("/settings"));
    await act(async () => { await fireEvent.press(screen.getByTestId("open-week")); });
    await waitFor(() => screen.getByTestId("page-week"));
    expect(screen.getByTestId("week-mode-days")).toBeTruthy();
    expect(screen.getByTestId("week-habit-say").props.children).toMatch(/A card on Today/);
    const text: string[] = [];
    const w = (n: any) => { if (n == null) return; if (typeof n === "string") { text.push(n); return; } if (Array.isArray(n)) { n.forEach(w); return; }
      const p = n.props || {}; ["accessibilityLabel", "accessibilityHint"].forEach((k) => typeof p[k] === "string" && text.push(p[k])); w(n.children); };
    w(screen.toJSON());
    expect(lint(text.join("\n")).map((f: any) => f.rule + ": " + f.match)).toEqual([]);
    await act(async () => { await fireEvent.press(screen.getByTestId("week-mode-order")); });
    await waitFor(() => expect(JSON.parse(kv.get("e26.state")!).prefs.schedMode).toBe("order"));
  });
});

/* Decision 22 follow-up (rest days only): on a training day Today shows just the planned workout, no missed-workout card;
   the rest screen still offers it (checked above, "the rest screen"). The full app render cannot be moved to a Friday in Jest
   (a faked clock hangs it), so the Today tab is checked at its source; the behaviour itself is checked end to end on the
   web (tests/specs/asmissed.mjs, section 5b). */
describe("a training day with a workout missed this week", () => {
  const FRI = at(2026, 12, 4);
  it("the engine still knows the miss, and the Today tab draws no card for it", () => {
    const s = Object.assign(base(), { skipLog: ["2026-12-02"] });
    const v = schedToday(s, FRI);
    expect(v.offer && v.offer.missed.workoutId).toBe("legs");   // CONTROL: there is something the card could have shown
    expect(v.offer!.restDay).toBeFalsy();                       // and Friday is a training day
    const src = readFileSync(__dirname + "/../src/app/(tabs)/index.tsx", "utf8");
    expect(src).not.toMatch(/<SchedCard\b/);
    expect(src).toMatch(/<RestDay\b[\s\S]{0,300}?sched=\{sched\}/);   // the rest screen still gets the offer
  });
});
