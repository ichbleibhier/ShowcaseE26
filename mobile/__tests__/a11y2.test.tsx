/* ACCESSIBILITY part 2 (lane L4b): the workout (set rows at 320 pt, rest announcements, unit and RPE names,
   warm-up rungs), the grade card, Settings (recovery key, results), Report a problem, the units switch,
   the celebration, the ask sheet and the cycle review. Under Jest only: Jest has no layout engine, so the
   320-pt fit is checked from the styles (the sum of what cannot shrink); nothing ran on an iPhone with
   VoiceOver (handoff/lanes/L4b.md lists what to check there). */
import { readFileSync } from "fs";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { render } from "@testing-library/react-native";
import { router } from "expo-router";
import { ReportProblem } from "../src/ui/settings/ReportProblem";
import { Celebration, celebrationLabel } from "../src/ui/finish/Celebration";
import { celeContent } from "../src/ui/finish/celebration";
import { slideLabel } from "../src/app/cycle-review";
import { finishWorkout, settle, startWorkout as startW } from "../src/lib/workout";
import { RestBar, SET_GAP, SET_INDEX_W, SET_TICK } from "../src/app/workout";
import { noRamp } from "../test-helpers/noRamp";

const RN = require("react-native");
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const flat = (el: any) => StyleSheet.flatten(el.props.style) || {};
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const screenOf = (width: number, fontScale: number) => jest.spyOn(RN, "useWindowDimensions").mockReturnValue({ width, height: 700, scale: 2, fontScale });
const CARD_INNER = 320 - 2 * 16 - 2 * 16;   // screen minus the card's side margins (16) and padding (16): 256 pt

