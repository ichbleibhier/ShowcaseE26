/* THE PLAN TAB'S VOLUME SHEETS, THE MAX SHEET AND THE TESTING WEEKS (index.html openVolFix, openVolAdjust,
   openMaxSheet, openTestWeekEditor). The arithmetic is the engine's and is proved against the web elsewhere;
   what is proved here is the phone's half: the sheet opens from a bar, it offers what the engine's reading
   says it should and nothing else, every write changes the plan the way its label said, and a
   write that has nothing to do changes nothing.

   Every case carries its CONTROL: the same question asked of a muscle, a state or an input the answer
   should be different for, so a screen that always offered the same thing could not pass both.
   The openSpecPage port is not here: the engine has no spec* functions (see the lane report). */
import { readFileSync } from "fs";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { renderRouter, screen as rscreen, fireEvent as rfire, waitFor, act as ract } from "expo-router/testing-library";
import { VolSheets } from "../src/ui/plan/VolSheets";
import { MaxSheetFor } from "../src/ui/plan/MaxSheet";
import { TestWeeksCardFor } from "../src/ui/plan/TestWeeks";
import { planCheck } from "../src/ui/plan/quality";
import { volAdd, volAdjTotal, volAdjust, volApplyAdjust, volCut, volFix, volLeave, volSpread, volUnleave } from "../src/ui/plan/vol";
import { maxRead, maxSave, maxWorkOut } from "../src/ui/plan/maxes";
import { clearTestWeeks, removeTestWeekAt, saveTestWeekAt, testWeeks } from "../src/ui/plan/testweeks";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-11-17T12:00:00Z");
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); });

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const setsOf = (st: any, wid: string, name: string) => (st.program[wid] || []).find((e: any) => e.name === name)?.sets;
const total = (st: any, g: string) => { const q = planCheck(st, NOW); const x = q.under.concat(q.rest).find((r) => r.g === g)!; return x.v; };
const stateOf = (st: any, g: string) => { const q = planCheck(st, NOW); return q.under.concat(q.rest).find((r) => r.g === g)!.state; };
const sumSets = (st: any) => Object.keys(st.program).reduce((t, w) => t + (st.program[w] || []).reduce((a: number, e: any) => a + (Number(e.sets) || 0), 0), 0);

/* the fixture's own muscles: chest is over its ceiling, lower back is under its floor, side delts are in range */
const OVER = "chest", UNDER = "lower_back", FINE = "delts_side";

describe("the fix sheet's reading", () => {
  test("an over muscle is offered a cut, an under one an add, an in-range one only the adjuster", () => {
    expect(stateOf(FX, OVER)).toBe("over");
    expect(stateOf(FX, UNDER)).toBe("under");
    expect(stateOf(FX, FINE)).toBe("ok");
    const over = volFix(FX, NOW, OVER)!, under = volFix(FX, NOW, UNDER)!, fine = volFix(FX, NOW, FINE)!;
    const ids = (f: any) => f.choices.map((c: any) => c.id);
    expect(ids(over)).toEqual(expect.arrayContaining(["cut", "pick", "leave"]));
    expect(ids(over)).not.toContain("add");
    expect(ids(under)).toEqual(expect.arrayContaining(["add", "pick", "leave"]));
    expect(ids(under)).not.toContain("cut");
    /* CONTROL: the muscle that is fine is offered nothing to fix, so a sheet that always offered
       cut and add could not have passed the two above and this one */
    expect(ids(fine)).toEqual(["pick"]);
    expect(fine.say).toBe("This is the range to be in. Nothing needs doing.");
    expect(over.say).toMatch(/^\*\*(Cut|High)/);
  });

  test("the bar is drawn past the ceiling when the muscle is over it, and not when it is not", () => {
    const over = volFix(FX, NOW, OVER)!, fine = volFix(FX, NOW, FINE)!;
    expect(over.overTo).toBeGreaterThan(over.overFrom);
    expect(over.scale.some((w) => w.text.endsWith("NOW"))).toBe(true);
    /* CONTROL */
    expect(fine.overTo).toBeLessThanOrEqual(fine.overFrom);
    expect(fine.scale.some((w) => w.text.endsWith("NOW"))).toBe(false);
  });

  test("no sentence on the sheet carries an em dash or an en dash", () => {
    const all = [OVER, UNDER, FINE].flatMap((g) => {
      const f = volFix(FX, NOW, g)!;
      return [f.say, f.science, ...f.rows.flatMap((r) => [r.k, r.v]), ...f.choices.flatMap((c) => [c.title, c.sub])];
    });
    expect(all.length).toBeGreaterThan(20);
    all.forEach((t) => expect(t).not.toMatch(/[\u2013\u2014]/));
    /* CONTROL: the check can see a dash */
    expect("a \u2014 b").toMatch(/[\u2013\u2014]/);
  });

  test("a plan with no program reads as nothing, not as an empty sheet", () => {
    expect(volFix({ ...clone(FX), program: null } as any, NOW, OVER)).toBeNull();
    /* CONTROL */
    expect(volFix(FX, NOW, OVER)).not.toBeNull();
  });
});

