/* RB3 (redesign lane B3): the new Research layout keeps papers first and the filters in a sheet; settings tiles stay buttons. */
import { render, fireEvent } from "@testing-library/react-native";
import { Tile } from "../src/ui/settings/Tiles";
import { Seg } from "../src/ui/settings/controls";

test("a settings tile is one button with name and value", async () => {
  const press = jest.fn();
  const r1 = await render(<Tile testID="t" icon="timer" title="Rest timer" sub="2:30" onPress={press} />);
  expect(r1.getByLabelText("Rest timer, 2:30")).toBeTruthy();
  await fireEvent.press(r1.getByTestId("t"));
  expect(press).toHaveBeenCalled();
});
test("a settings segmented control is a radio group and picks once", async () => {
  const pick = jest.fn();
  const r2 = await render(<Seg label="Goal" testID="g" value="a" onPick={pick} opts={[{ v: "a", t: "A" }, { v: "b", t: "B" }]} />);
  expect(r2.getByTestId("g-a").props.accessibilityState.selected).toBe(true);
  await fireEvent.press(r2.getByTestId("g-b"));
  expect(pick).toHaveBeenCalledWith("b");
});
