/* FIXING A PAST SESSION (lane FG): the web's session editor on the phone. Every write runs the engine on a
   copy and then does what index.html setEditSaved does (stamp, sweep records, re-grade, replay stalls). */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createEngine, type State } from "@element26/core";
import {
  addSet, deleteSession, lastSetHasNumbers, markNotNormal, moveEntry, moveTo, removeEntry, removeLastSet, setMinutes, setNote, setValue,
} from "../src/ui/history/edit";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 10, 18, 12, 0).getTime();
const st = (): State => JSON.parse(JSON.stringify(FX));
/* a finished session with plain sets in its first exercise */
const pick = (s: any) => s.sessions.slice().reverse().find((x: any) => x.entries && x.entries.length > 1 && x.entries[0].sets && x.entries[0].sets.length > 1
  && !x.entries[0].sets[0].sides && x.entries[0].sets[0].weight);
const S0 = st(); const SESS = pick(S0); const ID = SESS.id;
const find = (s: any) => s.sessions.find((x: any) => x.id === ID);

describe("the session editor's writes", () => {
  it("a weight is saved, stamped and the session re-graded the web's way; the given state is untouched", () => {
    const s0 = st(); const before = JSON.stringify(s0);
    const w0 = find(s0).entries[0].sets[0].weight;
    const s1: any = setValue(s0, NOW, ID, 0, 0, "weight", String(parseFloat(w0) + 10));
    expect(JSON.stringify(s0)).toBe(before);
    const x = find(s1);
    expect(x.entries[0].sets[0].weight).toBe(String(parseFloat(w0) + 10));
    expect(x.edited).toBe(NOW);
    /* the grade is the engine's own score of the edited session */
    const e = createEngine({}); e.setClock(() => NOW); e.setState(JSON.parse(JSON.stringify(s1)));
    expect(x.quality).toEqual(JSON.parse(JSON.stringify(e.scoreWorkout(e.sessionForEditor(ID) as any))));
    expect(setValue(s1, NOW, ID, 0, 0, "weight", String(parseFloat(w0) + 10))).toBeNull();   // no change, no write
  });
  it("reps are whole numbers; a blank clears the box; a comma is a decimal point", () => {
    expect(find(setValue(st(), NOW, ID, 0, 0, "reps", "7.6")).entries[0].sets[0].reps).toBe("8");
    expect(find(setValue(st(), NOW, ID, 0, 0, "weight", "62,5")).entries[0].sets[0].weight).toBe("62.5");
    expect(find(setValue(st(), NOW, ID, 0, 0, "weight", "")).entries[0].sets[0].weight).toBe("");
  });
  it("a set on the end, empty, and the last set taken off", () => {
    const n = find(st()).entries[0].sets.length;
    const s1 = addSet(st(), NOW, ID, 0)!;
    expect(find(s1).entries[0].sets.length).toBe(n + 1);
    expect(find(s1).entries[0].sets[n]).toEqual(expect.objectContaining({ weight: "", reps: "", done: false }));
    expect(lastSetHasNumbers(s1, ID, 0)).toBe(false);
    expect(lastSetHasNumbers(st(), ID, 0)).toBe(true);
    expect(find(removeLastSet(s1, NOW, ID, 0)).entries[0].sets.length).toBe(n);
  });
  it("an exercise moved and removed", () => {
    const names = find(st()).entries.map((e: any) => e.name);
    expect(find(moveEntry(st(), NOW, ID, 0, 1)).entries.slice(0, 2).map((e: any) => e.name)).toEqual([names[1], names[0]]);
    expect(moveEntry(st(), NOW, ID, 0, -1)).toBeNull();
    expect(find(removeEntry(st(), NOW, ID, 0)).entries.map((e: any) => e.name)).toEqual(names.slice(1));
  });
  it("moved to another day keeps its length and the log stays in order; a future date is refused", () => {
    const x0 = find(st()); const len = x0.finishedAt - x0.startedAt;
    const s1: any = moveTo(st(), NOW, ID, "2026-01-05", "07:30")!;
    const x = find(s1);
    expect(x.date).toBe("2026-01-05");
    expect(x.startedAt).toBe(new Date("2026-01-05T07:30").getTime());
    expect(x.finishedAt - x.startedAt).toBe(len);
    const at = s1.sessions.map((q: any) => q.startedAt || 0);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(moveTo(st(), NOW, ID, "2027-03-01", "07:30")).toBeNull();
    expect(moveTo(st(), NOW, ID, "5 Jan", "07:30")).toBeNull();
  });
  it("minutes and the note", () => {
    const x = find(setMinutes(st(), NOW, ID, 47));
    expect(x.finishedAt - x.startedAt).toBe(47 * 60000);
    expect(setMinutes(st(), NOW, ID, 0)).toBeNull();
    expect(find(setNote(st(), NOW, ID, "  Gym was packed ")).note).toBe("Gym was packed");
  });
  it("not a normal day: marked and unmarked, with words to say", () => {
    const r = markNotNormal(st(), NOW, ID, true)!;
    expect(find(r.state).notRepresentative).toBe(true);
    expect(r.say).toMatch(/^Marked/);
    expect(markNotNormal(r.state, NOW, ID, true)).toBeNull();
    const back = markNotNormal(r.state, NOW, ID, false)!;
    expect(find(back.state).notRepresentative).toBeUndefined();
  });
  it("delete: out of the log and onto the tombstone list sync reads", () => {
    const s1: any = deleteSession(st(), NOW, ID)!;
    expect(find(s1)).toBeUndefined();
    expect(s1.deleted).toContain(ID);
    expect(s1.sessions.length).toBe(FX.sessions.length - 1);
    expect(deleteSession(s1, NOW, ID)).toBeNull();
  });
  it("a one-limb pair gets a pair, and each side is its own box", () => {
    const s0: any = st(); const x = find(s0);
    x.entries[0].perSide = true; x.entries[0].sets = [{ sides: { L: { weight: "20", reps: "10" }, R: { weight: "20", reps: "9" } } }];
    const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(s0)));
    expect(e.entryPerSide((e.sessionForEditor(ID) as any).entries[0] as any)).toBe(true);
    const s1 = setValue(s0, NOW, ID, 0, 0, "reps", "10", "R")!;
    expect(find(s1).entries[0].sets[0].sides.R.reps).toBe("10");
    const s2 = addSet(s1, NOW, ID, 0)!;
    expect(Object.keys(find(s2).entries[0].sets[1].sides).sort()).toEqual(["L", "R"]);
  });
});

