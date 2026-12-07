/* The style guide renders every component; the tab screens pad their bottom with the one shared inset. */
import { render, screen } from "@testing-library/react-native";
import * as fs from "fs";
import * as path from "path";
import { SafeAreaProvider } from "react-native-safe-area-context";
import StyleGuide from "../src/ui/dev/StyleGuide";

it("the style guide renders all its sections", async () => {
  await render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, bottom: 34, left: 0, right: 0 } }}><StyleGuide /></SafeAreaProvider>);
  for (const t of ["style guide", "depth", "type scale", "Start workout", "Secondary", "Delete workout", "Sessions", "Nothing logged yet", "Open the sheet"])
    expect(screen.getAllByText(t).length).toBeGreaterThan(0);
  expect(screen.getByTestId("styleguide")).toBeTruthy();
});

it("every tab screen takes its bottom inset from useTabInset, none from a one-off number", () => {
  const root = path.join(__dirname, "..", "src");
  const files = ["app/(tabs)/index.tsx", "app/(tabs)/history.tsx", "app/(tabs)/plan.tsx", "ui/body/BodyScreen.tsx", "ui/research/ResearchScreen.tsx"];
  for (const f of files) {
    const src = fs.readFileSync(path.join(root, f), "utf8");
    expect(src).toMatch(/useTabInset\(\)/);
    expect(src).not.toMatch(/ScrollView[^>]*contentContainerStyle=\{\{[^}]*paddingBottom: (?:SP\.huge|48)/);
  }
});

it("the style guide is not a route", () => {
  const app = path.join(__dirname, "..", "src", "app");
  const names = fs.readdirSync(app, { recursive: true } as any).map(String);
  expect(names.some((n) => /styleguide/i.test(n))).toBe(false);
});
