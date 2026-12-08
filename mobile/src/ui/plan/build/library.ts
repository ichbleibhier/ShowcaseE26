/* THE EXERCISE LIBRARY, AS THE PHONE CAN READ IT. The engine keeps the web's EX_LIBRARY private and
   hands out only a shortlist per movement (swapOptionsFor) and the plan's own names. Until the
   core exports the whole table (see handoff/lanes/PB.md), the pool is built from what IS
   exported: the movements the builder writes for each kind of gear, every swap shortlist off
   those, and what is already in this person's plan and log. Anything not found can still be added
   by typing its name. */
import { createEngine, type State } from "@element26/core";
import W from "../../onboarding/words.json";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface LibRow { name: string; gear: string; cue: string }
const canon = (n: string) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let POOL: LibRow[] | null = null;
function basePool(): LibRow[] {
  const e = createEngine({});
  const seen = new Map<string, LibRow>();
  const put = (name: unknown, gear?: unknown, cue?: unknown) => {
    const n = String(name || "").trim();
    if (!n || /round 2/i.test(n)) return;
    const k = canon(n);
    if (!seen.has(k)) seen.set(k, { name: n, gear: String(gear || e.libraryGearFor(n) || ""), cue: String(cue || e.libraryCueFor(n) || "") });
  };
  for (const g of W.gear) {
    for (const goal of W.goals) {
      try {
        const eng = createEngine({}, { nowMs: () => 0 });
        eng.setState({ sessions: [], program: eng.defaultProgram() } as Any);
        const r: Any = eng.buildPlan({ ...(W.defaults as Any), gear: g.id, goal: goal.id, days: 5, minutes: 90 });
        Object.keys(r.program || {}).forEach((d) => (r.program[d] || []).forEach((x: Any) => { put(x.name); if (x.alt) put(x.alt.name); }));
      } catch { /* a build that fails adds nothing */ }
    }
  }
  [...seen.values()].forEach((row) => { try { e.swapOptionsFor(row.name).forEach((o) => put(o.name, o.gear, o.cue)); } catch { /* none */ } });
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
