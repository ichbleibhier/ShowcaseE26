/* Lane V2 (look pass): the web's surfaces that History, Records, Body, Plan, Research and Onboarding share. */
import { render, screen } from "@testing-library/react-native";
import { Chip, Face, PillButton, Seg, WebCard, gradeInk } from "../src/ui/look2/parts";

test("gradeInk follows the web ramp: red under 60%, gold at 75%, sage from 90%", async () => {
  expect(gradeInk(0.3)).toBe("#c9675f");
  expect(gradeInk(0.75)).toBe("#d9b94a");
  expect(gradeInk(0.95)).toBe("#6e8f84");
});

test("Seg marks the chosen half selected and keeps each half a tab", async () => {
  const noop = () => {};
  await render(<Seg value="records" items={[{ id: "s", label: "Sessions", onPress: noop, testID: "a" }, { id: "records", label: "Records", onPress: noop, testID: "b" }]} />);
  expect(screen.getByTestId("a").props.accessibilityState.selected).toBe(false);
  expect(screen.getByTestId("b").props.accessibilityState.selected).toBe(true);
  expect(screen.getByTestId("b").props.accessibilityRole).toBe("tab");
});

test("PillButton, Chip and WebCard render their words", async () => {
  await render(<WebCard><PillButton title="Go" onPress={() => {}} testID="go" /><Chip>1 PR</Chip><Face n={5} /></WebCard>);
  expect(screen.getByTestId("go").props.accessibilityRole).toBe("button");
  expect(screen.getByText("1 PR")).toBeTruthy();
});
