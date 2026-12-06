/* ACCESSIBILITY, lane L4a (docs/native/A11Y-AUDIT.md). Roles, composed labels, states, colour
   contrast computed from theme.ts, the empty-search message, and the announcements. Under Jest:
   nothing here has run on an iPhone with VoiceOver (see handoff/lanes/L4a.md for that list). */
import { readFileSync } from "fs";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { renderRouter, screen, within, fireEvent, waitFor, act } from "expo-router/testing-library";
import { render } from "@testing-library/react-native";
import { Row, Label } from "../src/ui/kit";
import { CycleStrip } from "../src/ui/today/CycleStrip";
import { cycleOf } from "../src/ui/today/cycle";
import { C } from "../src/ui/theme";
import { contrast, joinLabel, repsSpoken, announce } from "../src/ui/a11y";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => {
  kv.clear(); keychain.clear();
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ savedAt: 1, data: FX }) })) as any;
});
const flat = (el: any) => StyleSheet.flatten(el.props.style) || {};

describe("shared UI", () => {
  it("a Row is one element and reads field, value, then sub", async () => {
    await render(<Row left="Units" right="Kilograms" sub="Change units in the web app" />);
    const el = screen.getByLabelText("Units, Kilograms. Change units in the web app");
    expect(el.props.accessible).toBe(true);
  });
  it("a Row can be given a clearer label", async () => {
    await render(<Row left="Bench" right="3×5" label="Bench. 3 sets of 5 reps" />);
    expect(screen.getByLabelText("Bench. 3 sets of 5 reps")).toBeTruthy();
  });
  it("a Label is a heading unless told it is not", async () => {
    await render(<><Label>Account</Label><Label header={false}>Caption</Label></>);
    expect(screen.getByText("Account").props.accessibilityRole).toBe("header");
    expect(screen.getByText("Caption").props.accessibilityRole).toBeUndefined();
  });
  it("helpers", () => {
    expect(joinLabel(["a", "", null, 0, "b"])).toBe("a, 0, b");
    expect(repsSpoken("5")).toBe("5 reps");
    expect(repsSpoken("6-8")).toBe("6 to 8 reps");
    expect(repsSpoken("AMRAP")).toBe("AMRAP");
    expect(repsSpoken("")).toBe("");
  });
  it("announce() posts to VoiceOver and ignores empty text", () => {
    const a = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
    announce("Hello"); announce("");
    expect(a).toHaveBeenCalledTimes(1); expect(a).toHaveBeenCalledWith("Hello");
    a.mockRestore();
  });
});

