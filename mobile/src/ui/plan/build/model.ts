/* THE MANUAL PLAN BUILDER'S RULES (lane PB), no screens. A draft is held as plain data; every
   operation returns a new draft; adopting runs the engine's own pieces on a copy of the state
   (buildCustomSplit for the cycle, commitExEdit's field rules through planops.exFromForm for
   each lift, logPlanChange for the history row) and the caller stores the result with
   AppState.replaceState, the way the split editor and the onboarding builder do. */
import { createEngine, SPLITS, type State } from "@element26/core";
import { exFromForm, formFor, logPlanChange } from "../planops";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const nrm = (n: unknown) => String(n == null ? "" : n).trim().toLowerCase().replace(/\s+/g, " ");

export interface Lift { name: string; sets: number; reps: string; rpe: string }
export interface Day { name: string; lifts: Lift[] }
export interface Draft { name: string; days: Day[]; rests: number }

export const MIN_DAYS = 2, MAX_DAYS = 6, MAX_SETS = 10, MAX_LIFTS = 12;
export const newLift = (name: string): Lift => ({ name: name.trim(), sets: 3, reps: "8-10", rpe: "8" });

export function blankDraft(days = 3): Draft {
  const n = Math.max(MIN_DAYS, Math.min(MAX_DAYS, days));
  return { name: "", days: Array.from({ length: n }, (_, i) => ({ name: "", lifts: [] })), rests: Math.min(5, 7 - n) };
}
/* The starting points: the built-in splits' day names (their exercises are not copied: the lifts are yours). */
export const STARTERS = ["full3", "ul4", "ppl3", "ppl6", "bro5", "full2"].map((id) => {
  const s = (SPLITS as Any)[id];
  return { id, name: String(s.name), tag: String(s.tag), days: s.days.map((d: Any) => String(d.name)) as string[] };
});
export function draftFromStarter(id: string): Draft {
  const s = STARTERS.find((x) => x.id === id);
  if (!s) return blankDraft();
  const n = Math.min(MAX_DAYS, s.days.length);
  return { name: "", days: s.days.slice(0, n).map((name) => ({ name, lifts: [] })), rests: Math.max(0, Math.min(5, 7 - n)) };
}
/* "Day 1" when a day has no name yet. */
export const dayLabel = (d: Day, i: number) => d.name.trim() || `Day ${i + 1}`;

export function setDays(d: Draft, n: number): Draft {
  const want = Math.max(MIN_DAYS, Math.min(MAX_DAYS, n));
  const days = d.days.slice(0, want);
  while (days.length < want) days.push({ name: "", lifts: [] });
  return { ...d, days, rests: Math.max(0, Math.min(5, 7 - want)) };
}
export function renameDay(d: Draft, i: number, name: string): Draft {
  return { ...d, days: d.days.map((x, k) => (k === i ? { ...x, name } : x)) };
}
export type AddResult = { ok: true; draft: Draft } | { ok: false; why: "name" | "dupe" | "full" };
export function addLift(d: Draft, di: number, name: string): AddResult {
  const n = name.trim();
  if (!n) return { ok: false, why: "name" };
  const day = d.days[di];
  if (day.lifts.some((l) => nrm(l.name) === nrm(n))) return { ok: false, why: "dupe" };
  if (day.lifts.length >= MAX_LIFTS) return { ok: false, why: "full" };
  return { ok: true, draft: { ...d, days: d.days.map((x, k) => (k === di ? { ...x, lifts: [...x.lifts, newLift(n)] } : x)) } };
}
export function editLift(d: Draft, di: number, li: number, patch: Partial<Lift>): Draft {
  return { ...d, days: d.days.map((x, k) => (k === di ? { ...x, lifts: x.lifts.map((l, j) => (j === li ? { ...l, ...patch } : l)) } : x)) };
}
export function removeLift(d: Draft, di: number, li: number): Draft {
  return { ...d, days: d.days.map((x, k) => (k === di ? { ...x, lifts: x.lifts.filter((_, j) => j !== li) } : x)) };
}
export function moveLift(d: Draft, di: number, li: number, dir: -1 | 1): Draft {
  const j = li + dir;
  const lifts = d.days[di].lifts.slice();
  if (j < 0 || j >= lifts.length) return d;
  [lifts[li], lifts[j]] = [lifts[j], lifts[li]];
  return { ...d, days: d.days.map((x, k) => (k === di ? { ...x, lifts } : x)) };
}
export function moveDay(d: Draft, i: number, dir: -1 | 1): Draft {
  const j = i + dir;
  if (j < 0 || j >= d.days.length) return d;
  const days = d.days.slice();
  [days[i], days[j]] = [days[j], days[i]];
  return { ...d, days };
}

