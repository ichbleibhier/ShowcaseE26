/* Redesign lane B1: the new Workout, Today and Records pieces behave (new tests only). */
import { render, screen, fireEvent } from "@testing-library/react-native";
import { Text } from "react-native";
import { Tick } from "../src/ui/workout/Tick";
import { Cell } from "../src/ui/workout/Cell";
import { RestDock, DOCK_SPACE } from "../src/ui/workout/RestDock";
import { Rise } from "../src/ui/rb1/motion";
import { GlassSheet } from "../src/ui/rb1/GlassSheet";
import { Choice } from "../src/ui/workout/Sheet";
import { RestControls } from "../src/ui/workout/RestControls";
import { GLASS, SEM } from "../src/ui/theme";
import { HIT } from "../src/ui/tokens";

const flat = (n: any) => Object.assign({}, ...[].concat(n.props.style || {}).flat(4).filter(Boolean));

describe("Tick", () => {
  it("is a 44-pt checkbox that reports its state and presses once", async () => {
    const onPress = jest.fn();
    const r = await render(<Tick testID="t" done={false} label="Bench set 1 done" onPress={onPress} />);
    const t = screen.getByTestId("t");
    expect(t.props.accessibilityRole).toBe("checkbox");
    expect(t.props.accessibilityState).toEqual({ checked: false });
    expect(flat(t).minHeight ?? flat(t).height).toBeGreaterThanOrEqual(HIT);
    await fireEvent.press(t);
    expect(onPress).toHaveBeenCalledTimes(1);
    await r.rerender(<Tick testID="t" done label="Bench set 1 done" onPress={onPress} />);
    expect(screen.getByTestId("t").props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByText("✓")).toBeTruthy();
  });
  it("shows the check only when done", async () => {
    await render(<Tick testID="t" done={false} ready label="x" onPress={() => {}} />);
    expect(screen.queryByText("✓")).toBeNull();
  });
});

describe("Cell", () => {
  it("forwards its input props and grows with the user's text (minHeight, not height)", async () => {
    const onChangeText = jest.fn();
    await render(<Cell testID="c" value="50" onChangeText={onChangeText} keyboardType="decimal-pad" accessibilityLabel="Load" />);
    const c = screen.getByTestId("c");
    await fireEvent.changeText(c, "55");
    expect(onChangeText).toHaveBeenCalledWith("55");
    expect(flat(c).minHeight).toBeGreaterThanOrEqual(HIT);
    expect(flat(c).height).toBeUndefined();
  });
  it("lights up with the accent while focused", async () => {
    await render(<Cell testID="c" value="" onChangeText={() => {}} />);
    const before = flat(screen.getByTestId("c")).borderColor;
    await fireEvent(screen.getByTestId("c"), "focus");
    expect(flat(screen.getByTestId("c")).borderColor).not.toBe(before);
    await fireEvent(screen.getByTestId("c"), "blur");
    expect(flat(screen.getByTestId("c")).borderColor).toBe(before);
  });
});

describe("rest dock and controls", () => {
  it("the dock holds its children and leaves room for the last set", async () => {
    await render(<RestDock bottom={20}><Text>inside</Text></RestDock>);
    expect(screen.getByText("inside")).toBeTruthy();
    expect(DOCK_SPACE).toBeGreaterThan(160);
  });
  it("−30s, +30s and I'm ready keep their testIDs, labels and calls", async () => {
    const onAdjust = jest.fn(), onStop = jest.fn();
    await render(<RestControls start={Date.now()} target={90} lo={90} name="Bench" mode="off" onStop={onStop} onAdjust={onAdjust} onAlerted={() => {}} />);
    await fireEvent.press(screen.getByTestId("rest-minus"));
    await fireEvent.press(screen.getByTestId("rest-plus"));
    await fireEvent.press(screen.getByTestId("rest-stop"));
    expect(onAdjust).toHaveBeenNthCalledWith(1, -30, 90);
    expect(onAdjust).toHaveBeenNthCalledWith(2, 30, 90);
    expect(onStop).toHaveBeenCalled();
    expect(screen.getByTestId("rest-stop").props.accessibilityLabel).toMatch(/ready/i);
    expect(screen.getByTestId("rest-minus").props.accessibilityLabel).toBe("Thirty seconds less rest");
  });
});

describe("Rise", () => {
  it("renders its children (still in tests: no Reanimated)", async () => {
    await render(<Rise index={9}><Text>hello</Text></Rise>);
    expect(screen.getByText("hello")).toBeTruthy();
  });
});

describe("GlassSheet", () => {
  it("opens with its title and content, and a choice row presses", async () => {
    const pick = jest.fn();
    await render(<GlassSheet open onClose={() => {}} testID="s" title="Switch Bench" sub="Just for today."><Choice testID="c1" title="Dumbbell Press" onPress={pick} /></GlassSheet>);
    expect(await screen.findByText("Switch Bench")).toBeTruthy();
    expect(screen.getByText("Just for today.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("c1"));
    expect(pick).toHaveBeenCalled();
  });
});

describe("tokens used by the lane", () => {
  it("the done-set tint is the semantic mint, not a one-off colour", () => {
    expect(SEM.good.fill).toMatch(/^rgba\(123,232,192/);
    expect(GLASS.trackFill).toBeTruthy();
  });
});
