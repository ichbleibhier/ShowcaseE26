/* Design system, Phase A: the tokens are on their scales and the kit components behave (new tests only). */
import { render, screen, fireEvent } from "@testing-library/react-native";
import { ACCENT, C, DEPTH, GLASS, INK, SEM, TYPE } from "../src/ui/theme";
import { BLUR, GAP, MOTION, NAV, R, SP, tabBarHeight, tabInset } from "../src/ui/tokens";
import { Button, Chip, Empty, Field, GlassCard, ProgressTrack, Row, Segmented, Sheet, Stat, Toggle } from "../src/ui/kit";
import { Seg as LookSeg, WebCard, PillButton, Chip as LookChip } from "../src/ui/look2/parts";
import * as Haptics from "expo-haptics";

const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const GLASS_GROUND = "#1D1D21";   /* the brightest a regular panel gets over the void */

describe("ds tokens", () => {
  it("spacing and rhythm are on the 4-point scale", () => {
    for (const v of [...Object.values(SP), ...Object.values(GAP)]) expect(v % 4).toBe(0);
    expect(GAP.section).toBeGreaterThan(GAP.group);
    expect(GAP.group).toBeGreaterThan(GAP.tight);
  });
  it("radii get rounder with the size of the thing; blur gets stronger with the layer", () => {
    expect(R.inner).toBeLessThan(R.glass); expect(R.glass).toBeLessThan(R.panel); expect(R.panel).toBeLessThan(R.sheetTop + 1);
    expect(BLUR.thin).toBeLessThan(BLUR.regular); expect(BLUR.regular).toBeLessThan(BLUR.thick); expect(BLUR.thick).toBeLessThanOrEqual(100);
  });
  it("text tiers and accent and semantic inks pass WCAG AA on the void and on glass", () => {
    for (const g of [DEPTH.base, DEPTH.raised, GLASS_GROUND]) {
      for (const k of ["one", "two", "three"] as const) expect(ratio(INK[k], g)).toBeGreaterThanOrEqual(4.5);
      for (const c of [ACCENT.ink, SEM.good.ink, SEM.warn.ink, SEM.bad.ink]) expect(ratio(c, g)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("every number style has tabular figures and body sizes stay at 16 or more", () => {
    for (const k of ["display", "numeral", "body", "bodyStrong", "callout", "caption"] as const) expect((TYPE[k] as any).fontVariant).toEqual(["tabular-nums"]);
    expect(TYPE.body.fontSize).toBe(16);
    for (const k of ["body", "bodyStrong", "callout", "caption", "micro"] as const) expect(Number(TYPE[k].fontWeight)).toBeGreaterThanOrEqual(400);
    for (const t of Object.values(TYPE)) expect(t.lineHeight).toBeGreaterThanOrEqual(t.fontSize);
  });
  it("motion: press is quick and small, no ease-in, leaving is not slower than entering", () => {
    expect(MOTION.press.scale).toBeGreaterThanOrEqual(0.95); expect(MOTION.press.scale).toBeLessThan(1);
    expect(MOTION.press.inMs).toBeLessThanOrEqual(150);
    expect(MOTION.dur.fast).toBeLessThan(MOTION.dur.slow);
    for (const e of Object.values(MOTION.ease)) expect(e[0]).toBeLessThanOrEqual(0.77);  /* the strong curves, not the CSS defaults */
    for (const sp of Object.values(MOTION.spring)) { expect(sp.dampingRatio).toBeLessThanOrEqual(1); expect(sp.dampingRatio).toBeGreaterThan(0.6); }
  });
  it("the legacy colours are untouched", () => { expect(C.bg).toBe("#0A0A0A"); expect(R.control).toBe(12); expect(R.card).toBe(12); });
});

describe("the tab bar inset", () => {
  it("is the bar plus the safe area plus a breath, so nothing hides under the bar", () => {
    expect(tabBarHeight(0)).toBe(NAV.top + NAV.height + NAV.lift);
    expect(tabBarHeight(34)).toBe(NAV.top + NAV.height + 34);
    expect(tabInset(34)).toBeGreaterThan(tabBarHeight(34));
    expect(tabInset(0)).toBeGreaterThanOrEqual(96);
  });
});

describe("ds kit", () => {
  beforeEach(() => jest.clearAllMocks());
  it("Button: one element, a role, its haptic, and it presses", async () => {
    const on = jest.fn();
    await render(<Button testID="b" title="Go" onPress={on} />);
    await fireEvent.press(screen.getByTestId("b"));
    expect(on).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalled();
    expect(screen.getByTestId("b").props.accessibilityRole).toBe("button");
  });
  it("Button: danger warns; disabled does not fire", async () => {
    const on = jest.fn();
    await render(<><Button testID="d" kind="danger" title="Delete" onPress={on} /><Button testID="x" kind="secondary" title="No" disabled onPress={on} /></>);
    await fireEvent.press(screen.getByTestId("d"));
    expect(Haptics.notificationAsync).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("x"));
    expect(on).toHaveBeenCalledTimes(1);
  });
  it("Segmented: tabs with selected state; the chosen one does nothing, the other selects with a tick", async () => {
    const a = jest.fn(), b = jest.fn();
    await render(<Segmented value="a" items={[{ id: "a", label: "Sessions", onPress: a, testID: "sa" }, { id: "b", label: "Records", onPress: b, testID: "sb" }]} />);
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByTestId("sa").props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(screen.getByTestId("sa")); expect(a).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("sb")); expect(b).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });
  it("look2 parts are the kit's components (one source)", () => {
    const kit = require("../src/ui/kit");
    expect(LookSeg).toBe(kit.Segmented); expect(WebCard).toBe(kit.WebCard); expect(PillButton).toBe(kit.PillButton); expect(LookChip).toBe(kit.Chip);
  });
  it("Chip: selected state and a tick on press", async () => {
    const on = jest.fn();
    await render(<Chip testID="c" on onPress={on}>tired</Chip>);
    expect(screen.getByTestId("c").props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(screen.getByTestId("c"));
    expect(on).toHaveBeenCalled(); expect(Haptics.selectionAsync).toHaveBeenCalled();
  });
  it("Toggle: a switch with its state; pressing flips it with a tick", async () => {
    const on = jest.fn();
    await render(<Toggle testID="t" label="Buzz" value={false} onValueChange={on} />);
    const t = screen.getByTestId("t");
    expect(t.props.accessibilityRole).toBe("switch"); expect(t.props.accessibilityState.checked).toBe(false);
    await fireEvent.press(t); expect(on).toHaveBeenCalledWith(true); expect(Haptics.selectionAsync).toHaveBeenCalled();
  });
  it("Stat reads as one element, label then value", async () => {
    await render(<Stat testID="s" value={79} label="sessions logged" />);
    expect(screen.getByTestId("s").props.accessibilityLabel).toBe("sessions logged: 79");
    expect(screen.getByText("79")).toBeTruthy();
  });
  it("Row keeps its one spoken reading; the last row can drop its divider", async () => {
    await render(<Row left="Lower back" right="5.4 of 6" sub="under" last />);
    expect(screen.getByLabelText("Lower back, 5.4 of 6. under")).toBeTruthy();
  });
  it("ProgressTrack exposes its value to VoiceOver and clamps it", async () => {
    await render(<><ProgressTrack testID="p" value={0.5} label="Half" /><ProgressTrack testID="q" value={7} label="Over" /></>);
    expect(screen.getByTestId("p").props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
    expect(screen.getByTestId("q").props.accessibilityValue.now).toBe(100);
  });
  it("Field shows its label, helper and error", async () => {
    await render(<><Field label="Weight" helper="In pounds." /><Field label="Reps" error="Enter a number." /></>);
    expect(screen.getByText("In pounds.")).toBeTruthy(); expect(screen.getByText("Enter a number.")).toBeTruthy();
    expect(screen.getByLabelText("Weight")).toBeTruthy();
  });
  it("Empty says what is missing and what to do; GlassCard holds children", async () => {
    await render(<GlassCard testID="g"><Empty title="Nothing yet" body="Do a thing." /></GlassCard>);
    expect(screen.getByText("Nothing yet")).toBeTruthy(); expect(screen.getByText("Do a thing.")).toBeTruthy();
  });
  it("Sheet shows its title and closes from its backdrop; hidden, it renders nothing", async () => {
    const close = jest.fn();
    const r = await render(<Sheet visible onClose={close} title="Edit"><Row left="a" /></Sheet>);
    expect(screen.getByText("Edit")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Close")); expect(close).toHaveBeenCalled();
    await r.rerender(<Sheet visible={false} onClose={close} title="Edit" />);
    expect(screen.queryByText("Edit")).toBeNull();
  });
});
