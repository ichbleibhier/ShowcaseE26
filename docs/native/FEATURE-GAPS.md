# Web → native feature gaps (re-audit FG, 8 Dec 2026; FG build results 9 Dec)

**Audited:** `claude/native-staging` at `640c9d8`, 8 December 2026, by lane FG. It updates the RA2 audit of 7 Dec (`7c943ea`)
after CS, RM, DT, PI, PB, AS and RH shipped. Same method: a **source** read of `mobile/src/` (paths below are relative to it)
against `index.html` and the engine's ROOTS in `tools/native/extract-engine.mjs`. Not a device test.

**Status:** DONE = the phone code does it (file:line). PARTIAL = part is there, the rest named. MISSING = no route or control.
**Size:** S / M / L, relative. Owner decisions are numbered as in `docs/native/OWNER-DECISIONS.md`.

## FG build order (all built 9 Dec except #4, by design; see handoff/lanes/FG.md)

Only items outside the workout screen (lane FW owns `app/workout.tsx`, `lib/workout.ts`, `ui/workout/**` and in-session
features). Most useful to a lifter first; smallest first on ties.

1. **Soreness and weigh-in check on Today** (B, M): one quiet hairline row under the start button when the engine says a
   check is due, opening a sheet with one tap per muscle / the weigh-in. Engine roots added: `domsDueToday`, `domsCheckOpen`,
   `soreWrite`, `soreSkipMark`, `domsCheckTimeLearn`, `bodyLogDue`, plus `reminderText`, `sessionNameFor`, `domsRemindFor`,
   `domsCheckMin`, `gName` so reminders also send the soreness check (J).
2. **Fix a past session in History** (D, M-L): the web's `openSessionEditor` (change a set's weight or reps, delete a set
   or the session), behind a plain "Fix this session" row on the session page.
3. **Per-lift chart** on the Record Book lift page (D, S-M): the web's `liftChartHTML` data, drawn as one thin line.
4. ~~Text size setting~~ (H): **by design, the phone follows iOS Text Size** (lead, 9 Dec). An in-app override would
   need a global replacement of React Native's Text; not done.
5. **First-run tour** (G, M): three or four plain cards after onboarding, skippable, shown once.
6. **Plan document** share (C, S): the web's `downloadPlanDoc` text, through the share sheet already installed by DT.
7. **Research picks** (F, M): "Picked for you" rows on Research when the existing `researchPicks` setting is on, from the
   engine's `researchPicks` / `researchSignals`.
8. **Exercise library from the engine** (C, S): `ui/plan/build/library.ts` reads the engine's full list instead of rebuilding it.
9. **Low power mode** (L, S): still posters instead of glass videos when iOS Low Power Mode is on.

