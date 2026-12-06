/* Body tab (lane E), on the fixture state (never real data). Every figure is compared with the
   shared engine. Not a device test. */
import { readFileSync } from "fs";
import { Text } from "react-native";
import { render, screen, waitFor, within, act } from "@testing-library/react-native";
import { fireEvent } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine } from "@element26/core";
import { AppProvider, useApp } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";
import { buildBody, saveWeighIn, deleteWeighIn, measPair, bodyTrend, plain } from "../src/ui/body/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-11-17T12:00:00").getTime();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { await new Promise((r) => setTimeout(r, 150)); kv.clear(); await new Promise((r) => setTimeout(r, 100)); });

const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
function Probe() { const { state } = useApp(); return <Text testID="probe">{JSON.stringify((state as any).bodyLog || {})}</Text>; }
async function mount(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => NOW} /><Probe /></AppProvider></SafeAreaProvider>);
}
const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 40)); });
const engine = () => { const e: any = createEngine({}, { nowMs: () => NOW } as any); e.setClock(() => NOW); e.setState(JSON.parse(JSON.stringify(FX))); return e; };
const words = () => { const out: string[] = []; const walk = (n: any) => { if (n == null) return; if (typeof n === "string") { out.push(n); return; } if (Array.isArray(n)) { n.forEach(walk); return; }
  const p = n.props || {}; ["accessibilityLabel", "accessibilityHint"].forEach((k) => typeof p[k] === "string" && out.push(p[k])); walk(n.children); }; walk(screen.toJSON()); return out.join("\n"); };

test("verdict, tiles and things to know are the engine's", async () => {
  await mount(FX);
  const e = engine(), A = e.computeBodyAnalysisAt(NOW), st = e.bodyStatusNow(A);
  await waitFor(() => screen.getByTestId("body-verdict"));
  expect(screen.getByTestId("body-verdict").props.accessibilityLabel).toContain(st.title);
  expect(screen.getByTestId("body-verdict").props.accessibilityLabel).toContain(plain(st.line));
  e.bodyTiles(A).forEach((x: any) => expect(screen.getByTestId(`tile-${x.key}`).props.accessibilityLabel).toBe(`${x.label}, ${plain(x.val)}`));
  e.bodyKnowRows(e.bodyFactRows(A), "").forEach((r: any) => expect(screen.getByTestId(`fact-${r.section}`).props.accessibilityLabel).toBe(`${r.label}, ${plain(r.value)}`));
  e.bodyRecoveryTiles(A).forEach((x: any) => expect(screen.getByTestId(`rec-${x.key}`)).toBeTruthy());
});

test("all seven facts sit behind See all details", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("body-all-facts"));
  expect(screen.queryByTestId("body-facts")).toBeNull();
  await fireEvent.press(screen.getByTestId("body-all-facts"));
  await waitFor(() => screen.getByTestId("body-facts"));
  expect(within(screen.getByTestId("body-facts")).getAllByTestId(/^fact-/).length).toBe(7);
});

test("muscle list against the landmarks, and a muscle's detail sheet", async () => {
  await mount(FX);
  const A = engine().computeBodyAnalysisAt(NOW);
  await waitFor(() => screen.getByTestId("muscle-chest"));
  const L = A.lm.chest;
  expect(screen.getByTestId("muscle-chest").props.accessibilityLabel).toContain(`range ${L.mev} to ${L.mrv}`);
  expect(screen.getAllByTestId(/^muscle-[a-z_]+$/).length).toBe(8);
  await fireEvent.press(screen.getByTestId("muscles-more"));
  await waitFor(() => expect(screen.getAllByTestId(/^muscle-[a-z_]+$/).length).toBe(Object.keys(A.lm).length));
  await fireEvent.press(screen.getByTestId("muscle-chest"));
  const sheet = await screen.findByTestId("muscle-sheet");
  expect(within(sheet).getByText(`MEV ${L.mev}, MAV ${L.mav}, MRV ${L.mrv}`)).toBeTruthy();
  expect(within(sheet).getByText(`${A.fat.chest}%`)).toBeTruthy();
  await fireEvent.press(within(sheet).getByTestId("muscle-done"));
  await waitFor(() => expect(screen.queryByTestId("muscle-sheet")).toBeNull());
});

