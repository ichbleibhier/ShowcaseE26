/* Plain sets to left/right pairs in the session editor (index.html openPairsConvert). The engine decides
   whether to offer it, plans both readings, applies the chosen one and undoes it; the editor only shows them. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createEngine, type State } from "@element26/core";
import { convertPairs, pairsDue, pairsPlans, undoConvertPairs } from "../src/ui/history/edit";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 10, 18, 12, 0).getTime();
const plain = () => [1, 2, 3, 4].map((n) => ({ weight: String(20 + n), reps: "10", rpe: "", done: true }));
/* the session carries a one-limb movement at exercise 0 and a two-arm one at exercise 1 (the control) */
const st = (): State => {
  const s = JSON.parse(JSON.stringify(FX));
  const x = s.sessions[s.sessions.length - 1];
  x.entries = [{ name: "Single-Arm Dumbbell Row", sets: plain() }, { name: "Barbell Back Squat", sets: plain() }];
  return s;
};
const ID: string = (st().sessions as any[])[(st().sessions as any[]).length - 1].id;
const find = (s: any) => s.sessions.find((x: any) => x.id === ID);

describe("the conversion, through the engine", () => {
  it("is due for the one-limb movement and not for the two-arm control", () => {
    expect(pairsDue(st(), ID, 0)).toBe(true);
    expect(pairsDue(st(), ID, 1)).toBe(false);
  });
  it("alternated rows become two pairs, each row's rest and numbers carried by the engine", () => {
    const before = JSON.stringify(st());
    const pl = pairsPlans(st(), ID, 0, "L")!;
    expect(pl.alt.wasSets).toBe(4);
    expect(pl.alt.nowSets).toBe(2);
    expect(pl.both.nowSets).toBe(4);
    const r = convertPairs(JSON.parse(before), NOW, ID, 0, "alt", "L")!;
    const en = find(r.state).entries[0];
    expect(en.perSide).toBe(true);
    expect(en.sets.length).toBe(2);
    expect(en.sets[0].sides.L.weight).toBe("21");
    expect(en.sets[0].sides.R.weight).toBe("22");
    expect(en.sets[1].sides.L.weight).toBe("23");
    expect(en.sets[1].sides.R.weight).toBe("24");
    expect(en.preConvert.sets.length).toBe(4);
    expect(find(r.state).edited).toBe(NOW);
    expect(find(r.state).entries[1].perSide).toBeUndefined();   // the control row is untouched
    const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(r.state)));
    expect(e.entryPerSide(find(e.getState()).entries[0])).toBe(true);
  });
  it("undo puts the plain sets back exactly; a control row refuses to convert", () => {
    const r = convertPairs(st(), NOW, ID, 0, "both", "L")!;
    expect(find(r.state).entries[0].sets.length).toBe(4);
    const back = undoConvertPairs(r.state, NOW, ID, 0)!;
    expect(find(back).entries[0].sets).toEqual(find(st()).entries[0].sets);
    expect(find(back).entries[0].preConvert).toBeUndefined();
    expect(convertPairs(st(), NOW, ID, 1, "alt", "L")).toBeNull();
    expect(undoConvertPairs(st(), NOW, ID, 0)).toBeNull();
  });
});

let mockState: any = null;
const mockReplace = jest.fn(async (fn: any) => { mockState = fn(mockState); });
jest.mock("../src/state/AppState", () => ({ useApp: () => ({ state: mockState, replaceState: mockReplace }) }));
import { SessionEditor } from "../src/ui/history/SessionEditor";
import { SafeAreaProvider } from "react-native-safe-area-context";
const M = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const ed = () => <SafeAreaProvider initialMetrics={M}><SessionEditor id={ID} visible onClose={() => {}} onDeleted={() => {}} now={() => NOW} /></SafeAreaProvider>;

describe("the editor sheet", () => {
  beforeEach(() => { mockState = st(); mockReplace.mockClear(); });
  it("offers the conversion on the one-limb row only, shows both readings, applies one, and offers the undo", async () => {
    await render(ed());
    expect(screen.getByTestId("se-convdue-0")).toBeTruthy();
    expect(screen.queryByTestId("se-convdue-1")).toBeNull();      // control: nothing offered
    expect(screen.queryByTestId("se-conv-open-1")).toBeNull();
    expect(screen.queryByTestId("se-unconv-0")).toBeNull();
    await act(async () => { fireEvent.press(screen.getByTestId("se-conv-open-0")); });
    expect(screen.getByTestId("se-conv-alt-0")).toBeTruthy();
    expect(screen.getByTestId("se-conv-both-0")).toBeTruthy();
    expect(find(mockState).entries[0].sets.length).toBe(4);       // nothing changed yet
    await act(async () => { fireEvent.press(screen.getByTestId("se-conv-use-alt-0")); });
    const en = find(mockState).entries[0];
    expect(en.sets.length).toBe(2);
    expect(en.sets[0].sides.L.weight).toBe("21");
    expect(screen.getByTestId("se-msg").props.children).toBe("4 sets became 2 pairs. Undo is on the exercise");
    expect(screen.queryByTestId("se-convdue-0")).toBeNull();
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _b, btns: any) => btns[1].onPress());
    await act(async () => { fireEvent.press(screen.getByTestId("se-unconv-0")); });
    expect(find(mockState).entries[0].sets.length).toBe(4);
    expect(find(mockState).entries[0].preConvert).toBeUndefined();
    alert.mockRestore();
  });
  it("control: a session with only two-arm movements shows no offer at all", async () => {
    mockState = st();
    find(mockState).entries = [find(mockState).entries[1]];
    await render(ed());
    expect(screen.queryByTestId("se-convdue-0")).toBeNull();
    expect(screen.queryByText(/L\/R pairs/)).toBeNull();
  });
});
