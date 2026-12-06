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
/* What one set asks for, from the web's setPrescription (index.html setTagHTML and the row's
   placeholders): the reps to aim at (a wave's week, a percentage, a rebuild's restart), the
   effort target, the load a waved or percentage set wants, "of 12" on a rebuild, and the
   line above the row (a technique, "Stop at 8" for the side being matched, or why). */
export interface SetRx { reps: string | null; rpe: string | null; load: number | null; of: number | null; match: number | null; tag: string; why: string }
export interface CardView { tip: Run[]; warmKind: string | null; warm: WarmRung[]; prs: (string | null)[]; rest: RestWindow | null; rx: SetRx[] }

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
      /* every set as the web keeps it: a pair's sides, the rest after it, a note */
      const sets = x.sets.map((s) => { const c = JSON.parse(JSON.stringify(s)); c.done = !!s.done; if (!s.at) delete c.at; return c; });
      const note = x.unote ? { unote: x.unote } : {};
      /* the row the web built at Start, when this workout has it (lib/workout.ts startWorkout) */
      if (x.frozen) return { ...JSON.parse(JSON.stringify(x.frozen)), name: x.name, planKey: (x.frozen.planKey as string) || k + "#" + n, ...note, sets };
      const row: Record<string, unknown> = {
        name: x.name, reps: x.plan.reps, rpe: x.plan.rpe, note: x.plan.note, planWeight: x.plan.weight, planKey: k + "#" + n,
        warm: safe(() => e.warmupKindFor(planList as any, i), null) || undefined,
        ...note, sets,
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
      /* a pair carries no numbers at the top, so the badge is asked of plain sets only */
      const prs = en.sets.map((st: any, si: number) => st.done && !st.sides ? safe(() => E.detectPR(x.name, st, ei, si), null) || null : null);
      let last = -1;
      en.sets.forEach((st: any, si: number) => { if (st.done && (last < 0 || (st.at || 0) >= (en.sets[last].at || 0))) last = si; });
      const t = last >= 0 ? safe(() => E.restTargetFor(en, en.sets[last]), null) : null;
      const rest = t && Array.isArray(t.ideal) ? { lo: t.ideal[0], hi: t.ideal[1], why: String(t.why || ""), band: String(t.band || "") } : null;
      const tip = htmlRuns(safe(() => E.overloadTipHTML(active.workoutId, en, false, occ), ""));
      const rx = en.sets.map((_: any, si: number) => toRx(safe(() => E.setPrescription(en, si), null), safe(() => E.rpeTargetFor(en, si), null)));
      return { tip, warmKind, warm, prs, rest, rx };
    });
  }
  /* The rest window after set si of row ei (the web's restTargetFor), for the running clock. */
  restFor(state: State, active: ActiveWorkout, unit: string, ei: number, si: number): RestWindow | null {
    this.load(state, active, unit);
    const en = (this.doc as any).active.entries[ei];
    if (!en || !en.sets[si]) return null;
    const t = safe(() => this.engine.restTargetFor(en, en.sets[si]), null);
    return t && Array.isArray(t.ideal) ? { lo: t.ideal[0], hi: t.ideal[1], why: String(t.why || ""), band: String(t.band || "") } : null;
  }
}
function toRx(r: any, rpeTarget: unknown): SetRx {
  const str = (v: unknown) => (v == null || v === "" ? null : String(v));
  const out: SetRx = { reps: null, rpe: str(rpeTarget), load: null, of: null, match: null, tag: "", why: "" };
  if (!r) return out;
  out.reps = str(r.reps);
  if (r.rpe != null) out.rpe = String(r.rpe);
  out.load = typeof r.load === "number" && isFinite(r.load) ? r.load : null;
  out.of = r.rebuild && r.rebuild.top != null ? Number(r.rebuild.top) : null;
  out.match = r.match != null ? Number(r.match) : null;
  out.why = r.why ? String(r.why) : "";
  /* index.html setTagHTML, in its words */
  const bits: string[] = [];
  if (r.techLabel) bits.push(String(r.techLabel) + (r.techDetail ? ". " + String(r.techDetail) : ""));
  if (r.match != null) bits.push(`Stop at ${r.match}` + (r.why ? `, even if you have more in you: ${r.why}, the side setting the number` : ""));
  else if (r.why) bits.push(String(r.why));
  out.tag = bits.join(". ");
  return out;
}

/* m:ss, as the web's fmtClock writes a rest. */
export const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
