/* TESTING WEEKS, AND WHOSE LIST THEY ARE (index.html testWeeksNow, saveTestWeek, removeTestWeek,
   clearTestWeeks, testWeeksCardHTML).
   Until somebody touches the list it is the imported document's, word for word, and state.testWeeks does not
   exist, which is what keeps a re-import honest. After the first edit the stored list is the authority and
   "use my plan's list again" throws it away. The list, its week-label validation and the save are the
   engine's (testWeeksNow, saveTestWeek); remove and reset are two lines the web does inline and the engine
   has no name for, copied here. */
import type { State } from "@element26/core";
import { withEngine } from "../today/rest";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface TestWeek { week: string; instruction: string }
export interface TestWeeks { list: TestWeek[]; mine: boolean; now: string }

export function testWeeks(st: State, now: number): TestWeeks {
  return withEngine(st, new Date(now), (e: Any): TestWeeks => {
    const list: TestWeek[] = (e.testWeeksNow() || []).map((x: Any) => ({ week: String((x && x.week) || ""), instruction: String((x && x.instruction) || "") }));
    const w = e.planWeekNow();
    return { list, mine: Array.isArray((st as Any).testWeeks), now: w ? "You are in week " + w.week + (w.of ? " of " + w.of : "") + "." : "" };
  }).result;
}
/* i null (or out of range) adds. null back when the week label is one the app could never read back. */
export function saveTestWeekAt(st: State, now: number, i: number | null, week: string, instruction: string): State | null {
  const r = withEngine(st, new Date(now), (e: Any) => !!e.saveTestWeek(i, week, instruction));
  return r.result ? r.state : null;
}
export function removeTestWeekAt(st: State, now: number, i: number): State {
  return withEngine(st, new Date(now), (e: Any) => {
    const s = e.getState();
    if (!Array.isArray(s.testWeeks)) s.testWeeks = (e.testWeeksNow() || []).map((x: Any) => ({ week: String((x && x.week) || ""), instruction: String((x && x.instruction) || "") }));
    if (i >= 0 && i < s.testWeeks.length) s.testWeeks.splice(i, 1);
  }).state;
}
export function clearTestWeeks(st: State, now: number): State {
  return withEngine(st, new Date(now), (e: Any) => { delete e.getState().testWeeks; }).state;
}
