/* Lane RK: the editorial kit. The approved values, the display word rule, counting numbers, and that the Today page keeps its old look. */
import { render, screen } from "@testing-library/react-native";
import * as fs from "fs";
import * as path from "path";
import { StyleSheet } from "react-native";
import { Button, LitLook, Stat } from "../src/ui/kit";
import { BigNumber, DisplayWord, DoneCheck, HairlineRow, PrimaryButton, ScreenHead, StatTriplet, displayText } from "../src/ui/editorial";
import { C, E, ETYPE, EFONT, TYPE } from "../src/ui/theme";
import { EMOTION, TAB_LABELS } from "../src/ui/tokens";

const flat = (el: any) => StyleSheet.flatten(el.props.style);

test("the approved editorial values", async () => {
  expect(E.bg).toBe("#0A0A0A");
  expect([E.ink, E.ink2, E.ink3, E.hair, E.green]).toEqual(["#EBE6DC", "#BDB7AC", "#8C877E", "#262421", "#9FD8B8"]);
  expect(ETYPE.displayXL.fontFamily).toBe("InterDisplay-ExtraBold");
  expect(ETYPE.numXL.fontFamily).toBe("InterDisplay-Bold");
  expect(ETYPE.body.fontFamily).toBe("InstrumentSans");
  /* tracking is -0.065em of the size */
  expect(ETYPE.displayXL.letterSpacing).toBeCloseTo(112 * -0.065, 1);
  expect(ETYPE.display.letterSpacing).toBeCloseTo(84 * -0.065, 1);
  expect(Object.keys(TAB_LABELS)).toEqual(["index", "history", "body", "plan", "research"]);
});

test("Inter Display is bundled with its licence and loaded by the one useFonts line", async () => {
  const fonts = path.join(__dirname, "..", "assets", "fonts");
  expect(fs.existsSync(path.join(fonts, "InterDisplay-ExtraBold.otf"))).toBe(true);
  expect(fs.existsSync(path.join(fonts, "InterDisplay-Bold.otf"))).toBe(true);
  expect(fs.readFileSync(path.join(fonts, "Inter-OFL-LICENSE.txt"), "utf8")).toMatch(/SIL Open Font License/);
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "app", "_layout.tsx"), "utf8");
  expect(src).toContain(`"${EFONT.display}"`);
  expect(src).toContain(`"${EFONT.number}"`);
});

test("a display word is lowercase and ends in exactly one full stop", async () => {
  expect(displayText("Pull A")).toBe("pull a.");
  expect(displayText("history.")).toBe("history.");
  expect(displayText("  Rest ")).toBe("rest.");
  expect(displayText("")).toBe("");
  await render(<DisplayWord word="History" size="xl" testID="w" />);
  expect(screen.getByText("history.")).toBeTruthy();
  expect(flat(screen.getByTestId("w")).fontFamily).toBe("InterDisplay-ExtraBold");
});

test("BigNumber shows the final value and says it to VoiceOver (no counting under Jest or Reduce Motion)", async () => {
  await render(<BigNumber value={41} label="Sessions" testID="n" />);
  expect(screen.getByText("41")).toBeTruthy();
  expect(screen.getByLabelText("Sessions: 41")).toBeTruthy();
});

test("HairlineRow is one element read as label, value, then the note", async () => {
  await render(<HairlineRow label="Bench press" value="3 × 5" right="205" sub="Held" testID="r" />);
  expect(screen.getByLabelText("Bench press, 3 × 5, 205. Held")).toBeTruthy();
});

test("StatTriplet shows three figures with captions; ScreenHead shows title, meta and the word", async () => {
  await render(<><StatTriplet items={[{ value: 12, caption: "sessions" }, { value: 4.5, caption: "hours" }, { value: "96%", caption: "adherence" }]} />
    <ScreenHead title="History" meta="41 sessions" word="history" /></>);
  expect(screen.getByLabelText("sessions: 12")).toBeTruthy();
  expect(screen.getByText("96%")).toBeTruthy();
  expect(screen.getByText("41 sessions")).toBeTruthy();
  expect(screen.getByText("history.")).toBeTruthy();
});

test("the primary button is the cream pill; the done check is green", async () => {
  await render(<><PrimaryButton title="Start" onPress={() => {}} testID="p" /><DoneCheck testID="d" label="Done" /></>);
  expect(screen.getByRole("button")).toBeTruthy();
  expect(flat(screen.getByTestId("d")).backgroundColor).toBe(E.green);
});

test("primitives are editorial by default and keep the old lit values inside LitLook (the Today page)", async () => {
  await render(<><Stat value={7} label="Editorial" testID="ed" /><LitLook><Stat value={8} label="Today" testID="lit" /></LitLook></>);
  expect(flat(screen.getByText("7")).fontFamily).toBe("InterDisplay-Bold");
  expect(flat(screen.getByText("8")).fontFamily).toBe(TYPE.numeral.fontFamily);
  expect(flat(screen.getByText("8")).fontSize).toBe(TYPE.numeral.fontSize);
  expect(C.text).toBe("#E9E6E1");   /* the legacy tokens Today reads are untouched */
});

test("buttons: editorial primary has no gradient sheen; the lit one keeps it", async () => {
  /* the lit primary lays a white sheen gradient over the pill; the editorial one is a flat cream pill */
  const sheen = () => JSON.stringify(screen.toJSON()).includes("ExpoLinearGradient");
  await render(<Button title="Go" onPress={() => {}} />);
  expect(sheen()).toBe(false);
  await screen.unmount();
  await render(<LitLook><Button title="Go lit" onPress={() => {}} /></LitLook>);
  expect(sheen()).toBe(true);
});

test("motion tokens: the editorial press and stagger", async () => {
  expect(EMOTION.press.scale).toBeLessThan(0.97);
  expect(EMOTION.stagger).toBeGreaterThan(40);
});
