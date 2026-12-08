# Lane FG: the missing features, outside the workout screen (Opus)

Lead: session_01VNSYhtrTDt9zCL42VdryTo (report with send_message). Branch `claude/features` from `claude/native-staging`.
Rules: handoff/lanes/_common.md (rules part) and handoff/TAKEOVER-COMMON.md ("Binding rules", "The design").
The owner's latest words on design (8 Dec): keep it simple; it should be easy for users, work automatically
where it can, and show plainly what to tap; no complicated animation.

STEP 1 (push first): re-audit docs/native/FEATURE-GAPS.md against the newest staging. It dates from 6 Dec;
since then coach sharing (CS), reminders (RM), backup/CSV/restore (DT), AI import (PI), manual builder (PB),
scheduling (AS) and glass heads (RH) shipped. Mark each row DONE / PARTIAL / MISSING with file evidence, and
write a short ordered build list at the top (most useful to a lifter first, smallest first on ties).
Send the lead the list.

STEP 2: build, in that order, every MISSING or PARTIAL item that is NOT the workout screen itself (lane FW,
started later, owns app/workout.tsx, lib/workout.ts, ui/workout/ and in-session features: add/reorder/travel,
plate maths, bodyweight mode, preflight, voice). Expected candidates: first-run tour (short, skippable, plain),
text size setting, soreness / injury / weigh-in prompts on the phone (when the engine says they are due; add the
engine roots reminderText, sessionNameFor, domsRemindFor, domsCheckMin, gName to tools/native/extract-engine.mjs
ROOTS so reminders get soreness), session editor for a past session in History, per-lift chart, plan document
download/share, research picks, PB's library.ts switched to the engine's allExerciseNames, the Rest glass head
(hero-rest-drop exists, unused), low power mode detection. The web is the reference for behaviour; logic comes
from the engine, never re-written on the phone.
THE TODAY PAGE: the hero is locked (mobile/__tests__/herolock.test.ts; never edit the files it hashes). A due
check-in may appear as one quiet hairline row below the start button, like the missed-workout card; nothing above.

Each feature: phone UI in the editorial kit (mobile/src/ui/editorial), testIDs and accessibility labels, a jest
test, plain copy that passes tools/copy/tells.mjs, a 393 preview in docs/native/features/shots/. New web code only
if a phone feature needs an engine change in index.html; then regenerate the engine.
Gate before every push: node tests/run.js (git fetch --unshallow; npm ci in mobile/ and packages/core/; 30+ min,
run it in the background), cd mobile && npx jest && npx tsc --noEmit, node tools/native/extract-engine.mjs --check.
Never edit an existing test assertion. Never claim a test passed unless you saw it. Push after every feature.
Never push to main, claude/native-staging, claude/native-mobile or claude/element26-pdf-importer-timl9t; never
deploy; nothing paid; no AI model names in commits, code or docs; never git add -A.
When you finish (or stop), write handoff/lanes/FG.md and tell the lead.
