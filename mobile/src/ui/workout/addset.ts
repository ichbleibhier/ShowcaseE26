/* ADDING A SET MID-SESSION (index.html openAddSetMenu / openAddSetSheet / addSetOfKind).
   The plan says how many sets, and then the session says otherwise: the last one went well and
   there is another in there, or the load ran out and a drop set finishes the job. The web has
   offered this from the start. The phone could log the sets the plan asked for and nothing else,
   so a session that went past the plan could not be recorded at all.

   The kinds come from the engine's setKindOptions, which reads the movement, so the phone cannot
   offer a type logging does not have or miss one it gains. The set itself is added by the engine's
   addSetOfKind, which is also what builds the pair for a one-limb movement; nothing here reaches
   into entry.sets by hand. */
import { createEngine, type State } from "@element26/core";

type Any = any;

export interface SetKind { k: string; t: string; d: string }

/* The live session is kept beside the training state on the phone, not inside it, so it is put
   back in for the engine, which reads S.active. */
function on(st: State, act: Any, now: number): Any {
  const e = createEngine({});
  e.setClock(() => now);
  e.setState(JSON.parse(JSON.stringify({ ...(st || {}), active: act })));
  return e;
}

/* The kinds this movement can take. Empty when there is no such entry, which is what every caller
   checks before offering the button. */
export function setKinds(st: State, act: Any, now: number, ei: number): SetKind[] {
  try {
    const e = on(st, act, now);
    const en = ((e.getState().active || {}).entries || [])[ei];
    if (!en) return [];
    return (e.setKindOptions(en) || []).map((o: Any) => ({ k: String(o.k || ""), t: String(o.t || ""), d: String(o.d || "") }));
  } catch { return []; }
}

/* One more set on the end, empty, of the kind chosen. The load is usually the one that just ran
   out and the app should not pretend to know that, so nothing is filled in. */
export function addSetOfKind(st: State, act: Any, now: number, ei: number, kind: string): Any {
  try {
    const e = on(st, act, now);
    /* NOTHING TO SAVE IS NOT THE SAME AS AN EMPTY SESSION. The engine returns quietly when the
       index names no entry, and the state it hands back is a clone either way, so the entry is
       checked here rather than trusting identity. */
    if (!((act && act.entries) || [])[ei]) return null;
    e.addSetOfKind(ei, kind || "");
    return e.getState().active || null;
  } catch { return null; }
}

/* What to say once it is there: the web's toast, in the same words. */
export function addedSaid(st: State, act: Any, now: number, ei: number, kind: string): string {
  if (!kind) return "Set added";
  try {
    const e = on(st, act, now);
    const en = ((e.getState().active || {}).entries || [])[ei];
    if (kind === "lengthened") return "Partials set added: " + e.lengthenedWhere(en ? en.name : "");
    const opt = (e.setKindOptions(en || { name: "" }) || []).find((o: Any) => String(o.k) === kind);
    return (opt ? String(opt.t) : kind) + " set added";
  } catch { return "Set added"; }
}