/* the screen */
let mockState: any = null;
const mockReplace = jest.fn(async (fn: any) => { mockState = fn(mockState); });
jest.mock("../src/state/AppState", () => ({ useApp: () => ({ state: mockState, replaceState: mockReplace }) }));
import { SessionEditor } from "../src/ui/history/SessionEditor";
import { SafeAreaProvider } from "react-native-safe-area-context";
const M = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const ed = (onDeleted: () => void = () => {}) => <SafeAreaProvider initialMetrics={M}><SessionEditor id={ID} visible onClose={() => {}} onDeleted={onDeleted} now={() => NOW} /></SafeAreaProvider>;

describe("the editor sheet", () => {
  beforeEach(() => { mockState = st(); mockReplace.mockClear(); });
  it("typing over a weight saves it; Delete asks first, then goes", async () => {
    const onDeleted = jest.fn();
    await render(ed(onDeleted));
    const box = screen.getByTestId("se-0-0-weight");
    expect(box.props.accessibilityLabel).toMatch(/set 1, (lb|kg)$/);
    await act(async () => { fireEvent(box, "endEditing", { nativeEvent: { text: "123" } }); });
    expect(find(mockState).entries[0].sets[0].weight).toBe("123");
    expect(screen.getByTestId("se-msg").props.children).toBe("Saved, session re-graded");
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _b, btns: any) => btns[1].onPress());
    await act(async () => { fireEvent.press(screen.getByTestId("se-delete")); });
    expect(alert).toHaveBeenCalledWith("Delete this session?", expect.any(String), expect.any(Array));
    expect(find(mockState)).toBeUndefined();
    expect(onDeleted).toHaveBeenCalled();
    alert.mockRestore();
  });
  it("Keep it leaves the session alone", async () => {
    await render(ed());
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _b, btns: any) => btns[0].onPress());
    await act(async () => { fireEvent.press(screen.getByTestId("se-rmex-0")); });
    expect(find(mockState).entries.length).toBe(SESS.entries.length);
    alert.mockRestore();
  });
});
