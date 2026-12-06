/* History, second part: the session detail screen and the search/workout filter, on the fixture
   state (never real data). Figures are compared with the shared engine. Not a device test. */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine, sessSets, sessVolume } from "@element26/core";
import { AppProvider, useApp } from "../src/state/AppState";
import { SessionDetail } from "../src/ui/history/SessionDetail";
import { HistoryFilter, useHistoryFilter } from "../src/ui/history/HistoryFilter";
import { filterSessions, setLines, nrm } from "../src/ui/history/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });

const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
async function mount(state: any, ui: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider>{ui}</AppProvider></SafeAreaProvider>);
}
const engineOf = (state: any) => { const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(state))); return e; };
/* Poll by hand: the app loads its state from the mock store a tick after mount. */
async function until(fn: () => void, ms = 4000) {
  const end = Date.now() + ms; let err: any;
  while (Date.now() < end) { try { fn(); return; } catch (e) { err = e; await new Promise((r) => setTimeout(r, 25)); } }
  throw err;
}
const sess = (id: string) => FX.sessions.find((s: any) => s.id === id);

test("detail: every exercise and every logged set of a session, with the engine's figures", async () => {
  const s = sess("mrr7ql34h7xv8"); // chest, graded, has a note
  await mount(FX, <SessionDetail id={s.id} />);
  await waitFor(() => screen.getByTestId("session-title"));
  expect(screen.getByTestId("session-title")).toHaveTextContent("Chest");
  s.entries.forEach((e: any, i: number) => {
    const node = screen.getByTestId(`entry-${i}`);
    expect(within(node).getByText(new RegExp(e.name.replace(/[()]/g, "\\$&")))).toBeTruthy();
    const logged = e.sets.filter((st: any) => st.reps).length;
    expect(within(node).queryAllByTestId(`entry-${i}-set`).length).toBe(logged);
  });
  const first = s.entries[0].sets[0];
  expect(within(screen.getByTestId("entry-0")).getAllByText(new RegExp(`${first.weight}×${first.reps} · RPE ${first.rpe}`))[0]).toBeTruthy();
  expect(screen.getByTestId("session-note")).toHaveTextContent(`“${s.note}”`);
  const vol = Math.round(sessVolume(s)).toLocaleString("en-US");
  expect(screen.getByLabelText(new RegExp(`^${vol} lb moved$`))).toBeTruthy();
  expect(screen.getByLabelText(`${sessSets(s)} sets`)).toBeTruthy();
});

test("detail: the grade and its breakdown, part by part, as stored on the session", async () => {
  const s = sess("mrr7ql34h7xv8");
  await mount(FX, <SessionDetail id={s.id} />);
  await waitFor(() => screen.getByTestId("session-grade"));
  expect(screen.getByTestId("session-grade")).toHaveTextContent(`${s.quality.grade} · ${Math.round(s.quality.pct * 100)}%`);
  expect(screen.getByTestId("grade-total")).toHaveTextContent(`${s.quality.total} of ${s.quality.max} points`);
  for (const x of s.quality.sections.filter((x: any) => !x.skipped)) {
    const row = screen.getByTestId(`section-${x.key}`);
    expect(within(row).getByText(x.label)).toBeTruthy();
    expect(row.props.accessibilityLabel).toContain(`${x.label}: ${x.grade}, ${x.pts} of ${x.max}`);
    x.why.forEach((w: string) => expect(within(row).getByText(w)).toBeTruthy());
  }
});

test("detail: records set that day match the engine; supersets are lettered with the legend", async () => {
  const withPR = FX.sessions.find((s: any) => s.entries.some((e: any) => e.sets.some((t: any) => t.pr)));
  const expected = engineOf(FX).sessionPRs(withPR);
  expect(expected.length).toBeGreaterThan(0);
  await mount(FX, <SessionDetail id={withPR.id} />);
  await waitFor(() => screen.getByTestId("record-0"));
  expect(screen.getAllByTestId(/^record-\d+$/).length).toBe(expected.length);
  expect(screen.getByLabelText(new RegExp(`^${expected[0].kind}, ${expected[0].name.replace(/[()]/g, "\\$&")}`))).toBeTruthy();
});

test("detail: supersets are lettered and the legend explains them", async () => {
  const sup = FX.sessions.find((s: any) => s.entries.some((e: any) => e.superset));
  await mount(FX, <SessionDetail id={sup.id} />);
  await waitFor(() => screen.getByTestId("session-title"));
  expect(screen.getAllByText(/^superset with /).length).toBeGreaterThan(0);
  expect(screen.getByText(/^Superset A/)).toBeTruthy();
});

