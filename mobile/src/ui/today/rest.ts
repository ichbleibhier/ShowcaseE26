/* TODAY'S REST DAY AND CHECK-IN RULES (lane B). Every rule is the shared engine's (packages/core,
   the web's own code): the state is copied, the engine run on the copy at the given time, and the
   copy handed back for AppState.replaceState. Nothing here decides a rule itself; the writes the
   web does inline in its sheets (sleepPend, sleepAsked, checkins, the "train instead" tombstone)
   are copied from index.html (openSleepSheet, openMorningSheet, askEnergyAtStart, restSkipTrain). */
import { createEngine, currentSplit, dayName, rotationOf, todayStr, type State } from "@element26/core";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/* run `fn` with the engine on a copy of the state, at `now` */
export function withEngine<R>(st: State, now: Date, fn: (e: ReturnType<typeof createEngine>) => R): { state: State; result: R } {
  const copy: any = clone(st || {});
  const e = createEngine({});
  e.setClock(() => now.getTime());
  e.setState(copy);
  const result = fn(e);
  return { state: e.getState(), result };
}

/* ---- what the screen needs to know ---- */
export interface TodayRest {
  restToday: boolean;      // a rest taken today, or one the plan schedules
  takenToday: boolean;     // a rest taken today (can be cancelled)
  scheduled: boolean;      // the plan puts it here
  floats: boolean;         // rests are credits to spend any day
  credits: number;         // credits left this cycle
  owed: boolean;
  doneDays: number;
  missed: string[];        // training days this cycle that came and went
  offerTrain: boolean;     // the web's "you missed a workout" card
  tomorrow: { id: string; name: string } | null;
  taken: string[];
}
export function restToday(st: State, now: Date): TodayRest {
  const d = todayStr(now);
  const { state, result } = withEngine(st, now, (e) => ({
    rest: e.isRestToday(), sched: e.scheduledRestToday(), floats: e.restsFloat(), credits: e.restCreditsLeft(),
    owed: e.restOwedNow(), taken: e.restDaysThisCycle().slice(),
  }));
  const s: any = state;
  const takenToday = result.taken.indexOf(d) > -1;
  const sched = !takenToday && result.sched;
  const start = s.cycleStart ? todayStr(new Date(s.cycleStart)) : null;
  const missed = (Array.isArray(s.skipLog) ? s.skipLog : []).filter((x: string) => !start || x >= start).sort();
  const ptr = typeof s.pointer === "number" ? s.pointer : 0;
  return {
    restToday: result.rest, takenToday, scheduled: sched, floats: result.floats, credits: result.credits, owed: result.owed,
    doneDays: Array.isArray(s.cycleDone) ? s.cycleDone.length : 0, missed,
    /* the web: only when a workout this cycle was skipped, and the rest was not taken by hand */
    offerTrain: missed.length > 0 && !takenToday && !!result.rest,
    tomorrow: tomorrowOf(s, ptr), taken: result.taken,
  };
}
function tomorrowOf(s: any, ptr: number) {
  try {
    const rot = rotationOf(currentSplit(s)).rotation;
    const id = rot[ptr % rot.length];
    return id ? { id, name: dayName(s, id) } : null;
  } catch { return null; }
}

/* ---- rest day writes: each returns the new state, or null when the engine says no ---- */
export function takeRest(st: State, now: Date): State | null {
  const { state, result } = withEngine(st, now, (e) => e.takeRestDay(todayStr(now)));
  return result ? state : null;
}
export function releaseRest(st: State, now: Date, alsoUnlog = true, date?: string): State {
  return withEngine(st, now, (e) => e.releaseRestDay(date || todayStr(now), alsoUnlog)).state;
}
export function takeSkip(st: State, now: Date, date: string): State | null {
  const { state, result } = withEngine(st, now, (e) => e.takeSkipDay(date));
  return result ? state : null;
}
export function releaseSkip(st: State, now: Date, date: string): State {
  return withEngine(st, now, (e) => e.releaseSkipDay(date)).state;
}
/* the web's restSkipTrain: the day goes on the tombstone list the schedule already consults */
export function trainInstead(st: State, now: Date): State {
  const s: any = clone(st || {});
  if (!Array.isArray(s.restDeleted)) s.restDeleted = [];
  const d = todayStr(now);
  if (s.restDeleted.indexOf(d) < 0) s.restDeleted.push(d);
  return s;
}

