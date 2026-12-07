/* THE IMPORT SHEET (lane PI): paste or pick, the notice before anything is sent, the reading,
   "Choose for me", the review with the web's confirmation, and "Add the plan" storing the
   plan through AppState (saved like any change). The errors say what happened. The proxy is a
   mock answering like the model would; nothing is sent. Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Text } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { createEngine } from "@element26/core";
import { useApp } from "../src/state/AppState";
import { ImportPlanSheet, NOTICE } from "../src/ui/plan/import";
/* the voice rules, loaded as copy2.test.tsx loads them */
const { lint } = new Function(readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "") + "; return { lint };")();

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
const picker = require("expo-document-picker") as { getDocumentAsync: jest.Mock };
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
const PROXY = createEngine({}).AI_PROXY;
const DOC = { understood: true, planName: "Sheet test plan", days: [
  { name: "Upper", exercises: [{ name: "Bench Press", sets: 4, reps: "6-8", kind: "heavy", restSeconds: 120 }, { name: "Barbell Row", sets: 3, reps: "8", kind: "second" }] },
  { name: "Lower", exercises: [{ name: "Squat", sets: 5, reps: "5", kind: "heavy" }, { name: "Leg Curl", sets: 3, reps: "12", kind: "iso" }] }] };
const answer = (obj: any) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }) });
let proxyCalls: string[] = [];
let reply: (sys: string) => any = () => ({});
let closed = 0; let adopted: string[] = [];
function Host() {
  const app = useApp();
  return (<>
    <Text testID="plan-name">{String(((app.state as any).customSplit || {}).name || "")}</Text>
    <ImportPlanSheet visible onClose={() => { closed++; }} onAdopted={(n) => adopted.push(n)} />
  </>);
}
beforeEach(() => {
  kv.clear(); proxyCalls = []; closed = 0; adopted = [];
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  reply = (sys) => (/^You are screening/.test(sys) ? answer({ verdict: "ok", readable: true, isTrainingPlan: true, summary: "A plan." })
    : /^You transcribe/.test(sys) ? answer(DOC) : answer({ matches: [] }));
  global.fetch = jest.fn(async (url: string, init: any) => {
    if (url === PROXY) { const b = JSON.parse(init.body); proxyCalls.push(b.systemInstruction.parts[0].text.slice(0, 20)); return reply(b.systemInstruction.parts[0].text); }
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  }) as any;
});
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
async function open() {
  await renderRouter({ "_layout": require("../src/app/_layout").default, index: Host });
  await waitFor(() => screen.getByTestId("import-pick"));
}
async function pasteAndSend() {
  await act(async () => { await fireEvent.changeText(screen.getByTestId("import-text"), "Mon Upper: Bench 4x6-8, Row 3x8\nThu Lower: Squat 5x5, Leg curl 3x12"); });
  await press("import-read");
  await waitFor(() => screen.getByTestId("import-notice"));
}

test("the notice comes before anything is sent; a pasted plan is read, settled and added", async () => {
  await open();
  expect(screen.getByText("Choose a file")).toBeTruthy();
  await pasteAndSend();
  for (const p of NOTICE) expect(screen.getByText(p)).toBeTruthy();
  expect(proxyCalls).toEqual([]);                      // nothing left the phone yet
  await press("import-send");
  await waitFor(() => screen.getByTestId("import-questions"), { timeout: 8000 });
  expect(proxyCalls.map((s) => s.slice(0, 11))).toEqual(["You are scr", "You transcr", "You are mat"]);
  await press("import-auto");
  await waitFor(() => screen.getByTestId("import-review"));
  expect(screen.getByText("Sheet test plan")).toBeTruthy();
  expect(screen.getByText("Bench Press")).toBeTruthy();
  expect(screen.getByText(/^Your programme becomes Sheet test plan, 2 training days a cycle\./)).toBeTruthy();
  expect(screen.getByTestId("plan-name").props.children).not.toBe("Sheet test plan");
  await press("import-add");
  await waitFor(() => expect(screen.getByTestId("plan-name").props.children).toBe("Sheet test plan"));
  const saved = JSON.parse(kv.get("e26.state")!);
  expect(saved.customSplit.name).toBe("Sheet test plan");
  expect(saved.sessions.length).toBe(FX.sessions.length);
  expect(saved.planLog[saved.planLog.length - 1]).toMatchObject({ kind: "programme", name: "Sheet test plan" });
  expect(adopted).toEqual(["Sheet test plan"]);
  expect(closed).toBe(1);
});

