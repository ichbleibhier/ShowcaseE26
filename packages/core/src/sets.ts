/* The side adapter. Ports of index.html: entryPerSide, sideForSet, setSide, sideSets,
   entrySets, isWorkingSet, sessVolume, sessSets. A one-limb set is a PAIR ({sides:{L,R}});
   older sessions alternate one side per set. sideSets() reads both shapes the same way,
   and every count goes through it, as on the web. */
import type { Entry, Session, SetRecord, Side, SideRecord } from "./types.ts";

export interface SideSet {
  pair: number; si: number; side: Side | null; count: number;
  ref: SetRecord | SideRecord; set: SetRecord;
  weight: unknown; reps: unknown; rpe: unknown; done: boolean; gap?: number | null; rest: unknown;
}

export function entryPerSide(en: Entry | null | undefined): boolean {
  if (!en) return false;
  if (en.perSide) return true;
  return (en.sets || []).some((st) => !!st && !!st.sides && !!(st.sides.L || st.sides.R));
}
export function sideForSet(startSide: Side | undefined | null, i: number): Side | null {
  if (!startSide) return null;
  const flip = i % 2 === 1;
  return flip ? (startSide === "R" ? "L" : "R") : startSide;
}
export function setSide(en: Entry | null | undefined, si: number): Side | null {
  if (!en || !en.startSide) return null;
  const st = (en.sets || [])[si];
  if (st && (st.side === "L" || st.side === "R")) return st.side;
  return sideForSet(en.startSide, si);
}
export function sideSets(en: Entry | null | undefined): SideSet[] {
  const out: SideSet[] = [];
  if (!en || !Array.isArray(en.sets)) return out;
  const paired = entryPerSide(en);
  en.sets.forEach((st, si) => {
    if (!st) return;
    if (paired && st.sides) {
      const order: Side[] = en.startSide === "R" ? ["R", "L"] : ["L", "R"];
      const present = order.filter((sd) => st.sides![sd]);
      present.forEach((sd, k) => {
        const v = st.sides![sd] as SideRecord;
        const lastOfPair = k === present.length - 1;
        out.push({ pair: si, si, side: sd, count: 0.5, ref: v, set: st,
          weight: v.weight, reps: v.reps, rpe: v.rpe, done: !!v.done,
          gap: v.gap == null ? null : v.gap, rest: lastOfPair ? st.rest : null });
      });
      return;
    }
    const sd = en.startSide ? setSide(en, si) : null;
    out.push({ pair: si, si, side: sd || null, count: sd ? 0.5 : 1, ref: st, set: st,
      weight: st.weight, reps: st.reps, rpe: st.rpe, done: !!st.done, rest: st.rest });
  });
  return out;
}
export function entrySets(en: Entry | null | undefined): (SetRecord | SideRecord | null)[] {
  if (!en) return [];
  return entryPerSide(en) ? sideSets(en).map((x) => x.ref) : en.sets || [];
}
export function isWorkingSet(st: { reps?: unknown } | null | undefined): boolean {
  return (parseFloat((st && st.reps) as string) || 0) > 0;
}
export function sessVolume(s: Session): number {
  return (s.entries || []).reduce((t, e) =>
    t + sideSets(e).reduce((u, x) => u + (parseFloat(x.weight as string) || 0) * (parseFloat(x.reps as string) || 0), 0), 0);
}
export function sessSets(s: Session): number {
  return (s.entries || []).reduce((t, e) => t + entrySets(e).filter((x) => x && x.reps).length, 0);
}