/* The web's words for the confirm sheets (index.html, the rest plate handler) */
export const REST_TAKE = (credits: number, used: number) => ({
  title: "Take today as a rest day?",
  body: "You get " + credits + " per cycle, and this would be " + used + " of " + credits + ".",
  yes: "Take a rest day", no: "Not today",
});
export const REST_CANCEL = { title: "Cancel today's rest day?", body: "The rest credit goes back.", yes: "Cancel rest day", no: "Keep resting" };
export const restSay = (doneN: number, scheduled: boolean) =>
  doneN ? doneN + (doneN === 1 ? " day" : " days") + " done" + (scheduled ? " in a row" : "") + ". Nothing to do today." : "Nothing to do today.";
export const restBody = (scheduled: boolean, doneN: number, tomorrow: string, onDay?: string) =>
  (scheduled ? "Your plan puts a rest here, after " + doneN + " training day" + (doneN === 1 ? "" : "s") + "." : "Recovery is where the growth happens.")
  + (tomorrow ? (onDay ? " Your plan picks back up on " + onDay + " with " + tomorrow + "." : " Your rotation picks back up tomorrow with " + tomorrow + ".") : "");
export const missedTitle = (n: number) => "You missed " + (n === 1 ? "a workout" : n + " workouts") + " this cycle";

/* ---- sleep ---- */
export const SLEEP_MIN_HOURS = 2;
export const SLEEP_MAX_HOURS = 14;
export function sleepNow(st: State, now: Date): boolean {
  return withEngine(st, now, (e) => e.sleepWindowNow()).result;
}
export const sleepRunning = (st: State) => !!((st as any).sleepPend && (st as any).sleepPend.startedAt);
export const sleepAskedToday = (st: State, now: Date) => (st as any).sleepAsked === todayStr(now);
function edit(st: State, fn: (s: any) => void): State { const s: any = clone(st || {}); fn(s); return s; }
export const goodNight = (st: State, now: Date) =>
  edit(st, (s) => { s.sleepPend = { startedAt: now.getTime(), date: todayStr(now) }; });
export const notYet = (st: State, now: Date) => edit(st, (s) => { s.sleepAsked = todayStr(now); });
export const dontAskAtNight = (st: State) =>
  edit(st, (s) => { s.prefs = Object.assign({}, s.prefs, { sleepPrompt: false }); });
export const cancelSleep = (st: State) => edit(st, (s) => { delete s.sleepPend; });
export const fmtClock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export function fmtHrs(h: number): string {
  if (h < 1) return Math.round(h * 60) + " min";
  const w = Math.floor(h), m = Math.round((h - w) * 60);
  return w + "h" + (m ? " " + m + "m" : "");
}
export function fmtHours(h: number): string {
  const m = Math.round(h * 60);
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}
export const hhmm = (ms: number) => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const parseHm = (hm: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec((hm || "").trim()); return m ? [parseInt(m[1], 10), parseInt(m[2], 10)] : null; };
export function bedFromHm(hm: string, woke: number): number | null {
  const p = parseHm(hm); if (!p) return null;
  const d = new Date(woke); d.setHours(p[0], p[1], 0, 0);
  if (d.getTime() >= woke) d.setDate(d.getDate() - 1);
  return d.getTime();
}
/* Noon itself is already "after": the web asks until 12:00 inclusive; one minute earlier here. The morning sheet is due when the clock ran a real night, or on a first open before noon
   with no wake time yet (the web's openingPrompts and maybeMorning). "ran" is the clock result. */
