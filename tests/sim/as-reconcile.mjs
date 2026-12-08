/* LANE AS: THE DRY RUN FOR EXISTING USERS' DATA (owner decision 22b, lead's note: any repair is
   shown first and switched on only after review).

   Reads one state file (a backup or a fixture) and prints what the week close WOULD do to it
   today: whether a weekday-pinned cycle was left open by the old rule, since when, how many
   sessions were never counted, and what would be set. It writes nothing, and the repair
   itself stays off (SCHED_RECONCILE_LEGACY in index.html) until the lead turns it on.

   Run: node tests/sim/as-reconcile.mjs [state.json] [YYYY-MM-DD] */
import { readFileSync } from "node:fs";
import { createEngine } from "../../packages/core/src/engine.generated.js";
const file = process.argv[2] || new URL("../fixtures/state-2026-11-17.json", import.meta.url).pathname;
const day = process.argv[3] || new Date().toISOString().slice(0, 10);
const st = JSON.parse(readFileSync(file, "utf8"));
const before = JSON.stringify(st);
const E = createEngine({}, {nowMs: ()=> Date.parse(day + "T12:00:00")});
E.setState(st);
const pv = E.schedReconcilePreview();
console.log(JSON.stringify({file, day, mode: E.schedMode(), preview: pv}, null, 1));
if(JSON.stringify(st) !== before) { console.log("BROKEN: the dry run changed the state"); process.exit(1); }
console.log(pv.stuck ? (pv.legacy ? "Left open by the old rule; the repair would close it (off until reviewed)." : "Closes by itself at this week's start.") : "Nothing to repair.");