async function startWorkout(state: any = FX) {
  kv.set("e26.state", JSON.stringify(noRamp(state)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  return r;
}

describe("workout set rows (audit BLOCKER: 296 pt of fixed widths on a 256-pt card)", () => {
  it("at 320 pt and normal text the row's unshrinkable widths fit, every control is at least 44 x 44", async () => {
    screenOf(320, 1);
    await startWorkout();
    const row = screen.getByTestId("set-row-0-0");
    expect(flat(row).flexDirection).toBe("row");
    const inputs = ["w", "r", "p"].map((k) => flat(screen.getByTestId(`${k}-0-0`)));
    const tick = flat(screen.getByTestId("d-0-0"));
    for (const i of inputs) { expect(i.minWidth).toBeGreaterThanOrEqual(44); expect(i.minHeight).toBeGreaterThanOrEqual(44); expect(i.flex).toBe(1); expect(i.width).toBeUndefined(); }
    expect(tick.width).toBeGreaterThanOrEqual(44); expect(tick.height).toBeGreaterThanOrEqual(44);
    const need = SET_INDEX_W + inputs.reduce((t, i) => t + (i.minWidth as number), 0) + (tick.width as number) + 4 * SET_GAP;
    expect(need).toBeLessThanOrEqual(CARD_INNER);
    expect(SET_TICK).toBe(44);
  });
  it("at the largest text (2.4) the row stacks: every input full width, tick beside 'Set 1', none squeezed", async () => {
    screenOf(320, 2.4);
    await startWorkout();
    expect(screen.queryByTestId("set-row-0-0")).toBeNull();
    expect(screen.getByTestId("set-stacked-0-0")).toBeTruthy();
    expect(screen.getAllByText("Set 1").length).toBeGreaterThan(0);
    for (const k of ["w", "r", "p"]) {
      const st = flat(screen.getByTestId(`${k}-0-0`));
      expect(st.alignSelf).toBe("stretch"); expect(st.minHeight).toBeGreaterThanOrEqual(44); expect(st.flex).toBe(0);
    }
    const tick = flat(screen.getByTestId("d-0-0"));
    expect(tick.width).toBeGreaterThanOrEqual(44); expect(tick.height).toBeGreaterThanOrEqual(44);
  });
  it("names: the load says its unit, RPE says what it is and explains the scale, reps carry the target", async () => {
    screenOf(390, 1);
    await startWorkout();
    const load = screen.getByTestId("w-0-0").props.accessibilityLabel as string;
    expect(load).toMatch(/set 1 load in (pounds|kilograms)$/);
    const rpe = screen.getByTestId("p-0-0");
    expect(rpe.props.accessibilityLabel).toMatch(/set 1 effort, RPE$/);
    expect(rpe.props.accessibilityHint).toMatch(/1 is very easy, 10 is nothing left/);
    expect(screen.getByTestId("d-0-0").props.accessibilityRole).toBe("checkbox");
    expect(screen.getByTestId("d-0-0").props.accessibilityState).toEqual({ checked: false });
  });
  it("kilograms are named when the account is in kilograms", async () => {
    screenOf(390, 1);
    const st = clone(FX); st.prefs.units = "kg";
    await startWorkout(st);
    expect(screen.getByTestId("w-0-0").props.accessibilityLabel).toMatch(/load in kilograms$/);
  });
  it("the exercise name is a heading and may wrap; the caption is not a heading", async () => {
    screenOf(390, 1);
    await startWorkout();
    const name = FX.program.pushA[0].name;
    const h = screen.getAllByText(name).find((e: any) => e.props.accessibilityRole === "header");
    expect(h).toBeTruthy();
    expect(h!.props.numberOfLines).toBeUndefined();
  });
  it("a ticked warm-up rung stays a 44-pt checkbox with its state (it is not struck-through text)", async () => {
    screenOf(390, 1);
    await startWorkout();
    const before = screen.getByTestId("warm-0-0");
    expect(before.props.accessibilityRole).toBe("checkbox");
    expect(before.props.accessibilityState).toEqual({ checked: false });
    await act(async () => { await fireEvent.press(before); });
    const after = await waitFor(() => screen.getByTestId("warmdone-0-0"));
    expect(after.props.accessibilityState).toEqual({ checked: true });
    expect(after.props.accessibilityLabel).toMatch(/warm-up .+, done$/);
    expect(flat(after).minHeight).toBeGreaterThanOrEqual(44);
  });
});

describe("the rest timer speaks at thresholds only", () => {
  it("one message at the window, one when over, nothing per second; the label is whole", async () => {
    jest.useFakeTimers({ now: 1_000_000 });
    const spy = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
    const say = { get mock() { return { calls: spy.mock.calls.filter((c) => /[Rr]est/.test(String(c[0]))) }; } } as any;
    const w = { lo: 60, hi: 120, why: "", band: "" };
    await render(<RestBar since={1_000_000} w={w} name="Bench Press" />);
    const bar = screen.getByTestId("rest");
    expect(bar.props.accessible).toBe(true);
    expect(bar.props.accessibilityLiveRegion).toBeUndefined();
    expect(bar.props.accessibilityLabel).toMatch(/^Rest after Bench Press\. 0 seconds\. Still resting\. Target 1 minute to 2 minutes$/);
    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(say.mock.calls.length).toBe(0);
    await act(async () => { jest.advanceTimersByTime(31_000); });
    expect(say.mock.calls.length).toBe(1);
    expect(say.mock.calls[0][0]).toMatch(/Rest window reached for Bench Press/);
    await act(async () => { jest.advanceTimersByTime(40_000); });
    expect(say.mock.calls.length).toBe(1);
    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(say.mock.calls.length).toBe(2);
    expect(say.mock.calls[1][0]).toMatch(/over the target/);
    expect(screen.getByTestId("rest").props.accessibilityLabel).toMatch(/Over the target/);
  });
  it("the exercise name beside the clock wraps (no one-line cut)", async () => {
    await render(<RestBar since={Date.now()} w={{ lo: 60, hi: 120, why: "", band: "" }} name="A very long exercise name that needs more than one line" />);
    expect(screen.getByText(/rest after A very long/).props.numberOfLines).toBeUndefined();
  });
});

describe("the grade card", () => {
  const seed = () => {
    const st = clone(FX);
    st.sessions = [...st.sessions, { id: "g1", date: "2026-11-18", workoutId: "pushA", entries: [],
      quality: { grade: "B+", total: 82, max: 100, sections: [], advice: [] },
      progression: [{ name: "Bench Press", kind: "up", msg: "Add 5 lb next time.", auto: true }, { name: "Row", kind: "hold", msg: "Hold the load." }] }];
    return st;
  };
  it("each 'next time' row is one element: exercise, advice, written into your plan", async () => {
    screenOf(390, 1);
    await startWorkout(seed());
    await act(async () => { router.push({ pathname: "/finished", params: { id: "g1" } } as any); });
    await waitFor(() => screen.getByTestId("next-0"));
    expect(screen.getByTestId("next-0").props.accessible).toBe(true);
    expect(screen.getByTestId("next-0").props.accessibilityLabel).toBe("Bench Press. Add 5 lb next time.. Written into your plan");
    expect(screen.getByTestId("next-1").props.accessibilityLabel).toBe("Row. Hold the load.");
  });
  it("the big grade scales with text size without clipping: roomy line height, no negative tracking, capped growth", async () => {
    screenOf(390, 2.4);
    await startWorkout(seed());
    await act(async () => { router.push({ pathname: "/finished", params: { id: "g1" } } as any); });
    await waitFor(() => screen.getByTestId("grade"));
    const g = screen.getByTestId("grade");
    expect(flat(g).lineHeight).toBeGreaterThan(flat(g).fontSize as number);
    expect(flat(g).letterSpacing).toBe(0);
    expect(g.props.maxFontSizeMultiplier).toBeLessThanOrEqual(1.3);
  });
});

describe("Settings", () => {
  const CRED = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef" };
  async function open() {
    kv.set("e26.state", JSON.stringify(noRamp(FX)));
    keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key);
    global.fetch = jest.fn(async (url: any, init: any = {}) => {
      const ok = (j: any) => ({ ok: true, status: 200, json: async () => j });
      if (String(url).endsWith("/data") && !init.method) return ok({ savedAt: 1, data: FX });
      if (String(url).endsWith("/data")) return ok({ ok: true });
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;
    await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("start"));
    await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
    await waitFor(() => screen.getByTestId("key-toggle"));
  }
  it("the recovery key row says hidden/shown as one element, and the toggle exposes its state and a warning", async () => {
    screenOf(390, 1);
    await open();
    expect(screen.getByLabelText("Recovery key, hidden").props.accessible).toBe(true);
    expect(screen.queryByText(CRED.key)).toBeNull();
    const t = screen.getByTestId("key-toggle");
    expect(t.props.accessibilityHint).toMatch(/puts it on screen/);
    expect(t.props.accessibilityState).toEqual({ expanded: false });
    const say = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
    const sayO = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
    await act(async () => { await fireEvent.press(t); });
    expect(screen.getByLabelText(/^Recovery key, shown: 0 1 2 3 4 5 6 7/)).toBeTruthy();
    expect(screen.getByTestId("key-toggle").props.accessibilityState).toEqual({ expanded: true });
    expect(screen.getByTestId("key-toggle").props.accessibilityLabel).toBe("Hide key");
    expect([...say.mock.calls, ...sayO.mock.calls].some((c) => /key shown on screen/.test(String(c[0])))).toBe(true);
  });
  it("sync status is one labelled element", async () => {
    screenOf(390, 1);
    await open();
    expect(screen.getByTestId("sync-status").props.accessibilityLabel).toMatch(/^Sync status\. /);
  });
});

describe("Report a problem", () => {
  it("the kind is a single choice: a radio group, each option says whether it is selected", async () => {
    await renderRouter({ index: () => <ReportProblem onSend={jest.fn().mockResolvedValue({ ok: true })} /> });
    await fireEvent.press(screen.getByTestId("report-open"));
    expect(screen.getByLabelText("What kind of report").props.accessibilityRole).toBe("radiogroup");
    const sel = (k: string) => screen.getByTestId("kind-" + k).props.accessibilityState;
    expect(screen.getByTestId("kind-help").props.accessibilityRole).toBe("radio");
    expect(sel("help").selected).toBe(true); expect(sel("bug").selected).toBe(false);
    await fireEvent.press(screen.getByTestId("kind-bug"));
    expect(sel("bug").selected).toBe(true); expect(sel("help").selected).toBe(false); expect(sel("idea").selected).toBe(false);
    expect(screen.getByTestId("kind-bug").props.accessibilityLabel).toBe("Something's broken");
  });
  it("a too-short report and a sent report are each announced once; the error takes focus", async () => {
    const say = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => {});
    await renderRouter({ index: () => <ReportProblem onSend={jest.fn().mockResolvedValue({ ok: true })} /> });
    await fireEvent.press(screen.getByTestId("report-open"));
    await fireEvent.press(screen.getByTestId("report-send"));
    expect(screen.getByTestId("report-msg").props.accessibilityRole).toBe("alert");
    await waitFor(() => expect(say).toHaveBeenCalledWith("Tell us a bit more first.", expect.objectContaining({ priority: "high" })));
    await waitFor(() => expect(focus).toHaveBeenCalledWith(expect.anything(), "focus"));
    await fireEvent.press(screen.getByTestId("report-send"));          // the same message again: not said twice
    expect(say.mock.calls.filter((c) => c[0] === "Tell us a bit more first.").length).toBe(1);
    await fireEvent.changeText(screen.getByTestId("report-text"), "it broke here");
    await act(async () => { await fireEvent.press(screen.getByTestId("report-send")); });
    await waitFor(() => expect(say).toHaveBeenCalledWith("Sent to support. Thank you.", expect.anything()));
    expect(screen.getByTestId("report-msg").props.accessibilityRole).toBeUndefined();
  });
});

describe("units switch (L6) keeps its radio roles", () => {
  it("is a labelled radio group; each option is a radio with selected and checked", async () => {
    screenOf(390, 1);
    kv.set("e26.state", JSON.stringify(noRamp(FX))); kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("start"));
    await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
    await waitFor(() => screen.getByTestId("units-lb"));
    expect(screen.getByLabelText("Units").props.accessibilityRole).toBe("radiogroup");
    const lb = screen.getByTestId("units-lb"), kg = screen.getByTestId("units-kg");
    expect(lb.props.accessibilityRole).toBe("radio"); expect(kg.props.accessibilityRole).toBe("radio");
    expect(lb.props.accessibilityState.checked).toBe(lb.props.accessibilityState.selected);
    expect([lb.props.accessibilityState.selected, kg.props.accessibilityState.selected].filter(Boolean).length).toBe(1);
  });
});

