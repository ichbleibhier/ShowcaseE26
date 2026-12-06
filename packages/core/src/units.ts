/* Pounds <-> kilos. Ports of index.html: LB_KG, convertLoadValue, convertLoads,
   LB_TO_KG_STEP, stepInUnits. Design and field list: docs/UNIT-CONVERSION.md. */
import type { State } from "./types.ts";

export const LB_KG = 0.45359237;
export type Units = "lb" | "kg";

export function convertLoadValue<T>(v: T, f: number): T {
  if (v == null || (v as unknown) === "") return v;
  const n = typeof v === "number" ? v : parseFloat(v as unknown as string);
  if (!isFinite(n)) return v;
  const x = n * f, step = Math.round(x / 0.05) * 0.05;
  const r = Math.abs(x - step) <= 0.0051 * Math.max(f, 1) ? Math.round(step * 100) / 100 : Math.round(x * 100) / 100;
  return (typeof v === "string" ? String(r) : r) as unknown as T;
}

type Obj = Record<string, any>;
/* Every place a load lives, from the explicit list. Mutates `st`; returns how many values
   changed. Never "every number called w": rebuild.top is reps, lmCal.w is a statistic. */
export function convertLoads(st: State, f: number): number {
  let n = 0;
  const cv = (o: Obj | null | undefined, k: string) => {
    if (o && o[k] != null && o[k] !== "") { const w = convertLoadValue(o[k], f); if (w !== o[k]) { o[k] = w; n++; } }
  };
  const arr = (o: Obj | null | undefined, k: string) => {
    if (o && Array.isArray(o[k])) o[k] = o[k].map((v: unknown) => { const w = convertLoadValue(v, f); if (w !== v) n++; return w; });
  };
  const setLoads = (sets: unknown) => ((sets as Obj[]) || []).forEach((x) => {
    if (!x || typeof x !== "object") return;
    cv(x, "weight");
    if (x.sides) (["L", "R"] as const).forEach((sd) => cv(x.sides[sd], "weight"));
  });
  const entry = (e: Obj) => {
    if (!e || typeof e !== "object") return;
    setLoads(e.sets); cv(e, "planWeight"); cv(e, "bwOn");
    if (e.preConvert) setLoads(e.preConvert.sets);
  };
  const s = st as Obj;
  (s.sessions || []).forEach((x: Obj) => x && (x.entries || []).forEach(entry));
  if (s.active) (s.active.entries || []).forEach(entry);
  Object.values((s.program || {}) as Obj).forEach((day) => Array.isArray(day) && day.forEach((e: Obj) => {
    if (!e || typeof e !== "object") return;
    cv(e, "weight");
    if (e.rebuild) { cv(e.rebuild, "weight"); cv(e.rebuild, "prevWeight"); }
  }));
  Object.values((s.maxes || {}) as Obj).forEach((m) => cv(m, "w"));
  Object.values((s.bodyLog || {}) as Obj).forEach((b) => cv(b, "w"));
  if (s.logFixUndo) (s.logFixUndo.sets || []).forEach((x: Obj) => cv(x, "was"));
  const lr = s.lastReview;
  if (lr) {
    [lr.cur, lr.prev].forEach((c: Obj) => {
      if (!c) return;
      if (c.exTop) Object.keys(c.exTop).forEach((k) => cv(c.exTop, k));
      cv(c.heaviest, "w");
    });
    (lr.stalled || []).forEach((x: Obj) => cv(x, "w"));
    if (lr.cov) (lr.cov.sess || []).forEach((x: Obj) => (x.entries || []).forEach((e: Obj) => { cv(e, "planWeight"); cv(e, "bwOn"); }));
  }
  const p = s.prefs;
  if (p) { ["smithWeight", "barWeight", "dbStep", "dbMax", "stackStep", "plateStep"].forEach((k) => cv(p, k)); arr(p, "plates"); }
  (s.gyms || []).forEach((g: Obj) => { if (!g) return; ["bar", "smith", "plateStep"].forEach((k) => cv(g, k)); arr(g, "plates"); });
  return n;
}

export const LB_TO_KG_STEP: Record<number, number> = { 1.25: 0.5, 2.5: 1.25, 5: 2.5, 10: 5, 20: 10, 25: 10, 45: 20 };
/* The web version reads the unit from global state; here it is an argument. */
export function stepInUnits(lbAmount: number, units: Units): number {
  if (units !== "kg") return lbAmount;
  const m = LB_TO_KG_STEP[lbAmount];
  return m != null ? m : Math.round(lbAmount * 0.4535924 * 4) / 4;
}
