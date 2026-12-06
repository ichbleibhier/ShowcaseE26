/* PLAN EDITING ON THE PHONE (lane C). Pure functions: state in, new state out, the input never
   touched. The rules the web has in the shared engine (switchSplit, setSplitLayout,
   buildCustomSplit, planRevert) are called on a COPY of the state, as lib/unitswitch.ts does,
   and the caller stores the result with AppState.replaceState.

   Where the web has no engine function (the exercise editor's save, remove and move, and
   the plan log row they write) this writes the same fields the web writes, from index.html
   openExEditor / moveEx / logPlanChange / planDiff / planSnapOne. handoff/lanes/C.md lists them. */
import { createEngine, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const nrm = (n: unknown) => String(n == null ? "" : n).trim().toLowerCase().replace(/\s+/g, " ");
const dayKey = (at: number) => new Date(at).toLocaleDateString("en-CA");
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

/* ---- the plan log (index.html logPlanChange) ---- */
const PLAN_DUPE_MS = 10 * 60 * 1000;
export function planChangeIsNoOp(changes: Any[] | undefined): boolean {
  const list = (changes || []).map((c) => String(c == null ? "" : c));
  if (!list.length) return false;
  return list.every((c) => {
    const m = c.match(/^\s*(.+?)\s*(?:→|->)\s*(.+?)\s*$/);
    if (!m) return false;
    const a = m[1].trim(), b = m[2].trim();
    if (a === b) return true;
    const na = parseFloat(a), nb = parseFloat(b);
    return isFinite(na) && isFinite(nb) && Math.abs(na - nb) < 0.0001;
  });
}
export function logPlanChange(st: Any, now: number, kind: string, wid: string | null, name: string, changes: Any[], extra?: Any) {
  if (!Array.isArray(st.planLog)) st.planLog = [];
  if (planChangeIsNoOp(changes)) return;
  const sig = kind + "|" + (wid || "") + "|" + String(name || "") + "|" + JSON.stringify(changes || []);
  for (let i = st.planLog.length - 1; i >= 0; i--) {
    const r = st.planLog[i];
    if (!r || now - (r.at || 0) > PLAN_DUPE_MS) break;
    if ((r.kind + "|" + (r.wid || r.day || "") + "|" + String(r.name || "") + "|" + JSON.stringify(r.changes || [])) === sig) return;
  }
  st.planLog.push(Object.assign({ at: now, date: dayKey(now), day: wid, kind, name: String(name || ""), changes: changes || [] }, extra || {}));
  if (st.planLog.length > 500) st.planLog = st.planLog.slice(-500);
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
const PLAN_FIELDS: [string, string][] = [["name", "name"], ["sets", "sets"], ["reps", "rep range"], ["rpe", "target RPE"], ["weight", "starting weight"], ["note", "note"]];
function fieldVal(e: Any, k: string, unit: string): string {
  if (!e) return "";
  if (k === "weight") {
    const p = pctSpecOf(e);
    if (p) return Math.round(p.pct * 100) + "% of " + (p.of === "tm" ? "training max" : "1RM");
    return e.weight == null || e.weight === "" ? "bodyweight" : String(e.weight) + " " + unit;
  }
  return String(e[k] == null ? "" : e[k]).trim();
}
export function planDiff(a: Any, b: Any, unit: string): Any[] {
  const out: Any[] = [];
  PLAN_FIELDS.forEach(([k, label]) => {
    const x = fieldVal(a, k, unit), y = fieldVal(b, k, unit);
    if (x !== y) out.push({ field: label, key: k, from: x, to: y });
  });
  return out;
}
/* index.html planSnapOne / planSnapAdd / planSnapGone: photographed before the write. */
const UNDO_FIELDS = ["name", "sets", "reps", "rpe", "rpes", "weight", "rest", "note", "rebuild"];
const snapOne = (wid: string, e: Any, keyAfter: string) => {
  const row: Any = { wid, key: keyAfter || e.name, f: {} };
  UNDO_FIELDS.forEach((k) => { const v = e[k]; row.f[k] = v === undefined ? null : v && typeof v === "object" ? clone(v) : v; });
  return row;
};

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
  if (isNew && list.some((x) => x && nrm(x.name) === nrm(ne.name))) return { ok: false, why: "dupe" };
  const unit = unitName(st);
  const diff = isNew ? [] : planDiff(old, ne, unit);
  const undo = isNew ? [{ wid, key: ne.name, added: true }] : [snapOne(wid, old, ne.name)];
  if (isNew) list.push(ne); else list[idx] = ne;
  if (isNew) logPlanChange(next, now, "add", wid, ne.name, [], { spec: ne.sets + " × " + (ne.reps || "?") + (ne.rpe ? " at RPE " + ne.rpe : ""), undo });
  else if (diff.length) logPlanChange(next, now, "edit", wid, ne.name, diff, { undo });
  return { ok: true, state: next };
}
export function removeExercise(st: State, wid: string, idx: number, now: number): ExResult {
  const next: Any = clone(st);
  const list: Any[] = (next.program && next.program[wid]) || [];
  const gone = list[idx];
  if (!gone) return { ok: false, why: "gone" };
  list.splice(idx, 1);
  logPlanChange(next, now, "remove", wid, gone.name, [], { undo: [{ wid, gone: clone(gone), at: idx }] });
  return { ok: true, state: next };
}
export function moveExercise(st: State, wid: string, idx: number, dir: -1 | 1, now: number): ExResult {
  const next: Any = clone(st);
  const arr: Any[] = (next.program && next.program[wid]) || [];
  const j = idx + dir;
  if (!arr[idx] || j < 0 || j >= arr.length) return { ok: false, why: "gone" };
  const name = arr[idx].name;
  [arr[idx], arr[j]] = [arr[j], arr[idx]];
  logPlanChange(next, now, "move", wid, name, [], { dir, pos: j + 1, of: arr.length, undo: [{ wid, key: name, pos: idx }] });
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