describe("celebration, ask sheet, cycle review", () => {
  const content = celeContent({ cycle: false, dayName: "Push A", date: "Tue, Dec 6", quality: { pct: 0.84 }, head: { title: "A strong session", sub: "Beat last time" },
    volume: 4200, unit: "lb", rotation: 6 });
  const cycle = celeContent({ cycle: true, dayName: "Push A", date: "Tue, Dec 6", quality: { pct: 0.84 }, head: null, volume: 52000, unit: "lb", rotation: 6 });
  it("the overlay reads the score, the headline and how to go on, in one label", () => {
    expect(celebrationLabel(content)).toBe("Push A · Tue, Dec 6. 84 percent. A strong session. Beat last time. Tap to continue");
    expect(celebrationLabel(cycle)).toBe("Full cycle complete. 52,000 lb moved. Tap to continue");
  });
  it("it is announced and focused, does not leave by itself with VoiceOver on, and goes on when tapped", async () => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    const say = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
    const done = jest.fn();
    await render(<Celebration content={content} onDone={done} reduceMotion={false} />);
    await act(async () => { jest.advanceTimersByTime(20_000); });
    expect(say).toHaveBeenCalledWith(celebrationLabel(content), expect.anything());
    expect(done).not.toHaveBeenCalled();
    const tap = screen.getByTestId("celebrate-tap");
    expect(tap.props.accessibilityViewIsModal).toBe(true);
    expect(tap.props.accessibilityLabel).toBe(celebrationLabel(content));
    await act(async () => { await fireEvent.press(tap); jest.advanceTimersByTime(2000); });
    expect(done).toHaveBeenCalled();
  });
  it("with Reduce Motion there is no overlay at all", async () => {
    const done = jest.fn();
    await render(<Celebration content={content} onDone={done} reduceMotion />);
    expect(screen.queryByTestId("celebrate")).toBeNull();
    expect(done).toHaveBeenCalled();
  });
  it("the ask sheet: the question is a heading and gets focus; the backdrop is not a second 'no'", async () => {
    jest.useFakeTimers();
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => {});
    const { AskSheet } = require("../src/app/finished");
    await render(<AskSheet title="Write 2000 lb into your plan?" body="Far past any record." yes="Write it anyway" no="Leave the plan" onAnswer={() => {}} />);
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
    expect(screen.getByTestId("ask-title").props.accessibilityRole).toBe("header");
    expect(screen.getByTestId("ask-sheet").props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByTestId("ask-bg").props.accessible).toBe(false);
    expect(screen.queryByLabelText("Leave the plan")).toBeNull();   // only the real button, found by its text
    expect(screen.getByText("Leave the plan")).toBeTruthy();
  });
  it("a slide reads in order: kicker, headline, figure and unit, chips, rows, then the sub line", () => {
    expect(slideLabel({ key: "a", kicker: "Volume", hero: "Your cycle,\nwrapped", big: { to: 52000, dur: 1000 }, unit: "lb moved",
      chips: [{ label: "Push A", color: "#f00" }, { label: "Pull A", color: "#00f" }], rows: [["Bench", "+5 lb"], ["Row", "+2 lb"]], sub: "Nice." } as any))
      .toBe("Volume. Your cycle, wrapped. 52,000 lb moved. Push A, Pull A. Bench +5 lb. Row +2 lb. Nice.");
  });
});