/* ---- the checks. Each says what is wrong, in plain words, and where. ---- */
export interface Problem { day: number | null; lift?: number; msg: string }
export function validate(d: Draft): Problem[] {
  const out: Problem[] = [];
  if (d.days.length < MIN_DAYS) out.push({ day: null, msg: `A plan needs at least ${MIN_DAYS} training days.` });
  const seen = new Map<string, number>();
  d.days.forEach((day, i) => {
    const label = dayLabel(day, i);
    const k = nrm(label);
    if (seen.has(k)) out.push({ day: i, msg: `${label} is named twice. Give each day its own name.` });
    seen.set(k, i);
    if (day.lifts.length === 0) out.push({ day: i, msg: `${label} has no lifts yet. Add at least one, or take the day out.` });
    day.lifts.forEach((l, j) => {
      if (!(l.sets >= 1 && l.sets <= MAX_SETS)) out.push({ day: i, lift: j, msg: `${l.name}: sets must be 1 to ${MAX_SETS}.` });
      if (!l.reps.trim()) out.push({ day: i, lift: j, msg: `${l.name}: set a rep range, like 8-10.` });
      const r = l.rpe.trim();
      if (r && !(isFinite(parseFloat(r)) && parseFloat(r) >= 5 && parseFloat(r) <= 10)) out.push({ day: i, lift: j, msg: `${l.name}: RPE is a number from 5 to 10, or leave it empty.` });
    });
  });
  return out;
}
export const setsOfDay = (day: Day) => day.lifts.reduce((t, l) => t + (l.sets || 0), 0);
export const setsOfWeek = (d: Draft) => d.days.reduce((t, x) => t + setsOfDay(x), 0);
/* a rough clock, only for the review: a set and its rest run about three minutes */
export const minutesOfDay = (day: Day) => Math.round(setsOfDay(day) * 3);
export const planName = (d: Draft) => d.name.trim() || "My plan";

/* ---- adopting ---- */
/* Everything "Use this plan" overwrites, kept in the history row so the old plan can come back. */
const KEEP = ["program", "customSplit", "splitId", "splitLayout", "pointer", "cycleDone", "cycleStart", "restDays", "cycleManual", "override"] as const;
export const BEFORE_KEYS = KEEP;
export function adoptDraft(st: State, d: Draft, now: number): { state: State; at: number } | null {
  if (validate(d).length) return null;
  const names = d.days.map((x, i) => dayLabel(x, i));
  const engine = createEngine({}, { nowMs: () => now });
  const copy: Any = clone(st || {});
  if (!Array.isArray(copy.sessions)) copy.sessions = [];
  engine.setState(copy);
  const split: Any = engine.buildCustomSplit(d.days.length, d.rests, names);
  const next: Any = engine.getState();
  const before: Any = {};
  KEEP.forEach((k) => { before[k] = next[k] === undefined ? { none: true } : clone(next[k]); });
  const old = next.program || {};
  const program: Any = { finisher: Array.isArray(old.finisher) ? old.finisher : [] };
  split.days.forEach((sd: Any, i: number) => {
    program[sd.id] = d.days[i].lifts.map((l) => exFromForm({ ...formFor(null), name: l.name, sets: String(l.sets), reps: l.reps, rpe: l.rpe }, null));
  });
  next.customSplit = split; next.splitId = null; next.program = program;
  delete next.splitLayout;
  next.pointer = 0; next.cycleDone = []; next.cycleStart = now; next.restDays = []; next.cycleManual = true; next.override = null;
  const lines = [d.days.length + " days, " + setsOfWeek(d) + " sets a week", "Rotation is now " + names.join(" → ")];
  logPlanChange(next, now, "programme", null, planName(d), lines, { note: "Built by hand. Your logged workouts were not affected.", before });
  const log: Any[] = next.planLog || [];
  const row = log[log.length - 1];
  if (!row || row.kind !== "programme" || !row.before) return null;
  return { state: next, at: row.at };
}

/* Put the previous plan back: the program, the split and the cycle as they were, a "revert" row
   written, the programme row marked. The engine's planRevert works one exercise at a time, so a
   whole plan comes back through the photograph the row carries. */
export function undoAdopt(st: State, at: number, now: number): { state: State; ok: boolean } {
  const next: Any = clone(st);
  const row = (next.planLog || []).find((c: Any) => c && c.at === at);
  if (!row || row.reverted || !row.before) return { state: st, ok: false };
  KEEP.forEach((k) => {
    const v = row.before[k];
    if (v && typeof v === "object" && v.none === true && Object.keys(v).length === 1) delete next[k]; else next[k] = clone(v);
  });
  row.reverted = now;
  logPlanChange(next, now, "revert", null, row.name, (row.changes || []).slice(0, 2), { note: "The plan from before was put back." });
  return { state: next, ok: true };
}
