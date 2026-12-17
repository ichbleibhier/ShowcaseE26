/* RETURN FROM A BREAK ("RAMP-BACK") ON THE PHONE.

   Every rule here is the shared engine's, which is the web app's own code: how long you
   were away, what tier that earns, what the plan looks like, what a finished session does
   to it, and the sentences the sheet says. Nothing in this file decides anything — it runs
   the engine on a copy of the state and hands the copy back for AppState.replaceState, the
   same shape as ui/today/rest.ts and ui/today/due.ts.

   The screens are the phone's own (./RampBack.tsx). The words are not: rmpLede, rmpPitch
   and rmpPreview come from the engine so that the phone and the web cannot end up
   describing the same plan differently. */
import type { State } from "@element26/core";
import { withEngine } from "../today/rest";

export interface RampOffer {
  days: number;
  tier: number;
  trigger: string;            // "global" | "muscleGroup"
  key: string;                // the break this offer is about; declining stores it
  lede: string;
  pitch: string;
  fresh: boolean;             // a plan was running and this break ended it
}
export interface RampNow {
  week: number;
  of: number;
  tier: number;
  preview: string;
  reason: string;
}
export interface RampGroup { g: string; name: string }

const safe = <T,>(f: () => T, d: T): T => { try { return f(); } catch { return d; } };

/* IS THERE AN OFFER TO MAKE? A break that happened during a plan ends that plan and is
   offered fresh, which is the engine's rmpBreakDuringRamp; otherwise it is the ordinary
   once-per-break reading. Null means say nothing, which is the usual answer. */
export function rampOffer(st: State, now: Date): { state: State; offer: RampOffer | null } {
  const { state, result } = withEngine(st, now, (e) => {
    const during = safe(() => e.rmpBreakDuringRamp(), null);
    const d = during || safe(() => e.rmpShouldPrompt(), null);
    if (!d) return null;
    return {
      days: d.days, tier: d.tier, trigger: d.trigger, key: d.key,
      lede: safe(() => e.rmpLede(d), ""), pitch: safe(() => e.rmpPitch(d), ""),
      fresh: !!during,
    } as RampOffer;
  });
  /* A break found mid-plan has already ended that plan on the copy, so the copy is handed
     back whether or not the offer is taken up. */
  return { state, offer: result };
}

/* The plan that is running, if one is. */
export function rampNow(st: State, now: Date): RampNow | null {
  const { result } = withEngine(st, now, (e) => {
    if (!safe(() => e.rmpActive(), false)) return null;
    const p: any = (e.getState() as any).ramp;
    return {
      week: Math.min(safe(() => e.rmpWeek(), 1), p.weeks || 1),
      of: p.weeks || 1, tier: p.tier,
      preview: safe(() => e.rmpPreview(p), ""),
      reason: p.reason || "unspecified",
    } as RampNow;
  });
  return result;
}

/* What accepting would commit you to, worked out before you accept it. */
export function rampPreview(st: State, now: Date, reason: string, excluded: string[]): string {
  const { result } = withEngine(st, now, (e) => {
    const d = safe(() => e.rmpDetect(), null);
    if (!d) return "";
    const plan = safe(() => e.rmpBuild(d, reason, excluded), null);
    return plan ? safe(() => e.rmpPreview(plan), "") : "";
  });
  return result;
}

/* The muscles the injury branch offers to leave out, named as the app names them. */
export function rampGroups(st: State, now: Date): RampGroup[] {
  const { result } = withEngine(st, now, (e) => {
    const G: any = (e as any).GROUPS || {};
    return Object.keys(G).map((g) => ({ g, name: safe(() => e.gName(g), g) }));
  });
  return result;
}

/* YES. The plan is built and started on the copy; the copy is what the app then holds. */
export function rampAccept(st: State, now: Date, reason: string, excluded: string[]): { state: State; started: boolean } {
  const { state, result } = withEngine(st, now, (e) => {
    const d = safe(() => e.rmpDetect(), null);
    if (!d) return false;
    const plan = safe(() => e.rmpBuild(d, reason, excluded), null);
    if (!plan) return false;
    return safe(() => e.rmpStart(plan), false);
  });
  return { state, started: !!result };
}