describe("cycle review slides with VoiceOver on", () => {
  it("each slide is one readable element, the position is spoken, Back/Next are buttons (no hidden tap halves), nothing advances alone", async () => {
    jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    jest.useFakeTimers({ now: Date.parse("2026-11-19T12:00:00Z"), doNotFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate", "queueMicrotask", "nextTick"] });
    const st = clone(FX); st.prefs.restMode = "floating";
    const t = Date.parse("2026-11-18T18:00:00Z");
    const a = startW(st, "pullB", t);
    a.entries.forEach((e: any) => e.sets.forEach((x: any, i: number) => { x.reps = "8"; x.done = true; x.at = t + i * 60000; }));
    const closed = settle(st, finishWorkout(a, t + 3600000, "lb", () => 0.5)).state;
    kv.set("e26.state", JSON.stringify(noRamp(closed))); kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("start"));
    await act(async () => { router.push("/cycle-review" as any); });
    await waitFor(() => screen.getByTestId("slide-intro"));
    await waitFor(() => screen.getByTestId("review-next"));
    expect(screen.queryByTestId("review-prev")).toBeNull();
    const body = screen.getByTestId("slide-body");
    expect(body.props.accessible).toBe(true);
    expect(body.props.accessibilityLabel).toMatch(/Your cycle, wrapped/);
    expect(screen.getByRole("progressbar").props.accessibilityLabel).toMatch(/^Slide 1 of \d+$/);
    expect(screen.getByTestId("review-back").props.accessibilityState.disabled).toBe(true);
    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(screen.getByTestId("slide-intro")).toBeTruthy();            // 30 s later: still the first slide
    await act(async () => { await fireEvent.press(screen.getByTestId("review-next")); });
    await waitFor(() => screen.getByTestId("slide-vol"));
    expect(screen.getByRole("progressbar").props.accessibilityLabel).toMatch(/^Slide 2 of /);
    await act(async () => { await fireEvent.press(screen.getByTestId("review-back")); });
    await waitFor(() => screen.getByTestId("slide-intro"));
    expect(r.getPathname()).toBe("/cycle-review");
  });
});
