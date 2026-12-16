/* FIXING A PAST SESSION (lane FG). The web's session editor (index.html renderSessEditor and its handlers,
   setEditSaved, and the History card's Delete), cut down to what the phone needs: a set's weight and reps
   (each side of a pair too), a set added or the last one taken off, an exercise removed or moved, the date
   and start time, how long it took, the note, "not a normal day", and deleting the session.

   Every write goes the web's way: the engine runs on a copy of the state, the stored session is changed in
   place there (sessionForEditor), and then what setEditSaved does after any edit is done: `edited` stamped,
   the session's records swept, its grade worked out again, the stall counters replayed from the whole log.
   Nothing here grades or counts anything itself. Each function returns the new state, or null when there
   is nothing to change. */
import { createEngine, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Eng = ReturnType<typeof createEngine>;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function run<R>(st: State, now: number, id: string, fn: (s: Any, e: Eng) => R | false): { state: State; result: R } | null {
  const e = createEngine({});
  e.setClock(() => now);
  e.setState(clone(st || {}) as State);
  const s: Any = e.sessionForEditor(id);
  if (!s) return null;
  const result = fn(s, e);
  if (result === false) return null;
  return { state: e.getState(), result: result as R };
}
/* index.html setEditSaved, without the redraw */
function saved(s: Any, e: Eng, now: number) {
  s.edited = now;
  try { e.sweepSessionPRs(s); } catch { /* as the web: a sweep that fails leaves the rest */ }
  try { s.quality = e.scoreWorkout(s); } catch { /* same */ }
  try { e.rebuildStalls(); } catch { /* same */ }
}
const clean = (v: string): string => {
  const t = String(v ?? "").trim().replace(",", ".");
  if (t === "") return "";
  const n = parseFloat(t);
  return isFinite(n) && n >= 0 ? String(Math.round(n * 100) / 100) : "";
};

export type SetField = "weight" | "reps";
/* one number of one set (or one side of a pair) */
export function setValue(st: State, now: number, id: string, ei: number, si: number, field: SetField, value: string, side?: "L" | "R"): State | null {
  const r = run(st, now, id, (s, e) => {
    const en = (s.entries || [])[ei];
    if (!en || !en.sets || !en.sets[si]) return false;
    const t = side ? e.sideTarget(en, si, side) : en.sets[si];
    const v = field === "reps" ? (clean(value) === "" ? "" : String(Math.round(parseFloat(clean(value))))) : clean(value);
    if (String(t[field] ?? "") === v) return false;
    t[field] = v;
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
/* + set: an empty set on the end; a pair for a one-limb movement (index.html addSetOfKind, normal kind) */
export function addSet(st: State, now: number, id: string, ei: number): State | null {
  const r = run(st, now, id, (s, e) => {
    const en = (s.entries || [])[ei];
    if (!en) return false;
    if (!Array.isArray(en.sets)) en.sets = [];
    if (en.sets.length >= 20) return false;
    if (e.entryPerSide(en)) {
      en.sets.push({});
      const si = en.sets.length - 1;
      const order = e.pairSidesOf(en, si);
      (order.length ? order : ["L", "R"]).forEach((sd) => { const t = e.sideTarget(en, si, sd as "L" | "R"); t.weight = ""; t.reps = ""; t.rpe = ""; });
    } else {
      const set: Any = { weight: "", reps: "", rpe: "", done: false };
      try { e.bwSeedSet(en, set); } catch { /* none */ }
      en.sets.push(set);
    }
    en.setsOwn = true;
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
/* − set: the last one. The screen asks first when it has numbers in it (lastSetHasNumbers). */
export function removeLastSet(st: State, now: number, id: string, ei: number): State | null {
  const r = run(st, now, id, (s, e) => {
    const en = (s.entries || [])[ei];
    if (!en || !Array.isArray(en.sets) || !en.sets.length) return false;
    en.sets.pop();
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
export function lastSetHasNumbers(st: State, id: string, ei: number): boolean {
  const s: Any = (st.sessions || []).find((x) => x.id === id);
  const en = s && s.entries && s.entries[ei];
  if (!en || !en.sets || !en.sets.length) return false;
  const e = createEngine({}); e.setState(clone(st) as State);
  try { return !!e.setPairHasAnything(en, en.sets.length - 1); } catch { const t = en.sets[en.sets.length - 1]; return !!(t.weight || t.reps); }
}
/* the web removes an exercise without a re-grade (its own handler only stamps `edited`); the phone re-grades,
   so the card never shows a grade for sets that are gone */
export function removeEntry(st: State, now: number, id: string, ei: number): State | null {
  const r = run(st, now, id, (s, e) => {
    if (!s.entries || !s.entries[ei]) return false;
    s.entries.splice(ei, 1);
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
/* index.html moveSessEx: order matters for reading it back and for the grade's fatigue read */
export function moveEntry(st: State, now: number, id: string, ei: number, dir: -1 | 1): State | null {
  const r = run(st, now, id, (s, e) => {
    const j = ei + dir;
    if (!s.entries || j < 0 || j >= s.entries.length) return false;
    [s.entries[ei], s.entries[j]] = [s.entries[j], s.entries[ei]];
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
/* When: the date and start time move it, keeping its length; the log is put back in order */
export function moveTo(st: State, now: number, id: string, date: string, hhmm: string): State | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = /^\d{1,2}:\d{2}$/.test(hhmm) ? hhmm.padStart(5, "0") : "12:00";
  const ns = new Date(date + "T" + t).getTime();
  if (!isFinite(ns) || ns > now + 864e5) return null;
  const r = run(st, now, id, (s, e) => {
    const dur = s.finishedAt && s.startedAt ? s.finishedAt - s.startedAt : 0;
    if (s.startedAt === ns && s.date === date) return false;
    s.startedAt = ns; s.finishedAt = ns + dur; s.date = date;
    (e.getState() as Any).sessions.sort((x: Any, y: Any) => (x.startedAt || 0) - (y.startedAt || 0));
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
export function setMinutes(st: State, now: number, id: string, mins: number): State | null {
  if (!(mins > 0 && mins < 600)) return null;
  const r = run(st, now, id, (s, e) => { s.finishedAt = (s.startedAt || now) + Math.round(mins) * 60000; saved(s, e, now); return true; });
  return r && r.state;
}
export function setNote(st: State, now: number, id: string, text: string): State | null {
  const r = run(st, now, id, (s) => {
    const v = String(text || "").trim();
    if ((s.note || "") === v) return false;
    s.note = v; s.edited = now;
    return true;
  });
  return r && r.state;
}
/* "Not a normal day": the web's P2-11 mark, which reaches backwards (suppressFromSession) */
export function markNotNormal(st: State, now: number, id: string, on: boolean): { state: State; say: string } | null {
  const r = run(st, now, id, (s, e) => {
    if (!!s.notRepresentative === on) return false;
    s.edited = now;
    if (on) {
      s.notRepresentative = true;
      const x = e.suppressFromSession(s);
      const bits: string[] = [];
      if (x.reverted) bits.push(x.reverted + " change" + (x.reverted === 1 ? "" : "s") + " put back");
      if (x.flags) bits.push(x.flags + " finding" + (x.flags === 1 ? "" : "s") + " left alone");
      if (x.stuck) bits.push(x.stuck + " that cannot be undone automatically");
      return bits.length ? "Marked. " + bits.join(", ") : "Marked. The app will not learn from this one";
    }
    delete s.notRepresentative;
    e.unsuppressFromSession(s);
    return "A normal session again";
  });
  return r && { state: r.state, say: String(r.result) };
}
/* the History card's Delete: out of the log, onto the tombstone list sync reads, cycle and stalls redone */
export function deleteSession(st: State, now: number, id: string): State | null {
  const e = createEngine({});
  e.setClock(() => now);
  const copy: Any = clone(st || {});
  if (!(copy.sessions || []).some((s: Any) => s.id === id)) return null;
  copy.sessions = copy.sessions.filter((s: Any) => s.id !== id);
  if (!Array.isArray(copy.deleted)) copy.deleted = [];
  if (!copy.deleted.includes(id)) copy.deleted.push(id);
  e.setState(copy);
  try { e.recomputeCycle(false); } catch { /* as the web */ }
  try { e.rebuildStalls(); } catch { /* same */ }
  return e.getState();
}

/* ---- plain sets to left/right pairs (index.html openPairsConvert and its four engine functions) ----
   The engine decides whether to offer it, builds both readings without writing anything, and is the only
   thing that writes the pairs or puts the old sets back. These wrap it on a copy of the state the same
   way every other edit here does. */
export type PairsMode = "alt" | "both";
export type PairsPlan = ReturnType<Eng["convertPairsPlan"]>;
/* should this exercise of this session offer the conversion? (changes nothing) */
export function pairsDue(st: State, id: string, ei: number): boolean {
  const e = createEngine({});
  e.setState(clone(st || {}) as State);
  const s: Any = e.sessionForEditor(id);
  const en = s && (s.entries || [])[ei];
  if (!en) return false;
  try { return !!e.pairsConvertDue(en, s); } catch { return false; }
}
/* both readings, each drawn out set by set, before either is chosen (changes nothing) */
export function pairsPlans(st: State, id: string, ei: number, startSide: "L" | "R"): { alt: PairsPlan; both: PairsPlan } | null {
  const e = createEngine({});
  e.setState(clone(st || {}) as State);
  const s: Any = e.sessionForEditor(id);
  const en = s && (s.entries || [])[ei];
  if (!en) return null;
  return { alt: e.convertPairsPlan(en, "alt", startSide), both: e.convertPairsPlan(en, "both", startSide) };
}
/* the chosen reading, written by the engine's own apply; then what setEditSaved does after any edit */
export function convertPairs(st: State, now: number, id: string, ei: number, mode: PairsMode, startSide: "L" | "R"): { state: State; wasSets: number; nowSets: number } | null {
  const r = run(st, now, id, (s, e) => {
    const en = (s.entries || [])[ei];
    if (!en || !e.pairsConvertDue(en, s)) return false;
    const plan = e.convertPairsPlan(en, mode, startSide);
    if (!e.applyPairsPlan(en, plan)) return false;
    saved(s, e, now);
    return { wasSets: plan.wasSets, nowSets: plan.nowSets };
  });
  return r && { state: r.state, ...r.result };
}
/* the engine's own undo: the sets go back exactly as they were */
export function undoConvertPairs(st: State, now: number, id: string, ei: number): State | null {
  const r = run(st, now, id, (s, e) => {
    const en = (s.entries || [])[ei];
    if (!en || !en.preConvert || !e.undoPairsPlan(en)) return false;
    saved(s, e, now);
    return true;
  });
  return r && r.state;
}
export const hasPreConvert = (st: State, id: string, ei: number): boolean => {
  const s: Any = (st.sessions || []).find((x) => x.id === id);
  return !!(s && s.entries && s.entries[ei] && s.entries[ei].preConvert);
};
