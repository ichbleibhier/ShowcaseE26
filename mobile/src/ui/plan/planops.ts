/* PLAN EDITING ON THE PHONE (lane C). Pure functions: state in, new state out, the input never
   touched. The rules the web has in the shared engine (switchSplit, setSplitLayout,
   buildCustomSplit, planRevert) are called on a COPY of the state, as lib/unitswitch.ts does,
   and the caller stores the result with AppState.replaceState.

   The exercise editor's save, remove and move, the plan log row they write and the diff
   are the engine's too (lane E0c: commitExEdit and removePlanEx, split out of index.html
   openExEditor, moveEx, logPlanChange, planDiff; tests/specs/planlogparity.mjs). Only the
   form (formFor, exFromForm) is the phone's own: it has fewer boxes than the web's.
   One deliberate difference from the web: a move also photographs where the movement
   sat (planSnapPos), so it can be put back from the history; the web's move cannot. */
import { createEngine, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const nrm = (n: unknown) => String(n == null ? "" : n).trim().toLowerCase().replace(/\s+/g, " ");
export const unitName = (st: State) => ((st as Any).prefs && (st as Any).prefs.units === "kg" ? "kg" : "lb");

/* A copy of the state run through the engine on a fixed clock; the engine's host effects are no-ops. */
function withEngine<R>(st: State, now: number, fn: (e: ReturnType<typeof createEngine>) => R): { state: Any; result: R } {
  const copy: Any = clone(st || {});
  if (!Array.isArray(copy.sessions)) copy.sessions = [];
  const engine = createEngine({}, { nowMs: () => now });
  engine.setState(copy);
  const result = fn(engine);
  return { state: engine.getState(), result };
}

/* The engine pointed at `st` itself (already a copy the caller owns), on a fixed clock.
   Like the web, it may tidy the state it is handed (an empty S.prefs, say). */
function onState<R>(st: Any, now: number, fn: (e: ReturnType<typeof createEngine>) => R): R {
  const engine = createEngine({}, { nowMs: () => now });
  engine.setState(st);
  return fn(engine);
}
/* the rules that read nothing of the state but a preference */
let PURE: ReturnType<typeof createEngine> | null = null;
const pure = () => (PURE = PURE || createEngine({}));

/* ---- the plan log (the engine's logPlanChange) ---- */
export function planChangeIsNoOp(changes: Any[] | undefined): boolean {
  return !!pure().planChangeIsNoOp(changes);
}
/* A row in st.planLog, written into st (the engine's logPlanChange: no-ops and double taps
   dropped, a setting's taps folded into one row, the rule stamped, 500 kept). */
export function logPlanChange(st: Any, now: number, kind: string, wid: string | null, name: string, changes: Any[], extra?: Any) {
  onState(st, now, (e) => e.logPlanChange(kind, wid, name, changes, extra));
}

/* ---- what the log says, in words ---- */
export function changeLines(c: Any): string[] {
  const out: string[] = [];
  (c.changes || []).forEach((x: Any) => {
    if (typeof x === "string") out.push(x);
    else if (x && typeof x === "object") out.push(`${x.field || x.key || "change"}: ${x.from === "" ? "none" : x.from} → ${x.to === "" ? "none" : x.to}`);
  });
  if (!out.length && c.spec) out.push(String(c.spec));
  if (!out.length && c.kind === "remove") out.push("Removed from your plan");
  if (!out.length && c.kind === "add") out.push("Added to your plan");
  if (!out.length && c.kind === "move") out.push(c.pos ? `Moved to place ${c.pos} of ${c.of}` : "Moved");
  return out;
}
/* index.html planChangeBig: a load change and a reorder are not structure. */
export function planChangeBig(c: Any): boolean {
  if (!c) return false;
  if (c.kind === "weight" || c.kind === "move") return false;
  if (c.kind === "edit") return (c.changes || []).some((d: Any) => d && d.key && d.key !== "weight");
  return true;
}
export function planRevertable(c: Any): boolean {
  return !!c && !c.reverted && c.kind !== "revert" && (!!c.easeKey || (Array.isArray(c.undo) && c.undo.filter(Boolean).length > 0));
}
/* The log newest first; `all` false hides the load changes and reorders. */
export function historyRows(st: State, all: boolean): Any[] {
  const log: Any[] = Array.isArray((st as Any).planLog) ? (st as Any).planLog : [];
  return log.filter((c) => c && (all || planChangeBig(c))).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
}

/* ---- exercises (index.html openExEditor, moveEx) ---- */
export interface ExForm {
  name: string; sets: string; reps: string; rpe: string; weight: string; ramp: string;
  restLo: string; restHi: string; superset: boolean; note: string;
}
/* index.html parsePctSpec, as the weight box reads it: "75%", "85% TM". */
export function parsePctSpec(text: string): { pct: number; of: "tm" | "1rm" } | null {
  const t = String(text || "").toLowerCase();
  const m = t.match(/(\d{2,3}(?:\.\d+)?)\s*%/);
  if (!m) return null;
  const pct = parseFloat(m[1]) / 100;
  if (!(pct >= 0.3 && pct <= 1.2)) return null;
  const after = t.slice(m.index);
  return { pct, of: /\b(t\.?m\.?|training\s*max)\b/.test(after) ? "tm" : "1rm" };
}
const pctSpecOf = (e: Any) => (e && typeof e.pct === "number" && e.pct > 0 ? { pct: e.pct, of: e.pctOf === "tm" ? "tm" : "1rm" } : null);
export function formFor(e: Any | null): ExForm {
  const p = pctSpecOf(e);
  return {
    name: e ? String(e.name || "") : "", sets: e ? String(e.sets ?? "") : "3", reps: e ? String(e.reps ?? "") : "8-10",
    rpe: e ? String(e.rpe ?? "") : "",
    weight: p ? Math.round(p.pct * 100) + "%" + (p.of === "tm" ? " TM" : "") : e && e.weight != null ? String(e.weight) : "",
    ramp: e && Array.isArray(e.rpes) ? e.rpes.join(", ") : "",
    restLo: e && Array.isArray(e.rest) ? String(e.rest[0]) : "", restHi: e && Array.isArray(e.rest) ? String(e.rest[1]) : "",
    superset: !!(e && e.superset), note: e ? String(e.note ?? "") : "",
  };
}
/* The fields the form does not show are carried across, as the web does; rest, superset and
   the ramp are NOT carried, because the form shows them. tech, alt and the side rule have no
   control on the phone yet, so they are carried too (the web reads them off its form). */
const CARRIED = ["slotKind", "supersetEnd", "warmups", "warmupNote", "sideMode", "incr", "imported", "rampIn",
  "tech", "alt", "altPick", "cross", "uni"];
export function exFromForm(f: ExForm, old: Any | null): Any | null {
  const name = f.name.trim();
  if (!name) return null;
  const ne: Any = { name, sets: Math.max(1, parseInt(f.sets, 10) || 3), reps: f.reps.trim(), rpe: f.rpe.trim(), weight: null, note: f.note.trim() };
  const raw = f.weight.trim();
  const p = parsePctSpec(raw);
  if (p) { ne.pct = p.pct; ne.pctOf = p.of; }
  else if (raw !== "" && isFinite(parseFloat(raw))) ne.weight = parseFloat(raw);
  const lo = parseInt(f.restLo, 10), hi = parseInt(f.restHi, 10);
  if (lo > 0 && hi > 0) ne.rest = [Math.min(lo, hi), Math.max(lo, hi)];
  if (f.superset) ne.superset = true;
  if (old) CARRIED.forEach((k) => { if (old[k] !== undefined) ne[k] = clone(old[k]); });
  const ramp = f.ramp.split(/[,\s]+/).map((x) => parseFloat(x)).filter((x) => isFinite(x) && x > 0 && x <= 10);
  if (ramp.length) {
    const r = ramp.slice(0, ne.sets);
    while (r.length < ne.sets) r.push(r[r.length - 1]);
    ne.rpes = r;
    const lo2 = Math.min(...r), hi2 = Math.max(...r);
    ne.rpe = lo2 === hi2 ? String(lo2) : lo2 + "-" + hi2;
  }
  return ne;
}
/* The engine's planDiff: what differs between two versions of an exercise, its alternating
   partner included; a load is said in `unit`. */
const UNITS: Record<string, ReturnType<typeof createEngine>> = {};
export function planDiff(a: Any, b: Any, unit: string): Any[] {
  const k = unit === "kg" ? "kg" : "lb";
  if (!UNITS[k]) { UNITS[k] = createEngine({}); UNITS[k].setState({ prefs: { units: k } } as State); }
  return UNITS[k].planDiff(a, b);
}

export type ExResult = { ok: true; state: State } | { ok: false; why: "name" | "dupe" | "gone" };
/* Add (idx < 0) or edit one exercise of a day. The name of an exercise already in the plan
   stays: a rename sweeps the logged history and the alias table on the web, and is not on
   the phone yet. */
export function saveExercise(st: State, wid: string, idx: number, f: ExForm, now: number): ExResult {
  const next: Any = clone(st);
  next.program = next.program || {};
  const list: Any[] = (next.program[wid] = Array.isArray(next.program[wid]) ? next.program[wid] : []);
  const isNew = idx < 0;
  const old = isNew ? null : list[idx];
  if (!isNew && !old) return { ok: false, why: "gone" };
  const ne = exFromForm(isNew ? f : { ...f, name: String(old.name) }, old);
  if (!ne) return { ok: false, why: "name" };
  /* the phone refuses a second exercise of the same name on a day; the web does not ask */
  if (isNew && list.some((x) => x && nrm(x.name) === nrm(ne.name))) return { ok: false, why: "dupe" };
  /* the web's Save from here: the photograph, the write, the row in the log */
  onState(next, now, (e) => e.commitExEdit(wid, isNew ? -1 : idx, old, ne));
  return { ok: true, state: next };
}
export function removeExercise(st: State, wid: string, idx: number, now: number): ExResult {
  const next: Any = clone(st);
  const list: Any[] = (next.program && next.program[wid]) || [];
  if (!list[idx]) return { ok: false, why: "gone" };
  onState(next, now, (e) => e.removePlanEx(wid, idx));
  return { ok: true, state: next };
}
/* The engine's moveEx, then (the phone only) a photograph of where it sat on the row it
   wrote, so "Put back" can undo a reorder. */
export function moveExercise(st: State, wid: string, idx: number, dir: -1 | 1, now: number): ExResult {
  const next: Any = clone(st);
  const arr: Any[] = (next.program && next.program[wid]) || [];
  const j = idx + dir;
  if (!arr[idx] || j < 0 || j >= arr.length) return { ok: false, why: "gone" };
  const name = arr[idx].name;
  onState(next, now, (e) => {
    const n0 = Array.isArray(next.planLog) ? next.planLog.length : 0;
    const last0 = n0 ? next.planLog[n0 - 1] : null;
    e.moveEx(wid, idx, dir);
    const log: Any[] = next.planLog || [];
    const row = log[log.length - 1];
    if (row && row !== last0 && row.kind === "move") row.undo = [e.planSnapPos(wid, name, idx)];
  });
  return { ok: true, state: next };
}

/* ---- the split (index.html switchSplit, setSplitLayout, buildCustomSplit) ---- */
export function switchSplitTo(st: State, id: string, now: number): State {
  return withEngine(st, now, (e) => e.switchSplit(id)).state;
}
export const splitNameOf = (st: State, now = Date.now()): string => withEngine(st, now, (e) => e.splitName()).result;
export function currentSplitOf(st: State, now = Date.now()): Any { return withEngine(st, now, (e) => e.currentSplit()).result; }

/* A split of your own: nDays training days, nRests rests, days named as given. The program keeps
   every day whose id is the same (day1, day2 ...) and starts the others empty; the cycle restarts.
   What the web does for a split it builds (adoptBuiltPlan / aiUsePlan) minus the exercises. */
export function customSplitFrom(st: State, nDays: number, nRests: number, names: string[], now: number): State {
  const split = withEngine(st, now, (e) => e.buildCustomSplit(nDays, nRests, names)).result;
  const next: Any = clone(st);
  const old = next.program || {};
  const program: Any = { finisher: Array.isArray(old.finisher) ? old.finisher : [] };
  split.days.forEach((d: Any) => { program[d.id] = Array.isArray(old[d.id]) && old[d.id].length ? old[d.id] : []; });
  next.customSplit = split; next.splitId = null; next.program = program;
  delete next.splitLayout;
  next.pointer = 0; next.cycleDone = []; next.cycleStart = now; next.restDays = []; next.cycleManual = true;
  logPlanChange(next, now, "programme", null, split.name,
    ["Schedule changed to " + split.name, "Rotation is now " + split.days.map((d: Any) => d.name).join(" → ")],
    { note: "Logged workouts were not affected." });
  return withEngine(next, now, () => 0).state;
}
export function layoutNow(st: State, now = Date.now()): string[] {
  const sp = currentSplit_(st, now);
  return (sp.layout && sp.layout.length ? sp.layout : sp.days.map((d: Any) => d.id)).slice();
}
const currentSplit_ = (st: State, now: number) => currentSplitOf(st, now);
const shortOf = (sp: Any, k: string) => (k === "rest" ? "rest" : ((sp.days.find((d: Any) => d.id === k) || {}).short || k));
export type LayoutResult = { ok: true; state: State } | { ok: false };
export function setLayout(st: State, list: string[], said: string, now: number): LayoutResult {
  const before = layoutNow(st, now);
  const w = withEngine(st, now, (e) => e.setSplitLayout(list));
  if (!w.result) return { ok: false };
  const sp = withEngine(w.state, now, (e) => e.currentSplit()).result;
  logPlanChange(w.state, now, "schedule", null, "Rest days",
    [before.map((k) => shortOf(sp, k)).join(" → ") + "  ⇒  " + list.map((k) => shortOf(sp, k)).join(" → ")], { note: said });
  return { ok: true, state: w.state };
}
export function resetLayout(st: State, now: number): State {
  const before = layoutNow(st, now);
  const w = withEngine(st, now, (e) => e.clearSplitLayout());
  const sp = withEngine(w.state, now, (e) => e.currentSplit()).result;
  logPlanChange(w.state, now, "schedule", null, "Rest days", [before.map((k) => shortOf(sp, k)).join(" → ")], { note: "Put back to the schedule the plan arrived with." });
  return w.state;
}
export const layoutEdited = (st: State): boolean => !!(st as Any).splitLayout;

/* ---- history (index.html planRevert) ---- */
export function revertChange(st: State, at: number, now: number): { state: State; res: { ok: boolean; done?: number; missing?: number; why?: string } } {
  const w = withEngine(st, now, (e) => e.planRevert(at));
  return { state: w.state, res: w.result };
}