describe("the one-tap writes", () => {
  test("cut takes sets off the plan and writes the plan log; the input state is untouched", () => {
    const before = clone(FX);
    const d = volCut(FX, NOW, OVER);
    expect(d.ok).toBe(true);
    expect(sumSets(d.state)).toBeLessThan(sumSets(FX));
    expect(total(d.state, OVER)).toBeLessThan(total(FX, OVER));
    const log: any[] = (d.state as any).planLog;
    expect(log[log.length - 1].kind).toBe("sets");
    expect(JSON.stringify(FX)).toBe(JSON.stringify(before));
    /* CONTROL: a muscle that is not over has nothing to cut, and the answer is no with the state unchanged */
    const none = volCut(FX, NOW, FINE);
    expect(none.ok).toBe(false);
    expect(sumSets(none.state)).toBe(sumSets(FX));
  });

  test("add puts sets on the plan for an under muscle", () => {
    const d = volAdd(FX, NOW, UNDER);
    expect(d.ok).toBe(true);
    expect(sumSets(d.state)).toBeGreaterThan(sumSets(FX));
    expect(total(d.state, UNDER)).toBeGreaterThan(total(FX, UNDER));
    expect(d.said).toMatch(/added to/);
    /* CONTROL: a muscle that is already in range is not added to */
    const no = volAdd(FX, NOW, FINE);
    expect(no.ok).toBe(false);
    expect(sumSets(no.state)).toBe(sumSets(FX));
  });

  test("spread moves the muscle toward its range a set at a time, and says so", () => {
    const d = volSpread(FX, NOW, OVER, "over");
    expect(d.ok).toBe(true);
    expect(total(d.state, OVER)).toBeLessThan(total(FX, OVER));
    expect(d.said).toMatch(/sets? off chest/);
    /* CONTROL: spreading a muscle that is already inside its range moves nothing */
    const none = volSpread(FX, NOW, FINE, "over");
    expect(none.ok).toBe(false);
    expect(sumSets(none.state)).toBe(sumSets(FX));
  });

  test("leaving it as it is keeps the bar, and undo brings the flag back", () => {
    const d = volLeave(FX, NOW, OVER);
    expect(d.ok).toBe(true);
    expect(volFix(d.state, NOW, OVER)!.kept).not.toBe("");
    expect(planCheck(d.state, NOW).under.concat(planCheck(d.state, NOW).rest).find((x) => x.g === OVER)!.state).toBe("kept");
    const back = volUnleave(d.state, NOW, OVER);
    expect(volFix(back.state, NOW, OVER)!.kept).toBe("");
    /* CONTROL: before anybody said so, nothing is kept */
    expect(volFix(FX, NOW, OVER)!.kept).toBe("");
    expect(sumSets(d.state)).toBe(sumSets(FX));
  });
});

