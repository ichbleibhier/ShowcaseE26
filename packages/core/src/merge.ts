/* Merging two copies of the log. Ports of index.html: mergeSessions, mergePlanLog. The
   newest edit of a session wins, deletions (tombstones) win over everything. */
import type { PlanLogItem, Session } from "./types.ts";

export function mergeSessions(localArr: Session[], remoteArr: Session[], tomb: Set<string>): Session[] {
  const byId = new Map<string, Session>();
  const consider = (s: Session) => {
    if (tomb.has(s.id)) return;
    const prev = byId.get(s.id);
    if (!prev) { byId.set(s.id, s); return; }
    const t = s.edited || s.finishedAt || 0;
    const pt = prev.edited || prev.finishedAt || 0;
    if (t >= pt) byId.set(s.id, s);
  };
  localArr.forEach(consider);
  remoteArr.forEach(consider);
  return [...byId.values()].sort((a, b) => (a.startedAt as number) - (b.startedAt as number));
}
export function mergePlanLog(localArr?: PlanLogItem[] | null, remoteArr?: PlanLogItem[] | null): PlanLogItem[] {
  const byKey = new Map<string, PlanLogItem>();
  [...(localArr || []), ...(remoteArr || [])].forEach((c) => {
    if (!c || !c.at) return;
    byKey.set(c.at + "|" + c.kind + "|" + (c.day || "") + "|" + (c.name || ""), c);
  });
  return [...byKey.values()].sort((a, b) => a.at - b.at).slice(-500);
}
/* index.html mergeSchedLog (lane AS): append-only rows with unique ids, merged as a union by id. */
export interface SchedRowLike { id?: string; at?: number; [k: string]: unknown }
export function mergeSchedLog(localArr?: SchedRowLike[] | null, remoteArr?: SchedRowLike[] | null): SchedRowLike[] {
  const byId = new Map<string, SchedRowLike>();
  [...(localArr || []), ...(remoteArr || [])].forEach((r) => { if (r && r.id && !byId.has(r.id)) byId.set(r.id, r); });
  return [...byId.values()].sort((a, b) => (a.at || 0) - (b.at || 0));
}
