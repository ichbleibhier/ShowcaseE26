/* WHAT THE WEB APP WOULD TELL YOU ABOUT EACH EXERCISE, WORKED OUT BY THE WEB APP'S CODE.

   The engine (packages/core, generated from index.html) answers; this file only hands it
   the phone's workout in the shape the web keeps its own (S.active), and turns answers into
   things a card can draw:
   * tip    — the "Beat" line: last time's best and the move that beats it (overloadTipHTML)
   * warm   — the warm-up ramp this slot earns (warmupKindFor, warmupPlan)
   * prs    — "WEIGHT PR", "REP PR" or "STRENGTH PR" for each ticked set (detectPR)
   * rest   — the rest window after the last ticked set, and why (restTargetFor)

   Positions are kept: entry i and set j here are entry i and set j there, which is what
   detectPR needs to compare a set only against what came before it. */
import { createEngine, todayStr, type Engine, type State } from "@element26/core";
import { htmlRuns, type Run } from "./richtext";
import type { ActiveWorkout } from "./workout";

export interface WarmRung { label: string; reps: string; placeholder: boolean }
export interface RestWindow { lo: number; hi: number; why: string; band: string }
export interface CardView { tip: Run[]; warmKind: string | null; warm: WarmRung[]; prs: (string | null)[]; rest: RestWindow | null }

/* Plan fields the web copies into a session row at Start (index.html planEntry). Used only
   for a workout started before the phone built its rows with the web's own code (frozen). */
const PLAN_FIELDS = ["rpes", "setReps", "setLoads", "setPcts", "amrapLast", "warmups", "warmupNote", "pct", "pctOf",
  "rest", "superset", "supersetEnd", "sideMode"] as const;
const canon = (n: string) => String(n || "").toLowerCase().replace(/\s+/g, " ").trim();
const safe = <T,>(f: () => T, fallback: T): T => { try { const v = f(); return v === undefined ? fallback : v; } catch { return fallback; } };

export function toWebActive(e: Engine, a: ActiveWorkout, unit: string) {
  const planList = a.entries.map((x) => x.plan);
  const seen: Record<string, number> = {};
  return {
    id: "native-active", workoutId: a.workoutId, date: todayStr(new Date(a.startedAt)), startedAt: a.startedAt, unit,
    entries: a.entries.map((x, i) => {
      const k = canon(x.name); const n = seen[k] = (seen[k] ?? -1) + 1;
      const sets = x.sets.map((s) => ({ weight: s.weight, reps: s.reps, rpe: s.rpe, done: !!s.done, ...(s.at ? { at: s.at } : {}) }));
      /* the row the web built at Start, when this workout has it (lib/workout.ts startWorkout) */
      if (x.frozen) return { ...JSON.parse(JSON.stringify(x.frozen)), name: x.name, planKey: (x.frozen.planKey as string) || k + "#" + n, sets };
      const row: Record<string, unknown> = {
        name: x.name, reps: x.plan.reps, rpe: x.plan.rpe, note: x.plan.note, planWeight: x.plan.weight, planKey: k + "#" + n,
        warm: safe(() => e.warmupKindFor(planList as any, i), null) || undefined,
        sets,
      };
      for (const f of PLAN_FIELDS) { const v = (x.plan as any)[f]; if (v !== undefined) row[f] = Array.isArray(v) ? v.slice() : v; }
      return row;
    }),
  };
}

export class Coach {
  private engine: Engine = createEngine({});
  private docFor: State | null = null;
  private doc: State = {};
  /* The training document is copied once per version, because the engine may tidy the
     state it is given (as the web's code does) and the app's copy must stay as stored. */
  private load(state: State, active: ActiveWorkout | null, unit: string) {
    if (state !== this.docFor) { this.docFor = state; this.doc = JSON.parse(JSON.stringify(state || {})); }
    if (!Array.isArray(this.doc.sessions)) this.doc.sessions = [];
    /* The state goes in first: the workout's own shape depends on it (whether a movement
       is a compound, under your renames, decides its warm-up). The engine reads S.active
       live, so setting it after is seen. */
    (this.doc as any).active = null;
    this.engine.setState(this.doc);
    (this.doc as any).active = active ? toWebActive(this.engine, active, unit) : null;
  }
  view(state: State, active: ActiveWorkout, unit: string): CardView[] {
    this.load(state, active, unit);
    const E = this.engine;
    const web = (this.doc as any).active;
    const seen: Record<string, number> = {};
    return active.entries.map((x, ei) => {
      const en = web.entries[ei];
      const k = canon(x.name); const occ = seen[k] = (seen[k] ?? -1) + 1;
      const warmKind: string | null = en.warm || null;
      const warm = warmKind ? safe(() => E.warmupPlan(en, warmKind, { workoutId: active.workoutId, anyDay: false, occ }), [] as any[])
        .map((r: any) => ({ label: String(r.label || ""), reps: r.reps != null ? String(r.reps) : "", placeholder: !!r.placeholder })) : [];
      const prs = en.sets.map((st: any, si: number) => st.done ? safe(() => E.detectPR(x.name, st, ei, si), null) || null : null);
      let last = -1;
      en.sets.forEach((st: any, si: number) => { if (st.done && (last < 0 || (st.at || 0) >= (en.sets[last].at || 0))) last = si; });
      const t = last >= 0 ? safe(() => E.restTargetFor(en, en.sets[last]), null) : null;
      const rest = t && Array.isArray(t.ideal) ? { lo: t.ideal[0], hi: t.ideal[1], why: String(t.why || ""), band: String(t.band || "") } : null;
      const tip = htmlRuns(safe(() => E.overloadTipHTML(active.workoutId, en, false, occ), ""));
      return { tip, warmKind, warm, prs, rest };
    });
  }
}

/* m:ss, as the web's fmtClock writes a rest. */
export const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
