/* SETTINGS, THE REST OF IT (lane H): the web's training preferences, rest timer, haptics, gyms and
   equipment as pure functions. State in, new state out; the input is never touched. Every one
   writes the field the web writes (index.html bindPrefs, setPref, the gym handlers), so a state
   moves between the web and the phone unchanged. The screens apply them with
   AppState.replaceState(fn). Defaults are the web's PREF_DEFAULTS. */
import type { State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/* the web's PREF_DEFAULTS, for the keys Settings edits */
export const PREF_DEFAULTS = {
  sides: "separate", startSideFlip: true, warmups: "auto", deloads: "auto", rpe: true, progression: "auto",
  volClimb: "peak", researchPicks: true, restDefault: null as number | null, restClock: "down", restAlert: "off",
  dayOrder: "fixed", barMode: "total", barWeight: null as number | null, smithWeight: null as number | null,
  dbStep: null as number | null, plateStep: null as number | null, stackStep: null as number | null,
  dbMax: null as number | null, plates: null as number[] | null, overloadTips: true, returnFromBreak: true, haptics: "on",
};
export type PrefKey = keyof typeof PREF_DEFAULTS;

export const prefsOf = (st: State | null | undefined): Any => Object.assign({}, PREF_DEFAULTS, (st && st.prefs) || {});
export const kgIn = (st: State | null | undefined) => !!(st && st.prefs && (st.prefs as Any).units === "kg");

/* one pref, written the way the web's setPref writes it */
export function setPref(st: State, key: string, value: unknown): State {
  const next: Any = clone(st);
  next.prefs = Object.assign({}, next.prefs || {}, { [key]: value });
  return next;
}
/* the web's data-setgoal: a goal lives in S.setup.goal */
export const GOALS: { id: string; name: string; sub: string }[] = [
  { id: "muscle", name: "Build muscle", sub: "Get bigger. Moderate reps, plenty of volume." },
  { id: "strength", name: "Get stronger", sub: "Lift heavier. Lower reps, longer rests." },
  { id: "lean", name: "Lose fat, keep muscle", sub: "Keep the weights up while eating less. Same training, shorter rests." },
  { id: "health", name: "General health", sub: "Feel good, move well, stay strong. Nothing extreme." },
];
export const goalOf = (st: State): string => {
  const g = (st as Any).setup && (st as Any).setup.goal;
  return GOALS.some((x) => x.id === g) ? g : "muscle";
};
export function setGoal(st: State, goal: string, now: number): State {
  const next: Any = clone(st);
  next.setup = Object.assign({ name: "Me", level: "intermediate", gear: "full", at: now }, next.setup || {}, { goal });
  return next;
}
/* the web's data-askwhy: S.askWhy, on unless it is exactly false */
export const askWhyOn = (st: State) => (st as Any).askWhy !== false;
export function setAskWhy(st: State, on: boolean): State { const n: Any = clone(st); n.askWhy = on; return n; }
/* the web's data-setdayorder: going back to the rotation drops a day picked for today */
export function setDayOrder(st: State, v: "fixed" | "any"): State {
  const next: Any = setPref(st, "dayOrder", v);
  if (v === "fixed" && next.override) next.override = null;
  return next;
}
/* the web's rest step: 15 seconds, between 15 and 600, from 150 when nothing is fixed */
export function stepRest(st: State, delta: number): State {
  const cur = (prefsOf(st).restDefault as number | null) || 150;
  return setPref(st, "restDefault", Math.max(15, Math.min(600, cur + delta)));
}
export const clockWords = (s: number) => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");

/* ---- the plan has one-limb work? (web anyUnilateralInPlan / hasLoggedUnilateral) ---- */
export function anyUnilateralInPlan(st: State): boolean {
  const prog: Any = (st as Any).program || {};
  return Object.keys(prog).some((d) => Array.isArray(prog[d]) && prog[d].some((e: Any) => e && (e.sideMode || e.perSide || e.unilateral)));
}
export function hasLoggedUnilateral(st: State): boolean {
  return ((st as Any).sessions || []).some((x: Any) => (x.entries || []).some((e: Any) => e && e.startSide && (e.sets || []).some((s: Any) => s && s.done)));
}

/* ---- gyms (web gymList, addGym, setHomeGym, rename, forget, the gym kit handlers) ---- */
export interface Gym { id: string; name: string; n?: number; bar?: number | null; smith?: number | null; dbStep?: number; dbMax?: number;
  plateStep?: number; stackStep?: number; plates?: number[] | null; spots?: unknown[]; at?: number }
export const gymsOf = (st: State): Gym[] => (Array.isArray((st as Any).gyms) ? (st as Any).gyms : []);
export const gymById = (st: State, id: string | null | undefined): Gym | null => gymsOf(st).find((g) => g && g.id === id) || null;
export const homeId = (st: State): string | null => ((st as Any).homeGym as string) || null;
export const GYM_KIT_KEYS = ["dbStep", "dbMax", "plateStep", "stackStep", "plates", "bar", "smith"] as const;
export const gymHasOwnKit = (g: Gym | null) => !!g && GYM_KIT_KEYS.some((k) => (g as Any)[k] != null);

/* A new gym starts with the bar and carriage as set now, null included (the web's addGym). Typed
   name only: no location is read, so `spots` is empty. */
export function addGym(st: State, name: string, id: string, now: number): State {
  const next: Any = clone(st);
  const p = prefsOf(st);
  if (!Array.isArray(next.gyms)) next.gyms = [];
  next.gyms.push({ id, name: (name || "").trim().slice(0, 40) || "My gym", spots: [], at: now, n: 0,
    bar: p.barWeight == null ? null : p.barWeight, smith: p.smithWeight == null ? null : p.smithWeight });
  return next;
}
/* Sessions carry the name as well as the id, so a rename reaches them (web data-gymren). */
export function renameGym(st: State, id: string, name: string): State {
  const v = (name || "").trim().slice(0, 40);
  if (!v) return st;
  const next: Any = clone(st);
  const g = gymsOf(next).find((x) => x.id === id);
  if (!g) return st;
  g.name = v;
  (next.sessions || []).forEach((x: Any) => { if (x && x.gymId === id) x.gymName = v; });
  if (next.active && next.active.gymId === id) next.active.gymName = v;
  return next;
}
/* Sessions already logged there keep the name on them (web data-gymdel). */
export function forgetGym(st: State, id: string): State {
  const next: Any = clone(st);
  next.gyms = gymsOf(next).filter((x) => x.id !== id);
  return next;
}
/* the web's data-gymhome: tapping the home gym again clears it */
export function toggleHome(st: State, id: string): State {
  const next: Any = clone(st);
  next.homeGym = next.homeGym === id ? null : id;
  return next;
}
export const PLATE_PICK = { lb: [45, 35, 25, 10, 5, 2.5, 1.25], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
export const PLATE_STEPS = { lb: [1.25, 2.5, 5, 10], kg: [0.5, 1.25, 2.5, 5] };
export const DB_STEPS = { lb: [2.5, 5, 10], kg: [1, 2, 2.5, 5] };
export const STACK_STEPS = { lb: [2.5, 5, 10, 15], kg: [1.25, 2.5, 5, 7.5] };
export const BAR_CHOICES = { lb: [45, 35, 55, 25], kg: [20, 15, 25, 10] };
export const platesOwned = (src: Any): number[] => {
  const l = src && Array.isArray(src.plates) ? src.plates : null;
  return l ? l.map(Number).filter((x: number) => isFinite(x) && x > 0) : [];
};
/* A gym gets its own plate list the moment a plate is touched, starting from what is shown now
   (its own, else the usual), so one tap never drops the other six (web data-gympl). */
export function toggleGymPlate(st: State, id: string, v: number): State {
  const next: Any = clone(st);
  const g = gymsOf(next).find((x) => x.id === id);
  if (!g) return st;
  const had = Array.isArray(g.plates) && g.plates.length ? g.plates.slice() : platesOwned(prefsOf(st)).slice();
  const at = had.indexOf(v);
  if (at > -1) had.splice(at, 1); else had.push(v);
  g.plates = had.sort((a, c) => c - a);
  return next;
}
/* A step or a typed figure for one gym; blank, zero or not a number clears it back to the usual
   kit; at most 400, two decimals (web gymField / gymStep). */
export function setGymNum(st: State, id: string, key: "dbStep" | "dbMax" | "plateStep" | "stackStep" | "smith" | "bar", raw: string | number | null): State {
  const next: Any = clone(st);
  const g = gymsOf(next).find((x) => x.id === id);
  if (!g) return st;
  const text = String(raw == null ? "" : raw).trim().replace(",", ".");
  const v = parseFloat(text);
  if (text === "" || !isFinite(v) || v <= 0) delete (g as Any)[key];
  else (g as Any)[key] = Math.min(400, Math.round(v * 100) / 100);
  return next;
}
export function clearGymKit(st: State, id: string): State {
  const next: Any = clone(st);
  const g = gymsOf(next).find((x) => x.id === id);
  if (!g) return st;
  GYM_KIT_KEYS.forEach((k) => { delete (g as Any)[k]; });
  return next;
}
/* the usual kit, which a gym with nothing of its own falls back to (web data-prefpl, stepChip) */
export function toggleUsualPlate(st: State, v: number): State {
  const next: Any = clone(st);
  const list = platesOwned(prefsOf(st)).slice();
  const i = list.indexOf(v);
  if (i > -1) list.splice(i, 1); else list.push(v);
  next.prefs = Object.assign({}, next.prefs || {}, { plates: list.length ? list.sort((a, b) => b - a) : null });
  return next;
}
/* typed figure for the usual kit: bar, Smith carriage, steps. Blank clears (null), as the web. */
export function setUsualNum(st: State, key: "barWeight" | "smithWeight" | "dbStep" | "plateStep" | "stackStep", raw: string | number | null): State {
  const text = String(raw == null ? "" : raw).trim().replace(",", ".");
  const v = parseFloat(text);
  return setPref(st, key, text === "" || !isFinite(v) || v <= 0 ? null : Math.min(400, Math.round(v * 100) / 100));
}

/* the words on a gym row (web prefsGymHTML) */
export function gymBits(st: State, g: Gym, fmt: (n: number) => string): string[] {
  const bits: string[] = [];
  if (homeId(st) === g.id) bits.push("home gym");
  if (g.n) bits.push(g.n + " session" + (g.n === 1 ? "" : "s"));
  if (g.bar != null) bits.push("bar " + fmt(g.bar));
  if (g.smith != null) bits.push("carriage " + fmt(g.smith));
  if (g.dbStep != null) bits.push("db " + fmt(g.dbStep) + " steps");
  if (g.dbMax != null) bits.push("rack to " + fmt(g.dbMax));
  if (g.plateStep != null) bits.push("plate " + fmt(g.plateStep));
  if (g.stackStep != null) bits.push("stack " + fmt(g.stackStep) + " steps");
  if (Array.isArray(g.plates) && g.plates.length) bits.push(g.plates.length + " plate sizes");
  return bits;
}
export const fmtNum = (n: number) => String(Math.round(n * 100) / 100);
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* The MIT licence for MuscleMap, in full, as the web carries it (index.html MIT_MUSCLEMAP). */
export const MIT_MUSCLEMAP = "MIT License\n\nCopyright (c) 2026 Melih Colpan\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.";