test("Keep my current plan changes nothing", async () => {
  await open(); await pasteAndSend(); await press("import-send");
  await waitFor(() => screen.getByTestId("import-questions"), { timeout: 8000 });
  await press("import-auto");
  await waitFor(() => screen.getByTestId("import-review"));
  const before = kv.get("e26.state");
  await press("import-keep");
  expect(kv.get("e26.state")).toBe(before);
  expect(closed).toBe(1);
});

test("a rejected document stops after the screening, and says the plan is untouched", async () => {
  reply = () => answer({ verdict: "reject", readable: true, isTrainingPlan: false, summary: "This is a bank statement." });
  await open(); await pasteAndSend(); await press("import-send");
  await waitFor(() => screen.getByTestId("import-blocked"));
  expect(screen.getByText("This is a bank statement.")).toBeTruthy();
  expect(screen.getByText("Nothing was imported and your current plan is untouched.")).toBeTruthy();
  expect(proxyCalls).toHaveLength(1);
});

test("the proxy's own rate limit and a refusal each say what happened", async () => {
  reply = () => ({ ok: false, status: 429, headers: { get: () => null }, json: async () => ({ error: { message: "Too many plan reads from this connection. Give it a minute." } }) });
  await open(); await pasteAndSend(); await press("import-send");
  await waitFor(() => screen.getByTestId("import-error"));
  expect(screen.getByText(/too many import attempts from this connection/)).toBeTruthy();
  expect(screen.getByText(/HTTP 429/)).toBeTruthy();
  expect(proxyCalls).toHaveLength(1);
  reply = () => ({ ok: false, status: 403, headers: { get: () => null }, json: async () => ({ error: { message: "Origin not allowed." } }) });
  await press("import-read"); await press("import-send");
  await waitFor(() => screen.getByText(/The problem is on our side\. Try again later, or enter your programme by hand in the Plan tab/));
});

test("offline: nothing is sent, and it says so", async () => {
  const net = require("@react-native-community/netinfo").default;
  net.fetch.mockResolvedValueOnce({ isConnected: false, isInternetReachable: false });
  await open(); await pasteAndSend(); await press("import-send");
  await waitFor(() => screen.getByText("You're offline, so nothing was sent. Connect and try again."));
  expect(proxyCalls).toEqual([]);
  expect(screen.getByTestId("import-pick")).toBeTruthy();
});

test("a picked PDF that is too big is refused before anything is sent", async () => {
  picker.getDocumentAsync.mockResolvedValueOnce({ canceled: false, assets: [{ name: "coach.pdf", mimeType: "application/pdf", size: 25 * 1024 * 1024, uri: "file:///x.pdf" }] });
  await open();
  await press("import-choose");
  await waitFor(() => screen.getByText(/coach\.pdf is too big to send/));
  expect(proxyCalls).toEqual([]);
});

test("a picked photo is listed and can be removed", async () => {
  picker.getDocumentAsync.mockResolvedValueOnce({ canceled: false, assets: [{ name: "sheet.jpg", mimeType: "image/jpeg", size: 1000, uri: "data:image/jpeg;base64,AAAA" }] });
  await open();
  await press("import-choose");
  await waitFor(() => screen.getByTestId("import-file-0"));
  expect(screen.getByText("Read my plan")).toBeTruthy();
  await press("import-file-0");
  expect(screen.queryByTestId("import-file-0")).toBeNull();
});

test("the sheet's own words pass the voice rules", () => {
  const src = readFileSync(__dirname + "/../src/ui/plan/import/ImportPlanSheet.tsx", "utf8") + readFileSync(__dirname + "/../src/lib/planimport.ts", "utf8");
  const strings = (src.match(/"[^"\n]{12,}"|`[^`\n]{12,}`/g) || []).join("\n");
  expect(lint(strings)).toEqual([]);
  for (const p of NOTICE) expect(p).toMatch(/AI service|by hand|nothing changes/);
});