/* NO, AND NOT AGAIN FOR THIS BREAK. Nothing else changes: this is the answer that leaves
   every target exactly as it was. */
export function rampDecline(st: State, now: Date, key: string): State {
  return withEngine(st, now, (e) => { (e.getState() as any).rampShown = key; }).state;
}

/* Back to the usual targets, at once. */
export function rampStop(st: State, now: Date): State {
  return withEngine(st, now, (e) => { e.rmpEnd("endedEarly"); }).state;
}

/* Called where the app ticks over, so a plan can finish on its own rather than waiting
   for somebody to open the right screen. Returns null when nothing changed, so the caller
   only writes when there is something to write. */
export function rampTick(st: State, now: Date): State | null {
  const before = (st as any)?.ramp?.status || null;
  const { state } = withEngine(st, now, (e) => { e.rmpTick(); });
  const after = (state as any)?.ramp?.status || null;
  return before === after ? null : state;
}

/* THE TARGET LINE ON AN EXERCISE, while a plan is running: what this session asks for and
   what you used to do, so a lighter number on the screen is never a mystery. The web's
   rmpLineHTML; the numbers are written by the engine into the session row (entry.rampBack)
   and only the words are made here. */
export interface RampLine { head: string; say: string }
export function rampEntryLine(st: State, now: Date, entry: any): RampLine | null {
  const r = entry && entry.rampBack;
  if (!r) return null;
  const bits: string[] = [];
  /* a planned row carries `weight`; once the session has started the same number is `planWeight` */
  const w = entry.weight != null && entry.weight !== "" ? entry.weight : entry.planWeight;
  const load = (v: number) => withEngine(st, now, (e) => safe(() => e.fmtLoad(v), String(v))).result;
  if (r.usual != null && w != null && w !== "") bits.push("Target " + load(parseFloat(String(w))) + " \u00b7 usual " + load(r.usual));
  else if (r.repsFrom) bits.push("Target " + String(entry.reps) + " reps \u00b7 usual " + r.repsFrom);
  if (r.rir) bits.push("Stop about " + r.rir + " reps before failure");
  if (!bits.length) return null;
  return { head: "Ramp-Back" + (r.of > 1 ? " \u00b7 week " + r.week + " of " + r.of : ""), say: bits.join(" \u00b7 ") };
}

/* An exercise the plan covers but has no pre-break number for says so, rather than showing
   a normal target among ramped ones with nothing to explain it (the web's rmpNoBaselineHTML). */
export function rampNoBaseline(st: State, now: Date, entry: any): boolean {
  if (!entry || !entry.name || entry.rampBack) return false;
  const { result } = withEngine(st, now, (e) => {
    if (!safe(() => e.rmpActive(), false)) return false;
    if (!safe(() => e.rmpCovers(entry.name), false)) return false;
    const p: any = (e.getState() as any).ramp;
    const key = safe(() => e.nrm(entry.name), entry.name);
    return !(p && p.baselines && p.baselines[key]);
  });
  return result;
}

/* Is this exercise one the running plan is ramping? False for a muscle group left out on
   the injury step, which is how "it keeps its normal targets" is proved. */
export function rampCovers(st: State, now: Date, name: string): boolean {
  return withEngine(st, now, (e) => safe(() => e.rmpActive() && e.rmpCovers(name), false)).result;
}

/* THE CLOCK STARTS AT THE FIRST SESSION RUN UNDER THE PLAN, not at the day it was
   accepted (engine rmpWeek / rmpFirstSession). Called where a workout begins, on both
   screens that begin one. Null means nothing to write, which is the usual answer. */
export function rampFirstSession(st: State, now: Date): State | null {
  const p: any = (st as any)?.ramp;
  if (!p || p.status !== "active" || p.firstSessionAt) return null;
  return withEngine(st, now, (e) => { e.rmpFirstSession(); }).state;
}
