/* RELEVANT TO YOUR TRAINING (lane FG): the web's researchPicks / researchSignals, from the shared engine. Worked
   out here, on the phone, from the log it already holds, after the anonymous feed has arrived: nothing about
   the reader is sent anywhere. At most three, each with the sentence that says why. Off when Settings >
   Training > "Relevant research picks" is off (the engine reads that switch itself, researchPersonalOn). */
import { createEngine, type State } from "@element26/core";
import type { Paper } from "./model";

export interface Pick { p: Paper; why: string }
export function researchPicksFor(st: State | null, sorted: Paper[], now = Date.now()): Pick[] {
  if (!st || !sorted.length) return [];
  try {
    const e: any = createEngine({}, { nowMs: () => now });
    e.setState(JSON.parse(JSON.stringify(st)));
    const out = e.researchPicks(sorted) || [];
    return out.filter((x: any) => x && x.p && x.p.id).map((x: any) => ({ p: x.p as Paper, why: String(x.why || "") }));
  } catch { return []; }
}
