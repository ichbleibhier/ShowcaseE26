/* What the lead wired after merging lanes L1 and L2: the Record Book reached from History,
   the grade on History's rows, and Report a problem sent to the account service as the web
   sends it. Network stubbed; nothing here ran on an iPhone. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { sendReport } from "../src/lib/api";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const CRED = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef" };
jest.setTimeout(20000);
let calls: { url: string; init: any }[] = [];
let status = 201;
beforeEach(() => {
  kv.clear(); keychain.clear(); calls = []; status = 201;
  global.fetch = jest.fn(async (url: any, init: any = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith("/report")) return { ok: status < 300, status, json: async () => ({}) };
    if (String(url).endsWith("/data") && !init.method) return { ok: true, status: 200, json: async () => ({ savedAt: 1, data: FX }) };
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  }) as any;
});

test("sendReport: POST /report with the account's header; each failure has the web's reason", async () => {
  expect(await sendReport(null, { text: "x" })).toEqual({ ok: false, why: "account" });
  expect(calls.length).toBe(0);
  expect(await sendReport(CRED, { kind: "bug", text: "it broke" })).toEqual({ ok: true });
  const c = calls[0];
  expect(c.url).toMatch(/\/report$/);
  expect(c.init.method).toBe("POST");
  expect(c.init.headers.Authorization).toBe(`Bearer ${CRED.id}.${CRED.key}`);
  expect(JSON.parse(c.init.body)).toEqual({ kind: "bug", text: "it broke" });
  for (const [s, why] of [[404, "missing"], [401, "auth"], [403, "auth"], [429, "rate"], [500, "server"]] as const) {
    status = s; expect(await sendReport(CRED, { text: "x" })).toEqual({ ok: false, why });
  }
  (global.fetch as any).mockImplementationOnce(async () => { throw new Error("offline"); });
  expect(await sendReport(CRED, { text: "x" })).toEqual({ ok: false, why: "offline" });
});

async function signedIn(){
  kv.set("e26.state", JSON.stringify(FX));
  keychain.set("e26.account.id", CRED.id); keychain.set("e26.account.key", CRED.key);
  return renderRouter("./src/app");
}

test("Settings sends a report as the web does: help is 'other', settings and no training data", async () => {
  const r = await signedIn();
  await waitFor(() => screen.getByTestId("open-settings"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => expect(r.getPathname()).toBe("/settings"));
  await fireEvent.press(screen.getByTestId("report-open"));
  await fireEvent.changeText(screen.getByTestId("report-text"), "how do I export my data?");
  await act(async () => { await fireEvent.press(screen.getByTestId("report-send")); });
  await waitFor(() => expect(screen.getByTestId("report-msg").props.children).toBe("Sent to support. Thank you."));
  const sent = calls.filter((c) => c.url.endsWith("/report"));
  expect(sent.length).toBe(1);
  const body = JSON.parse(sent[0].init.body);
  expect(body).toMatchObject({ kind: "other", text: "how do I export my data?", tab: "settings", sw: "native" });
  expect(body.diag).toMatchObject({ sessions: FX.sessions.length, units: "lb", cloud: true });
  expect(Array.isArray(body.errors)).toBe(true);
  expect(body.errors.length).toBeLessThanOrEqual(5);
  // no workouts, loads or notes
  expect(JSON.stringify(body)).not.toMatch(/"entries"|"sets"|"weight"|"exNotes"/);
});

test("phone only: Send explains a report needs an account, and nothing leaves the phone", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("open-settings"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => expect(r.getPathname()).toBe("/settings"));
  await fireEvent.press(screen.getByTestId("report-open"));
  await fireEvent.changeText(screen.getByTestId("report-text"), "it broke here");
  await act(async () => { await fireEvent.press(screen.getByTestId("report-send")); });
  await waitFor(() => expect(screen.getByTestId("report-msg").props.children).toMatch(/Sign in to an account/));
  expect(calls.filter((c) => c.url.endsWith("/report")).length).toBe(0);
  expect(screen.getByTestId("report-text").props.value).toBe("it broke here");
});

test("History opens the Record Book, and shows each graded session's grade", async () => {
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("History"));
  await act(async () => { await fireEvent.press(screen.getByText("History")); });
  await waitFor(() => expect(r.getPathname()).toBe("/history"));
  expect(FX.sessions.filter((s: any) => s.quality && s.quality.grade).length).toBeGreaterThan(0);
  expect(screen.getAllByTestId("history-grade").length).toBeGreaterThan(0);
  await act(async () => { await fireEvent.press(screen.getByTestId("open-records")); });
  await waitFor(() => expect(r.getPathname()).toBe("/records"));
  await waitFor(() => screen.getByTestId("records-screen"));
});
