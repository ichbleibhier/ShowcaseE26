/* LANE AS: THE DRY RUN FOR EXISTING USERS' DATA (owner decision 22b; docs/native/scheduling/RECONCILE.md).

   Reads one state file (a backup or a fixture) and prints, without writing anything:
   * before: whether a weekday-pinned cycle was left open by the old rule, since when, sessions not counted;
   * after:  what the repair WOULD set, computed on a deep copy (the repair itself is the constant
             SCHED_RECONCILE_LEGACY in index.html, off until the lead turns it on);
   * that no session changed, byte for byte.
   --pin tries the file as if its plan were pinned to weekdays (Monday start), which is how the fixtures
   (all rolling plans) are made to show the case.

   Run: node tests/sim/as-reconcile.mjs [state.json] [YYYY-MM-DD] [--pin] */
import { readFileSync } from "node:fs";
import { createEngine } from "../../packages/core/src/engine.generated.js";
const args = process.argv.slice(2);
const pin = args.includes("--pin");
const [file = new URL("../fixtures/state-2026-11-17.json", import.meta.url).pathname, day = new Date().toISOString().slice(0, 10)] = args.filter((a)=> a !== "--pin");
const st = JSON.parse(readFileSync(file, "utf8"));
const now = ()=> Date.parse(day + "T12:00:00");
let pinned = false;
if(pin){
  const E0 = createEngine({}, {nowMs: now}); E0.setState(st);
  const sp = JSON.parse(JSON.stringify(E0.currentSplit()));
  const lay = (sp.layout && sp.layout.length ? sp.layout : sp.days.map((d)=> d.id)).slice();
  while(lay.length < 7) lay.push("rest");
  while(lay.length > 7 && lay.lastIndexOf("rest") > -1) lay.splice(lay.lastIndexOf("rest"), 1);   // an 8-day rotation: one rest less
  if(lay.length === 7){ st.customSplit = Object.assign(sp, {custom: true, layout: lay, startDow: 1}); delete st.splitLayout; pinned = true; }
}
const before = JSON.stringify(st.sessions || []);
const E = createEngine({}, {nowMs: now});
E.setState(st);
const pv = E.schedReconcilePreview();
let after = null;
if(pv.stuck){
  const copy = JSON.parse(JSON.stringify(st));
  const C = createEngine({}, {nowMs: now}); C.setState(copy);
  C.schedRepairNow(); C.recomputeCycle(false);
  after = {cycleStart: new Date(copy.cycleStart).toISOString().slice(0, 10), cycleDone: (copy.cycleDone || []).length,
    lastCycle: copy.lastCycle && {start: new Date(copy.lastCycle.start).toISOString().slice(0, 10), end: new Date(copy.lastCycle.end).toISOString().slice(0, 10)},
    reviewWritten: !!copy.lastReview, row: (copy.schedLog || []).slice(-1)[0], sessionsUnchanged: JSON.stringify(copy.sessions) === before};
  /* and back: the repair is reversible */
  const row = (copy.schedLog || []).slice(-1)[0];
  const reverted = C.schedRevertRepair(row.id);
  after.revert = {ok: reverted, cycleStartBack: new Date(copy.cycleStart).toISOString().slice(0, 10) === pv.openSince,
    differs: ["cycleStart", "cycleDone", "pointer", "lastCycle", "lastReview", "cycleManual"].filter((k)=> JSON.stringify(copy[k] ?? null) !== JSON.stringify(st[k] ?? null))};
}
const same = JSON.stringify(st.sessions || []) === before;
console.log(JSON.stringify({file: file.split("/").slice(-2).join("/"), day, pinnedForTheRun: pinned, mode: E.schedMode(), before: pv, after, sessionsUnchangedByTheDryRun: same}, null, 1));
if(!same || (after && !after.sessionsUnchanged)){ console.log("BROKEN: a session changed"); process.exit(1); }
console.log(pv.stuck ? (pv.legacy ? "Left open by the old rule; the repair would close it as shown (off until reviewed)." : "Closes by itself at this week's start.") : "Nothing to repair.");
