/* A MOVEMENT'S MAX AND TRAINING MAX (index.html openMaxSheet).
   The reading and the save are the engine's own: maxStore and setMaxFor hold the one-rep max, tmFor and
   setTmFor the training max a percentage plan runs on, est1RM turns a set into a max, and bestEverFor is
   the log's own estimate. What is copied from the web is the order of the writes in the Save handler,
   which no engine function wraps. */
import type { State } from "@element26/core";
import { withEngine } from "../today/rest";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface MaxRead {
  unit: string;
  cur: string;               // the one-rep max somebody stated, as typed ("" when none)
  est: number | null;        // the log's best estimate, to the half unit
  estSay: string;
  wantsTm: boolean;          // the plan runs this lift on a training max
  tmSet: string;             // the training max somebody stated ("" when it is the default)
  tmNow: string;             // what it stands at now, for the placeholder
  tmPct: number;             // the default's share of the max, as a percent
  tmStep: string;            // what it goes up each cycle
}
export function maxRead(st: State, now: number, name: string): MaxRead {
  return withEngine(st, new Date(now), (e: Any): MaxRead => {
    const cur = e.maxStore()[e.nrm(name)];
    let wantsTm = false;
    try { wantsTm = !!e.tmWanted(name); } catch { wantsTm = false; }
    const tm = wantsTm ? e.tmFor(name) : null;
    const b = e.bestEverFor(name);
    const est = b && b.max1RM > 0 ? Math.round(b.max1RM * 2) / 2 : null;
    return {
      unit: e.unitWord(), cur: cur && cur.w != null ? String(cur.w) : "", est, estSay: est != null ? e.fmtLoad(est) : "",
      wantsTm, tmSet: tm && tm.src === "set" ? String(tm.w) : "", tmNow: tm ? String(tm.w) : "",
      tmPct: Math.round(e.TM_DEFAULT * 100), tmStep: wantsTm ? e.fmtLoad(e.tmStepFor(name)) : "",
    };
  }).result;
}
/* "Work it out": a set typed in by hand is taken as a set to failure, which is what the one definition of an
   e1RM wants. null when the weight or the reps are not numbers. */
export function maxWorkOut(st: State, now: number, w: string, r: string): { max: number; said: string } | null {
  return withEngine(st, new Date(now), (e: Any) => {
    const e1 = e.est1RM(parseFloat(w), parseFloat(r));
    if (!(e1 > 0)) return null;
    const m = Math.round(e1 * 2) / 2;
    return { max: m, said: e.fmtLoad(parseFloat(w)) + " \u00d7 " + parseInt(r, 10) + " works out at about " + e.fmtLoad(m) };
  }).result;
}
/* Save. `maxText` empty goes back to the log's estimate. `tmText` is null when the plan has no training max
   for this lift (no box), "" for "keep it at the default". Returns null for a number that is not one. */
export function maxSave(st: State, now: number, name: string, maxText: string, tmText: string | null): { state: State; said: string } | null {
  const v = maxText.trim();
  const tv = tmText == null ? null : tmText.trim();
  const bad = (t: string) => t !== "" && !(parseFloat(t) > 0);
  if (bad(v) || (tv != null && bad(tv))) return null;
  const r = withEngine(st, new Date(now), (e: Any) => {
    e.setMaxFor(name, v === "" ? 0 : v);
    if (tv != null) {
      const was = e.tmStore()[e.nrm(name)];
      /* Stated by hand, so the cycle count starts from here: a TM somebody has just corrected has not earned
         an increase for the cycle it is being corrected in. */
      e.setTmFor(name, tv === "" ? 0 : tv,
        tv === "" ? null : { cycle: e.waveCycleOf(e.programWeek()), src: "set", readAt: (was && was.readAt) || now });
    }
    return v === "" ? "Back to the estimate from your log" : name + " max set to " + e.fmtLoad(parseFloat(v));
  });
  return { state: r.state, said: r.result };
}
