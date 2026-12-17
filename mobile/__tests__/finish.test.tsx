/* FINISHING A WORKOUT: the web app's own settling (records, next loads, grade) on the phone,
   and the grade card after Finish. tests/specs/finishparity.mjs proves the settling is the
   web's to the whole state; this proves the phone calls it and shows it. Not a device test. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { settle } from "../src/lib/workout";
import { noRamp } from "../test-helpers/noRamp";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(20000);

/* the last pushB again, two days on, its first lift 25 lb heavier: a record, and a raise */
function heavier(){
  const last = FX.sessions.filter((s: any) => s.workoutId === "pushB").slice(-1)[0];
  const s = JSON.parse(JSON.stringify(last));
  Object.assign(s, { id: "t-finish", date: "2026-11-18", startedAt: Date.parse("2026-11-18T18:30:00Z"), finishedAt: Date.parse("2026-11-18T19:30:00Z") });
  delete s.quality; delete s.progression; delete s.loadCuts; delete s.planSync;
  s.entries[0].sets.forEach((st: any) => { st.weight = String(parseFloat(st.weight) + 25); delete st.pr; });
  return s;
}
const planWeight = (st: any, name: string) => (st.program.pushB as any[]).find((e) => e.name === name).weight;

test("settle grades the session, marks its records and judges next time, on a copy", () => {
  const before = JSON.stringify(FX);
  const r = settle(FX, heavier());
  expect(JSON.stringify(FX)).toBe(before);                        // the caller's state is untouched
  const s: any = r.session;
  expect(r.state.sessions!.length).toBe(FX.sessions.length + 1);
  expect(r.state.sessions!.find((x: any) => x.id === "t-finish")).toBe(s);
  expect(s.quality.grade).toMatch(/^[A-F][+-]?$/);
  expect(s.quality.total).toBeGreaterThan(0);
  expect(s.entries[0].sets.some((x: any) => /PR$/.test(x.pr || ""))).toBe(true);
  const first = s.progression.find((p: any) => p.name === s.entries[0].name);
  expect(first).toMatchObject({ kind: "up" });
  expect(typeof first.msg).toBe("string");
  expect(typeof r.cycleFinished).toBe("boolean");
});

test("progression on ask: nothing is written into the plan; on auto: the raise is", () => {
  const name = heavier().entries[0].name;
  const ask = settle({ ...FX, prefs: { ...FX.prefs, progression: "ask" } }, heavier());
  expect(planWeight(ask.state, name)).toBe(planWeight(FX, name));
  expect((ask.session as any).progression.find((p: any) => p.name === name).auto).toBeUndefined();
  const auto = settle({ ...FX, prefs: { ...FX.prefs, progression: "auto" } }, heavier());
  const p = (auto.session as any).progression.find((x: any) => x.name === name);
  expect(p.auto).toBe(true);
  expect(Number(planWeight(auto.state, name))).toBe(p.to);
  expect(p.to).toBeGreaterThan(Number(planWeight(FX, name)));
});

test("Finish saves the graded session and shows its grade card; Done closes it", async () => {
  kv.clear();
  kv.set("e26.state", JSON.stringify(noRamp(FX)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  await act(async () => { await fireEvent.press(screen.getByTestId("start")); });
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  await fireEvent.changeText(screen.getByTestId("r-0-0"), "10");
  await fireEvent.press(screen.getByTestId("d-0-0"));
  await act(async () => { await fireEvent.press(screen.getByTestId("finish")); });
  await waitFor(() => expect(r.getPathname()).toBe("/finished"));
  const saved = JSON.parse(kv.get("e26.state")!);
  const mine = saved.sessions.at(-1);
  expect(mine.by).toBe("native");
  expect(mine.quality && mine.quality.grade).toBeTruthy();
  expect(Array.isArray(mine.progression)).toBe(true);
  expect(screen.getByTestId("grade").props.children).toBe(mine.quality.grade);
  expect(screen.getByTestId("score").props.children.join("")).toBe(`${mine.quality.total} of ${mine.quality.max} points`);
  await act(async () => { await fireEvent.press(screen.getByTestId("finished-done")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/finished"));
});
