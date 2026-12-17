/* THE APP, END TO END UNDER JEST: the real routes, state, storage and sync code, with the
   network and the native modules stubbed (jest.setup.js). This proves the logic and the
   screens' wiring. It is not a device test: nothing here ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { dayName, repairPointer, todaysWorkoutId } from "@element26/core";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const CRED = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef" };

jest.setTimeout(20000);
let calls: { url: string; init: any }[] = [];
let remote: { savedAt: number; data: any } = { savedAt: 0, data: null };
beforeEach(() => {
  kv.clear(); keychain.clear(); calls = []; remote = { savedAt: 0, data: null };
  global.fetch = jest.fn(async (url: any, init: any = {}) => {
    calls.push({ url: String(url), init });
    const ok = (j: any) => ({ ok: true, status: 200, json: async () => j });
    const auth = init.headers && init.headers.Authorization;
    const good = auth === `Bearer ${CRED.id}.${CRED.key}`;
    if (url.endsWith("/session")) { const b = JSON.parse(init.body); return b.id === CRED.id && b.key === CRED.key ? ok({ ok: true, name: "Sam" }) : { ok: false, status: 401, json: async () => ({}) }; }
    if (!good) return { ok: false, status: 401, json: async () => ({ error: "unauthorized" }) };
    if (url.endsWith("/data") && !init.method) return ok(remote);
    if (url.endsWith("/data") && init.method === "PUT") { remote = JSON.parse(init.body); return ok({ ok: true }); }
    if (url.endsWith("/account") && init.method === "DELETE") { remote = { savedAt: 0, data: null }; return ok({ ok: true, shares: 0 }); }
    return { ok: false, status: 404, json: async () => ({}) };
  }) as any;
});
const expectedToday = () => { const s = JSON.parse(JSON.stringify(FX)); repairPointer(s); return dayName(s, todaysWorkoutId(s)!); };

test("first run offers sign-in; an existing account's plan and history come down", async () => {
  remote = { savedAt: 99, data: noRamp(FX) };
  await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("go-signin"));
  await fireEvent.press(screen.getByTestId("go-signin"));
  await waitFor(() => screen.getByTestId("in-id"));
  await fireEvent.changeText(screen.getByTestId("in-id"), " e26-ab2c-xy9z ");
  await fireEvent.changeText(screen.getByTestId("in-key"), CRED.key.toUpperCase());
  await act(async () => { await fireEvent.press(screen.getByTestId("do-signin")); });
  await waitFor(() => expect(screen.getByTestId("today-day")).toHaveTextContent(expectedToday()));
  expect(keychain.get("e26.account.key")).toBe(CRED.key);
  expect(kv.get("e26.state")).toContain(FX.sessions[0].id);
  // the key is in the keychain and nowhere in the training store
  expect([...kv.values()].join("")).not.toContain(CRED.key);
  // the app never claims to be the website: no request carries an Origin
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.every((c) => !("Origin" in (c.init.headers || {})))).toBe(true);
});

test("a wrong key is refused with the Worker's answer, and nothing is stored", async () => {
  await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("go-signin"));
  await fireEvent.press(screen.getByTestId("go-signin"));
  await waitFor(() => screen.getByTestId("in-id"));
  await fireEvent.changeText(screen.getByTestId("in-id"), CRED.id);
  await fireEvent.changeText(screen.getByTestId("in-key"), "f".repeat(32));
  await act(async () => { await fireEvent.press(screen.getByTestId("do-signin")); });
  await waitFor(() => screen.getByText("That ID and key do not match an account."));
  expect(keychain.size).toBe(0);
});

test("log a workout offline on the phone: it is saved at once, shows in History, and syncs when back online", async () => {
  kv.set("e26.state", JSON.stringify(noRamp(FX)));
  keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key);
  remote = { savedAt: 1, data: noRamp(FX) };
  const NetInfo = require("@react-native-community/netinfo");
  NetInfo.__set({ isConnected: false });
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  await fireEvent.changeText(screen.getByTestId("w-0-0"), "102,5");
  await fireEvent.changeText(screen.getByTestId("r-0-0"), "10");
  await fireEvent.changeText(screen.getByTestId("p-0-0"), "8");
  await fireEvent.press(screen.getByTestId("d-0-0"));
  // saved to the phone after every change, before finishing
  await waitFor(() => expect(JSON.parse(kv.get("e26.native.active")!).entries[0].sets[0]).toMatchObject({ weight: "102.5", reps: "10", rpe: "8", done: true }));
  await act(async () => { await fireEvent.press(screen.getByTestId("finish")); });
  await waitFor(() => expect(kv.get("e26.native.active")).toBeUndefined());
  const saved = JSON.parse(kv.get("e26.state")!);
  expect(saved.sessions.length).toBe(FX.sessions.length + 1);
  const mine = saved.sessions.at(-1);
  expect(mine).toMatchObject({ by: "native", unit: "lb" });
  expect(mine.entries[0].sets[0]).toMatchObject({ weight: "102.5", reps: "10", rpe: "8", done: true });
  expect(kv.get("e26.native.active")).toBeUndefined();
  // nothing went out while offline
  expect(calls.filter((c) => c.init.method === "PUT").length).toBe(0);
  // back online: the queue sends it
  await act(async () => { NetInfo.__set({ isConnected: true }); });
  await waitFor(() => expect(calls.some((c) => c.init.method === "PUT")).toBe(true), { timeout: 4000 });
  expect(remote.data.sessions.some((s: any) => s.id === mine.id)).toBe(true);
});

test("delete account: DELETE goes to the Worker with the credential, this phone is wiped, and the app is back at the start", async () => {
  kv.set("e26.state", JSON.stringify(noRamp(FX)));
  keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key);
  remote = { savedAt: 1, data: noRamp(FX) };
  const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
    const b = (buttons || []).find((x) => x.style === "destructive"); b && b.onPress && b.onPress();
  });
  await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => screen.getByTestId("delete-account"));
  // D-020: Settings wears the live glass (the rounded box), not the old clip
  expect(screen.getByTestId("glass-settings").props.accessibilityLabel).toBe("settings");
  expect(screen.queryByTestId("hero-video")).toBeNull();
  await act(async () => { await fireEvent.press(screen.getByTestId("delete-account")); });
  await waitFor(() => expect(calls.some((c) => c.url.endsWith("/account") && c.init.method === "DELETE")).toBe(true));
  await waitFor(() => screen.getByTestId("go-signin"));
  expect(keychain.size).toBe(0);
  expect(kv.get("e26.state")).toBeUndefined();
  alert.mockRestore();
});

test("the workout cards carry the web's advice: the Beat line, a warm-up to tick off, a PR badge and the rest window", async () => {
  kv.set("e26.state", JSON.stringify(noRamp(FX)));
  keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key);
  remote = { savedAt: 1, data: noRamp(FX) };
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  // the hero is the session's clock under the live ring, as on the web
  expect(screen.getByTestId("glass-figure-workout")).toHaveTextContent(/^0:0\d$/);
  expect(screen.getByTestId("glass-workout").props.accessibilityLabel).toMatch(/^0:0\d elapsed, since /);
  expect(screen.getByTestId("hero-top-right")).toHaveTextContent("0 sets done");
  // the Beat line, in the web's words, with no markup showing
  const tips = screen.getAllByTestId("tip");
  /* gym mode (decision 20): one lift in focus, so one Beat line; the other lifts' lines show when each is brought into focus */
  expect(tips.length).toBe(1);
  for (const i of [1, 2, 3]) { await act(async () => { await fireEvent.press(screen.getByTestId(`lift-${i}`)); }); expect(screen.getAllByTestId("tip").length).toBe(1); }
  await act(async () => { await fireEvent.press(screen.getByTestId("lift-0")); });
  expect(tips[0]).toHaveTextContent(/Last time's best was .+ × \d+/);
  expect(tips[0]).not.toHaveTextContent(/[<>]|&[a-z]+;/);
  // the opener's warm-up ramp; a ticked rung stops being a button
  expect(screen.getAllByTestId("warm").length).toBeGreaterThan(0);
  const rungs = screen.getAllByTestId(/^warm-0-\d+$/).length;
  expect(rungs).toBeGreaterThan(1);
  await act(async () => { await fireEvent.press(screen.getByTestId("warm-0-0")); });
  await waitFor(() => expect(screen.getAllByTestId(/^warm-0-\d+$/).length).toBe(rungs - 1));
  // no rest bar before anything is ticked
  expect(screen.queryByTestId("rest")).toBeNull();
  // a heavier set than ever: WEIGHT PR on the row, and the rest clock starts
  await fireEvent.changeText(screen.getByTestId("w-0-0"), "400");
  await fireEvent.changeText(screen.getByTestId("r-0-0"), "5");
  await act(async () => { await fireEvent.press(screen.getByTestId("d-0-0")); });
  await waitFor(() => expect(screen.getByTestId("pr-0-0")).toHaveTextContent("New best, weight"));
  /* counts down by default, as the web's rest clock (prefs.restClock "down"; lead, 7 Dec): the
     target minus a few seconds, then "left", the movement and the window */
  expect(screen.getByTestId("rest")).toHaveTextContent(/\d:\d\d\s*left, rest after .+\d:\d\d–\d:\d\d/);
  // a light set straight after is not a record
  await fireEvent.changeText(screen.getByTestId("w-0-1"), "5");
  await fireEvent.changeText(screen.getByTestId("r-0-1"), "1");
  await act(async () => { await fireEvent.press(screen.getByTestId("d-0-1")); });
  await waitFor(() => expect(JSON.parse(kv.get("e26.native.active")!).entries[0].sets[1].done).toBe(true));
  expect(screen.queryByTestId("pr-0-1")).toBeNull();
  // warm-up ticks are a checklist only: the finished session carries none
  await act(async () => { await fireEvent.press(screen.getByTestId("finish")); });
  await waitFor(() => expect(kv.get("e26.native.active")).toBeUndefined());
  const mine = JSON.parse(kv.get("e26.state")!).sessions.at(-1);
  expect(JSON.stringify(mine)).not.toContain("warmDone");
});
