/* PRIORITY BLOCKS (index.html openSpecPage and the spec* family).
   A block of weeks spent pushing one or two muscles while everything else trains at a level you
   choose. It is the largest thing the web app had and the phone did not, and all of its judgement
   is arithmetic the engine already holds: which muscles may be pushed, whether this one has earned
   a block, what two of them cost together, what the body says before you start, what each setting
   would do to the rest of the week, and the plan that comes out of all of it.

   Nothing here decides anything. Every number and every sentence is the engine's; this file is the
   six steps, in order, and the draft that survives a phone ringing halfway through. */
import { createEngine, type Engine, type State } from "@element26/core";
import { withEngine } from "../today/rest";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* ----------------------------------------------------------------- the steps */
/* The web's SPEC_STEPS, minus the ones with nothing to say. "eligible" is skipped when every
   muscle picked has earned a block, which is the common case. */
export type StepName = "pick" | "eligible" | "check" | "rest" | "plan" | "confirm";
export interface Draft { step: number; pick: string[]; setting: string | null; weeks: number; touched: boolean; restarted?: string }

const engineOn = (st: State, now: number): Any => {
  const e = createEngine({});
  e.setClock(() => now);
  e.setState(JSON.parse(JSON.stringify(st || {})));
  return e;
};

/* ------------------------------------------------------------ step 1: which muscles */
export interface MuscleRow { m: string; name: string; ok: boolean; say: string; cost: number }
export interface PickView { rows: MuscleRow[]; shared: string | null; pair: Any | null }

/* The body reading every step shares. The web holds it for a second and a half because
   bodyAnalysis is the expensive call in the file; here a screen reads it once and passes it on. */
export function specView(st: State, now: number, pick: string[]): PickView {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  const allowed: string[] = e.specAllowedMuscles() || [];
  const elig: Record<string, Any> = {};
  allowed.forEach((m) => { elig[m] = e.specEligibility(m, A); });
  /* WHEN EVERY MUSCLE FAILS FOR THE SAME REASON, SAY IT ONCE. A new account fails all fourteen on
     "not enough cycles yet", and fourteen rows saying that is a wall, not fourteen findings. */
  const firsts = allowed.map((m) => (elig[m].ok ? null : String(elig[m].miss[0].say)));
  const shared = firsts.length && firsts[0] && firsts.every((x) => x === firsts[0]) ? String(firsts[0]) : null;
  const rows: MuscleRow[] = allowed.map((m) => {
    const el = elig[m];
    const own = shared ? (el.miss || []).find((x: Any) => x.say !== shared) || null : (el.ok ? null : el.miss[0]);
    const cost = Number((e.SPEC_SYSTEMIC_COST || {})[m]) || 1;
    return { m, name: String(e.gName(m)), ok: !!el.ok, cost,
      say: own ? String(own.say) : `${Math.round(e.specBaselineWeekly(m) * 10) / 10} sets a week now, cost ${cost}` };
  });
  return { rows, shared, pair: pick.length ? e.specPairCheck(pick) : null };
}

/* Which steps this person will actually see, so "step 2 of 5" counts the real ones. */
export function visibleSteps(st: State, now: number, pick: string[]): StepName[] {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  const all: StepName[] = (e.SPEC_STEPS || []) as StepName[];
  return all.filter((k) => (k === "eligible" ? pick.some((m) => !e.specEligibility(m, A).ok) : true));
}

/* --------------------------------------------- steps 2 and 3: what stands in the way */
export interface WarnRow { k: string; say: string }
export function eligibleGaps(st: State, now: number, pick: string[]): Array<{ m: string; name: string; miss: WarnRow[] }> {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  return pick.map((m) => ({ m, name: String(e.gName(m)), miss: (e.specEligibility(m, A).miss || []) as WarnRow[] }))
    .filter((x) => x.miss.length);
}
export function preChecks(st: State, now: number, pick: string[]): WarnRow[] {
  const e = engineOn(st, now);
  return (e.specPreCheck(pick, e.computeBodyAnalysisAt(now)) || []) as WarnRow[];
}

/* ------------------------------------------------- step 4: what everything else does */
export interface SettingRow { setting: string; label: string; from: number; to: number; pct: number; ok: boolean; why: string[]; step: number; ceiling: number }
export function settingRows(st: State, now: number, pick: string[]): SettingRow[] {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  const labels = e.SPEC_SETTING_LABEL || {};
  return (e.specSettingPreview(pick, null, A) || []).map((x: Any) => ({
    setting: String(x.setting), label: String(labels[x.setting] || x.setting),
    from: Number(x.from) || 0, to: Number(x.to) || 0, pct: Number(x.pct) || 0,
    ok: !!x.ok, why: (x.why || []).map(String), step: Number(x.step) || 0, ceiling: Number(x.ceiling) || 0,
  }));
}
export function defaultSetting(st: State, now: number, pick: string[]): string {
  const e = engineOn(st, now);
  return String(e.specDefaultSetting(pick.length, null));
}
export const weekBounds = (st: State, now: number): { min: number; max: number; def: number } => {
  const e = engineOn(st, now);
  return { min: Number(e.SPEC_BLOCK_WEEKS_MIN), max: Number(e.SPEC_BLOCK_WEEKS_MAX), def: Number(e.SPEC_BLOCK_WEEKS) };
};