test("weigh-in: log one, it goes into bodyLog as the web writes it; delete takes it away", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("weigh-hero"));
  expect(screen.getByTestId("weigh-hero").props.accessibilityLabel).toContain("139.8 lb");
  await fireEvent.press(screen.getByTestId("weigh-add"));
  await screen.findByTestId("weigh-sheet");
  await fireEvent.changeText(screen.getByTestId("weigh-w"), "140,4");
  await fireEvent.changeText(screen.getByTestId("weigh-t"), "07:30");
  await fireEvent.press(screen.getByTestId("weigh-tape-toggle"));
  await fireEvent.changeText(await screen.findByTestId("weigh-waist"), "31");
  await fireEvent.press(screen.getByTestId("weigh-save"));
  const saved = () => JSON.parse(kv.get("e26.state")!).bodyLog;
  await waitFor(() => expect(saved()["2026-11-17"]).toEqual({ w: 140.4, waist: 31, t: "07:30" }));
  expect(saved()["2026-10-17"]).toEqual({ w: 139.8, t: "23:47" });
  await waitFor(() => expect(screen.queryByTestId("weigh-sheet")).toBeNull());
  await fireEvent.press(await screen.findByTestId("entry-2026-11-17"));
  await fireEvent.press(await screen.findByTestId("weigh-delete"));
  await fireEvent.press(await screen.findByTestId("weigh-delete-yes"));
  await waitFor(() => expect(saved()["2026-11-17"]).toBeUndefined());
  expect(Object.keys(saved()).length).toBe(4);
});

test("empty state when there are no sessions", async () => {
  await mount({ ...FX, sessions: [], bodyLog: {} });
  await waitFor(() => screen.getByTestId("body-empty"));
  expect(screen.getByText("Nothing to show yet")).toBeTruthy();
  expect(screen.getByText("Start your first workout")).toBeTruthy();
  expect(screen.queryByTestId("body-verdict")).toBeNull();
});

test("model: weigh-in record, pairs and trend", () => {
  const r = saveWeighIn(FX, "2026-11-18", { w: "", t: "08:00", tape: { arm_l: "13", arm_r: "12" } });
  expect((r.state as any).bodyLog["2026-11-18"]).toEqual({ arm_l: 13, arm_r: 12 });
  expect(r.saved).toBe("tape");
  expect(saveWeighIn(r.state, "2026-11-18", { w: "", t: "", tape: {} }).saved).toBe("none");
  expect((deleteWeighIn(r.state, "2026-11-18") as any).bodyLog["2026-11-18"]).toBeUndefined();
  expect((FX.bodyLog as any)["2026-11-18"]).toBeUndefined();
  const list = [{ d: "2026-11-18", arm_l: 13, arm_r: 12 }];
  expect(measPair("arm", list)!.wide).toBe(true);
  const b = buildBody(FX, NOW)!;
  const tr = bodyTrend(b.list, "w", NOW)!;
  expect(tr.delta).toBe(1.8);
  expect(tr.points).toEqual([138, 137.6, 139.6, 139.8]);
});

test("the words pass the copy rules (no em dashes)", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("body-verdict"));
  await fireEvent.press(screen.getByTestId("body-all-facts"));
  await fireEvent.press(screen.getByTestId("body-why"));
  await waitFor(() => screen.getByTestId("body-why-text"));
  expect(words()).not.toMatch(/—|–/);
});

test("an open niggle is listed with where, how bad and how long; a settled one is only counted", async () => {
  const open = { id: "n1", ex: "Barbell Bench Press", exKey: "barbell bench press", where: "shoulder", level: "sore", note: "on the way down", at: NOW - 864e5, date: "2026-11-16", first: "2026-11-14", times: 2 };
  await mount({ ...FX, hurts: [...FX.hurts, open] });
  await waitFor(() => screen.getByTestId("niggle-n1"));
  const label = screen.getByTestId("niggle-n1").props.accessibilityLabel;
  expect(label).toContain("Shoulder");
  expect(label).toContain("held me back");
  expect(label).toContain("for 3 days");
  expect(label).toContain("said 2 times");
});

test("the Body words pass the web's copy rules", async () => {
  const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
  const { lint, around } = new Function(src + "; return { lint, around };")();
  await mount(FX);
  await waitFor(() => screen.getByTestId("body-verdict"));
  await fireEvent.press(screen.getByTestId("body-all-facts"));
  await fireEvent.press(screen.getByTestId("body-why"));
  await fireEvent.press(screen.getByTestId("muscles-more"));
  const t = words();
  expect(t.length).toBeGreaterThan(500);
  const found = lint(t).map((f: any) => `[${f.rule}] ${around(t, f.at, 40)}`);
  expect(found).toEqual([]);
});
