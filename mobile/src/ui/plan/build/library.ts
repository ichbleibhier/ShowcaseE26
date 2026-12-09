/* THE EXERCISE LIBRARY, AS THE PHONE CAN READ IT. The web's own EX_LIBRARY (index.html), handed over whole by the
   shared engine after the catalogue's load-time merges (lane FG; until then lane PB rebuilt a pool from the plan
   builder and the swap shortlists). Every movement once, by its plain name, with its gear and one-line cue.
   The person's own movements (plan and log, allExerciseNames) are added at search time. Anything not found can
   still be added by typing its name. */
import { createEngine, type State } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface LibRow { name: string; gear: string; cue: string }
const canon = (n: string) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let POOL: LibRow[] | null = null;
function basePool(): LibRow[] {
  const e = createEngine({});
  const lib: Record<string, Any[]> = (e as Any).EX_LIBRARY || {};
  const seen = new Map<string, LibRow>();
  Object.keys(lib).forEach((slot) => (lib[slot] || []).forEach((x: Any) => {
    const n = String((x && x.name) || "").trim();
    if (!n || /round 2/i.test(n)) return;
    const k = canon(n);
    if (!seen.has(k)) seen.set(k, { name: n, gear: String(x.gear || ""), cue: String(x.cue || "") });
  }));
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export function libraryPool(): LibRow[] { return (POOL = POOL || basePool()); }

/* Search: every word typed must appear in the name (case and punctuation ignored), names that
   start with the first word first. The person's own movements are included. */
export function searchLibrary(query: string, state: State | null, limit = 30): LibRow[] {
  const q = canon(query);
  const all = new Map<string, LibRow>();
  libraryPool().forEach((r) => all.set(canon(r.name), r));
  if (state) {
    try {
      const e = createEngine({}); e.setState(JSON.parse(JSON.stringify(state)) as State);
      e.allExerciseNames().forEach((n) => { const k = canon(n); if (!all.has(k)) all.set(k, { name: n, gear: e.libraryGearFor(n), cue: e.libraryCueFor(n) }); });
    } catch { /* the pool alone */ }
  }
  const rows = [...all.values()];
  if (!q) return rows.sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit);
  const words = q.split(" ");
  return rows.filter((r) => { const c = canon(r.name); return words.every((w) => c.includes(w)); })
    .sort((a, b) => Number(canon(b.name).startsWith(words[0])) - Number(canon(a.name).startsWith(words[0])) || a.name.localeCompare(b.name)).slice(0, limit);
}
