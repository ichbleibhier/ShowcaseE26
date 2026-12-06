/* THE RECORD BOOK SCREEN. Figures must equal what the shared engine computes; units follow the
   app's settings; empty state; one page per lift. Not a device test. */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine } from "@element26/core";
import { AppProvider } from "../src/state/AppState";
import { RecordBook } from "../src/ui/records/RecordBook";
import { rbDays, rbVal } from "../src/ui/records/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(20000);
beforeEach(() => { kv.clear(); });

const day = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
const sess = (n: number, entries: any[]) => ({ id: "s" + n, workoutId: "pushA", date: day(n), startedAt: Date.parse(day(n) + "T12:00:00Z"), finishedAt: Date.parse(day(n) + "T13:00:00Z"), entries });
const ent = (name: string, sets: [number, number][]) => ({ name, reps: "5", rpe: "8", note: "", sets: sets.map(([w, r]) => ({ weight: String(w), reps: String(r), rpe: "8", done: true })) });
const synthetic = (units: "lb" | "kg") => ({
  prefs: { units }, program: {},
  sessions: [
    sess(1, [ent("Back Squat", [[100, 5]]), ent("Bench Press", [[60, 8]]), ent("Deadlift", [[120, 3]])]),
    sess(8, [ent("Back Squat", [[105, 5]]), ent("Bench Press", [[62.5, 8]]), ent("Deadlift", [[125, 3]])]),
    sess(15, [ent("Back Squat", [[110, 5]]), ent("Bench Press", [[65, 8]])]),
  ],
});
async function show(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}><AppProvider><RecordBook /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("records-screen"));
  await waitFor(() => expect(screen.getByTestId("records-count")).toBeTruthy());
}
const engineBook = (state: any) => { const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(state))); return e.buildRecordBook(); };

test("no records: the empty state, no rows", async () => {
  await show({ prefs: { units: "lb" }, sessions: [] });
  expect(screen.getByTestId("records-empty")).toHaveTextContent("Nothing to record yet");
  expect(screen.getByTestId("records-count")).toHaveTextContent("0 records");
  expect(screen.queryByTestId("records-search")).toBeNull();
});

test("several lifts: one labelled row each, with the engine's best", async () => {
  const st = synthetic("lb");
  await show(st);
  const book = engineBook(st);
  expect(book.length).toBe(3);
  for (const r of book) {
    const row = screen.getByTestId(`records-row-${r.key}`);
    const best = r.bands[r.mainBand.k].best;
    expect(row.props.accessibilityLabel).toContain(`${r.name}, best ${rbVal(r, best, "lb")}`);
    expect(row.props.accessibilityRole).toBe("button");
  }
  expect(screen.getByLabelText(/Back Squat, best 110 lb × 5/)).toBeTruthy();
  const total = book.reduce((t: number, r: any) => t + r.records.length, 0);
  expect(screen.getByTestId("records-count")).toHaveTextContent(`${total} record${total === 1 ? "" : "s"}`);
});

test("units follow the settings: kg shows kg, never lb", async () => {
  await show(synthetic("kg"));
  expect(screen.getByLabelText(/Back Squat, best 110 kg × 5/)).toBeTruthy();
  expect(screen.queryByLabelText(/ lb/)).toBeNull();
});

test("a lift's page: best, earlier records and totals match the engine; back returns", async () => {
  const st = synthetic("lb");
  await show(st);
  const r = engineBook(st).find((x: any) => x.name === "Back Squat");
  fireEvent.press(screen.getByTestId(`records-row-${r.key}`));
  await waitFor(() => screen.getByTestId("lift-name"));
  expect(screen.getByTestId("lift-name")).toHaveTextContent("Back Squat");
  expect(screen.getByTestId("lift-best")).toHaveTextContent("110 lb × 5");
  expect(screen.getByTestId("lift-totals")).toHaveTextContent(new RegExp(`^${r.sets} sets · ${Math.round(r.reps)} reps`));
  expect(r.records.length).toBe(2);
  const old = r.records[1];
  expect(screen.getByLabelText(new RegExp(`^${rbVal(r, old, "lb")}, .*Beat ${rbVal(r, old.beat, "lb")}, which stood ${rbDays(old.stood)}`))).toBeTruthy();
  fireEvent.press(screen.getByTestId("lift-back"));
  await waitFor(() => screen.getByTestId("records-row-" + r.key));
});

test("real history: every row's figure equals the shared engine's, the count too, search filters", async () => {
  await show(FX);
  const book = engineBook(FX);
  expect(book.length).toBeGreaterThan(4);
  const unit = FX.prefs.units === "kg" ? "kg" : "lb";
  for (const r of book) {
    const best = r.bands[r.mainBand.k].best;
    expect(screen.getByTestId(`records-row-${r.key}`).props.accessibilityLabel).toContain(`${r.name}, best ${rbVal(r, best, unit)}`);
  }
  const total = book.reduce((t: number, r: any) => t + r.records.length, 0);
  expect(screen.getByTestId("records-count")).toHaveTextContent(`${total} records`);
  fireEvent.changeText(screen.getByTestId("records-search"), book[0].name);
  expect(screen.getByTestId(`records-row-${book[0].key}`)).toBeTruthy();
  const other = book.find((r: any) => !r.name.toLowerCase().includes(book[0].name.toLowerCase()));
  await waitFor(() => expect(screen.queryByTestId(`records-row-${other.key}`)).toBeNull());
});