describe("the adjuster", () => {
  test("the total follows the steppers and the plan is not touched until apply", () => {
    const a = volAdjust(FX, NOW, OVER)!;
    expect(a.entries.length).toBeGreaterThan(2);
    const untouched = volAdjTotal(a, {});
    expect(untouched.v).toBeCloseTo(a.was, 5);
    const k = a.entries[0].key;
    const up = volAdjTotal(a, { [k]: a.entries[0].sets + 1 });
    expect(up.v).toBeCloseTo(a.was + a.entries[0].f, 5);
    /* CONTROL: taking every movement to zero reads as under the minimum, so the state word moves with the numbers */
    const zero: Record<string, number> = {};
    a.entries.forEach((c) => { zero[c.key] = 0; });
    expect(volAdjTotal(a, zero).state).toBe("under");
    expect(untouched.state).toBe("over");
  });

  test("apply writes the new sets, removes a movement taken to zero, and logs it", () => {
    const a = volAdjust(FX, NOW, OVER)!;
    const first = a.entries[0], last = a.entries[a.entries.length - 1];
    const d = volApplyAdjust(FX, NOW, OVER, { [first.key]: first.sets - 1, [last.key]: 0 });
    expect(d.ok).toBe(true);
    expect(d.said).toBe("2 changes applied");
    expect(setsOf(d.state, first.wid, first.name)).toBe(first.sets - 1);
    expect((d.state as any).program[last.wid].some((e: any) => e.name === last.name && e.sets === last.sets)).toBe(false);
    const log: any[] = (d.state as any).planLog;
    expect(JSON.stringify(log[log.length - 1].changes)).toMatch(/removed from/);
    /* CONTROL: the numbers left where they were change nothing and write no log row */
    const same = volApplyAdjust(FX, NOW, OVER, { [first.key]: first.sets });
    expect(same.ok).toBe(false);
    expect(JSON.stringify(same.state)).toBe(JSON.stringify(FX));
  });
});

describe("the sheets on screen", () => {
  const open = async (g: string, onAdd?: (w: string) => void) => {
    const box = { s: clone(FX) };
    const closed: number[] = [];
    await render(<VolSheets g={g} state={box.s} now={NOW} commit={(fn) => { box.s = fn(box.s); }} onClose={() => closed.push(1)} onAddExercise={onAdd} />);
    return { box, closed };
  };

  test("the fix sheet shows the sentence, the choices for an over muscle and not the ones for an under one", async () => {
    await open(OVER);
    expect(screen.getByTestId("volfix-say")).toBeTruthy();
    expect(screen.getByTestId("volfix-cut")).toBeTruthy();
    /* CONTROL */
    expect(screen.queryByTestId("volfix-add")).toBeNull();
  });

  test("pressing the cut commits it and closes; leaving the muscle alone does not write", async () => {
    const { box, closed } = await open(OVER);
    const before = sumSets(box.s);
    await act(async () => { fireEvent.press(screen.getByTestId("volfix-cut")); });
    expect(sumSets(box.s)).toBeLessThan(before);
    expect(closed.length).toBe(1);
    /* CONTROL: Done closes and writes nothing */
    const two = await open(OVER);
    await act(async () => { fireEvent.press(screen.getByTestId("volfix-done")); });
    expect(sumSets(two.box.s)).toBe(before);
    expect(two.closed.length).toBe(1);
  });

  test("Choose where it comes off opens the adjuster; the stepper moves the total; Apply commits; Back returns", async () => {
    const { box } = await open(OVER);
    await act(async () => { fireEvent.press(screen.getByTestId("volfix-pick")); });
    const a = volAdjust(FX, NOW, OVER)!;
    const k = a.entries[0].key;
    expect(screen.getByTestId("vadj-total").props.children).toBe(Math.round(a.was * 10) / 10);
    await act(async () => { fireEvent.press(screen.getByTestId(`vadj-minus-${k}`)); });
    expect(screen.getByTestId(`vadj-n-${k}`).props.children).toBe(a.entries[0].sets - 1);
    expect(Number(screen.getByTestId("vadj-total").props.children)).toBeLessThan(a.was);
    /* nothing is saved yet */
    expect(sumSets(box.s)).toBe(sumSets(FX));
    /* CONTROL: Back drops what was typed, so the next visit starts from the plan's own numbers */
    await act(async () => { fireEvent.press(screen.getByTestId("vadj-back")); });
    expect(screen.getByTestId("volfix-say")).toBeTruthy();
    await act(async () => { fireEvent.press(screen.getByTestId("volfix-pick")); });
    expect(screen.getByTestId(`vadj-n-${k}`).props.children).toBe(a.entries[0].sets);
    await act(async () => { fireEvent.press(screen.getByTestId(`vadj-minus-${k}`)); });
    await act(async () => { fireEvent.press(screen.getByTestId("vadj-apply")); });
    expect(sumSets(box.s)).toBe(sumSets(FX) - 1);
  });

  test("Add an exercise is offered only where the screen can take you to the day", async () => {
    await open(UNDER);
    expect(screen.queryByTestId("volfix-ex")).toBeNull();
    /* CONTROL: given a way there, it is offered, and it names the day */
    const seen: string[] = [];
    await open(UNDER, (w) => seen.push(w));
    await act(async () => { fireEvent.press(screen.getAllByTestId("volfix-ex")[0]); });
    expect(seen.length).toBe(1);
    expect(Object.keys(FX.program)).toContain(seen[0]);
  });
});

