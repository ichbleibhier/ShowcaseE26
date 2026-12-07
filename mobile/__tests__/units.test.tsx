/* SWITCHING UNITS ON THE PHONE (lane L6): Settings converts every load as the web does, after
   saving a backup; undo puts the old state back and keeps workouts logged since; if the
   backup cannot be saved nothing changes. The parity with the web itself is held by
   tests/specs/unitswitchparity.mjs; these check the phone's wiring. Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { switchUnits, undoUnits, usableBackup, BACKUP_FAILED } from "../src/lib/unitswitch";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kvMod = require("expo-sqlite/kv-store") as any;
const kv = kvMod.__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const CRED = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef" };
jest.setTimeout(30000);

/* the first weighted set in the log, to follow through a switch */
const firstLoad = (st: any) => {
  for (const s of st.sessions) for (const e of s.entries || []) for (const x of e.sets || []) if (parseFloat(x.weight) > 0) return { id: s.id, w: x.weight };
  return null;
};
const saved = () => JSON.parse(kv.get("e26.state")!);
let alerts: string[] = [];
beforeEach(() => {
  kv.clear(); keychain.clear(); alerts = [];
  jest.restoreAllMocks();
  /* press the confirming button (the last one) of every Alert */
  jest.spyOn(Alert, "alert").mockImplementation((t, m, b) => {
    alerts.push(String(t) + "\n" + String(m));
    const yes = (b || [])[(b || []).length - 1];
    if (yes && yes.onPress) yes.onPress();
  });
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })) as any;
});

async function openSettings(state: any, signedIn = false) {
  kv.set("e26.state", JSON.stringify(state));
  if (signedIn) { keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key); }
  else kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("open-settings"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => expect(r.getPathname()).toBe("/settings"));
  return r;
}

describe("the pure switch", () => {
  test("lb -> kg converts loads, stamps sessions, never touches its input; undo brings it back", () => {
    const before = JSON.stringify(FX);
    const r = switchUnits(FX, "kg", 1000);
    expect(JSON.stringify(FX)).toBe(before);
    expect((r.state as any).prefs.units).toBe("kg");
    expect(r.n).toBeGreaterThan(500);
    expect((r.state as any).sessions.every((s: any) => s.unit === "lb")).toBe(true);
    expect(r.backup).toMatchObject({ at: 1000, from: "lb", to: "kg" });
    expect(JSON.parse(r.backup!.body)).toEqual(FX);
    const was = undoUnits(r.state, r.backup!);
    expect(was).toEqual(FX);
    expect(switchUnits(r.state, "kg", 2000)).toEqual({ state: r.state, backup: null, n: 0 });
  });
  test("a backup lasts 30 days", () => {
    const b = { at: 0, from: "lb" as const, to: "kg" as const, body: "{}" };
    expect(usableBackup(b, 30 * 864e5)).toBe(b);
    expect(usableBackup(b, 30 * 864e5 + 1)).toBeNull();
    expect(usableBackup({ ...b, body: "" }, 1)).toBeNull();
  });
});

test("Settings: switching to kilos asks, saves a backup under the account, converts, and offers undo", async () => {
  await openSettings(FX, true);
  const lb = firstLoad(FX)!;
  await act(async () => { await fireEvent.press(screen.getByTestId("units-kg")); });
  await waitFor(() => expect(screen.getByTestId("units-msg").props.children).toBe("Converted to kilos. Undo is on this page."));
  expect(alerts[0]).toMatch(/^Convert everything to kilos\?\nEvery weight you have logged.*100 lb becomes 45\.36 kg/s);
  expect(alerts[0]).toMatch(new RegExp(FX.sessions.length + " logged sessions will be converted"));
  const st = saved();
  expect(st.prefs.units).toBe("kg");
  expect(st.sessions.find((s: any) => s.id === lb.id).unit).toBe("lb");
  expect(firstLoad(st)!.w).not.toBe(lb.w);
  const b = JSON.parse(kv.get("e26.unitBackup." + CRED.id)!);
  expect(b).toMatchObject({ from: "lb", to: "kg" });
  expect(JSON.parse(b.body).prefs.units).toBe("lb");
  expect(kv.has("e26.unitBackup")).toBe(false);
  await waitFor(() => screen.getByText("Undo the switch to kilos"));
  expect(screen.getByText("Kilograms")).toBeTruthy();
});

