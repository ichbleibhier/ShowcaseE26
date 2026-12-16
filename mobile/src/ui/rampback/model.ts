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
