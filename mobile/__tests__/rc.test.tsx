/* Lane RC (Phase C smoothness): the promoted kit pieces and the old paths that re-export them (new tests only). */
import { render, screen, fireEvent } from "@testing-library/react-native";
import { Text } from "react-native";
import * as kit from "../src/ui/kit";
import { Tick as OldTick } from "../src/ui/workout/Tick";
import { Cell as OldCell } from "../src/ui/workout/Cell";
import { RestDock as OldDock, DOCK_SPACE as OldSpace } from "../src/ui/workout/RestDock";
import { Rise as OldRise, Landed as OldLanded } from "../src/ui/rb1/motion";
import { Reveal } from "../src/ui/reveal";

describe("old import paths re-export the kit", () => {
  it("are the same components", () => {
    expect(OldTick).toBe(kit.Tick); expect(OldCell).toBe(kit.Cell); expect(OldDock).toBe(kit.RestDock);
    expect(OldSpace).toBe(kit.DOCK_SPACE); expect(OldRise).toBe(kit.Rise); expect(OldLanded).toBe(kit.Landed);
  });
});

describe("Dock", () => {
  it("renders its children under a testID", async () => {
    await render(<kit.Dock bottom={10} testID="d"><Text>hi</Text></kit.Dock>);
    expect(screen.getByTestId("d")).toBeTruthy(); expect(screen.getByText("hi")).toBeTruthy();
  });
  it("RestDock keeps the rest-dock testID", async () => {
    await render(<kit.RestDock bottom={0}><Text>x</Text></kit.RestDock>);
    expect(screen.getByTestId("rest-dock")).toBeTruthy();
  });
});

describe("Chip lit", () => {
  it("fills with the tone's light and dark ink only when lit", async () => {
    await render(<><kit.Chip tone="good">plain</kit.Chip><kit.Chip tone="good" lit>lit</kit.Chip></>);
    const flat = (n: any) => Object.assign({}, ...[].concat(n.props.style || {}).flat(4).filter(Boolean));
    expect(flat(screen.getByText("lit")).color).not.toBe(flat(screen.getByText("plain")).color);
  });
});

describe("Sheet", () => {
  it("shows a keyboard sheet's title and content, and closes from the backdrop", async () => {
    const onClose = jest.fn();
    await render(<kit.Sheet keyboard visible onClose={onClose} title="Add a note" sub="About bench"><Text>body</Text></kit.Sheet>);
    expect(screen.getByText("Add a note")).toBeTruthy(); expect(screen.getByText("About bench")).toBeTruthy(); expect(screen.getByText("body")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(onClose).toHaveBeenCalled();
  });
  it("renders nothing while closed", async () => {
    await render(<kit.Sheet visible={false} onClose={() => {}} title="Hidden"><Text>b</Text></kit.Sheet>);
    expect(screen.queryByText("Hidden")).toBeNull();
  });
});

describe("Rise and Reveal", () => {
  it("render their children at once without Reanimated, with delay, leave and reflow props", async () => {
    await render(<><kit.Rise index={3} delay={80} leave reflow><Text>a</Text></kit.Rise><Reveal delay={200}><Text>b</Text></Reveal></>);
    expect(screen.getByText("a")).toBeTruthy(); expect(screen.getByText("b")).toBeTruthy();
  });
});

describe("press feedback on Toggle and Segmented", () => {
  it("Toggle still reports a switch and flips once", async () => {
    const on = jest.fn();
    await render(<kit.Toggle testID="tg" value={false} onValueChange={on} label="Sound" />);
    const t = screen.getByTestId("tg");
    expect(t.props.accessibilityRole).toBe("switch"); expect(t.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(t); expect(on).toHaveBeenCalledWith(true);
  });
  it("Segmented only fires for the half that is not selected", async () => {
    const a = jest.fn(), b = jest.fn();
    await render(<kit.Segmented value="a" items={[{ id: "a", label: "A", onPress: a, testID: "sa" }, { id: "b", label: "B", onPress: b, testID: "sb" }]} />);
    await fireEvent.press(screen.getByTestId("sa")); await fireEvent.press(screen.getByTestId("sb"));
    expect(a).not.toHaveBeenCalled(); expect(b).toHaveBeenCalledTimes(1);
  });
});
