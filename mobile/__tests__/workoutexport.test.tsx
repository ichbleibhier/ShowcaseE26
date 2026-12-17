/* ONE WORKOUT, OUT (index.html openWorkoutExport / workoutExportText). The backup is every workout;
   this is the one on the screen, which is what somebody sends to a coach or keeps beside a
   spreadsheet. The web offers Copy and Download; a phone has one share sheet that covers both.

   Each test carries a CONTROL, because an export that produced an empty file and one that produced
   nothing at all look the same from a row that says "Export this workout". */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import { SessionDetail } from "../src/ui/history/SessionDetail";
import { workoutOut } from "../src/ui/data/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const NOW = Date.parse("2026-11-17T12:00:00Z");
jest.setTimeout(30000);
beforeEach(async () => { kv.clear(); await new Promise((r) => setTimeout(r, 100)); });
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

test("the file is the engine's text, named for the session's day, and counts what is in it", () => {
  const s = FX.sessions[FX.sessions.length - 1];
  const out = workoutOut(FX, NOW, s.id)!;
  expect(out).not.toBeNull();
  expect(out.file.mime).toBe("application/json");
  expect(out.file.name).toBe("element26-workout-" + String(s.date).slice(0, 10) + ".json");
  const parsed = JSON.parse(out.file.text);
  expect(parsed).toBeTruthy();
  expect(out.exercises).toBe((s.entries || []).length);
  expect(out.exercises).toBeGreaterThan(0);
  expect(out.workingSets).toBeGreaterThan(0);
  expect(out.lines).toBeGreaterThan(1);
  /* CONTROL: a session id nothing holds exports nothing, so a function that always built a file
     from whatever it found would fail here. */
  expect(workoutOut(FX, NOW, "no-such-session")).toBeNull();
});

test("two different sessions export two different files", () => {
  const a = workoutOut(FX, NOW, FX.sessions[0].id)!;
  const b = workoutOut(FX, NOW, FX.sessions[FX.sessions.length - 1].id)!;
  expect(a.file.text).not.toBe(b.file.text);
  /* CONTROL: the same session twice is the same file, so the difference above is the session
     and not something in the export that changes every call. */
  expect(workoutOut(FX, NOW, FX.sessions[0].id)!.file.text).toBe(a.file.text);
});

test("the detail screen offers it, with what it holds under the row", async () => {
  const s = FX.sessions[FX.sessions.length - 1];
  kv.set("e26.state", JSON.stringify(FX));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><SessionDetail id={s.id} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("session-export"));
  const out = workoutOut(FX, Date.now(), s.id)!;
  expect(screen.getByTestId("session-export")).toHaveTextContent(new RegExp(`${out.workingSets} working sets`));
  /* nothing is said until something goes wrong, and sharing is mocked as available in tests */
  expect(screen.queryByTestId("session-export-msg")).toBeNull();   // CONTROL: quiet to begin with
  await act(async () => { await fireEvent.press(screen.getByTestId("session-export")); });
  /* CONTROL: the row that was already there is still there, i.e. the press did not replace the screen */
  expect(screen.getByTestId("session-fix")).toBeTruthy();
});