/* --------------------------------------------------- step 5: the plan that comes out */
export interface PlanRow { m: string; name: string; baseline: number; start: number; sessions: number; mrv: number; days: Any[] }
export interface SpecPlan { plan: Any; rows: PlanRow[]; setting: string; settingLabel: string; weeks: number; step: number;
  ceiling: number; blocked: boolean; pairWhy: string; pairWarns: string[]; othersDown: number }
export function planFor(st: State, now: number, pick: string[], setting: string | null, weeks: number): SpecPlan | null {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  const plan = e.specPlan(pick, A, { setting, weeks });
  if (!plan || !plan.muscles || !plan.muscles.length) return null;
  const rows: PlanRow[] = plan.muscles.map((m: string) => {
    const per = plan.per[m] || {};
    /* specSuggestDays reads st.target, so it is asked with this muscle's own row, never null */
    let days: Any[] = [];
    try { days = e.specSuggestDays(m, per, A) || []; } catch { days = []; }
    return { m, name: String(e.gName(m)), baseline: Number(per.baseline) || 0, start: Number(per.start) || 0,
      sessions: Number(per.sessions) || 0, mrv: Number(per.mrv) || 0, days };
  });
  /* how many of the others come down, which is the price of the block in one number */
  const othersDown = Object.keys(plan.other || {}).filter((m) => (plan.other[m] || 0) < (plan.otherBase[m] || 0)).length;
  return { plan, rows, setting: String(plan.setting),
    settingLabel: String((e.SPEC_SETTING_LABEL || {})[plan.setting] || plan.setting),
    weeks: Number(plan.weeks) || 0, step: Number(plan.step) || 0, ceiling: Number(plan.ceiling) || 0,
    /* one muscle answers with warn: null and no warns; two answer with a list, and a pair that cannot
       be run at all answers with one sentence in `why` instead */
    blocked: !!(plan.pair && plan.pair.blocked), pairWhy: String((plan.pair && plan.pair.why) || ""),
    pairWarns: (((plan.pair && plan.pair.warns) || []) as Any[]).map(String),
    othersDown };
}

/* ------------------------------------------------------------------ starting it */
/* The plan is rebuilt on the engine that writes, because specStart stores the plan object itself.
   Returns null when nothing was started (a blocked pair, or no muscles). */
export function startBlock(st: State, now: number, pick: string[], setting: string | null, weeks: number): { state: State; ok: boolean } {
  const e = engineOn(st, now);
  const A = e.computeBodyAnalysisAt(now);
  const plan = e.specPlan(pick, A, { setting, weeks });
  const b = e.specStart(plan);
  if (b) e.specDraftClear();
  return { state: e.getState(), ok: !!b };
}

/* ------------------------------------------------------- a block that is running */
export interface Running { muscles: string[]; names: string[]; setting: string; settingLabel: string; weeks: number;
  cyclesDone: number; cyclesPlanned: number; paused: boolean; summary: Any }
export function running(st: State, now: number): Running | null {
  const e = engineOn(st, now);
  const b = e.specActive();
  if (!b) return null;
  let summary: Any = null;
  try { summary = e.specSummary(b); } catch { summary = null; }
  return { muscles: (b.muscles || []).slice(), names: (b.muscles || []).map((m: string) => String(e.gName(m))),
    setting: String(b.setting), settingLabel: String((e.SPEC_SETTING_LABEL || {})[b.setting] || b.setting),
    weeks: Number(b.weeks) || 0, cyclesDone: Number(b.cyclesDone) || 0, cyclesPlanned: Number(b.cyclesPlanned) || 0,
    paused: !!b.pausedAt, summary };
}
export const pauseBlock = (st: State, now: number, why: string): State =>
  withEngine(st, new Date(now), (e: Any) => e.specPause(why)).state;
export const resumeBlock = (st: State, now: number): State =>
  withEngine(st, new Date(now), (e: Any) => e.specResume()).state;
export const endBlock = (st: State, now: number, why: string): State =>
  withEngine(st, new Date(now), (e: Any) => e.specEnd(why)).state;
export function changeSetting(st: State, now: number, to: string, why: string): State {
  return withEngine(st, new Date(now), (e: Any) => e.specApplySetting(to, why)).state;
}

/* ------------------------------------------------------------------- the draft */
/* THE ENGINE CANNOT SAVE THIS ONE. Its specDraftSave reads the web's own SPEC_UI, a variable only
   index.html sets, so it is not extracted at all; the shape written here is the web's, field for
   field, so a draft written on the phone reads back on the web and the other way round. Reading it
   back and clearing it ARE the engine's, because both of those only touch the state. */
export function saveDraft(st: State, now: number, d: Draft): State {
  const s: Any = JSON.parse(JSON.stringify(st || {}));
  s.specDraft = { at: now, step: d.step, pick: d.pick.slice(), setting: d.setting, weeks: d.weeks,
    touched: true, cycleStamp: (s.lastCycle && s.lastCycle.end) || 0 };
  return s as State;
}
export function loadDraft(st: State, now: number): Draft | null {
  const e = engineOn(st, now);
  const d = e.specDraftLoad();
  if (!d) return null;
  return { step: Number(d.step) || 0, pick: (d.pick || []).slice(), setting: d.setting ?? null,
    weeks: Number(d.weeks) || Number(e.SPEC_BLOCK_WEEKS), touched: !!d.touched, restarted: d.restarted };
}
export const clearDraft = (st: State, now: number): State =>
  withEngine(st, new Date(now), (e: Any) => e.specDraftClear()).state;
