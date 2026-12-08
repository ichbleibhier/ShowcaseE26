/* Lane RH: the glass heads. Each screen plays the head for its state, the word is the screen reader's label (never drawn twice),
   Reduce Motion shows the still, and the dynamic heads (grade letter, session day) pick the right file. */
import { existsSync, readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { render, screen, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";
import { SessionDetail } from "../src/ui/history/SessionDetail";
import { RecordBook } from "../src/ui/records/RecordBook";
import { GlassHead } from "../src/ui/editorial/GlassHead";
import { HEADS, finishedHead, sessionHead, type HeadKey } from "../src/ui/editorial/heads";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });
afterEach(() => jest.restoreAllMocks());
const boot = () => { kv.set("e26.state", JSON.stringify(FX)); kv.set("e26.native.meta", JSON.stringify({ localOnly: true })); };
const src = (f: string) => readFileSync(__dirname + "/../src/" + f, "utf8");

test("the map: every head names a word and its files exist; the loops are the RS assets", () => {
  const files = readFileSync(__dirname + "/../src/ui/editorial/heads.ts", "utf8").match(/hero-[a-z0-9-]+\.(mp4|webp)/g) || [];
  expect(files.length).toBeGreaterThanOrEqual(2 * Object.keys(HEADS).length);
  files.forEach((f) => expect(existsSync(__dirname + "/../assets/hero/" + f)).toBe(true));
  expect(HEADS.body.word).toBe("body."); expect(HEADS.research.word).toBe("re / search.");
  expect(HEADS.paper.h).toBe(300); expect(HEADS.workout.word).toBe("");
});

test("Finished picks the head by the grade letter; the plus or minus is not baked", () => {
  expect(["A+", "A", "A−", "B+", "B", "B−", "C", "D", "F"].map(finishedHead)).toEqual(
    ["finished-a", "finished-a", "finished-a", "finished-b", "finished-b", "finished-b", "finished-c", "finished-d", "finished-f"]);
  expect(finishedHead(null)).toBeNull(); expect(finishedHead("E")).toBeNull();
});

test("Session picks the head by the day (GLASS_DAY); any other day has none", () => {
  expect(sessionHead("pushA")).toBe("session-push-a"); expect(sessionHead("legsB")).toBe("session-legs-b");
  expect(sessionHead("pullB")).toBe("session-pull-b"); expect(sessionHead("custom1")).toBeNull(); expect(sessionHead(undefined)).toBeNull();
  (["push-a", "push-b", "pull-a", "pull-b", "legs-a", "legs-b"] as const).forEach((d) => expect(HEADS[`session-${d}` as HeadKey].word).toBe(d.replace("-", " ") + "."));
});

test("GlassHead: the label is the baked word, the art is hidden from VoiceOver, the still is there, the loop plays", async () => {
  await render(<GlassHead head="body" />);
  const h = screen.getByLabelText("body");
  expect(screen.getByTestId("glass-head-still", { hidden: true }).parent!.props.accessibilityElementsHidden).toBe(true);
  expect(h.props.accessibilityRole).toBe("header");
  expect(screen.getByTestId("glass-head-still", { hidden: true })).toBeTruthy();
  expect(screen.getByTestId("hero-video", { hidden: true })).toBeTruthy();
  for (const [k, l] of [["research", "research"], ["settings", "settings"], ["welcome26", "26"], ["historyEmpty", "day one"]] as const) {
    await screen.unmount(); await render(<GlassHead head={k} />); expect(screen.getByLabelText(l)).toBeTruthy();
  }
});

test("Reduce Motion: the still only, no video", async () => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
  await render(<GlassHead head="records" />);
  await waitFor(() => expect(screen.queryByTestId("hero-video", { hidden: true })).toBeNull());
  expect(screen.getByTestId("glass-head-still", { hidden: true })).toBeTruthy();
});

test("a live word kept for tests is drawn invisible (no doubled word)", async () => {
  const { Text } = require("react-native");
  await render(<GlassHead head="finished-a" label="Workout graded A, 80 of 90"><Text testID="grade">A</Text></GlassHead>);
  expect(screen.getByLabelText("Workout graded A, 80 of 90")).toBeTruthy();
  const flat = JSON.stringify(screen.getByTestId("grade").parent!.props.style);
  expect(flat).toContain('"opacity":0');
});

test("Body: the head is in, with the word as its label, and no second live 'body.' display word", async () => {
  boot();
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => new Date("2026-11-17T12:00:00").getTime()} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("body-verdict"));
  expect(screen.getByTestId("body-head")).toBeTruthy();
  expect(screen.getByLabelText("Body")).toBeTruthy();
  expect(screen.queryByText("body.")).toBeNull();
});

test("Records: the amber star head, labelled Records, with no live 'records.' word", async () => {
  boot();
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><RecordBook /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("records-head"));
  expect(screen.getByLabelText("Records")).toBeTruthy();
  expect(screen.queryByText("records.")).toBeNull();
});

test("Session detail: a day with art plays its head; the live title is kept but hidden; no second 'push a.'", async () => {
  boot();
  const s = FX.sessions.find((x: any) => x.quality && sessionHead(x.workoutId));
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><SessionDetail id={s.id} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("session-head"));
  const word = HEADS[sessionHead(s.workoutId)!].word.replace(".", "");
  expect(screen.getByTestId("session-head").props.accessibilityLabel.toLowerCase()).toBe(word);
  expect(screen.getByTestId("session-title")).toBeTruthy();
  expect(screen.queryByText(word + ".")).toBeNull();
});

test("the screens wire their heads (source): workout, finished, cycle review, history empty, research, paper, settings, welcome, onboarding", () => {
  expect(src("app/workout.tsx")).toMatch(/GlassArt head="workout"/);
  expect(src("app/finished.tsx")).toMatch(/finishedHead\(q\.grade\)/);
  expect(src("app/cycle-review.tsx")).toMatch(/GlassHead head="cycle"/);
  expect(src("app/(tabs)/history.tsx")).toMatch(/GlassHead head="historyEmpty"/);
  expect(src("ui/research/ResearchScreen.tsx")).toMatch(/GlassHead head="research"/);
  expect(src("ui/research/ResearchScreen.tsx")).toMatch(/GlassHead head="paper"/);
  expect(src("app/settings.tsx")).toMatch(/GlassHead head="settings"/);
  expect(src("app/welcome.tsx")).toMatch(/GlassHead head="welcome"/);
  expect(src("ui/onboarding/Onboarding.tsx")).toMatch(/GlassHead head="welcome26"/);
});