describe("cycle strip contrast (audit: 4.32:1 and 2.24:1 from whole-plate opacity)", () => {
  const NOW = new Date(2026, 11, 7, 12);
  const st: any = { pointer: 2, cycleDone: [0, 1], cycleStart: NOW.getTime() - 3 * 864e5, sessions: [] };
  it("no plate has opacity; every plate's text clears 4.5:1 on the card", async () => {
    await render(<CycleStrip state={st} now={NOW} />);
    const c = cycleOf(st, NOW)!;
    expect(c.plates.some((p) => p.past)).toBe(true);
    for (const p of c.plates) {
      const plate = screen.getByTestId("plate-" + p.slot);
      expect(flat(plate).opacity).toBeUndefined();
      const texts = within(plate).getAllByText(/./);
      expect(texts.length).toBe(2);
      for (const t of texts) {
        const color = (flat(t).color as string) || C.text;
        const bg = (flat(plate).backgroundColor as string);
        const ground = !bg || bg === "transparent" ? C.card : bg;
        expect(contrast(color, ground)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it("past plates keep their spoken state", async () => {
    await render(<CycleStrip state={st} now={NOW} />);
    expect(screen.getByTestId("plate-0").props.accessibilityLabel).toMatch(/done/);
  });
  it("the theme's text tokens on card and card2 all pass", () => {
    for (const k of ["text", "dim", "faint"] as const) for (const g of ["bg", "card", "card2"] as const)
      expect(contrast(C[k], C[g])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("screens", () => {
  async function at(path: string, tab: string) {
    kv.set("e26.state", JSON.stringify(FX));
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    if (path !== "/") {
      await waitFor(() => screen.getByText(tab));
      await act(async () => { await fireEvent.press(screen.getByText(tab)); });
    }
    await waitFor(() => expect(r.getPathname()).toBe(path));
    return r;
  }
  it("History: a session is one element with date, workout, grade, sets and volume", async () => {
    await at("/history", "History");
    const f = screen.getAllByTestId("history-figures")[0];
    let n: any = f; while (n && !n.props.accessibilityLabel) n = n.parent;
    expect(n.props.accessible).toBe(true);
    expect(n.props.accessibilityLabel).toMatch(/^\d{4}-\d{2}-\d{2}, .+, \d+ sets, [\d,]+ (pounds|kilograms) moved$|graded/);
    expect(n.props.accessibilityLabel).toMatch(/sets/);
  });
  it("Plan: day names are headings; each exercise reads sets of reps then load", async () => {
    await at("/plan", "Plan");
    const labels = screen.getAllByLabelText(/ sets( of .+)?(\.|$)/).map((e: any) => e.props.accessibilityLabel);
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.some((l: string) => /sets of \d/.test(l))).toBe(true);
    expect(labels.join("\n")).not.toMatch(/×/);
    expect(screen.getAllByRole("header").length).toBeGreaterThan(3);
  });
  it("Today: exercise rows are one element each, reps spoken", async () => {
    await at("/", "Today");
    await waitFor(() => screen.getByTestId("today-day"));
    expect(screen.getAllByLabelText(/ sets, .* reps?$|sets$/).length).toBeGreaterThan(0);
  });
});

describe("welcome", () => {
  it("a failed sign-in is announced and the error is an alert", async () => {
    const a = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions").mockImplementation(() => {});
    global.fetch = jest.fn(async () => ({ ok: false, status: 401, json: async () => ({}) })) as any;
    await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("go-signin"));
    await fireEvent.press(screen.getByTestId("go-signin"));
    await fireEvent.changeText(screen.getByTestId("in-id"), "E26-AAAA-BBBB");
    await fireEvent.changeText(screen.getByTestId("in-key"), "0123456789abcdef0123456789abcdef");
    await act(async () => { await fireEvent.press(screen.getByTestId("do-signin")); });
    await waitFor(() => expect(a).toHaveBeenCalled());
    expect(a.mock.calls[0][0]).toMatch(/./);
    expect(screen.getByText(a.mock.calls[0][0] as string).props.accessibilityRole).toBe("alert");
    a.mockRestore();
  });
  it("each panel has a heading and focus moves to it when the panel changes", async () => {
    const f = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => {});
    await renderRouter("./src/app");
    await waitFor(() => screen.getByText("Create an account"));
    expect(f).not.toHaveBeenCalled();                      // nothing on first show
    await fireEvent.press(screen.getByText("Create an account"));
    await waitFor(() => expect(f).toHaveBeenCalledWith(expect.anything(), "focus"), { timeout: 3000 });
    const heads = screen.getAllByRole("header").map((h: any) => h.props.children);
    expect(heads).toContain("Create an account");
    f.mockRestore();
  });
});

describe("large text (Dynamic Type)", () => {
  const RN = require("react-native");
  const withScale = (fontScale: number) => jest.spyOn(RN, "useWindowDimensions").mockReturnValue({ width: 390, height: 844, scale: 3, fontScale });
  it("a Row stacks its value under the name at large text and stays a row otherwise", async () => {
    let spy = withScale(2.4);
    const { unmount } = await render(<Row left="Bench Press" right="3×5 · 225" />);
    expect(flat(screen.getByLabelText("Bench Press, 3×5 · 225")).flexDirection).toBe("column");
    await unmount(); spy.mockRestore();
    spy = withScale(1);
    await render(<Row left="Bench Press" right="3×5 · 225" />);
    expect(flat(screen.getByLabelText("Bench Press, 3×5 · 225")).flexDirection).toBe("row");
    spy.mockRestore();
  });
  it("the plain hero's band is a minimum, so it can grow with the word", async () => {
    const { Hero } = require("../src/ui/Hero");
    await render(<Hero word="history." height={220} />);
    const h = screen.getByLabelText("history.");
    expect(flat(h).minHeight).toBe(220); expect(flat(h).height).toBeUndefined();
  });
});
