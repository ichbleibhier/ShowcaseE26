/* RP3 (phone screens, Editorial + liquid shapes): Research, Settings and its pages, Onboarding and Welcome are built from the new
   tokens and pieces: no old lit-glass tokens, no card per item, display words, hairline rows, a cream check. */
import { render, fireEvent } from "@testing-library/react-native";
import * as fs from "fs";
import * as path from "path";
import { Tile } from "../src/ui/settings/Tiles";
import { Card, Label } from "../src/ui/settings/group";
import { ChoiceRow } from "../src/ui/onboarding/choice";
import { E } from "../src/ui/theme";

const SRC = path.join(__dirname, "..", "src");
const FILES = ["app/(tabs)/research.tsx", "app/settings.tsx", "app/onboarding.tsx", "app/welcome.tsx", "ui/research/ResearchScreen.tsx", "ui/onboarding/Onboarding.tsx",
  "ui/onboarding/Builder.tsx", "ui/onboarding/choice.tsx", ...fs.readdirSync(path.join(SRC, "ui/settings")).filter((f) => f.endsWith(".tsx")).map((f) => "ui/settings/" + f)];
const text = (f: string) => fs.readFileSync(path.join(SRC, f), "utf8");

test("none of the RP3 screens reads the old lit-glass tokens, a gradient or a card per item", () => {
  for (const f of FILES) {
    const src = text(f);
    const theme = [...src.matchAll(/import \{([^}]*)\} from "(?:\.\.\/)+(?:ui\/)?theme"/g)].map((m) => m[1]).join(",");
    expect(`${f}: ${theme}`).not.toMatch(/\b(C|TYPE|T|GLASS|ACCENT|SEM|ELEV)\b/);
    expect(src).not.toMatch(/GlassCard|LinearGradient|RadialGradient|textShadow|boxShadow/);
  }
});

test("a settings row shows its value at the far end, with a hairline and no icon disc or card", async () => {
  const press = jest.fn();
  const r = await render(<Tile testID="t" icon="timer" title="Rest timer" sub="2:30" onPress={press} />);
  expect(r.getByText("Rest timer")).toBeTruthy();
  expect(r.getByText("2:30")).toBeTruthy();
  expect(JSON.stringify(r.toJSON())).not.toMatch(/RNSVG/);
  await fireEvent.press(r.getByTestId("t"));
  expect(press).toHaveBeenCalled();
});

test("a settings group is a label over a hairline: no surface", async () => {
  const r = await render(<Card><Label>Training</Label></Card>);
  const flat = JSON.stringify(r.toJSON());
  expect(flat).toContain(E.hair);
  expect(flat).not.toMatch(/backgroundColor/);
  expect(r.getByRole("header")).toHaveTextContent("Training");
});

test("a choice is a hairline row with a cream check only when it is on; one radio, or one checkbox for several", async () => {
  const pick = jest.fn();
  const r = await render(<><ChoiceRow testID="a" title="Pounds" sub="45 lb bar" on onPress={pick} /><ChoiceRow testID="b" title="Kilos" on={false} onPress={pick} /><ChoiceRow testID="c" title="Chest" multi on onPress={pick} /></>);
  expect(r.getByTestId("a").props.accessibilityRole).toBe("radio");
  expect(r.getByTestId("a").props.accessibilityState).toEqual({ selected: true });
  expect(r.getByTestId("a").props.accessibilityLabel).toBe("Pounds, 45 lb bar");
  expect(r.getByTestId("c").props.accessibilityRole).toBe("checkbox");
  expect(r.getByTestId("c").props.accessibilityState).toEqual({ checked: true });
  expect(r.getAllByText("✓", { includeHiddenElements: true })).toHaveLength(2);
  await fireEvent.press(r.getByTestId("b"));
  expect(pick).toHaveBeenCalledTimes(1);
});

test("the first-run and Settings pages use display words ending in a full stop", () => {
  expect(text("app/welcome.tsx")).toMatch(/start: "hello"/);
  expect(text("ui/onboarding/Onboarding.tsx")).toMatch(/"units" : "plan"/);
  expect(text("app/settings.tsx")).toMatch(/word="settings"/);
  expect(text("ui/research/ResearchScreen.tsx")).toMatch(/word="research"/);
});
