/* RAMP-BACK, THE PHONE'S TWO SMALL SURFACES (lane H): the Settings switch for returnFromBreak
   (index.html rmpSettingsHTML: on unless exactly false, same words) and the "Ramp-Back" chip on a
   logged session that carries session.rampBack (rmpBadgeHTML). Each has a control that runs the same
   screen with the one cause removed, so a switch stuck on or a chip always drawn cannot pass both. */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { TrainingPrefs } from "../src/ui/settings/TrainingPrefs";
import { SessionDetail } from "../src/ui/history/SessionDetail";
import * as PT from "../src/ui/settings/prefs";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });
const saved = () => JSON.parse(kv.get("e26.state")!);
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
async function mount(state: any, ui: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider>{ui}</AppProvider></SafeAreaProvider>);
}
const openTraining = async (state: any) => { await mount(state, <TrainingPrefs />); await waitFor(() => screen.getByTestId("rampback")); };
const withPref = (v: any) => { const s = JSON.parse(JSON.stringify(FX)); s.prefs = Object.assign({}, s.prefs); delete s.prefs.returnFromBreak; if (v !== undefined) s.prefs.returnFromBreak = v; return s; };

describe("the settings switch", () => {
  test("absent reads as on, and only an explicit false reads as off", () => {
    expect(PT.prefsOf({} as any).returnFromBreak).not.toBe(false);
    expect(PT.prefsOf({ prefs: { returnFromBreak: false } } as any).returnFromBreak).toBe(false);
  });
  test("it shows on when the key is absent, with the web's words, and turning it off writes false", async () => {
    await openTraining(withPref(undefined));
    const sw = screen.getByTestId("rampback");
    expect(sw.props.value).toBe(true);
    expect(sw.props.accessibilityLabel).toBe("Return-from-break suggestions");
    expect(sw.props.accessibilityHint).toMatch(/Off, it stays quiet after a break and you set your own loads; a ramp already running is left alone\.$/);
    expect(sw.props.accessibilityHint).not.toMatch(/deload|\u2014/i);
    fireEvent(sw, "valueChange", false);
    await waitFor(() => expect(saved().prefs.returnFromBreak).toBe(false));
    expect(saved().sessions.length).toBe(FX.sessions.length);
  });
  test("control: a state with it already off shows the switch off, and turning it on writes true", async () => {
    await openTraining(withPref(false));
    const sw = screen.getByTestId("rampback");
    expect(sw.props.value).toBe(false);
    fireEvent(sw, "valueChange", true);
    await waitFor(() => expect(saved().prefs.returnFromBreak).toBe(true));
  });
});

describe("the History badge", () => {
  async function show(state: any, id: string) { await mount(state, <SessionDetail id={id} />); await waitFor(() => screen.getByTestId("session-title")); }
  const withStamp = (on: boolean) => {
    const s = JSON.parse(JSON.stringify(FX));
    const x = s.sessions.find((q: any) => q.id === "mrr7ql34h7xv8");
    delete x.rampBack;
    if (on) x.rampBack = { tier: 2, week: 1 };
    return s;
  };
  test("a session stamped rampBack shows the Ramp-Back chip", async () => {
    await show(withStamp(true), "mrr7ql34h7xv8");
    expect(screen.getByTestId("session-rampback")).toBeTruthy();
    expect(screen.getByText("Ramp-Back")).toBeTruthy();
  });
  test("control: the same session without the stamp draws no chip", async () => {
    await show(withStamp(false), "mrr7ql34h7xv8");
    expect(screen.queryByTestId("session-rampback")).toBeNull();
    expect(screen.queryByText("Ramp-Back")).toBeNull();
  });
});
