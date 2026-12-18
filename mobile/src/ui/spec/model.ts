/* THE PRIORITY BLOCK ON THE PHONE (owner, 18 Dec 2026: "do the plan builder").

   Every number and every rule is the web's (index.html spec*, through the engine): which
   muscles can be a priority and why not, what each rest-of-body setting does, the plan's
   starting volumes and ceiling, and the block itself once started. This file only gathers
   what each step of the screen shows, so the screen stays a screen. */
import type { Engine, State } from "@element26/core";
import { readEngine } from "../../lib/engineops";

export type Step = "pick" | "eligible" | "goal" | "rest" | "plan" | "confirm";
export const GOALS: { k: "lose" | "maintain" | "gain"; t: string }[] = [
  { k: "lose", t: "Losing fat" }, { k: "maintain", t: "Maintaining" }, { k: "gain", t: "Gaining" }];
export const SETTING_SAY: Record<string, (ms: string) => string> = {
  FOCUS: (ms) => "Most of your recovery goes to " + ms + ". Everything else is held at about 60% of normal: maintaining, with a little growth.",
  BALANCED: (ms) => ms + " grow faster, and everything else keeps growing at about 80% of normal.",
  KEEP_ALL: (ms) => "Your normal volume everywhere, and " + ms + " climb more slowly for it. Needs good sleep and recovery.",
};
export const r1 = (v: number) => Math.round((Number(v) || 0) * 10) / 10;

export function specView(st: State, now = Date.now()) {
  const e: Engine = readEngine(st);
  let A: unknown = null;
  try { A = e.computeBodyAnalysisAt(now); } catch { A = null; }
  return { e, A, active: e.specActive() };
}
/* The muscles you can pick, each with why not (or its weekly sets now). */
export function pickRows(e: Engine, A: unknown) {
  return e.specAllowedMuscles().map((m) => {
    const el = e.specEligibility(m, A);
    return { m, name: e.gName(m), ok: el.ok, why: el.ok ? r1(e.specBaselineWeekly(m)) + " sets a week now" : (el.miss[0]?.say || "") };
  });
}
export function blockedPair(e: Engine, pick: string[]) {
  const p = pick.length ? e.specPairCheck(pick) : null;
  return { blocked: !!(p && p.blocked), why: (p && p.why) || "", warns: (p && p.warns) || [] };
}
export function ineligible(e: Engine, A: unknown, pick: string[]) {
  return pick.map((m) => ({ m, name: e.gName(m), el: e.specEligibility(m, A) })).filter((x) => !x.el.ok);
}
export function stepsFor(e: Engine, A: unknown, pick: string[]): Step[] {
  return ["pick", ...(ineligible(e, A, pick).length ? ["eligible" as Step] : []), "goal", "rest", "plan", "confirm"] as Step[];
}
