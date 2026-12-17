/* ONE MORE SET THAN THE PLAN ASKED FOR (index.html openAddSetMenu / openAddSetSheet / addSetOfKind).
   The web has offered this from the start; the phone could log the sets the plan asked for and
   nothing else, so a session that went past the plan could not be recorded at all.

   Each test carries a CONTROL, because a sheet that offered nothing and a movement that can take
   nothing look the same from outside. */
import { readFileSync } from "fs";
import { AccessibilityInfo } from "react-native";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { addSetOfKind, addedSaid, setKinds } from "../src/ui/workout/addset";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const active = () => JSON.parse(kv.get("e26.native.active")!);
const NOW = Date.parse("2026-11-17T12:00:00Z");
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); });

const ACT = { wid: "pushA", start: NOW, entries: [
  { name: "Smith Flat Bench Press", sets: [{ weight: 100, reps: 8, rpe: "8", done: true }] },
  { name: "Dumbbell Lateral Raise", sets: [{ weight: 20, reps: 12, rpe: "8", done: true }] },
] } as any;

describe("the choices and the set, pure", () => {
  test("the kinds come from the engine, and a set of a kind goes on the end empty with the kind on it", () => {
    const kinds = setKinds(FX, ACT, NOW, 0);
    expect(kinds.length).toBeGreaterThan(1);
    expect(kinds[0].k).toBe("");                       // a normal set is always first
    kinds.forEach((o) => { expect(o.t.length).toBeGreaterThan(0); expect(o.d.length).toBeGreaterThan(0); });
    const k = kinds.find((o) => o.k)!.k;
    const before = JSON.stringify(ACT);
    const next = addSetOfKind(FX, ACT, NOW, 0, k);
    expect(next.entries[0].sets.length).toBe(2);
    const added = next.entries[0].sets[1];
    expect(added.tech).toBe(k);
    expect(added.done).toBe(false);
    expect(added.weight).toBe("");                     // the load is not guessed
    expect(added.reps).toBe("");
    expect(next.entries[0].setsOwn).toBe(true);        // this count is yours; the plan does not reset it
    expect(next.entries[1].sets.length).toBe(1);       // nothing else moved
    /* CONTROL: the input is untouched, so a test reading a mutated fixture would fail */
    expect(JSON.stringify(ACT)).toBe(before);
  });

  test("a normal set carries no kind, and an entry that is not there adds nothing", () => {
    const plain = addSetOfKind(FX, ACT, NOW, 1, "");
    expect(plain.entries[1].sets.length).toBe(2);
    expect(plain.entries[1].sets[1].tech).toBeUndefined();
    /* CONTROL: the same call on an index with no entry returns nothing to save */
    expect(addSetOfKind(FX, ACT, NOW, 9, "")).toBeNull();
    expect(setKinds(FX, ACT, NOW, 9)).toEqual([]);
  });

  test("what is said names the kind, and partials name where the stretch is", () => {
    const kinds = setKinds(FX, ACT, NOW, 0);
    expect(addedSaid(FX, ACT, NOW, 0, "")).toBe("Set added");
    const named = kinds.find((o) => o.k && o.k !== "lengthened");
    if (named) expect(addedSaid(FX, ACT, NOW, 0, named.k)).toBe(named.t + " set added");
    if (kinds.some((o) => o.k === "lengthened")) {
      const said = addedSaid(FX, ACT, NOW, 0, "lengthened");
      expect(said.startsWith("Partials set added: ")).toBe(true);
      expect(said.length).toBeGreaterThan("Partials set added: ".length);
    }
    /* CONTROL: a kind nothing offers still says something rather than nothing */
    expect(addedSaid(FX, ACT, NOW, 0, "nonesuch").length).toBeGreaterThan(0);
  });
});

test("in the session: the pill opens the sheet, the choice adds the set, and it is saved", async () => {
  kv.set("e26.state", JSON.stringify(clone(FX)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  const sets0 = active().entries[0].sets.length;
  const sets1 = active().entries[1].sets.length;
  expect(screen.queryByTestId("addset-sheet")).toBeNull();        // CONTROL: shut to begin with
  await act(async () => { await fireEvent.press(screen.getByTestId("addset-0")); });
  await waitFor(() => screen.getByTestId("addset-sheet"));
  expect(screen.getByTestId("addset-normal")).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByTestId("addset-normal")); });
  await waitFor(() => expect(active().entries[0].sets.length).toBe(sets0 + 1));
  expect(screen.queryByTestId("addset-sheet")).toBeNull();
  /* CONTROL: only the movement whose pill was pressed gained one */
  expect(active().entries[1].sets.length).toBe(sets1);
});
