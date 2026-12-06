/* THE CYCLE AS FACTS (port of the plate-strip model in index.html: cycleSlots, cycleAnchorDate,
   slotWeekday, slotIsPast, cycleFootHTML). Pure: state and a clock in, slots out. The web's
   rest-day bookkeeping (which scheduled rest is due, which were taken) is not in the shared
   engine yet, so a rest plate here shows the weekday and nothing more; see handoff/lanes/L2.md. */
import { currentSplit, rotationOf, todayStr, todaysWorkoutId, weekPinnedToday, type State } from "@element26/core";

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export interface Plate {
  kind: "day" | "rest"; slot: number; weekday: string;
  id?: string; short?: string; name?: string; index?: number; done: boolean; past: boolean; current: boolean;
}
export interface Cycle { plates: Plate[]; doneCount: number; total: number; rests: number; restToday: boolean; line: string }
type S = State & { pointer?: number; cycleDone?: number[]; cycleStart?: number };

function anchor(st: S, now: Date, layout: string[], rotation: string[], startDow?: number): Date {
  if (startDow != null && layout.length === 7) {
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() - startDow + 7) % 7));
    return d;
  }
  const first = (st.sessions || []).filter((x) => (x.startedAt || 0) >= (st.cycleStart || 0) && rotation.indexOf(String(x.workoutId)) > -1)
    .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0))[0];
  if (first) return new Date(first.startedAt as number);
  const d = new Date(st.cycleStart || now.getTime());
  const t0 = new Date(now); t0.setHours(0, 0, 0, 0);
  if (d.getTime() < t0.getTime()) d.setTime(t0.getTime());
  if ((st.sessions || []).some((x) => x && x.date === todayStr(now))) d.setDate(d.getDate() + 1);
  return d;
}

export function cycleOf(st: State, now: Date = new Date()): Cycle | null {
  const s = st as S;
  const sp = currentSplit(s as any);
  const { rotation, layout } = rotationOf(sp);
  if (!rotation.length) return null;
  const done = Array.isArray(s.cycleDone) ? s.cycleDone : [];
  const pointer = typeof s.pointer === "number" ? s.pointer : 0;
  const todayId = todaysWorkoutId(s as any, now);
  const cur = rotation.indexOf(String(todayId)) > -1 ? rotation.indexOf(String(todayId)) : pointer;
  const restToday = weekPinnedToday(s as any, now) === "rest";
  const a = anchor(s, now, layout, rotation, sp.startDow);
  const plates: Plate[] = layout.map((key, slot) => {
    const d = new Date(a); d.setDate(d.getDate() + slot);
    const weekday = WEEKDAY_SHORT[d.getDay()];
    if (key === "rest") return { kind: "rest", slot, weekday, done: false, past: false, current: restToday && weekday === WEEKDAY_SHORT[now.getDay()] };
    const i = rotation.indexOf(key), day = sp.days.find((x) => x.id === key);
    const isDone = done.indexOf(i) > -1;
    return { kind: "day", slot, weekday, id: key, index: i, short: day ? day.short : key, name: day ? day.name : key,
      done: isDone, past: isDone || (done.length > 0 && i < pointer), current: i === cur && !restToday };
  });
  const rests = layout.filter((k) => k === "rest").length;
  const line = done.length + " of " + rotation.length + " done · " +
    (rests ? (restToday ? "today is a rest day" : rests + " rest day" + (rests === 1 ? "" : "s") + " in this cycle") : "no rest days in this cycle");
  return { plates, doneCount: done.length, total: rotation.length, rests, restToday, line };
}

export function plateLabel(p: Plate): string {
  if (p.kind === "rest") return "Rest, " + p.weekday + (p.current ? ", today" : "");
  return p.name + ", " + p.weekday + (p.done ? ", done" : p.past ? ", already passed this cycle" : p.current ? ", up next" : "");
}