test("Settings: undo puts the old state back, keeps a workout logged since, and removes the backup", async () => {
  /* switched a day ago (as the switch test above does it), then a workout logged in kilos */
  const sw = switchUnits(FX, "kg", Date.now() - 864e5);
  const now: any = sw.state;
  const extra = JSON.parse(JSON.stringify(now.sessions[now.sessions.length - 1]));
  Object.assign(extra, { id: "after-switch" }); delete extra.unit;
  extra.entries[0].sets[0].weight = "100";
  kv.set("e26.unitBackup", JSON.stringify(sw.backup));
  await openSettings({ ...now, sessions: [...now.sessions, extra] });
  await waitFor(() => screen.getByText("Undo the switch to kilos"));
  await act(async () => { await fireEvent.press(screen.getByTestId("units-undo")); });
  await waitFor(() => expect(screen.getByTestId("units-msg").props.children).toBe("Back to pounds."));
  expect(alerts[alerts.length - 1]).toMatch(/^Undo the switch to kilos\?\nEverything goes back/);
  const st = saved();
  expect(st.prefs.units).toBe("lb");
  const kept = st.sessions.find((s: any) => s.id === "after-switch");
  expect(kept.unit).toBe("lb");
  expect(kept.entries[0].sets[0].weight).toBe("220.46");
  const { savedAt: _a, ...rest } = st;
  /* the fixture as it was, plus the rotation pointer AppState repairs on every state (the web's migrate) */
  expect({ ...rest, sessions: rest.sessions.filter((s: any) => s.id !== "after-switch") }).toEqual({ ...FX, pointer: 0 });
  expect(kv.has("e26.unitBackup")).toBe(false);
  await waitFor(() => expect(screen.queryByTestId("units-undo")).toBeNull());
});

test("Settings: no undo for a backup older than 30 days", async () => {
  const sw = switchUnits(FX, "kg", Date.now() - 31 * 864e5);
  kv.set("e26.unitBackup", JSON.stringify(sw.backup));
  await openSettings(sw.state);
  await waitFor(() => screen.getByText("Kilograms"));
  expect(screen.queryByTestId("units-undo")).toBeNull();
});

test("Settings: if the backup cannot be saved, nothing is switched", async () => {
  const { SQLiteStorage } = kvMod;
  const orig = SQLiteStorage.prototype.setItemAsync;
  jest.spyOn(SQLiteStorage.prototype, "setItemAsync").mockImplementation(function (this: any, k: any, v: any) {
    if (String(k).startsWith("e26.unitBackup")) return Promise.reject(new Error("disk full"));
    return orig.call(this, k, v);
  });
  await openSettings(FX);
  const before = kv.get("e26.state");
  await act(async () => { await fireEvent.press(screen.getByTestId("units-kg")); });
  await waitFor(() => expect(screen.getByTestId("units-msg").props.children).toBe(BACKUP_FAILED));
  expect(kv.get("e26.state")).toBe(before);
  expect(saved().prefs.units).toBe("lb");
  expect(screen.queryByTestId("units-undo")).toBeNull();
});

test("Settings: with nothing logged it switches straight away, without asking or a backup", async () => {
  await openSettings({ setup: { name: "Me" }, sessions: [], program: {}, prefs: { units: "lb" } });
  await act(async () => { await fireEvent.press(screen.getByTestId("units-kg")); });
  await waitFor(() => expect(screen.getByTestId("units-msg").props.children).toBe("Loads shown in kilos"));
  expect(alerts.length).toBe(0);
  expect(saved().prefs.units).toBe("kg");
  expect(kv.has("e26.unitBackup")).toBe(false);
});

test("Settings: not while a workout is in progress (its loads are kept apart from the state)", async () => {
  kv.set("e26.native.active", JSON.stringify({ id: "a1", workoutId: "pushA", date: "2026-11-18", startedAt: 1, entries: [] }));
  await openSettings(FX);
  await act(async () => { await fireEvent.press(screen.getByTestId("units-kg")); });
  await waitFor(() => expect(screen.getByTestId("units-msg").props.children).toMatch(/^Finish or discard the workout in progress first/));
  expect(alerts.length).toBe(0);
  expect(saved().prefs.units).toBe("lb");
});
