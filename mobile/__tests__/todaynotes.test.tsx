/* TODAY'S ADVICE STACK (lane A): the web's todayNotes (deload, sleep, asymmetry, focus, rules) from the shared
   engine, drawn as "Before you start" under Start. The notes are the engine's; this proves the phone reads them,
   draws them as plain text for VoiceOver, opens the rest on a tap, and draws nothing on a day with none.
   The control case runs the same screen with the one cause removed, so a reader that always shows (or never
   shows) a note cannot pass both. */
import { readFileSync } from "fs";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { todayStr } from "@element26/core";
import { todayNoteRows } from "../src/ui/today/notes";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const REAL = new Date();
const D = todayStr(REAL);
/* a quiet day: nothing active, no sessions, sleep advice off, no deload */
const quiet = (extra: any = {}) => {
  const s = JSON.parse(JSON.stringify(FX));
  s.sessions = []; s.active = null; s.restDays = []; s.restLog = []; s.skipLog = []; s.checkins = {};
  s.cycleStart = REAL.getTime() - 3 * 864e5;
  s.prefs = Object.assign({}, s.prefs, { restMode: "floating" });
  s.sleepGuard = "off"; s.ciAsked = D; s.sleepAsked = D; delete s.deload;
  return Object.assign(s, extra);
};
/* day two of a deload week: the engine must say so */
const deloading = () => quiet({ deload: { startedAt: REAL.getTime() - 864e5 } });

describe("the advice stack, as rows", () => {
  it("a deload week gives the deload note, in plain text, without the web's button", () => {
    const rows = todayNoteRows(deloading(), "push", REAL);
    const r = rows.find((x) => x.key === "deload")!;
    expect(r).toBeTruthy();
    expect(r.act).toBe(true);
    expect(r.label).toMatch(/^Deload week, day 2 of/);
    expect(r.line).toMatch(/cut to about half its sets/);
    expect(r.body).toMatch(/Loads stay exactly where they are/);
    expect(r.body).not.toMatch(/<|End the deload now/);
  });
  it("control: no deload and nothing else to say gives no rows", () => {
    expect(todayNoteRows(quiet(), "push", REAL)).toEqual([]);
    expect(todayNoteRows(deloading(), undefined, REAL)).toEqual([]);
  });
});

describe("on Today", () => {
  const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
  beforeEach(() => { kv.clear(); kv.set("e26.native.meta", JSON.stringify({ localOnly: true })); jest.setTimeout(30000); });
  it("a note shows as one readable row under Start, and a tap opens the rest", async () => {
    kv.set("e26.state", JSON.stringify(deloading()));
    await renderRouter("./src/app");
    expect(await screen.findByTestId("start")).toBeTruthy();
    const row = await screen.findByTestId("note-deload");
    expect(row.props.accessibilityLabel).toMatch(/^Deload week, day 2 of \d+\. Every exercise cut to about half its sets/);
    expect(row.props.accessibilityLabel).toMatch(/collapsed$/);
    expect(screen.getByText("Before you start")).toBeTruthy();
    expect(screen.queryByTestId("note-body-deload")).toBeNull();
    await fireEvent.press(row);
    const body = await screen.findByTestId("note-body-deload");
    expect(body.props.accessibilityLabel).toMatch(/^Loads stay exactly where they are/);
    expect(screen.getByTestId("note-deload").props.accessibilityLabel).toMatch(/expanded$/);
  });
  it("control: the same screen on a day with no note draws nothing", async () => {
    kv.set("e26.state", JSON.stringify(quiet()));
    await renderRouter("./src/app");
    expect(await screen.findByTestId("start")).toBeTruthy();   // the screen did render
    expect(screen.queryByTestId("today-notes")).toBeNull();
    expect(screen.queryByText("Before you start")).toBeNull();
  });
});