export type Morning = { kind: "none" } | { kind: "clock"; startedAt: number } | { kind: "open" } | { kind: "drop" };
export function morningDue(st: State, now: Date): Morning {
  const s: any = st || {};
  if (s.prefs && s.prefs.sleepPrompt === false) return { kind: "none" };
  const pend = s.sleepPend;
  if (pend && pend.startedAt) {
    const hrs = (now.getTime() - pend.startedAt) / 3600e3;
    if (hrs > SLEEP_MAX_HOURS) return { kind: "drop" };
    if (hrs >= SLEEP_MIN_HOURS) return { kind: "clock", startedAt: pend.startedAt };
    return { kind: "none" };
  }
  const d = todayStr(now);
  if (s.ciAsked === d) return { kind: "none" };
  if (now.getHours() * 60 + now.getMinutes() >= 12 * 60) return { kind: "none" };
  const ci = (s.checkins || {})[d];
  if (ci && ci.wokeAt) return { kind: "none" };
  return { kind: "open" };
}
export const markAsked = (st: State, now: Date) => edit(st, (s) => { s.ciAsked = todayStr(now); });
export const dropSleep = (st: State) => cancelSleep(st);
export interface Night { hours: number | null; bad: boolean; bedAt: number | null }
export function nightOf(pend: number | null, bedHm: string, wokeAt: number): Night {
  const bedAt = pend != null ? pend : bedFromHm(bedHm, wokeAt);
  const hours = bedAt ? (wokeAt - bedAt) / 3600e3 : null;
  return { hours, bad: pend != null && hours != null && hours <= 0, bedAt };
}
/* the web's mnSave: null when the night is nonsense ("That's before you went to bed") */
export function saveMorning(st: State, now: Date, wokeAt: number, pend: number | null, bedHm: string): { state: State; hours: number | null } | null {
  const n = nightOf(pend, bedHm, wokeAt);
  if (n.hours != null && n.hours <= 0) return null;
  const state = edit(st, (s) => {
    const d = todayStr(now);
    if (!s.checkins || typeof s.checkins !== "object") s.checkins = {};
    const rec = (s.checkins[d] = s.checkins[d] || {});
    rec.wokeAt = wokeAt;
    if (n.hours != null) { rec.bedAt = n.bedAt; rec.sleep = String(Math.round(n.hours * 10) / 10); }
    delete s.sleepPend;
  });
  return { state, hours: n.hours };
}
/* a wake time typed as hh:mm is today's, and never in the future */
export function wokeFromHm(hm: string, now: Date): number | null {
  const p = parseHm(hm); if (!p) return null;
  const d = new Date(now); d.setHours(p[0], p[1], 0, 0);
  return Math.min(d.getTime(), now.getTime());
}

/* ---- energy: the web's five words on its 1 to 10 scale ---- */
export const CI_ENERGY = [
  { v: 2, label: "Empty" }, { v: 4, label: "Low" }, { v: 6, label: "OK" }, { v: 8, label: "Good" }, { v: 10, label: "Great" },
];
export function energyWord(n: number | string): string {
  const x = parseFloat(String(n));
  if (!(x > 0)) return "";
  return x <= 2 ? "Running on empty" : x <= 4 ? "Low" : x <= 6 ? "OK" : x <= 8 ? "Good" : "Great";
}
export const energyDue = (st: State, now: Date) => withEngine(st, now, (e) => e.energyDue()).result;
/* the web stores the button's dataset string ("6"), so the same here */
export function logEnergy(st: State, now: Date, v: number): State {
  return edit(st, (s) => {
    const d = todayStr(now);
    if (!s.checkins || typeof s.checkins !== "object") s.checkins = {};
    const rec = (s.checkins[d] = s.checkins[d] || {});
    rec.energy = String(v);
  });
}