describe("on the tab", () => {
  test("tapping a bar on the Plan tab opens its sheet", async () => {
    kv.set("e26.state", JSON.stringify(FX));
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    await waitFor(() => rscreen.getByText("Plan"));
    await ract(async () => { await rfire.press(rscreen.getByText("Plan")); });
    await waitFor(() => expect(r.getPathname()).toBe("/plan"));
    await waitFor(() => rscreen.getByTestId("plan-quality"));
    const q = planCheck(FX, Date.now());
    const top = q.under[0];
    expect(rscreen.queryByTestId("volfix-sheet")).toBeNull();    // CONTROL: shut to begin with
    await ract(async () => { await rfire.press(rscreen.getByTestId(`vol-${top.g}`)); });
    await waitFor(() => rscreen.getByTestId("volfix-sheet"));
    expect(rscreen.getByTestId("volfix-say")).toBeTruthy();
  });
});

describe("the max sheet", () => {
  const NAME = "Smith Flat Bench Press";
  const wave = () => { const s = clone(FX); s.program.pushA.find((e: any) => e.name === NAME).wave = "531"; return s; };

  test("the reading shows the stored max and the log's estimate, and a training max only where the plan runs one", () => {
    const r = maxRead(FX, NOW, NAME);
    expect(r.cur).toBe("165");
    expect(r.est).toBe(154);
    expect(r.wantsTm).toBe(false);
    /* CONTROL: the same lift on a 5/3/1 wave does want one */
    const w = maxRead(wave(), NOW, NAME);
    expect(w.wantsTm).toBe(true);
    expect(w.tmPct).toBe(90);
    expect(w.tmStep.length).toBeGreaterThan(0);
  });

  test("work it out gives the engine's estimate; nonsense gives nothing", () => {
    const r = maxWorkOut(FX, NOW, "200", "5")!;
    expect(r.max).toBeGreaterThan(200);
    expect(r.said).toMatch(/works out at about/);
    expect(maxWorkOut(FX, NOW, "", "")).toBeNull();
  });

  test("save sets the max and the training max, an empty box goes back to the estimate, a bad number is refused", () => {
    const d = maxSave(wave(), NOW, NAME, "180", "150")!;
    expect(d.said).toBe("Smith Flat Bench Press max set to 180 lb");
    expect(maxRead(d.state, NOW, NAME).cur).toBe("180");
    expect(maxRead(d.state, NOW, NAME).tmSet).toBe("150");
    const back = maxSave(d.state, NOW, NAME, "", "")!;
    expect(back.said).toBe("Back to the estimate from your log");
    expect(maxRead(back.state, NOW, NAME).cur).toBe("");
    expect(maxRead(back.state, NOW, NAME).tmSet).toBe("");
    /* CONTROL */
    expect(maxSave(FX, NOW, NAME, "heavy", null)).toBeNull();
  });

  test("the sheet saves what was typed and shows no training box for a lift without one", async () => {
    const box = { s: clone(FX) };
    await render(<MaxSheetFor name={NAME} visible state={box.s} now={NOW} onClose={() => {}} commit={(fn) => { box.s = fn(box.s); }} />);
    expect(screen.queryByTestId("max-tm")).toBeNull();
    await act(async () => { fireEvent.changeText(screen.getByTestId("max-w"), "190"); });
    await act(async () => { fireEvent.press(screen.getByTestId("max-save")); });
    expect(maxRead(box.s, NOW, NAME).cur).toBe("190");
    /* CONTROL: on a wave the training box is there */
    const w = { s: wave() };
    await render(<MaxSheetFor name={NAME} visible state={w.s} now={NOW} onClose={() => {}} commit={(fn) => { w.s = fn(w.s); }} />);
    expect(screen.getAllByTestId("max-tm").length).toBeGreaterThan(0);
  });
});

