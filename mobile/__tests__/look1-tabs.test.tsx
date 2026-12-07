/* V1 (look): the tab bar carries the web's icons, in the web's order, with the web's names. */
import { renderRouter, screen, fireEvent, act } from "expo-router/testing-library";
import TabsLayout from "../src/app/(tabs)/_layout";
import { NavIcon } from "../src/ui/NavIcons";

const Blank = () => null;
const tree = () => renderRouter({
  "(tabs)/_layout": TabsLayout, "(tabs)/index": Blank, "(tabs)/history": Blank, "(tabs)/body": Blank,
  "(tabs)/plan": Blank, "(tabs)/research": Blank,
});

test("each of the five tabs renders its own icon, labelled and in order", async () => {
  await tree();
  const names = ["index", "history", "body", "plan", "research"];
  for (const n of names) expect(screen.getByTestId(`nav-icon-${n}`)).toBeTruthy();
  const tabs = screen.getAllByRole("tab");
  expect(tabs).toHaveLength(5);
  expect(tabs.map((t) => String(t.props.accessibilityLabel).split(",")[0])).toEqual(["Today", "History", "Body", "Plan", "Research"]);
  expect(tabs[0].props.accessibilityState).toEqual({ selected: true });
});

test("tapping a tab selects it", async () => {
  await tree();
  await act(async () => { fireEvent.press(screen.getAllByRole("tab")[3]); });
  expect(screen.getAllByRole("tab")[3].props.accessibilityState).toEqual({ selected: true });
});

test("the icons use the web's paths", () => {
  const el: any = NavIcon({ name: "body", color: "#fff" });
  expect(JSON.stringify(el.props.children)).toContain("M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21");
});
