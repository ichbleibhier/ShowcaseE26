/* LOGGING A NIGGLE (index.html openHurt). Reading one was already on the phone; saying one
   was not, on either screen, so the app could never be told that something hurt. An open
   niggle is what stops the plan adding weight to a movement, so this is the whole path:
   open the sheet, say where and how bad, see it in the log and in the engine, then settle
   it and remove it.

   Every test here carries a CONTROL, because a reader that finds nothing because its
   fixture is thin looks exactly like one that correctly found nothing. */
import { readFileSync } from "fs";
import { Text } from "react-native";
import { render, screen, waitFor, act } from "@testing-library/react-native";
import { fireEvent } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine } from "@element26/core";
import { AppProvider, useApp } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";
import { hurtOptions, logHurt, settleHurt, removeHurt } from "../src/ui/body/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-11-17T12:00:00").getTime();
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { await new Promise((r) => setTimeout(r, 150)); kv.clear(); await new Promise((r) => setTimeout(r, 100)); });

const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
function Probe() { const { state } = useApp(); return <Text testID="probe">{JSON.stringify((state as any).hurts || [])}</Text>; }
async function mount(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => NOW} /><Probe /></AppProvider></SafeAreaProvider>);
}
const press = async (id: string) => { await act(async () => { fireEvent.press(screen.getByTestId(id)); }); };
const hurts = () => JSON.parse(screen.getByTestId("probe").props.children);
const engineOn = (st: any) => { const e: any = createEngine({}, { nowMs: () => NOW } as any); e.setClock(() => NOW); e.setState(JSON.parse(JSON.stringify(st))); return e; };

/* ---- the model, which is where every rule lives ---- */

test("the choices on offer are the engine's own, and the movements are the person's", () => {
  const o = hurtOptions(FX, NOW);
  const e = engineOn(FX);
  expect(o.areas.map((a) => a.k)).toEqual(e.HURT_AREAS.map((a: any) => a.k));
  expect(o.levels.map((l) => l.k)).toEqual(e.HURT_LEVELS.map((l: any) => l.k));
  expect(o.levels.every((l) => !!l.d)).toBe(true);
  expect(o.names.length).toBeGreaterThan(0);
  // CONTROL: the list is this person's movements, not a catalogue of everything
  expect(o.names.length).toBeLessThan(200);
  expect(new Set(o.names).size).toBe(o.names.length);
});

test("logging one puts it where the engine reads an open niggle from", () => {
  const name = hurtOptions(FX, NOW).names[0];
  const before = engineOn(FX).activeHurts().length;
  const rawBefore = ((FX as any).hurts || []).length;
  const after = logHurt(FX, NOW, name, "knee", "sore", "only on the way down");
  const e = engineOn(after);
  const open = e.activeHurts();
  expect(open.length).toBe(before + 1);
  const rec = open.find((h: any) => h.ex === name);
  expect(rec).toBeTruthy();
  expect(rec.where).toBe("knee");
  expect(rec.level).toBe("sore");
  expect(rec.note).toBe("only on the way down");
  expect(e.hurtFor(name)).toBeTruthy();
  // CONTROL: the fixture it was built from is untouched, and had no knee niggle to begin with
  expect(engineOn(FX).hurtFor(name)).toBeFalsy();
  expect(((FX as any).hurts || []).length).toBe(rawBefore);
});

test("saying it again updates the one entry rather than making a second", () => {
  const name = hurtOptions(FX, NOW).names[0];
  const one = logHurt(FX, NOW, name, "knee", "niggle", "");
  const two = logHurt(one, NOW + 864e5, name, "knee", "sharp", "worse today");
  const open = engineOn(two).activeHurts().filter((h: any) => h.ex === name);
  expect(open.length).toBe(1);
  expect(open[0].level).toBe("sharp");
  // CONTROL: a different movement really does make a second entry
  const other = hurtOptions(FX, NOW).names[1];
  const three = logHurt(two, NOW, other, "elbow", "niggle", "");
  expect(engineOn(three).activeHurts().length).toBe(engineOn(two).activeHurts().length + 1);
});

test("settled keeps the record and releases the weight; removed takes it with it", () => {
  const name = hurtOptions(FX, NOW).names[0];
  const logged = logHurt(FX, NOW, name, "knee", "sore", "");
  const id = engineOn(logged).activeHurts().find((h: any) => h.ex === name).id;
  const total = engineOn(logged).hurtLog().length;

  const settled = settleHurt(logged, NOW + 2 * 864e5, id, name);
  expect(engineOn(settled).activeHurts().find((h: any) => h.ex === name)).toBeFalsy();
  expect(engineOn(settled).hurtLog().length).toBe(total);          // the record stays

  const removed = removeHurt(logged, NOW + 2 * 864e5, id, name);
  expect(engineOn(removed).activeHurts().find((h: any) => h.ex === name)).toBeFalsy();
  expect(engineOn(removed).hurtLog().length).toBe(total - 1);      // and this one does not
  // CONTROL: the two are genuinely different, which is the reason both exist
  expect(engineOn(settled).hurtLog().length).not.toBe(engineOn(removed).hurtLog().length);
});

test("a niggle on a movement in the running session is written onto its entry too", () => {
  const name = "Barbell Bench Press";
  const st: any = JSON.parse(JSON.stringify(FX));
  st.active = { startedAt: NOW, workoutId: "w1", entries: [{ name, sets: [{ weight: "100", reps: "5" }] }] };
  const after: any = logHurt(st, NOW, name, "shoulder", "sore", "");
  expect(after.active.entries[0].hurt).toEqual(expect.objectContaining({ where: "shoulder", level: "sore" }));
  // CONTROL: and settling it takes that copy off again, or the grade card still says it hurt
  const id = engineOn(after).activeHurts().find((h: any) => h.ex === name).id;
  const settled: any = settleHurt(after, NOW + 864e5, id, name);
  expect(settled.active.entries[0].hurt).toBeUndefined();
});

/* ---- the screen ---- */

test("Body always offers Something hurt, and the sheet logs one end to end", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("niggle-add"));
  expect(screen.queryByTestId("hurt-sheet")).toBeNull();        // CONTROL: closed to begin with
  await press("niggle-add");
  await waitFor(() => screen.getByTestId("hurt-sheet"));

  const name = hurtOptions(FX, NOW).names[0];
  await press(`hurt-ex-${name}`);
  await press("hurt-where-knee");
  await press("hurt-level-sore");
  await press("hurt-save");

  await waitFor(() => {
    const open = hurts().filter((h: any) => h && !h.settled && h.ex === name);
    expect(open.length).toBe(1);
    expect(open[0].where).toBe("knee");
  });
});

test("the sheet will not save until it has both answers", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("niggle-add"));
  await press("niggle-add");
  await waitFor(() => screen.getByTestId("hurt-save"));
  const before = hurts().length;
  await press(`hurt-ex-${hurtOptions(FX, NOW).names[0]}`);
  await press("hurt-where-knee");                                 // no level yet
  await press("hurt-save");
  await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
  expect(hurts().length).toBe(before);
  // CONTROL: the same taps with a level DO save
  await press("hurt-level-sore");
  await press("hurt-save");
  await waitFor(() => expect(hurts().length).toBe(before + 1));
});