Not FG: **Rest glass head** (L): its home is the between-sets rest dock in `ui/workout/` (FW's files); Today is locked.
Also still open and not in FG's brief: in-session add/travel, plate maths, bodyweight, preflight, voice (FW); body map, plan
fixes and niggle entry on Body, plan quality cards, bad-record report, specialization and calibration, profiles (#9),
move notice (#11), privacy link (#2).

## Summary

Of the 68 rows (66 from RA2, plus 2 polish rows in L): **DONE 33, PARTIAL 18, MISSING 17** (counted by script from the tables).
Since 7 Dec: now DONE are AI/PDF import (PI), backup restore, JSON backup and CSV (DT), history CSV (DT), coach links and
options (CS). Moved forward but still PARTIAL: reminders (RM: no soreness reminder), push controls (local only, no test
notice), library (PB: rebuilt pool), storage tools (safety copy only), text and quiet preferences (reminder hour only).

## What changed 6 → 7 Dec (RA2)

Landed and now counted DONE: first-run onboarding and plan builder, Body tab, Research tab, unit switch with backup/undo, gym profiles and kit, training and rest-timer preferences, haptics preference, History session detail with filter and heat grid, Record Book with per-lift page, check-ins and rest-day choice on Today, plan editing (split, custom split, layout, day editor, plan history with revert), workout depth (pairs, supersets, wave targets, swap, notes, rest controls and alarm, celebration, odd-load confirm, cycle review).

## Parallel-lane boundary (unchanged rules)

The lead alone wires new tabs/routes in `app/_layout.tsx` and `app/(tabs)/_layout.tsx` and changes shared `state/AppState.tsx`. Nobody hand-edits `packages/core/src/engine.generated.js`; new extraction from `index.html` goes through `tools/native/extract-engine.mjs` (E0 owner). Worker deploys and paid actions need the owner's explicit approval (`handoff/HANDOFF.md` section 0).

## E0 · shared web logic

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Plan, rest-day, check-in rules (`buildPlan`, `takeRestDay`, `releaseRestDay`, `sleepWindow`, `energyDue`) | DONE | Called through the engine: `ui/today/rest.ts:64` (takeRestDay), `:68` (releaseRestDay), `:104` (sleepWindowNow); `ui/onboarding/flow.ts` (adoptBuiltPlan) | n/a | n/a | none |
| Session editing, side pairs, swaps (`pairSidesOf`, `applySwap`, `supersetPair`) | PARTIAL | Pairs/supersets/swap used: `lib/workout.ts:514` (swapMovement), `:356` (supersetGroups), `:312` (pairWanted). `openSessionEditor`/`applyPairsPlan` (correcting a logged session) not wired anywhere | L | `packages/core`, `tools/native/extract-engine.mjs`, `index.html` | none |
| Body analysis and calibration (`bodyAnalysis`, `computeBodyAnalysisAt`, `landmarkCalibration`) | DONE (analysis) | `ui/body/BodyScreen.tsx:2` uses `computeBodyAnalysisAt`, `bodyKnowRows`, `weightTrend`; `ui/body/BodySheets.tsx:50` `landmarkConfidence`. `runCycleCalibration` not called (see E) | n/a | n/a | none |
| Research relevance and plan adoption (`researchSignals`, `researchPicks`, `adoptImportedPlan`, `aiPlanToProgram`) | PARTIAL | Import adoption DONE (PI): `lib/planimport.ts` uses `aiPlanToProgram`. `researchPicks`/`researchSignals` still not in the engine ROOTS nor in `mobile/src` | M | `packages/core`, `index.html` | #8 for import |

## A · workout and finish

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Per-side left/right paired sets | DONE | `app/workout.tsx:229` `<PairSet>`; `ui/workout/PairSet.tsx:30`; `lib/workout.ts:312,321,425,437,463` | n/a | n/a | none |
| Superset grouping, rounds, rest locks | DONE | `app/workout.tsx:297` `supersetGroups`; `lib/workout.ts:343-356` (endsRound, supersetGroups) | n/a | n/a | none |
| Planned wave/percentage/set-specific targets | DONE | `lib/coach.ts:28` copies setPcts/setLoads/pct fields; `ui/workout/SetTag.tsx:9` shows the target per set | n/a | n/a | none |
| In-session swap | DONE | `app/workout.tsx:382` `<SwapSheet>`; `lib/workout.ts:514,560`; `ui/workout/SwapSheet.tsx:22` | n/a | n/a | none |
| In-session add exercise, reorder, travel alternatives | MISSING | No add/reorder/travel (`openAddExercise`, `openTravel`, `applyTravel`) in `app/workout.tsx` or `lib/workout.ts`; entries are fixed at Start (`lib/workout.ts:86`) | M | `app/workout.tsx`, `lib/workout.ts`, new `ui/workout/AddExercise.tsx`, `packages/core` (E0) | none |
| Exercise and set notes | DONE | `app/workout.tsx:375` `<NoteSheet>`; `ui/workout/NoteSheet.tsx:11`; `lib/workout.ts:483` setNote | n/a | n/a | none |
| Technique, soreness/injury prompt during a session (`maybeAskWhy`, `soreAskInline`, `openHurt`) | PARTIAL | Technique tag shown (`ui/workout/SetTag.tsx`); swap asks "why" (`lib/workout.ts:494-497`, includes "It was bothering me"). No "why did it feel hard" prompt or hurt entry in the session; hurt only recorded on Body | M | `app/workout.tsx`, `ui/workout/**`, `lib/workout.ts` | none |
| Bodyweight mode, plate maths, bar/implement adjustments | MISSING | No `plateBreakdown`, `bwSeedSet` or `implementWeight` in `mobile/src`; gym kit is stored (`ui/settings/Gyms.tsx:28`) but the session does not use it | M | `app/workout.tsx`, `lib/workout.ts`, `ui/workout/**` | none |
| Rest alarm, stop/extend, next-set guidance, sound | PARTIAL | `ui/workout/RestControls.tsx:23` (+30s, -30s, ready); `ui/workout/restAlarm.ts:28` local notification; `lib/workout.ts:378,474,478`; `ui/settings/RestTimer.tsx:27`. Sound is not offered (`RestTimer.tsx:4` says so) | S | `ui/workout/restAlarm.ts`, `ui/settings/RestTimer.tsx` | none |
| Voice entry for sets | DONE (18 Dec, #35) | `ui/workout/voice.ts`, `ui/workout/Voice.tsx` in gym mode; engine `parseVoiceCommand`/`voiceBest`. Needs a real build (not Expo Go); not tried on an iPhone yet. Was: No `voiceStart`/`voiceApply` in `mobile/src` | L | new `ui/workout/Voice.tsx`, `app/workout.tsx` | needs a device test; no decision number |
| Preflight gym and workout readiness | MISSING | `app/(tabs)/index.tsx:68` Start calls `begin` then pushes `/workout`; no `openPreflight`/gym pick at Start. Energy question is asked on Today (`ui/today/CheckIns.tsx:139`) | M | `app/(tabs)/index.tsx`, new `ui/today/Preflight.tsx`, `lib/workout.ts` | none |
| Finish celebration | DONE | `app/finished.tsx:256` `<Celebration>`; `ui/finish/Celebration.tsx:144` | n/a | n/a | none |
| Odd-load confirmation (`askFinish`/`askConfirm`) | DONE | `app/finished.tsx:67` yes/no sheet; `lib/workout.ts:169` `hostedEngine` collects asks | n/a | n/a | none |
| End-of-cycle review | DONE | `app/cycle-review.tsx:94`; `ui/finish/review.ts:14`; `lib/workout.ts:226` `releaseHeldReview` | n/a | n/a | none |

## B · Today, rest and check-ins

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Rest day choice, floating/owed rest, schedule override | DONE | `ui/today/RestDay.tsx:21,95` (RestDay, TakeRest); `ui/today/rest.ts:64,68`; `app/(tabs)/index.tsx:131` | n/a | n/a | none |
| Sleep, wake and energy check-ins | DONE | `ui/today/CheckIns.tsx:33` (SleepSheet), `:72` (MorningSheet), `:139` (EnergyCard); `app/(tabs)/index.tsx:130,135` | n/a | n/a | none |
| Soreness, injury and weigh-in prompts on Today | PARTIAL | **FG built soreness and weigh-in** (b20ee09): `ui/today/due.ts`, `ui/today/DueRows.tsx`, one hairline row each under Start, only when due; injury entry still Body/workout. Before:  Still no `soreDueHTML`/`weighDueHTML` equivalent. The engine lacks `domsDueToday`, `domsCheckOpen`, `bodyLogDue`, `soreWrite`, `soreSkipMark`, `domsRemindFor`, `domsCheckMin` (index.html:49171-49255). `ui/reminders/facts.ts:13` says no soreness reminder is computed on the phone for the same reason | M | `app/(tabs)/index.tsx`, new `ui/today/Prompts.tsx`, `ui/today/rest.ts` | none |
| Today advice stack and training readiness (`todayNotes`, `readinessNoteHTML`, `planVsTodayCardHTML`) | PARTIAL | Brief with readiness-style columns and sleep projection: `ui/today/Brief.tsx:17,25`. The web's note stack and plan-vs-today card are not present | M | `app/(tabs)/index.tsx`, `ui/today/Brief.tsx`, new `ui/today/Notes.tsx` | none |
| Cycle progress and rest-day view details | PARTIAL | `ui/today/CycleStrip.tsx` and `ui/today/cycle.ts` render the cycle; no `viewMove`-style detail screen (that is the move notice, see G) | S | `ui/today/CycleStrip.tsx` | #11 for the move notice part |

## C · plan building and editing

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Split picker, custom split, layout editor | DONE | `ui/plan/SplitEditor.tsx:23` (pick), `:71` (CustomSplit), `:112` (LayoutEditor); `ui/plan/planops.ts` | n/a | n/a | none |
| Create/edit/remove/reorder plan exercises and targets | DONE | `ui/plan/DayEditor.tsx:28,47,50,72`; `ui/plan/planops.ts` (saveExercise, removeExercise, moveExercise) | n/a | n/a | none |
| Plan history and revert | DONE | `ui/plan/PlanHistory.tsx:20`; `ui/plan/planops.ts:237` `revertChange`. Not shown: changes "from your log" (`PlanHistory.tsx:3`) | S | `ui/plan/PlanHistory.tsx` | none |
| Plan quality, volume and cycle-week cards | PARTIAL | Week shown as "6 days · week N" via `planWeekNow` (`app/(tabs)/plan.tsx:34`). No `planQualityCardHTML` or `planVolHTML` cards | M | `app/(tabs)/plan.tsx`, new `ui/plan/Quality.tsx` | none |
| Download a plan document | DONE | **FG** (9b9d316): `ui/plan/planDoc.ts`, Plan > Share the plan as a document. Before:  Still no `downloadPlanDoc` on the phone; but `expo-sharing`/`expo-file-system` are now installed and wrapped (`ui/data/files.ts`, lane DT), so this is small now | S | `app/(tabs)/plan.tsx`, new `ui/plan/export.ts`, `mobile/package.json` | #10 if it is treated as a file export |
| Exercise library, substitutions, gym-aware equipment | PARTIAL | **FG** (a85e3cc): the builder now searches the web's whole EX_LIBRARY. Still no standalone library screen. Before:  Manual builder's searchable library (PB): `ui/plan/build/library.ts`, `BuildPlanSheet.tsx`. But its pool is rebuilt from `buildPlan` + `swapOptionsFor` (`library.ts:1-5`) because the engine does not export the web's whole `EX_LIBRARY`; it uses `allExerciseNames` only for the person's own names (`library.ts:46`) | M | new `ui/plan/Library.tsx`, `ui/plan/DayEditor.tsx` | none |
| Specialization and calibration plan builder | DONE (18 Dec, #35) | `app/priority.tsx`, `ui/spec/model.ts` (Plan > Priority block): setup, plan, start, dashboard, end. Cycle calibration runs inside the engine's cycle close. Was: No `openSpecPage`/`specStartFromUI`/`runCycleCalibration` in `mobile/src` | L | new `ui/plan/Spec.tsx`, `packages/core` (E0) | none |

## D · history, session repair and exports

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Session detail: exercises, sets, notes, grade breakdown | DONE | `ui/history/SessionDetail.tsx:22`; route `app/session.tsx`, `app/_layout.tsx:47`; opened from `app/(tabs)/history.tsx:45` | n/a | n/a | none |
| History filtering and search | DONE | `ui/history/HistoryFilter.tsx:15`; `ui/history/model.ts:90` `filterSessions`; `app/(tabs)/history.tsx:80,119` | n/a | n/a | none |
| Correct/delete a session or set, side-pair repair | DONE | **FG** (9727e35): `ui/history/edit.ts`, `ui/history/SessionEditor.tsx` (sets, order, date, length, note, not a normal day, delete). Not ported: rename an entry, convert plain sets to L/R pairs, per-session bar weight. Before:  Unchanged: `ui/history/SessionDetail.tsx:3` "Editing, deleting and exporting are not here"; no `openSessionEditor` (index.html:60892) port | L | `ui/history/SessionDetail.tsx`, new `ui/history/Editor.tsx`, `packages/core` (E0) | none |
| Session/workout export and history CSV | DONE | History CSV and backup file (DT): `ui/data/model.ts` (`buildCSV`, `exportJSON` payload), `ui/data/DataSheet.tsx`, opened from Settings `open-data` (`app/settings.tsx`). One-session export from History is not offered (the web has none either) | M | `app/(tabs)/history.tsx`, new `ui/history/export.ts`, `mobile/package.json` | #10 (CSV) |
| Records: lift history and trends | DONE | **FG** (e21b640): chart and last eight sessions on the lift page, `ui/records/RecordBook.tsx` LiftSessions. Before:  Record Book and a page per lift (`ui/records/RecordBook.tsx`). Still no chart (`liftChartHTML`, index.html:49755) or full per-lift session list (`liftHistoryHTML`, :49784); no Svg in `RecordBook.tsx` | M | `ui/records/RecordBook.tsx`, `ui/records/model.ts` | none |
| Bad-record audit and repair report | DONE (18 Dec, #35) | `ui/records/RecordCheck.tsx` (Settings > Check your records), engine `recordIssues`/`recordFix`/`recordUndo`; same page on the web. Was: No `badRecordsReport` in `mobile/src` | S | new `ui/records/Audit.tsx`, `packages/core` (E0) | none |

## E · Body

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Body tab: verdict, numbers, "things to know", muscles vs landmarks | DONE | `app/(tabs)/body.tsx`; tab at `app/(tabs)/_layout.tsx:74`; `ui/body/BodyScreen.tsx:69,266` | n/a | n/a | none |
| Muscle map drawing | MISSING | `ui/body/BodyScreen.tsx:6` says there is no body-map drawing; a muscle list stands in for it | M | `ui/body/BodyScreen.tsx`, new `ui/body/Map.tsx` | none |
| Muscle detail and trends | PARTIAL | `ui/body/BodySheets.tsx:36` `MuscleSheet`. Plan fixes (`fixPlanLabel`, `applyFixPlan`) not wired | M | `ui/body/BodySheets.tsx`, `ui/body/model.ts` | none |
| Weigh-ins, tape measurements, trends | DONE | `ui/body/BodySheets.tsx:93` `WeighSheet`; `ui/body/BodyScreen.tsx:108,331`; `ui/body/model.ts` (`saveWeighIn`, `weightTrend` via screen) | n/a | n/a | none |
| Injury ("niggles") records | PARTIAL | Open and settled niggles are listed (`ui/body/BodyScreen.tsx:297-310`, model `ui/body/model.ts:139`). No control to log or settle a niggle found in `ui/body/` (`openHurt`) | M | `ui/body/BodyScreen.tsx`, `ui/body/BodySheets.tsx`, `ui/body/model.ts` | none |
| Sleep/recovery in Body | DONE | Recovery tiles (`bodyRecoveryTiles`) listed in `ui/body/BodyScreen.tsx:2` | n/a | n/a | none |
| Specialization, cycle calibration | DONE (18 Dec, #35) | See C. Was: See C (same work) | L | see C | none |

## F · Research

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Research tab: feed, topics, filters, search | DONE | `app/(tabs)/research.tsx`; tab at `app/(tabs)/_layout.tsx:76`; `ui/research/ResearchScreen.tsx:75`; `ui/research/model.ts` (`filterList`, `search`) | n/a | n/a | none |
| Paper detail, links, saved/read, offline copy | DONE | `ui/research/ResearchScreen.tsx:38`; `ui/research/useResearch.ts:1`; offline copy `ui/research/cache.ts` | n/a | n/a | none |
| Personalised picks, "apply to my training" | PARTIAL | **FG** (f0308e4): Relevant to your training, `ui/research/picks.ts`. "Apply to my training" not ported. Before:  `ui/research/ResearchScreen.tsx:4` says personalised picks are not there; only the setting `researchPicks` exists (`ui/settings/prefs.ts:14`) | L | `ui/research/ResearchScreen.tsx`, new `ui/research/Picks.tsx`, `packages/core` (E0) | owner #14 gate on research copy/launch |
| Paper sharing and read progress | PARTIAL | Share button `ui/research/ResearchScreen.tsx:145`, read/seen state in `useResearch.ts`. Reading-progress watch (`researchArmReadWatch`) UNVERIFIED | S | `ui/research/ResearchScreen.tsx` | none |

## G · first run and AI plan import

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Guided onboarding: units, goal, split, equipment, plan start | DONE | `ui/onboarding/Onboarding.tsx:41`; `ui/onboarding/Builder.tsx:94`; `ui/onboarding/flow.ts`; route `app/_layout.tsx:40`; `app/welcome.tsx` | n/a | n/a | none |
| First-use tour and demo | DONE | **FG** (360be94): `ui/tour/**`, five plain cards, no spotlight or demo rows (owner: simple). Before:  Still no `startTour` (index.html:32282) equivalent in `mobile/src` | M | new `ui/tour/**`, lead wiring | none (final screen order first) |
| AI/PDF plan importer | DONE | Lane PI: `ui/plan/import/ImportPlanSheet.tsx`, `pickfile.ts` (expo-document-picker), `lib/planimport.ts` (`aiPlanToProgram`) | L | new `app/import.tsx`, `ui/import/**`, `lib/import.ts`, `mobile/package.json` | **#8** |
| Backup restore during import | DONE | Restore from a backup file with a safety copy and undo (DT): `ui/data/DataSheet.tsx:1-12`, `ui/data/safety.ts`. It lives in Settings > Your data rather than inside the importer | M | `ui/import/**`, `lib/import.ts` | **#10** |
| Move notice and release news | MISSING | No `openMoveNotice` in `mobile/src` | S | new `ui/notice/**`, lead wiring | **#11** |

## H · settings, profiles and local data tools

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Unit conversion with backup and undo | DONE | `ui/settings/UnitSwitch.tsx:50`; `lib/unitswitch.ts`; `lib/unitbackup.ts` | n/a | n/a | none |
| Gym profiles, equipment, bar/plate settings | DONE | `ui/settings/Gyms.tsx:28`; `ui/settings/prefs.ts:71,82` (addGym etc.); no location read by design (`Gyms.tsx:4`) | n/a | n/a | none |
| Training preferences: goal, RPE, progression, overload tips | DONE | `ui/settings/TrainingPrefs.tsx:13,31,38`; `ui/settings/prefs.ts` | n/a | n/a | none |
| Rest timer, alert, haptics preference | DONE | `ui/settings/RestTimer.tsx:27,63`; haptics read at `app/workout.tsx:272`; `lib/haptics.ts:20` | n/a | n/a | none |
| Text-size choice and quiet/notification preferences | DONE (by design) | Text size follows iOS Text Size (lead, 9 Dec); no in-app override. Before:  Reminder hour and switches DONE (RM, `ui/reminders/RemindersSheet.tsx:93-107`). Still no in-app text-size control: text follows the system size only (`ui/a11y.ts`; Settings testIDs have no text row) | S | `app/settings.tsx`, `ui/settings/prefs.ts`, new `ui/settings/Text.tsx` | #7 for quiet hours |
| Multiple local profiles / clients | NOT PLANNED (owner, 18 Dec, #35: "were are not doing multipel profiels anymore") | One credential and state (`state/AppState.tsx`); no picker | L | `state/AppState.tsx`, `lib/storage.ts`, new `ui/settings/Profiles.tsx` | **#9** |
| JSON backup/import, CSV, GitHub gist/repo sync | DONE | DT: `ui/data/model.ts` (payload = web `exportJSON`, `importJSON` checks, `buildCSV`), `ui/data/DataSheet.tsx`. GitHub sync left out on purpose (decision #10) | L | new `ui/settings/Data.tsx`, `lib/backup.ts`, `mobile/package.json` | **#10** |
| Storage quota, rescue and data repair tools | PARTIAL | A safety copy before any restore (`ui/data/safety.ts`) and the units backup (`lib/unitbackup.ts`). No quota read (SQLite has no browser quota, so not needed) and no `patchRestore` | M | new `ui/settings/Repair.tsx`, `lib/storage.ts` | none |
| Licence/help detail and privacy policy link | DONE (18 Dec, #35) | `ui/settings/Privacy.tsx` (Settings > Privacy policy), web Settings > Privacy policy; public page `privacy.html` (from index.html PRIVACY_POLICY). Contact address still the owner's to give (PRIVACY_CONTACT). Was: Licensing and Help pages: `ui/settings/LicenceHelp.tsx:15`; report form `ui/settings/ReportProblem.tsx`; account deletion `app/settings.tsx:171`. No approved privacy-policy link (not found in `LicenceHelp.tsx`) | S | `ui/settings/LicenceHelp.tsx` | owner #2 (approved policy URL) |

## I · coach sharing

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Create/list/revoke expiring coach links | DONE | CS: `ui/shares/ShareSheet.tsx`, `ui/shares/client.ts` (`shareCreate`, `shareList`, revoke), Settings `open-share` | M | new `app/shares.tsx`, `ui/shares/**`, `lib/shares.ts`, `packages/core` (E0 snapshot) | **#6** |
| Read coach snapshot, share options | DONE | Options and read-back before sending in `ui/shares/ShareSheet.tsx:1-5`; the coach reads the snapshot in a browser (decision #6), not in the app | M | `ui/shares/**` | **#6** |

## J · reminders and notifications

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Training, sleep, wake, rest, soreness reminders | DONE | **FG** (5b7e796): soreness reminder on, owner approved. Before:  RM: training, sleep, wake reminders with previews (`ui/reminders/**`, Settings `open-reminders`). Soreness reminder missing: `domsRemindFor`, `domsCheckMin`, `reminderText`, `sessionNameFor` are not engine ROOTS (`ui/reminders/facts.ts:7-13`) | L | new `app/reminders.tsx`, `ui/reminders/**`, `lib/reminders.ts` | **#7** |
| Push diagnostics, unsubscribe, test notification | PARTIAL | Local notifications, so no server push to diagnose: turn off, iOS-refused state, "Open Settings", "Check again" (`RemindersSheet.tsx:115-123`). No test notification | M | `ui/reminders/**`, `proxy/accountworker.js` if server push | **#7** (and approval to deploy a Worker) |

## K · release/docs/audit

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Accessibility and store disclosure audit | PARTIAL | `docs/native/A11Y-AUDIT.md`, `A11Y-AUDIT-codex.md` and `store/` drafts exist; screen reader support is visible in code (`ui/a11y.ts`). Final disclosure and approved policy links remain; device checks UNVERIFIED | M | `docs/native/**`, `store/**` | owner #2, #3 |

## L · polish rows added in the FG re-audit (8 Dec)

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Rest glass head (`hero-rest-drop`) | MISSING (FW) | Mapped as `HEADS.rest` (`ui/editorial/heads.ts:17`) but no screen shows it (`handoff/lanes/RH.md:36`). Its natural home is the between-sets rest in the workout (lane FW); Today is locked | S | `ui/workout/RestDock.tsx` (FW) | none |
| Low power mode: still posters instead of glass videos | DONE | **FG** (ba0b106): `useLowPower` in `ui/anim.ts`, GlassHead. Before:  No `isLowPowerMode`/`lowPower` in `mobile/src`; only Reduce Motion is read (`ui/anim.ts:31`) | S | `ui/editorial/GlassHead.tsx`, `ui/anim.ts`, `mobile/package.json` (expo-battery) | none |

## Proposed lane order for the open work (RA2, 7 Dec; superseded by the FG build order above for FG's part)

Each lane owns the files listed and nothing else. A lane that needs a new engine function asks E0; a lane that needs a route or tab asks the lead. Lanes in the same wave have no shared files and can run together.

**Wave 1: no owner decision, no new engine work**
- **S1 Today prompts and advice** (Sonnet): `app/(tabs)/index.tsx`, `ui/today/**`. Soreness/weigh-in prompts, advice stack, preflight gym choice (needs one Start hook in `lib/workout.ts`, see S2).
- **S2 Workout extras** (Opus): `app/workout.tsx`, `lib/workout.ts`, `ui/workout/**`. Add exercise/travel, plate maths, bodyweight, in-session "why" and niggle prompt, rest sound.
- **S3 Plan insight** (Sonnet): `app/(tabs)/plan.tsx`, `ui/plan/**`. Quality and volume cards, exercise library screen, "from your log" history rows.
- **S4 Records and Body depth** (Sonnet): `ui/records/**`, `ui/body/**`. Per-lift chart and history, body map, plan fixes.

**Wave 2: needs E0 to extract first**
- **E1 Engine extraction** (Opus): `index.html`, `tools/native/extract-engine.mjs`, `packages/core/**`. `openSessionEditor`, `badRecordsReport`, `researchPicks`/`researchSignals`, specialization and calibration, share snapshot.
- **S5 Session repair** (Sonnet): `ui/history/**`, `app/session.tsx`. Edit/delete a session after E1.
- **S6 Research picks** (Sonnet): `ui/research/**`. After E1 and owner #14.
- **S7 Specialization** (Opus): new `ui/plan/Spec.tsx`. After E1 and S3 has released `ui/plan/**`.

**Wave 3: waits on an owner decision**
- **S8 Coach sharing** (Sonnet): new `app/shares.tsx`, `ui/shares/**`, `lib/shares.ts`. #6.
- **S9 Reminders** (Opus): new `app/reminders.tsx`, `ui/reminders/**`, `lib/reminders.ts`, and `proxy/accountworker.js` only if server push is chosen. #7.
- **S10 Import and data** (Opus): new `app/import.tsx`, `ui/import/**`, `lib/import.ts`, `ui/settings/Data.tsx`. #8 and #10 (JSON/CSV/gist, plan document, export, backup restore). Owns `mobile/package.json` for the picker and sharing packages.
- **S11 Profiles** (Opus): `state/AppState.tsx`, `lib/storage.ts`, new `ui/settings/Profiles.tsx`. #9.
- **S12 Tour and notices** (Sonnet): new `ui/tour/**`, `ui/notice/**`. After the final screen order and #11.

**Always last:** K store disclosure and privacy link (owner #2, #3), then a full device check pass (`docs/native/DEVICE-CHECKS.md`).

File-overlap check: S1 `ui/today`; S2 `workout`; S3 `ui/plan`; S4 `ui/records`+`ui/body`; S5 `ui/history`; S6 `ui/research`; S7 `ui/plan` (so after S3); S8-S12 use new paths. `lib/workout.ts` is S2 only. `mobile/package.json` is S10 only; S9 uses `expo-notifications`, already installed.

## Cautions

- This is a source read, not a device test. DONE means the code path exists; behavior still needs the checks in `docs/native/DEVICE-CHECKS.md`.
- Counts in the summary were totalled from the tables, one row per table line. This audit split some old rows (for example A, E), so row counts differ from the 6 Dec doc.
- Re-audit after the next merges; the redesign lanes (RB, RS, RW, RK) were still moving UI files.
