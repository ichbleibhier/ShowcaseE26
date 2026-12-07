/* SETTINGS, THE REST OF IT (lane H): the web's training preferences, rest timer, haptics, gyms and
   equipment on the phone. The pure functions write the fields the web writes; the screens apply
   them through AppState.replaceState. Words go through the same copy rules as every screen.
   Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import * as PT from "../src/ui/settings/prefs";
const P: any = PT;

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint } = new Function(src + "; return { lint };")();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
const saved = () => JSON.parse(kv.get("e26.state")!);

describe("the pure edits", () => {
  const base: any = { prefs: { units: "lb" }, sessions: [{ id: "s1", gymId: "g1", gymName: "Old" }], gyms: [{ id: "g1", name: "Old", n: 1 }] };
  test("defaults are the web's", () => {
    const p = P.prefsOf({});
    expect(p).toMatchObject({ progression: "auto", warmups: "auto", deloads: "auto", rpe: true, restClock: "down", restAlert: "off", dayOrder: "fixed", barMode: "total", volClimb: "peak", researchPicks: true, overloadTips: true, haptics: "on" });
    expect(P.askWhyOn({})).toBe(true);
    expect(P.goalOf({})).toBe("muscle");
  });
  test("never touches its input", () => {
    const before = JSON.stringify(base);
    P.setPref(base, "rpe", false); P.renameGym(base, "g1", "New"); P.addGym(base, "A", "x", 1); P.toggleHome(base, "g1");
    expect(JSON.stringify(base)).toBe(before);
  });
  test("goal, ask why, day order", () => {
    expect((P.setGoal(base, "strength", 5) as any).setup).toMatchObject({ goal: "strength", name: "Me", level: "intermediate", gear: "full" });
    expect((P.setAskWhy(base, false) as any).askWhy).toBe(false);
    const withDay: any = { ...base, override: "pushA" };
    expect((P.setDayOrder(withDay, "fixed") as any).override).toBeNull();
    expect((P.setDayOrder(withDay, "any") as any).override).toBe("pushA");
  });
  test("rest steps by 15 from 150 and stays within 15 to 600", () => {
    expect((P.stepRest(base, 15) as any).prefs.restDefault).toBe(165);
    let s: any = { prefs: { restDefault: 20 } };
    expect(P.stepRest(s, -15).prefs.restDefault).toBe(15);
    s = { prefs: { restDefault: 600 } };
    expect(P.stepRest(s, 15).prefs.restDefault).toBe(600);
    expect(P.clockWords(150)).toBe("2:30");
  });
  test("gyms: add takes the bar as set, rename reaches sessions, forget keeps them, home toggles", () => {
    let s: any = P.setUsualNum({ prefs: { units: "lb" }, sessions: [] } as any, "barWeight", "45");
    s = P.addGym(s, "  Hotel  ", "h1", 9);
    expect(s.gyms[0]).toMatchObject({ id: "h1", name: "Hotel", spots: [], bar: 45, smith: null, n: 0 });
    expect(P.addGym({} as any, "", "z", 1) as any).toMatchObject({ gyms: [{ name: "My gym" }] });
    const r: any = P.renameGym(base, "g1", "New");
    expect(r.gyms[0].name).toBe("New"); expect(r.sessions[0].gymName).toBe("New");
    expect(P.renameGym(base, "g1", "  ")).toBe(base);
    const f: any = P.forgetGym(base, "g1");
    expect(f.gyms).toEqual([]); expect(f.sessions[0].gymId).toBe("g1");
    expect((P.toggleHome(base, "g1") as any).homeGym).toBe("g1");
    expect((P.toggleHome({ ...base, homeGym: "g1" }, "g1") as any).homeGym).toBeNull();
  });
  test("a gym's first plate tap starts from what is shown, then it is its own", () => {
    const s: any = { prefs: { units: "lb", plates: [45, 25, 10, 5, 2.5] }, gyms: [{ id: "g", name: "G" }] };
    const a: any = P.toggleGymPlate(s, "g", 25);
    expect(a.gyms[0].plates).toEqual([45, 10, 5, 2.5]);
    expect(s.prefs.plates).toEqual([45, 25, 10, 5, 2.5]);
    expect(P.toggleGymPlate(a, "g", 1.25).gyms[0].plates).toEqual([45, 10, 5, 2.5, 1.25]);
  });
  test("a typed gym figure: capped, two decimals, blank or zero clears; clear kit empties it", () => {
    const s: any = { gyms: [{ id: "g", name: "G", plates: [5], bar: 20 }] };
    expect(P.setGymNum(s, "g", "dbMax", "500").gyms[0].dbMax).toBe(400);
    expect(P.setGymNum(s, "g", "smith", "12,345").gyms[0].smith).toBe(12.35);
    expect(P.setGymNum(s, "g", "bar", "").gyms[0].bar).toBeUndefined();
    expect(P.setGymNum(s, "g", "bar", "0").gyms[0].bar).toBeUndefined();
    expect(P.gymHasOwnKit(s.gyms[0])).toBe(true);
    const c: any = P.clearGymKit(s, "g");
    expect(P.gymHasOwnKit(c.gyms[0])).toBe(false);
    expect(c.gyms[0].name).toBe("G");
  });
  test("the usual plates: an empty list is null, as the web writes it", () => {
    let s: any = { prefs: { plates: [5] } };
    s = P.toggleUsualPlate(s, 5);
    expect(s.prefs.plates).toBeNull();
    expect(P.toggleUsualPlate(s, 10).prefs.plates).toEqual([10]);
  });
  test("a gym row says what the web says", () => {
    const g: any = { id: "g", name: "G", n: 2, bar: 45, dbStep: 5, plates: [5, 10] };
    expect(P.gymBits({ homeGym: "g" } as any, g, (n: number) => n + " lb")).toEqual(["home gym", "2 sessions", "bar 45 lb", "db 5 lb steps", "2 plate sizes"]);
  });
});

async function openSettings(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("open-settings"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => expect(r.getPathname()).toBe("/settings"));
  return r;
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const opened = async (page: string) => { await press("open-" + page); await waitFor(() => screen.getByTestId("page-" + page)); };

beforeEach(() => { kv.clear(); keychain.clear(); jest.restoreAllMocks(); });

describe("the screens", () => {
  test("Settings keeps its sections and lists the five pages", async () => {
    await openSettings(FX);
    ["Account", "Sync", "Training", "More settings"].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    ["training", "rest", "gyms", "licence", "help"].forEach((k) => expect(screen.getByTestId("open-" + k)).toBeTruthy());
    expect(screen.getByTestId("units-line")).toBeTruthy();
    expect(screen.getByText("Leave")).toBeTruthy();
  });
  test("training: a switch and a choice write the web's fields", async () => {
    await openSettings(FX);
    await opened("training");
    await press("prog-ask");
    await waitFor(() => expect(saved().prefs.progression).toBe("ask"));
    await act(async () => { await fireEvent(screen.getByTestId("rpe"), "valueChange", false); });
    await waitFor(() => expect(saved().prefs.rpe).toBe(false));
    await act(async () => { await fireEvent(screen.getByTestId("askwhy"), "valueChange", false); });
    await waitFor(() => expect(saved().askWhy).toBe(false));
    await press("goal-strength");
    await waitFor(() => expect(saved().setup.goal).toBe("strength"));
    expect(saved().sessions.length).toBe(FX.sessions.length);
  });
  test("rest timer: step, automatic, alert, clock and buzz", async () => {
    await openSettings({ ...FX, prefs: { ...FX.prefs, restDefault: null } });
    await opened("rest");
    await press("rest-plus");
    await waitFor(() => expect(saved().prefs.restDefault).toBe(165));
    await press("rest-minus"); await press("rest-minus");
    await waitFor(() => expect(saved().prefs.restDefault).toBe(135));
    await press("rest-auto");
    await waitFor(() => expect(saved().prefs.restDefault).toBeNull());
    await press("alert-notify");
    await waitFor(() => expect(saved().prefs.restAlert).toBe("notify"));
    await press("clock-up");
    await waitFor(() => expect(saved().prefs.restClock).toBe("up"));
    await act(async () => { await fireEvent(screen.getByTestId("haptics"), "valueChange", false); });
    await waitFor(() => expect(saved().prefs.haptics).toBe("off"));
  });
  test("gyms: add by name, home, rename, kit, forget", async () => {
    jest.spyOn(Alert, "alert").mockImplementation((_t, _m, b) => { const y = (b || [])[(b || []).length - 1]; y && y.onPress && y.onPress(); });
    await openSettings({ ...FX, gyms: [], homeGym: undefined });
    await opened("gyms");
    await act(async () => { await fireEvent.changeText(screen.getByTestId("gym-add-input"), "Garage"); });
    await press("gym-add");
    await waitFor(() => expect(saved().gyms.length).toBe(1));
    const id = saved().gyms[0].id;
    expect(saved().gyms[0]).toMatchObject({ name: "Garage", spots: [] });
    await press("gym-home-" + id);
    await waitFor(() => expect(saved().homeGym).toBe(id));
    await press("gym-ren-" + id);
    await act(async () => { await fireEvent.changeText(screen.getByTestId("gym-rename-input"), "Basement"); });
    await press("gym-rename-save");
    await waitFor(() => expect(saved().gyms[0].name).toBe("Basement"));
    await press("gym-plate-25");
    await waitFor(() => expect(Array.isArray(saved().gyms[0].plates)).toBe(true));
    await press("gym-dbStep-5");
    await waitFor(() => expect(saved().gyms[0].dbStep).toBe(5));
    await press("gym-kit-clear");
    await waitFor(() => expect(saved().gyms[0].dbStep).toBeUndefined());
    await press("gym-del-" + id);
    await waitFor(() => expect(saved().gyms.length).toBe(0));
  });
  test("licence carries the MIT notice; help names the support route", async () => {
    await openSettings(FX);
    await opened("licence");
    await press("mit-toggle");
    expect(JSON.stringify(screen.toJSON())).toContain("Copyright (c) 2026 Melih Colpan");
    await press("page-back");
    await opened("help");
    expect(JSON.stringify(screen.toJSON())).toContain("Never your workouts.");
  });
  test("every page reads as plain copy", async () => {
    await openSettings({ ...FX, gyms: [{ id: "g", name: "Home", n: 3, plates: [45, 10] }], homeGym: "g" });
    const text = () => { const o: string[] = []; const w = (n: any) => { if (n == null) return; if (typeof n === "string") { o.push(n); return; } if (Array.isArray(n)) { n.forEach(w); return; } const p = n.props || {}; ["accessibilityLabel", "accessibilityHint"].forEach((k) => typeof p[k] === "string" && o.push(p[k])); w(n.children); }; w(screen.toJSON()); return o.join("\n"); };
    for (const k of ["training", "rest", "gyms", "licence", "help"]) {
      await opened(k);
      if (k === "licence") await press("mit-toggle");
      const t = text();
      const found = lint(t.replace(/Copyright[\s\S]*SOFTWARE\./, "")).map((f: any) => f.rule + ": " + f.match);
      expect({ page: k, found }).toEqual({ page: k, found: [] });
      await press("page-back");
    }
  });
});