test("detail: side pairs read one line per side; warm-ups are marked; unknown id says so", async () => {
  const paired = FX.sessions.find((s: any) => s.entries.some((e: any) => e.sets.some((t: any) => t.sides)));
  const e = paired.entries.find((e: any) => e.sets.some((t: any) => t.sides));
  const lines = setLines(e, engineOf(FX).entryWarmups(e));
  const sidesLogged = e.sets.reduce((n: number, t: any) => n + (t.sides ? Object.values(t.sides).filter((v: any) => v && v.reps).length : 0), 0);
  expect(lines.length).toBe(sidesLogged);
  expect(new Set(lines.map((l) => l.side))).toEqual(new Set(["L", "R"]));
  await mount(FX, <SessionDetail id={paired.id} />);
  await until(() => screen.getByTestId("session-title"));
  expect(screen.getAllByLabelText(/^Left, set \d/).length).toBeGreaterThan(0);
  expect(screen.getAllByLabelText(/^Right, set \d/).length).toBeGreaterThan(0);
  const warmEntry = FX.sessions.flatMap((s: any) => s.entries).find((en: any) => engineOf(FX).entryWarmups(en).some(Boolean));
  expect(setLines(warmEntry, engineOf(FX).entryWarmups(warmEntry)).some((l) => l.warmup)).toBe(true);
});

test("detail: an unknown id says so", async () => {
  await mount(FX, <SessionDetail id="nope" />);
  await until(() => screen.getByTestId("session-missing"));
});

function Harness() {
  const { state } = useApp();
  const f = useHistoryFilter(state);
  return <><HistoryFilter {...f.props} /><>{f.shown.map((s) => <Text key={s.id} testID="hrow">{s.id}</Text>)}</></>;
}
import { Text } from "react-native";

test("filter: text matches the day, the date as it reads, or an exercise; newest first; count line", async () => {
  expect(filterSessions(FX, "").map((s) => s.id)).toEqual([...FX.sessions].reverse().map((s: any) => s.id));
  const squatIds = FX.sessions.filter((s: any) => s.entries.some((e: any) => nrm(e.name).includes("squat"))).map((s: any) => s.id).reverse();
  expect(squatIds.length).toBeGreaterThan(0);
  expect(filterSessions(FX, "  SQUAT ").map((s) => s.id)).toEqual(squatIds);
  await mount(FX, <Harness />);
  await until(() => screen.getByTestId("history-count"));
  expect(screen.getByTestId("history-count")).toHaveTextContent(`${FX.sessions.length} of ${FX.sessions.length} sessions`);
  fireEvent.changeText(screen.getByTestId("history-search"), "squat");
  await until(() => expect(screen.getAllByTestId("hrow").length).toBe(squatIds.length));
  expect(screen.getByTestId("history-count")).toHaveTextContent(`${squatIds.length} of ${FX.sessions.length} sessions`);
});

test("filter: under ten sessions has no search box", async () => {
  await mount({ ...FX, sessions: FX.sessions.slice(0, 3) }, <Harness />);
  await until(() => screen.getByTestId("history-count"));
  expect(screen.queryByTestId("history-search")).toBeNull();
});

test("filter: by workout chip; no match shows the web's sentence", async () => {
  const wid = FX.sessions[0].workoutId;
  const n = FX.sessions.filter((s: any) => s.workoutId === wid).length;
  await mount(FX, <Harness />);
  await until(() => screen.getByTestId(`history-chip-${wid}`));
  fireEvent.press(screen.getByTestId(`history-chip-${wid}`));
  await until(() => expect(screen.getAllByTestId("hrow").length).toBe(n));
  fireEvent.press(screen.getByTestId("history-chip-all"));
  fireEvent.changeText(screen.getByTestId("history-search"), "zzzz");
  await until(() => expect(screen.queryAllByTestId("hrow").length).toBe(0));
  expect(screen.getByTestId("history-nomatch")).toHaveTextContent("Nothing matching “zzzz”.");
});

test("filter: no sessions draws nothing", async () => {
  await mount({ prefs: { units: "lb" }, sessions: [] }, <Harness />);
  await until(() => expect(screen.queryByTestId("history-filter")).toBeNull());
});
