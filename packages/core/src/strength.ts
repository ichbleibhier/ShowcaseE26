/* Strength arithmetic. Ports of index.html: est1RM, repsToFailure, setLoad, e1rmOfSet,
   sizeRtf, sizeE1RM, loadForRepsAt, repsAtLoad. Read the web file for the reasoning; the
   numbers must not drift, and test/parity.test.ts holds them to the web functions. */
import type { SetRecord, SideRecord } from "./types.ts";

export const E1RM_RTF_CAP = 15;
export const SIZE_RTF_CAP = 20;
export const SIZED_JUMP_MAX = 0.2;

const num = (v: unknown): number => parseFloat(v as string) || 0;
const rir = (rpe: number): number => (isFinite(rpe) && rpe > 0 && rpe <= 10 ? Math.max(0, Math.min(4, 10 - rpe)) : 0);

export function est1RM(w: number, repsToFail: number): number {
  if (!(w > 0) || !(repsToFail > 0)) return 0;
  return w * (1 + Math.min(repsToFail, E1RM_RTF_CAP) / 30);
}
export function repsToFailure(st: SetRecord | SideRecord | null | undefined): number {
  const reps = num(st && st.reps);
  if (!(reps > 0)) return 0;
  const rpe = parseFloat((st && st.rpe) as string);
  if (!isFinite(rpe) || rpe <= 0 || rpe > 10) return reps;
  return reps + Math.max(0, Math.min(4, 10 - rpe));
}
export function setLoad(st: SetRecord | SideRecord | null | undefined, add?: number): number {
  const w = num(st && st.weight);
  return w > 0 ? w + (add || 0) : 0;
}
export function e1rmOfSet(st: SetRecord | SideRecord | null | undefined, add?: number): number {
  const w = setLoad(st, add);
  if (!(w > 0)) return 0;
  return est1RM(w, repsToFailure(st));
}
export function sizeRtf(reps: unknown, rpe: number): number {
  return Math.min(num(reps) + rir(rpe), SIZE_RTF_CAP);
}
export function sizeE1RM(w: number, reps: unknown, rpe: number): number {
  const rtf = sizeRtf(reps, rpe);
  return w > 0 && rtf > 0 ? w * (1 + rtf / 30) : 0;
}
export function loadForRepsAt(e1rm: number, reps: number, rpe: number): number {
  if (!(e1rm > 0) || !(reps > 0)) return 0;
  return e1rm / (1 + sizeRtf(reps, rpe) / 30);
}
export function repsAtLoad(e1rm: number, w: number, rpe: number): number {
  if (!(e1rm > 0) || !(w > 0)) return 0;
  return 30 * (e1rm / w - 1) - rir(rpe);
}
