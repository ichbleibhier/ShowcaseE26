# Web → native feature gaps (re-audit RA2)

**Audited:** `claude/native-staging` at `7c943ea`, 7 December 2026. This replaces the 6 Dec snapshot (`9e10b5a`).
The web source of truth is `index.html`; the phone is `mobile/src/` (screens in `app/`, features in `ui/`, rules glue in `lib/`) over `packages/core/`.
This is a **source** audit: every status below comes from reading the phone code for a route, control or call, not from running it on a device. Where the code could not confirm a row it is **UNVERIFIED**, never guessed. Paths are relative to `mobile/src/`; line numbers are the declaration or the line that does the thing.

**Status:** DONE = the phone code does it (file:line). PARTIAL = part is there, the rest named. MISSING = no route or control. UNVERIFIED = not confirmable from code.
**Size:** S = one focused surface, M = several related surfaces, L = cross-screen or data-model work (relative, not a time estimate).
**Owner decisions** are numbered as in `docs/native/OWNER-DECISIONS.md` (#6 sharing, #7 reminders, #8 AI/PDF import, #9 profiles, #10 legacy files/CSV/gist, #11 move notice/news; others noted by number).

## Summary

Of the 66 rows audited: **DONE 27, PARTIAL 16, MISSING 23, UNVERIFIED 0** (two sub-points inside cells are flagged UNVERIFIED in their text).

| Area | Rows | DONE | PARTIAL | MISSING | What is left |
|---|---|---|---|---|---|
| E0 shared logic | 4 | 2 | 2 | 0 | Session editing, research picks, import adoption, share snapshot |
| A workout and finish | 14 | 8 | 2 | 4 | Add exercise/travel, plate maths, bodyweight, preflight, voice; soreness prompt, rest sound |
| B Today, rest, check-ins | 5 | 2 | 2 | 1 | Soreness/weigh-in prompts, advice stack, cycle detail |
| C plan building | 7 | 3 | 2 | 2 | Quality/volume cards, library, plan document, specialization |
| D history, repair, exports | 6 | 2 | 1 | 3 | Session editor, export/CSV (#10), bad-record report, per-lift chart |
| E Body | 7 | 3 | 2 | 2 | Body map, plan fixes, niggle entry, calibration |
| F Research | 4 | 2 | 1 | 1 | Personalised picks |
| G first run and import | 5 | 1 | 0 | 4 | Tour, AI/PDF importer (#8), backup restore (#10), move notice (#11) |
| H settings and data | 9 | 4 | 2 | 3 | Profiles (#9), backup/JSON/CSV (#10), repair tools, text size, privacy URL |
| I coach sharing | 2 | 0 | 0 | 2 | Everything (#6) |
| J reminders | 2 | 0 | 1 | 1 | Reminder schedule and push controls (#7) |
| K release/audit | 1 | 0 | 1 | 0 | Store disclosure, policy link (owner #2, #3) |
| **Total** | **66** | **27** | **16** | **23** | |

(Counts were totalled by script from the tables below, one row per table line.)

## What changed since 6 Dec

Landed and now counted DONE: first-run onboarding and plan builder, Body tab, Research tab, unit switch with backup/undo, gym profiles and kit, training and rest-timer preferences, haptics preference, History session detail with filter and heat grid, Record Book with per-lift page, check-ins and rest-day choice on Today, plan editing (split, custom split, layout, day editor, plan history with revert), workout depth (pairs, supersets, wave targets, swap, notes, rest controls and alarm, celebration, odd-load confirm, cycle review).

## Parallel-lane boundary (unchanged rules)

The lead alone wires new tabs/routes in `app/_layout.tsx` and `app/(tabs)/_layout.tsx` and changes shared `state/AppState.tsx`. Nobody hand-edits `packages/core/src/engine.generated.js`; new extraction from `index.html` goes through `tools/native/extract-engine.mjs` (E0 owner). Worker deploys and paid actions need the owner's explicit approval (`handoff/HANDOFF.md` section 0).

## E0 · shared web logic

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Plan, rest-day, check-in rules (`buildPlan`, `takeRestDay`, `releaseRestDay`, `sleepWindow`, `energyDue`) | DONE | Called through the engine: `ui/today/rest.ts:64` (takeRestDay), `:68` (releaseRestDay), `:104` (sleepWindowNow); `ui/onboarding/flow.ts` (adoptBuiltPlan) | n/a | n/a | none |
| Session editing, side pairs, swaps (`pairSidesOf`, `applySwap`, `supersetPair`) | PARTIAL | Pairs/supersets/swap used: `lib/workout.ts:514` (swapMovement), `:356` (supersetGroups), `:312` (pairWanted). `openSessionEditor`/`applyPairsPlan` (correcting a logged session) not wired anywhere | L | `packages/core`, `tools/native/extract-engine.mjs`, `index.html` | none |
| Body analysis and calibration (`bodyAnalysis`, `computeBodyAnalysisAt`, `landmarkCalibration`) | DONE (analysis) | `ui/body/BodyScreen.tsx:2` uses `computeBodyAnalysisAt`, `bodyKnowRows`, `weightTrend`; `ui/body/BodySheets.tsx:50` `landmarkConfidence`. `runCycleCalibration` not called (see E) | n/a | n/a | none |
| Research relevance and plan adoption (`researchSignals`, `researchPicks`, `adoptImportedPlan`, `aiPlanToProgram`) | PARTIAL | `ui/onboarding/flow.ts` uses `adoptBuiltPlan`; no call to `researchPicks`/`researchSignals`/`aiPlanToProgram` in `mobile/src` | M | `packages/core`, `index.html` | #8 for import |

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
| Voice entry for sets | MISSING | No `voiceStart`/`voiceApply` in `mobile/src` | L | new `ui/workout/Voice.tsx`, `app/workout.tsx` | needs a device test; no decision number |
| Preflight gym and workout readiness | MISSING | `app/(tabs)/index.tsx:68` Start calls `begin` then pushes `/workout`; no `openPreflight`/gym pick at Start. Energy question is asked on Today (`ui/today/CheckIns.tsx:139`) | M | `app/(tabs)/index.tsx`, new `ui/today/Preflight.tsx`, `lib/workout.ts` | none |
| Finish celebration | DONE | `app/finished.tsx:256` `<Celebration>`; `ui/finish/Celebration.tsx:144` | n/a | n/a | none |
| Odd-load confirmation (`askFinish`/`askConfirm`) | DONE | `app/finished.tsx:67` yes/no sheet; `lib/workout.ts:169` `hostedEngine` collects asks | n/a | n/a | none |
| End-of-cycle review | DONE | `app/cycle-review.tsx:94`; `ui/finish/review.ts:14`; `lib/workout.ts:226` `releaseHeldReview` | n/a | n/a | none |

## B · Today, rest and check-ins

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Rest day choice, floating/owed rest, schedule override | DONE | `ui/today/RestDay.tsx:21,95` (RestDay, TakeRest); `ui/today/rest.ts:64,68`; `app/(tabs)/index.tsx:131` | n/a | n/a | none |
| Sleep, wake and energy check-ins | DONE | `ui/today/CheckIns.tsx:33` (SleepSheet), `:72` (MorningSheet), `:139` (EnergyCard); `app/(tabs)/index.tsx:130,135` | n/a | n/a | none |
| Soreness, injury and weigh-in prompts on Today | MISSING | No `soreDueHTML`/`weighDueHTML` equivalent in `ui/today/` or `index.tsx`; weigh-in and niggles exist only on the Body tab (`ui/body/BodyScreen.tsx:78,298`) | M | `app/(tabs)/index.tsx`, new `ui/today/Prompts.tsx`, `ui/today/rest.ts` | none |
| Today advice stack and training readiness (`todayNotes`, `readinessNoteHTML`, `planVsTodayCardHTML`) | PARTIAL | Brief with readiness-style columns and sleep projection: `ui/today/Brief.tsx:17,25`. The web's note stack and plan-vs-today card are not present | M | `app/(tabs)/index.tsx`, `ui/today/Brief.tsx`, new `ui/today/Notes.tsx` | none |
| Cycle progress and rest-day view details | PARTIAL | `ui/today/CycleStrip.tsx` and `ui/today/cycle.ts` render the cycle; no `viewMove`-style detail screen (that is the move notice, see G) | S | `ui/today/CycleStrip.tsx` | #11 for the move notice part |

## C · plan building and editing

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Split picker, custom split, layout editor | DONE | `ui/plan/SplitEditor.tsx:23` (pick), `:71` (CustomSplit), `:112` (LayoutEditor); `ui/plan/planops.ts` | n/a | n/a | none |
| Create/edit/remove/reorder plan exercises and targets | DONE | `ui/plan/DayEditor.tsx:28,47,50,72`; `ui/plan/planops.ts` (saveExercise, removeExercise, moveExercise) | n/a | n/a | none |
| Plan history and revert | DONE | `ui/plan/PlanHistory.tsx:20`; `ui/plan/planops.ts:237` `revertChange`. Not shown: changes "from your log" (`PlanHistory.tsx:3`) | S | `ui/plan/PlanHistory.tsx` | none |
| Plan quality, volume and cycle-week cards | PARTIAL | Week shown as "6 days · week N" via `planWeekNow` (`app/(tabs)/plan.tsx:34`). No `planQualityCardHTML` or `planVolHTML` cards | M | `app/(tabs)/plan.tsx`, new `ui/plan/Quality.tsx` | none |
| Download a plan document | MISSING | No `downloadPlanDoc`/share of a plan; `expo-sharing`/`expo-file-system` are not in `mobile/package.json` | S | `app/(tabs)/plan.tsx`, new `ui/plan/export.ts`, `mobile/package.json` | #10 if it is treated as a file export |
| Exercise library, substitutions, gym-aware equipment | PARTIAL | Library shortlist in the swap sheet (`ui/workout/SwapSheet.tsx:5`, `lib/workout.ts:560`) and the day editor's name list (`ui/plan/DayEditor.tsx:90`). No standalone exercise intro/library screen | M | new `ui/plan/Library.tsx`, `ui/plan/DayEditor.tsx` | none |
| Specialization and calibration plan builder | MISSING | No `openSpecPage`/`specStartFromUI`/`runCycleCalibration` in `mobile/src` | L | new `ui/plan/Spec.tsx`, `packages/core` (E0) | none |

## D · history, session repair and exports

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Session detail: exercises, sets, notes, grade breakdown | DONE | `ui/history/SessionDetail.tsx:22`; route `app/session.tsx`, `app/_layout.tsx:47`; opened from `app/(tabs)/history.tsx:45` | n/a | n/a | none |
| History filtering and search | DONE | `ui/history/HistoryFilter.tsx:15`; `ui/history/model.ts:90` `filterSessions`; `app/(tabs)/history.tsx:80,119` | n/a | n/a | none |
| Correct/delete a session or set, side-pair repair | MISSING | `ui/history/SessionDetail.tsx:3` says editing and deleting are not there; no `openSessionEditor` call | L | `ui/history/SessionDetail.tsx`, new `ui/history/Editor.tsx`, `packages/core` (E0) | none |
| Session/workout export and history CSV | MISSING | No export control in History; no sharing/file library | M | `app/(tabs)/history.tsx`, new `ui/history/export.ts`, `mobile/package.json` | #10 (CSV) |
| Records: lift history and trends | PARTIAL | Record Book list and a page per lift with the trend line: `ui/records/RecordBook.tsx:100,120`; `ui/records/model.ts:38`. No chart or full per-lift session list (`liftHistoryHTML`, `rbSparkCol`) | M | `ui/records/RecordBook.tsx`, `ui/records/model.ts` | none |
| Bad-record audit and repair report | MISSING | No `badRecordsReport` in `mobile/src` | S | new `ui/records/Audit.tsx`, `packages/core` (E0) | none |

## E · Body

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Body tab: verdict, numbers, "things to know", muscles vs landmarks | DONE | `app/(tabs)/body.tsx`; tab at `app/(tabs)/_layout.tsx:74`; `ui/body/BodyScreen.tsx:69,266` | n/a | n/a | none |
| Muscle map drawing | MISSING | `ui/body/BodyScreen.tsx:6` says there is no body-map drawing; a muscle list stands in for it | M | `ui/body/BodyScreen.tsx`, new `ui/body/Map.tsx` | none |
| Muscle detail and trends | PARTIAL | `ui/body/BodySheets.tsx:36` `MuscleSheet`. Plan fixes (`fixPlanLabel`, `applyFixPlan`) not wired | M | `ui/body/BodySheets.tsx`, `ui/body/model.ts` | none |
| Weigh-ins, tape measurements, trends | DONE | `ui/body/BodySheets.tsx:93` `WeighSheet`; `ui/body/BodyScreen.tsx:108,331`; `ui/body/model.ts` (`saveWeighIn`, `weightTrend` via screen) | n/a | n/a | none |
| Injury ("niggles") records | PARTIAL | Open and settled niggles are listed (`ui/body/BodyScreen.tsx:297-310`, model `ui/body/model.ts:139`). No control to log or settle a niggle found in `ui/body/` (`openHurt`) | M | `ui/body/BodyScreen.tsx`, `ui/body/BodySheets.tsx`, `ui/body/model.ts` | none |
| Sleep/recovery in Body | DONE | Recovery tiles (`bodyRecoveryTiles`) listed in `ui/body/BodyScreen.tsx:2` | n/a | n/a | none |
| Specialization, cycle calibration | MISSING | See C (same work) | L | see C | none |

## F · Research

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Research tab: feed, topics, filters, search | DONE | `app/(tabs)/research.tsx`; tab at `app/(tabs)/_layout.tsx:76`; `ui/research/ResearchScreen.tsx:75`; `ui/research/model.ts` (`filterList`, `search`) | n/a | n/a | none |
| Paper detail, links, saved/read, offline copy | DONE | `ui/research/ResearchScreen.tsx:38`; `ui/research/useResearch.ts:1`; offline copy `ui/research/cache.ts` | n/a | n/a | none |
| Personalised picks, "apply to my training" | MISSING | `ui/research/ResearchScreen.tsx:4` says personalised picks are not there; only the setting `researchPicks` exists (`ui/settings/prefs.ts:14`) | L | `ui/research/ResearchScreen.tsx`, new `ui/research/Picks.tsx`, `packages/core` (E0) | owner #14 gate on research copy/launch |
| Paper sharing and read progress | PARTIAL | Share button `ui/research/ResearchScreen.tsx:145`, read/seen state in `useResearch.ts`. Reading-progress watch (`researchArmReadWatch`) UNVERIFIED | S | `ui/research/ResearchScreen.tsx` | none |

## G · first run and AI plan import

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Guided onboarding: units, goal, split, equipment, plan start | DONE | `ui/onboarding/Onboarding.tsx:41`; `ui/onboarding/Builder.tsx:94`; `ui/onboarding/flow.ts`; route `app/_layout.tsx:40`; `app/welcome.tsx` | n/a | n/a | none |
| First-use tour and demo | MISSING | No `startTour` in `mobile/src` | M | new `ui/tour/**`, lead wiring | none (final screen order first) |
| AI/PDF plan importer | MISSING | `ui/onboarding/Onboarding.tsx:10` says reading a plan from a file is not on the phone; no file picker dependency | L | new `app/import.tsx`, `ui/import/**`, `lib/import.ts`, `mobile/package.json` | **#8** |
| Backup restore during import | MISSING | No `aiTryBackup` or file restore | M | `ui/import/**`, `lib/import.ts` | **#10** |
| Move notice and release news | MISSING | No `openMoveNotice` in `mobile/src` | S | new `ui/notice/**`, lead wiring | **#11** |

## H · settings, profiles and local data tools

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Unit conversion with backup and undo | DONE | `ui/settings/UnitSwitch.tsx:50`; `lib/unitswitch.ts`; `lib/unitbackup.ts` | n/a | n/a | none |
| Gym profiles, equipment, bar/plate settings | DONE | `ui/settings/Gyms.tsx:28`; `ui/settings/prefs.ts:71,82` (addGym etc.); no location read by design (`Gyms.tsx:4`) | n/a | n/a | none |
| Training preferences: goal, RPE, progression, overload tips | DONE | `ui/settings/TrainingPrefs.tsx:13,31,38`; `ui/settings/prefs.ts` | n/a | n/a | none |
| Rest timer, alert, haptics preference | DONE | `ui/settings/RestTimer.tsx:27,63`; haptics read at `app/workout.tsx:272`; `lib/haptics.ts:20` | n/a | n/a | none |
| Text-size choice and quiet/notification preferences | PARTIAL | Text follows the system size (`ui/a11y.ts:79`, `maxFontSizeMultiplier` in `app/(tabs)/_layout.tsx:44`); no in-app text-size control or quiet-hours setting | S | `app/settings.tsx`, `ui/settings/prefs.ts`, new `ui/settings/Text.tsx` | #7 for quiet hours |
| Multiple local profiles / clients | MISSING | One credential and state (`state/AppState.tsx`); no picker | L | `state/AppState.tsx`, `lib/storage.ts`, new `ui/settings/Profiles.tsx` | **#9** |
| JSON backup/import, CSV, GitHub gist/repo sync | MISSING | No `exportJSON`/`importJSON`/`buildCSV`/`repoBackup` in `mobile/src`; account sync only (`lib/sync.ts`) | L | new `ui/settings/Data.tsx`, `lib/backup.ts`, `mobile/package.json` | **#10** |
| Storage quota, rescue and data repair tools | MISSING | No `storageMeasureQuota`/`rescueBackupOnce`/`patchRestore` in `mobile/src` | M | new `ui/settings/Repair.tsx`, `lib/storage.ts` | none |
| Licence/help detail and privacy policy link | PARTIAL | Licensing and Help pages: `ui/settings/LicenceHelp.tsx:15`; report form `ui/settings/ReportProblem.tsx`; account deletion `app/settings.tsx:171`. No approved privacy-policy link (not found in `LicenceHelp.tsx`) | S | `ui/settings/LicenceHelp.tsx` | owner #2 (approved policy URL) |

## I · coach sharing

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Create/list/revoke expiring coach links | MISSING | No `shareCreate`/`shareList` in `mobile/src` (only deletion-time revoke, server side) | M | new `app/shares.tsx`, `ui/shares/**`, `lib/shares.ts`, `packages/core` (E0 snapshot) | **#6** |
| Read coach snapshot, share options | MISSING | No reader or option screen | M | `ui/shares/**` | **#6** |

## J · reminders and notifications

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Training, sleep, wake, rest, soreness reminders | PARTIAL | Only the rest-up local notice exists (`ui/workout/restAlarm.ts:28`, `expo-notifications` in `mobile/package.json:21`). No reminder schedule or route | L | new `app/reminders.tsx`, `ui/reminders/**`, `lib/reminders.ts` | **#7** |
| Push diagnostics, unsubscribe, test notification | MISSING | No `pushDisable`/`pushDiagHTML`/`pushTestLocal` | M | `ui/reminders/**`, `proxy/accountworker.js` if server push | **#7** (and approval to deploy a Worker) |

## K · release/docs/audit

| Feature | Status | Evidence / what is missing | Size | Files | Owner decision |
|---|---|---|---|---|---|
| Accessibility and store disclosure audit | PARTIAL | `docs/native/A11Y-AUDIT.md`, `A11Y-AUDIT-codex.md` and `store/` drafts exist; screen reader support is visible in code (`ui/a11y.ts`). Final disclosure and approved policy links remain; device checks UNVERIFIED | M | `docs/native/**`, `store/**` | owner #2, #3 |

## Proposed lane order for the open work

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
