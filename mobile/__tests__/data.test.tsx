/* Lane DT: your data on the phone (owner decision 10). The rules first (model.ts), then the sheet
   driven through its own controls on the real app state. The file system, the share sheet and
   the document picker are mocked; that the file and the CSV are the web's byte for byte is
   tests/specs/backupparity.mjs. Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react-native";
import "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { DataSheet, backupFile, csvFile, previewOf, readBackup, restoreFrom, undoRestore } from "../src/ui/data";
import { safetyOf } from "../src/ui/data/model";
import { _resetDataSession } from "../src/ui/data/DataSheet";
import { safetyKey } from "../src/ui/data/safety";

const mockFiles = new Map<string, string>();
const mockShared: { uri: string; opts: any }[] = [];
let mockPick: any = { canceled: true };
jest.mock("expo-file-system", () => {
  class File {
    uri: string;
    constructor(...parts: any[]) { this.uri = parts.map((p) => (typeof p === "string" ? p : p.uri)).join("/"); }
    get exists() { return mockFiles.has(this.uri); }
    create() { mockFiles.set(this.uri, ""); }
    delete() { mockFiles.delete(this.uri); }
    async write(t: string) { mockFiles.set(this.uri, t); }
    async text() { if (!mockFiles.has(this.uri)) throw new Error("missing"); return mockFiles.get(this.uri)!; }
  }
  return { File, Paths: { cache: { uri: "file:///cache" } } };
});
jest.mock("expo-sharing", () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async (uri: string, opts: any) => { mockShared.push({ uri, opts }); }) }));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn(async () => mockPick) }));

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(60000);
const NOW = Date.parse("2026-12-07T12:00:00Z");
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const withToken = () => ({ ...JSON.parse(JSON.stringify(FX)), sync: { token: "ghp_SECRET_TOKEN", gistId: "g" } });

describe("rules", () => {
  test("the backup file: the web's name pattern, the whole log, no token, no workout in progress, input untouched", () => {
    const st: any = { ...withToken(), active: { id: "live" } };
    const before = JSON.stringify(st);
    const f = backupFile(st, "Sam Lee", NOW);
    expect(JSON.stringify(st)).toBe(before);
    expect(f.name).toBe("element26-sam-lee-2026-12-07.json");
    expect(f.mime).toBe("application/json");
    const o = JSON.parse(f.text);
    expect(o.sessions).toHaveLength(FX.sessions.length);
    expect(o.program).toEqual(FX.program);
    expect(o.e26).toMatchObject({ app: "Element 26", exportedAt: NOW });
    expect(f.text).not.toMatch(/ghp_SECRET_TOKEN/);
    expect("sync" in o).toBe(false);
    expect("active" in o).toBe(false);
  });
  test("the CSV: the web's header, a row per session head, named like the backup", () => {
    const f = csvFile(FX, null, NOW);
    expect(f.name).toBe("element26-me-workout-log-2026-12-07.csv");
    const lines = f.text.split("\n");
    expect(lines[0]).toMatch(/^Exercise,Set 1,.*,Gym,Gym assumed$/);
    const s = FX.sessions[FX.sessions.length - 1];
    expect(f.text).toContain(s.date + ", ");
  });
  test("a corrupt or wrong file is refused in plain words", () => {
    expect(readBackup("")).toMatchObject({ ok: false, code: "empty" });
    expect(readBackup("{\"sessions\": [")).toMatchObject({ ok: false, why: "That file isn't readable JSON." });
    expect(readBackup("{\"hello\":1}")).toMatchObject({ ok: false, why: "That file isn't an Element 26 backup." });
    expect(readBackup("null")).toMatchObject({ ok: false, code: "notBackup" });
    expect(readBackup(JSON.stringify({ kind: "e26-device-move", items: {} }))).toMatchObject({ ok: false, code: "move" });
    expect(readBackup(JSON.stringify({ sessions: [{ entries: "x" }, 5] }))).toMatchObject({ ok: false, code: "shape", why: expect.stringMatching(/^2 workouts are/) });
  });
  test("round trip: back up, restore (replace) onto an empty phone, the log and the plan come back", () => {
    const f = backupFile(FX, null, NOW);
    const r = readBackup(f.text);
    expect(r.ok).toBe(true);
    const out: any = restoreFrom({}, (r as any).data, "replace", NOW).state;
    expect(out.sessions.map((s: any) => s.id)).toEqual(FX.sessions.map((s: any) => s.id));
    expect(out.program).toEqual(FX.program);
    expect(out.fresh).toBe(false);
    expect(out.savedAt).toBe(NOW);
  });
  test("merge keeps both and says so; replace keeps only this phone's sync settings", () => {
    const f = JSON.parse(backupFile(FX, null, NOW).text);
    const here: any = withToken();
    here.sessions = here.sessions.slice(0, 10);
    const m = restoreFrom(here, f, "merge", NOW);
    expect(m.added).toBe(FX.sessions.length - 10);
    expect(m.said).toBe(`Brought in ${FX.sessions.length - 10} workouts. ${FX.sessions.length} total (was 10)`);
    const r: any = restoreFrom(here, f, "replace", NOW).state;
    expect(r.sync).toEqual(here.sync);
  });
  test("an older file (no stamp, no cycle start, no session ids) is accepted and gets a cycle start", () => {
    const old = JSON.parse(backupFile(FX, null, NOW).text);
    delete old.e26; delete old.cycleStart; delete old.cycleV2;
    old.sessions.forEach((s: any) => delete s.id);
    const r = readBackup(JSON.stringify(old));
    expect(r.ok).toBe(true);
    expect(previewOf((r as any).data, {}, NOW).version).toBeNull();
    const out: any = restoreFrom({}, (r as any).data, "replace", NOW);
    expect(out.said).toBe(`Restored ${FX.sessions.length} workouts`);
    expect(typeof out.state.cycleStart).toBe("number");
  });
  test("the preview: count, date range, plan, what made it, what is here", () => {
    const p = previewOf(JSON.parse(backupFile(FX, null, NOW).text), { sessions: [{}, {}] } as any, NOW);
    expect(p).toMatchObject({ sessions: FX.sessions.length, first: "2026-07-12", last: "2026-11-16", have: 2 });
    expect(p.plan).toMatch(/Push \/ Pull \/ Legs/);
  });
  test("undo puts the safety copy back and keeps a workout finished after the restore", () => {
    const was: any = JSON.parse(JSON.stringify(FX));
    const b = safetyOf(was, "replace", "x.json", NOW);
    const restored: any = restoreFrom(was, { sessions: [], program: FX.program }, "replace", NOW).state;
    const later = { id: "after", date: "2026-12-07", startedAt: NOW + 60_000, finishedAt: NOW + 3_600_000, entries: [] };
    restored.sessions.push(later);
    const back: any = undoRestore(restored, b);
    expect(back.sessions.length).toBe(FX.sessions.length + 1);
    expect(back.sessions[back.sessions.length - 1].id).toBe("after");
    expect(back.program).toEqual(FX.program);
    expect(undoRestore(restored, { ...b, body: "{bad" })).toBeNull();
    expect(undoRestore(restored, null)).toBeNull();
  });
});

async function open(state: any = FX) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true, name: "Sam" }));
  let closed = 0;
  render(<SafeAreaProvider initialMetrics={frame}><AppProvider><DataSheet visible onClose={() => { closed++; }} now={() => NOW} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("dt-backup"));
  await waitFor(() => expect(screen.getByTestId("dt-summary")).toHaveTextContent(new RegExp(`^${state.sessions ? state.sessions.length : 0} workout`)));
  return { closed: () => closed };
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };
const saved = () => JSON.parse(kv.get("e26.state")!);
const pickText = (text: string, name = "element26-me-2026-11-01.json") => {
  mockFiles.set("file:///picked/" + name, text);
  mockPick = { canceled: false, assets: [{ name, uri: "file:///picked/" + name, size: text.length, mimeType: "application/json" }] };
};
beforeEach(async () => {
  kv.clear(); mockFiles.clear(); mockShared.length = 0; mockPick = { canceled: true };
  jest.restoreAllMocks(); _resetDataSession();
  await new Promise((r) => setTimeout(r, 100));
});

describe("the sheet", () => {
  test("Save a backup file writes the web's file and opens the share sheet", async () => {
    await open();
    expect(screen.getByText("your data.")).toBeTruthy();
    await press("dt-backup");
    await waitFor(() => expect(mockShared).toHaveLength(1));
    expect(mockShared[0].uri).toBe("file:///cache/element26-sam-2026-12-07.json");
    expect(mockShared[0].opts).toMatchObject({ mimeType: "application/json", UTI: "public.json" });
    const o = JSON.parse(mockFiles.get(mockShared[0].uri)!);
    expect(o.sessions).toHaveLength(FX.sessions.length);
  });
  test("Export history as CSV shares a .csv", async () => {
    await open();
    await press("dt-csv");
    await waitFor(() => expect(mockShared).toHaveLength(1));
    expect(mockShared[0].uri).toMatch(/workout-log-2026-12-07\.csv$/);
    expect(mockFiles.get(mockShared[0].uri)!.split("\n")[0]).toMatch(/^Exercise,Set 1/);
  });
  test("a corrupt file is refused and nothing changes", async () => {
    await open();
    const before = kv.get("e26.state");
    pickText("{\"sessions\": [", "broken.json");
    await press("dt-restore");
    await waitFor(() => expect(screen.getByTestId("dt-msg")).toHaveTextContent("That file isn't readable JSON."));
    expect(screen.queryByTestId("dt-go")).toBeNull();
    expect(kv.get("e26.state")).toBe(before);
    expect(kv.has(safetyKey(null))).toBe(false);
  });
  test("restore: preview, Replace asks twice, safety copy first, then Undo puts it all back", async () => {
    const here: any = JSON.parse(JSON.stringify(FX));
    here.sessions = here.sessions.slice(0, 20);
    const file = backupFile({ ...FX, sessions: FX.sessions.slice(30) }, null, NOW).text;
    await open(here);
    pickText(file);
    await press("dt-restore");
    await waitFor(() => screen.getByTestId("dt-go"));
    expect(screen.getByText("restore.")).toBeTruthy();
    expect(screen.getByTestId("dt-range")).toHaveTextContent(/Workouts/);
    expect(screen.getByTestId("dt-what")).toHaveTextContent(/join the 20 workouts already here/);
    expect(saved().sessions).toHaveLength(20);              // nothing changed by looking

    await press("dt-mode-replace");
    expect(screen.getByTestId("dt-what")).toHaveTextContent(/replaced by the file/);
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _b, buttons: any) => {
      buttons.find((b: any) => b.style === "destructive").onPress();
    });
    await press("dt-go");
    expect(alert).toHaveBeenCalledWith("Replace all 20 workouts?", expect.any(String), expect.any(Array));
    await waitFor(() => screen.getByTestId("dt-finish"));
    expect(screen.getByTestId("dt-said")).toHaveTextContent(`Restored ${FX.sessions.length - 30} workouts.`);
    expect(saved().sessions).toHaveLength(FX.sessions.length - 30);
    const copy = JSON.parse(kv.get(safetyKey(null))!);
    expect(copy).toMatchObject({ at: NOW, mode: "replace", file: "element26-me-2026-11-01.json" });
    expect(JSON.parse(copy.body).sessions).toHaveLength(20);

    await press("dt-undo");
    await waitFor(() => expect(saved().sessions).toHaveLength(20));
    expect(saved().sessions.map((s: any) => s.id)).toEqual(here.sessions.map((s: any) => s.id));
    expect(screen.getByText("put back.")).toBeTruthy();
    expect(screen.queryByTestId("dt-undo")).toBeNull();
    /* what the restore brought in is the copy now, so nothing is lost by undoing either */
    expect(JSON.parse(JSON.parse(kv.get(safetyKey(null))!).body).sessions).toHaveLength(FX.sessions.length - 30);
  });
  test("merge onto the phone, and Undo is still offered from the first page after Done", async () => {
    const here: any = JSON.parse(JSON.stringify(FX));
    here.sessions = here.sessions.slice(0, 20);
    await open(here);
    pickText(backupFile(FX, null, NOW).text);
    await press("dt-restore");
    await waitFor(() => screen.getByTestId("dt-go"));
    expect(screen.getByTestId("dt-go")).toHaveTextContent(`Add ${FX.sessions.length} workouts`);
    await press("dt-go");
    await waitFor(() => screen.getByTestId("dt-finish"));
    expect(saved().sessions).toHaveLength(FX.sessions.length);
    /* Done closes the sheet (Settings unmounts nothing; the sheet resets to its first page); Undo is still offered there */
    await press("dt-finish");
    await waitFor(() => screen.getByTestId("dt-undo-row"));
    await press("dt-undo-row");
    await waitFor(() => expect(saved().sessions).toHaveLength(20));
    await waitFor(() => expect(screen.getByTestId("dt-msg")).toHaveTextContent("Put back. 20 workouts, as before the restore."));
    expect(screen.queryByTestId("dt-undo-row")).toBeNull();
  });
  test("no safety copy, no restore", async () => {
    await open();
    pickText(backupFile(FX, null, NOW).text);
    await press("dt-restore");
    await waitFor(() => screen.getByTestId("dt-go"));
    const store = (require("expo-sqlite/kv-store") as any).SQLiteStorage.prototype;
    const spy = jest.spyOn(store, "setItemAsync").mockImplementation(async (k: any) => { if (String(k).startsWith("e26.restoreBackup")) throw new Error("disk full"); });
    const before = kv.get("e26.state");
    await press("dt-go");
    await waitFor(() => expect(screen.getByTestId("dt-msg")).toHaveTextContent("Couldn't keep a copy of what's on this phone, so nothing was restored."));
    expect(kv.get("e26.state")).toBe(before);
    spy.mockRestore();
  });
  test("VoiceOver: the actions are buttons with their whole meaning in the label", async () => {
    await open();
    expect(screen.getByTestId("dt-csv").props.accessibilityLabel).toMatch(/^Export history as CSV\. One row per exercise/);
    expect(screen.getByTestId("dt-restore").props.accessibilityLabel).toMatch(/^Restore from a file\. Pick a backup/);
    expect(screen.getByTestId("dt-close").props.accessibilityLabel).toBe("Close your data");
  });
});