describe("testing weeks", () => {
  test("a list starts as the document's, becomes yours on the first edit, and goes back when reset", () => {
    const doc = clone(FX);
    doc.importMeta = { testingWeeks: [{ week: "4", instruction: "heavy single" }, { week: "8", instruction: "amrap" }] };
    const t0 = testWeeks(doc, NOW);
    expect(t0.list.length).toBe(2);
    expect(t0.mine).toBe(false);
    const added = saveTestWeekAt(doc, NOW, null, "6", "timed effort")!;
    const t1 = testWeeks(added, NOW);
    expect(t1.mine).toBe(true);
    expect(t1.list.map((x) => x.week)).toEqual(["4", "6", "8"]);
    const moved = saveTestWeekAt(added, NOW, 1, "7", "timed effort")!;
    expect(testWeeks(moved, NOW).list.map((x) => x.week)).toEqual(["4", "7", "8"]);
    const gone = removeTestWeekAt(moved, NOW, 0);
    expect(testWeeks(gone, NOW).list.map((x) => x.week)).toEqual(["7", "8"]);
    const reset = clearTestWeeks(gone, NOW);
    expect(testWeeks(reset, NOW).mine).toBe(false);
    expect(testWeeks(reset, NOW).list.length).toBe(2);
    /* the first removal on an untouched list is a copy of the document's, which stays whole */
    expect(testWeeks(removeTestWeekAt(doc, NOW, 1), NOW).list.length).toBe(1);
    expect((doc.importMeta as any).testingWeeks.length).toBe(2);
  });

  test("a week the app could never read back is refused, and nothing is written", () => {
    expect(saveTestWeekAt(FX, NOW, null, "soon", "x")).toBeNull();
    expect(saveTestWeekAt(FX, NOW, null, "", "x")).toBeNull();
    /* CONTROL: a number, a span and a repeat are all accepted */
    ["4", "4, 8", "9-10", "every 6th"].forEach((w) => expect(saveTestWeekAt(FX, NOW, null, w, "x")).not.toBeNull());
  });

  test("the card lists them, adds one through the editor, and refuses a bad week in words", async () => {
    const box = { s: clone(FX) };
    const commit = (fn: any) => { box.s = fn(box.s); };
    await render(<TestWeeksCardFor state={box.s} now={NOW} commit={commit} />);
    expect(screen.queryByTestId("tw-row-0")).toBeNull();
    await act(async () => { fireEvent.press(screen.getByTestId("tw-add")); });
    await act(async () => { fireEvent.changeText(screen.getByTestId("tw-week"), "soon"); });
    await act(async () => { fireEvent.press(screen.getByTestId("tw-save")); });
    expect(screen.getByText("A week number, so the app knows when to show it")).toBeTruthy();
    expect(testWeeks(box.s, NOW).list.length).toBe(0);
    await act(async () => { fireEvent.changeText(screen.getByTestId("tw-week"), "5"); });
    await act(async () => { fireEvent.changeText(screen.getByTestId("tw-what"), "work up to a heavy single"); });
    await act(async () => { fireEvent.press(screen.getByTestId("tw-save")); });
    expect(testWeeks(box.s, NOW).list).toEqual([{ week: "5", instruction: "work up to a heavy single" }]);
    await render(<TestWeeksCardFor state={box.s} now={NOW} commit={commit} />);
    expect(screen.getAllByTestId("tw-row-0").length).toBeGreaterThan(0);
    await act(async () => { fireEvent.press(screen.getAllByTestId("tw-del-0")[0]); });
    expect(testWeeks(box.s, NOW).list.length).toBe(0);
  });
});
