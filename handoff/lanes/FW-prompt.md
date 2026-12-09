# Lane FW: the missing workout-screen features on the phone (Opus)

Lead: session_01VNSYhtrTDt9zCL42VdryTo (report with send_message). Branch `claude/workout-features` from
`claude/native-staging` (has lane WB: belt in plate steps, beltAdd/beltOf, variant estimates).
Rules: handoff/lanes/_common.md (rules part) and handoff/TAKEOVER-COMMON.md ("Binding rules", "The design").
Owner, 8 Dec: keep it simple; easy for users; automatic where it can be; show plainly what to tap; no
complicated animation. Gym mode (one lift at a time) is the only workout layout (decision 20).

YOU OWN: mobile/src/app/workout.tsx, mobile/src/lib/workout.ts, mobile/src/ui/workout/ (and new files there).
Lane FG owns everything else on the phone (Today check-ins, History editor, charts, tour, text size); do not
touch its files. The web is the reference; logic comes from the engine (packages/core), never re-written.
Read docs/native/FEATURE-GAPS.md section A (re-audited by FG on 8 Dec) first.

BUILD, in order, pushing after each:
1. Bodyweight-plus lifts on the phone the way the web now does them (lane WB, decision 23): the box holds the
   belt, "bw+15" shown, warm-ups and the hint say the belt, in loadable plate steps (plateBreakdown, beltOf,
   beltAdd from the engine). WB noted the phone UI never says bw+ today.
2. Plate maths in the workout: per side for the load in the box, from the user's plates (plateBreakdown,
   plateLine, plateGapFor, plateGapSay), one quiet line under the weight, tap for the full breakdown.
3. Add an exercise mid-workout, reorder the remaining lifts, and travel alternatives (web openAddExercise,
   moveEntry, openTravel/applyTravel). Plain sheets; the library from the engine's allExerciseNames.
4. Start check before the workout (web openPreflight): which gym and kit, only when the user has more than one gym.
5. The Rest glass head (hero-rest-drop, handoff/lanes/RS.md) in the rest dock, quiet; Reduce Motion = still.
6. Voice entry only if it can be done without a paid service; otherwise write why not in your note.
Each: editorial kit (mobile/src/ui/editorial), testIDs and accessibility labels, a jest test, plain copy passing
tools/copy/tells.mjs, a 393 preview in docs/native/features/shots/fw-*.png.
Gate before every push: node tests/run.js (git fetch --unshallow; npm ci in mobile/ and packages/core/; 30+ min,
background), cd mobile && npx jest && npx tsc --noEmit, node tools/native/extract-engine.mjs --check.
Never edit an existing test assertion. Never claim a test passed unless you saw it. Never push to main,
claude/native-staging, claude/native-mobile or claude/element26-pdf-importer-timl9t; never deploy; nothing paid;
no AI model names in commits, code or docs; never git add -A.
When you finish (or stop), write handoff/lanes/FW.md and tell the lead.
