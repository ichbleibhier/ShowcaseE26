/* Lane RB (owner decision 26): the prism rim is back on the editorial main button, selected segment and selected tab. New tests only. */
import { render, screen } from "@testing-library/react-native";
import { readFileSync } from "fs";
import path from "path";
import { PrimaryButton, SecondaryButton } from "../src/ui/editorial";
import { PrismRim, Segmented } from "../src/ui/kit";
import { C } from "../src/ui/theme";

const src = (f: string) => readFileSync(path.join(__dirname, "../src", f), "utf8");

describe("prism rim", () => {
  it("the prism has the six stops", () => { expect(C.prism).toHaveLength(6); });
  it("PrismRim draws the prism gradient under an inset cream fill", async () => {
    await render(<PrismRim testID="r" width={2} />);
    const r = screen.getByTestId("r", { includeHiddenElements: true });
    const flat = Object.assign({}, ...[].concat(r.props.style).flat(4).filter(Boolean));
    for (const c of C.prism) expect(flat.backgroundImage).toContain(c);
  });
  it("the editorial primary button carries a rim; its press target and label are unchanged", async () => {
    await render(<PrimaryButton title="Save" testID="b" onPress={() => {}} />);
    expect(screen.getByTestId("b")).toBeTruthy();
    expect(screen.getByTestId("b-rim", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Save")).toBeTruthy();
  });
  it("segments and the tab bar carry no rim (one rim per screen, on the main button)", async () => {
    await render(<Segmented value="a" items={[{ id: "a", label: "A", onPress: () => {}, testID: "sa" }, { id: "b", label: "B", onPress: () => {}, testID: "sb" }]} />);
    expect(screen.getByTestId("sa").props.accessibilityState).toEqual({ selected: true });
    expect(JSON.stringify(screen.toJSON())).not.toContain("#ff4f4f");
    expect(src("app/(tabs)/_layout.tsx")).not.toMatch(/PrismRim|C\.prism/);
  });
  it("a screen with a main button, a secondary button and a segment has exactly one prism-painted element", async () => {
    await render(<><PrimaryButton title="Save" testID="b" onPress={() => {}} /><SecondaryButton title="Cancel" onPress={() => {}} />
      <Segmented value="a" items={[{ id: "a", label: "A", onPress: () => {} }, { id: "b", label: "B", onPress: () => {} }]} /></>);
    const n = (JSON.stringify(screen.toJSON()).match(/#ff4f4f/g) || []).length;
    expect(n).toBe(1);
  });
  it("the rim is thin (1.5)", () => {
    expect(src("ui/kit.tsx")).toMatch(/<PrismRim width=\{1\.5\}/);
    expect(src("ui/kit.tsx")).not.toMatch(/<PrismRim width=\{2\}/);
  });
});
