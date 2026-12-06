# Web → native feature gaps

**Source snapshot:** `claude/native-mobile` at `9e10b5a` on 6 December 2026. The web source of truth is `index.html`; the phone is `mobile/src/app/`, `mobile/src/ui/`, `mobile/src/lib/`, and `packages/core/`. This is a source inventory, not a device or behavior test. “Missing” means no user route or control in this native snapshot; the synced state may still carry web data. The older `docs/native/ASSESSMENT.md` inventory predates the merged Records, cycle strip, support report and Finished screen, so those are counted as present here (`mobile/src/app/records.tsx`, `(tabs)/index.tsx`, `(tabs)/settings.tsx`, `finished.tsx`).

**Size:** S = one focused surface, M = several related surfaces, L = cross-screen or data-model work; relative scope, not a time estimate. **Order:** 0 = already in flight or shared prerequisite; 1 = next independent UI wave; 2 = after shared logic; 3 = service, owner or release dependency. Rows identify a web function, the phone's current boundary, and the dependency. A named function is evidence of web behavior, not a claim that it is already callable from `packages/core`.

## Parallel-lane boundary

The lanes below have distinct proposed **write ownership**. The lead alone wires new tabs/routes in `mobile/src/app/_layout.tsx` and `(tabs)/_layout.tsx`, and changes shared `AppState.tsx` after agreeing interfaces. **E0 (Opus)** owns any new extraction from `index.html` into `packages/core` via `tools/native/extract-engine.mjs`; nobody hand-edits `engine.generated.js`. E0 must publish typed inputs/outputs before dependent UI lanes start. UI lanes can build their own screens and components in parallel after that handoff. Lanes A and H wait for the ongoing finish and units work described in `handoff/HANDOFF.md` (L5/L6); do not give their files to another lane meanwhile.

| Lane / model | Exclusive proposed files | Can run with | Dependency |
|---|---|---|---|
| E0 · **Opus**, web-shared logic | `index.html`, `tools/native/extract-engine.mjs`, `packages/core/**` | Read-only planning in all UI lanes | Lead freezes engine API; parity tests when implemented |
| A · **Opus**, workout/session semantics | `mobile/src/app/workout.tsx`, `mobile/src/lib/workout.ts`, `mobile/src/ui/workout/**` | B–G, I–J after E0 | After current L5 finish lane; no edits to E0 files |
| B · **Sonnet**, Today/readiness UI | `mobile/src/app/(tabs)/index.tsx`, `mobile/src/ui/today/**` | A, C–G, I–J | E0 for rest/check-in rules |
| C · **Sonnet**, plan UI | `mobile/src/app/(tabs)/plan.tsx`, `mobile/src/ui/plan/**` | A–B, D–G, I–J | E0 for editing/building rules |
| D · **Sonnet**, history UI | `mobile/src/app/(tabs)/history.tsx`, new `mobile/src/app/session*.tsx`, `mobile/src/ui/history/**` | A–C, E–G, I–J | E0 for edits/exports; lead adds route |
| E · **Sonnet**, Body UI | new `mobile/src/app/body*.tsx`, `mobile/src/ui/body/**`, `mobile/src/lib/body.ts` | A–D, F–G, I–J | E0 Body analysis and safeguards; lead adds tab |
| F · **Sonnet**, Research UI | new `mobile/src/app/research*.tsx`, `mobile/src/ui/research/**`, `mobile/src/lib/research.ts` | A–E, G, I–J | Existing research Worker; lead adds tab |
| G · **Opus**, first-run and import | `mobile/src/app/welcome.tsx`, new `mobile/src/app/import*.tsx`, `mobile/src/ui/import/**`, `mobile/src/lib/import.ts` | A–F, I–J | E0 where plan/adoption rules overlap; owner approval for AI service changes |
| H · **Sonnet**, settings/data UI | `mobile/src/app/(tabs)/settings.tsx`, `mobile/src/ui/settings/**`, new `mobile/src/app/data*.tsx` | A–G, I–J after L6 | Current L6 units lane, lead-provided state API |
| I · **Sonnet**, sharing UI | new `mobile/src/app/shares*.tsx`, `mobile/src/ui/shares/**`, `mobile/src/lib/shares.ts` | A–H, J | Existing account Worker routes; lead adds entry point |
| J · **Opus**, reminders/notifications | new `mobile/src/app/reminders*.tsx`, `mobile/src/ui/reminders/**`, `mobile/src/lib/reminders.ts`, `proxy/accountworker.js` if needed | A–I | Native notification design and owner-approved Worker changes/deploy |
| K · **Codex**, docs/audit | new `docs/native/*` audit/inventory files only | All | No code ownership; owner decisions stay explicit |

## E0 · shared web logic (Opus; order 0, then 2)

The generated engine currently exports `cycleSlots`, `cycleProgress`, coaching, warm-ups, records, grades, rest targets and `settleSession` (`packages/core/src/engine.generated.js:4`, `engine.ts`). It does **not** export the Body, plan-editor, session-editor, check-in, swap or share-snapshot families below. E0 should extract only needed pure rules, use host callbacks for UI, and add web/native parity checks; it owns `index.html` changes so no other lane collides with the source of truth. This is a prerequisite rather than a new phone screen.

| Feature to expose | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Plan, rest-day, check-in rules | `buildPlan`, `buildCustomSplit`, `takeRestDay`, `releaseRestDay`, `sleepWindow`, `energyDue` | `currentSplit` and `todaysWorkoutId` in core; `CycleStrip` read-only | L | Generated interfaces and state parity | 0 → 2 |
| Session editing, side pairs, swaps | `openSessionEditor`, `applyPairsPlan`, `pairSidesOf`, `applySwap`, `supersetPair` | `workout.tsx` logs simple sets; `sets.ts` can read side pairs | L | Shared session shape and parity; current L5 | 0 → 2 |
| Body analysis and calibration | `bodyAnalysis`, `computeBodyAnalysis`, `landmarkCalibration`, `runCycleCalibration` | Synced body fields can exist; no Body route | L | Body data types, no invented figures | 2 |
| Research relevance and plan adoption | `researchSignals`, `researchPicks`, `adoptImportedPlan`, `aiPlanToProgram` | No Research/import route | M | Local relevance privacy; import validation | 2 |

## A · workout and finish (Opus; owns Workout and its native session adapter)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Per-side left/right paired sets and weaker-side rules | `entryPerSide`, `pairSidesOf`, `setSide`, `pairBlockHTML` | `workout.tsx` has one load/reps/RPE row; `packages/core/src/sets.ts` reads existing pairs, but `lib/workout.ts` creates flat sets | L | E0 side rules; session migration/parity | 0 after L5 |
| Superset grouping, rounds and rest locks | `supersetPair`, `supersetRounds`, `supersetGroupHTML`, `restLocks` | One card per exercise and simple latest-set rest bar in `workout.tsx` | L | E0 grouping rules; accessible alternative to group gestures | 2 |
| Planned wave/percentage/set-specific targets | `planEntry`, `setPrescription`, `planLoadFor`, `setLabelsHTML` | `lib/workout.ts` copies only basic plan fields; `coach.ts` shows tips/warm-ups | L | E0; current L5 plan-field work; grade parity | 0 after L5 |
| In-session swap, exercise add/reorder, travel alternatives | `openSwapModal`, `applySwap`, `openAddExercise`, `openTravel`, `applyTravel` | Fixed entries created at Start in `lib/workout.ts`; no edit controls | L | E0 swap/plan identity rules | 2 |
| Exercise and set notes, technique, soreness/injury prompt | `openExNote`, `setNoteHTML`, `maybeAskWhy`, `soreAskInline`, `openHurt` | Plan note displays in session, no note entry in `workout.tsx` | M | E0 note/flag semantics; Body lane for shared injury display | 2 |
| Bodyweight mode, plate maths, bar/implement adjustments | `bwSeedSet`, `plateLineHTML`, `plateBreakdown`, `implementWeight` | Numeric load cells only in `workout.tsx` | M | E0 load rules; gym equipment settings | 2 |
| Rest alarm, stop/extend, next-set guidance, sound | `scheduleRestAlert`, `fireRestAlert`, `stopRest`, `restNextLineHTML` | `RestBar` shows elapsed time/window; no alarm or controls | M | Native local notifications; settings preference | 2 |
| Voice entry for sets | `voiceStart`, `voiceApply`, `voiceMode` | Manual TextInputs only | L | Permission/device testing; text-entry fallback | 3 |
| Preflight gym and workout readiness | `openPreflight`, `pfFinish`, `askEnergyAtStart` | Today Start calls `begin` directly | M | B/C/H gym and check-in state; lead Start wiring | 2 |
| Finish celebration, odd-load confirmation, cycle review | `celebrate`, `askFinish`, `flushHeldCycleReview`, `openCycleReview` | `finished.tsx` shows grade/PRs/progression; no celebration or review; engine host defaults decline/hold | M | Current L5; E0 `askConfirm`/cycle host hooks | 0 after L5 |

## B · Today, rest and check-ins (Sonnet; owns Today UI)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Rest day choice, floating/owed rest, schedule override | `takeRestDay`, `releaseRestDay`, `restOwedNow`, `scheduledRestToday` | `todaysWorkoutId` picks the day; `CycleStrip` only reads state | M | E0 rest rules and state update API | 1 after E0 |
| Sleep, wake and energy check-ins | `openSleepSheet`, `sleepWindowNow`, `energyDue`, `askEnergyAtStart` | Today has no check-in controls; imported state may contain check-ins | M | E0 data rules; H reminders preferences | 2 |
| Soreness, injury and weigh-in prompts | `soreDueHTML`, `openHurt`, `weighDueHTML`, `openBodyLog` | No native prompts or Body entry | M | E Body entry and E0 | 2 |
| Today advice stack and training readiness | `todayNotes`, `noteStackHTML`, `readinessNoteHTML`, `planVsTodayCardHTML` | Workout list and Start in `(tabs)/index.tsx`; no readiness/advice stack | M | E0 advice signals; Body/check-in state | 2 |
| Cycle progress and rest-day view details | `cycleProgress`, `cycleFootHTML`, `viewMove` | `CycleStrip` and line are present; no rest-day action/detail screen | S | E0 for actions; current strip can be reused | 1 |

## C · plan building and editing (Sonnet UI after E0)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Split picker, custom split and layout editor | `openSplitEditor`, `switchSplit`, `buildCustomSplit`, `setSplitLayout` | `(tabs)/plan.tsx` only lists the current split and days | L | E0 split rules; lead state API | 2 |
| Create/edit/remove/reorder plan exercises and targets | `openPlan`, `openExEditor`, `openAddExercise`, `planOrderFix` | Plan list is read-only; `lib/workout.ts` reads it | L | E0 plan edits and identity; A must consume updated fields | 2 |
| Plan quality, volume, cycle week, history and revert | `planQualityCardHTML`, `planVolHTML`, `planWeekCardHTML`, `openPlanHistory`, `planRevert` | Split name and exercise rows only | L | E0 derived figures and audit log | 2 |
| Download a plan document | `downloadPlanDoc`, `buildPlanHTML` | Plan is view-only with no export control | S | Native file/share sheet and plan serialization | 2 |
| Exercise library, substitutions and gym-aware equipment | `openExerciseIntro`, `openSwitchExercise`, `swapOptionsFor`, `gymGearHTML` | Exercise names only; no library or swap UI | M | E0 exercise data; H gym preferences | 2 |
| Specialization and calibration plan builder | `openSpecPage`, `specStartFromUI`, `runCycleCalibration` | No plan-builder flow | L | E0 Body analysis; E Body screen | 3 |

## D · history, session repair and exports (Sonnet UI after E0)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Session detail with exercises, sets, notes and grade breakdown | `showHistorySession`, `sessionCardHTML`, `sessionTechLegend` | `(tabs)/history.tsx` shows date, title, grade and aggregate sets/volume; no detail action | M | E0 session presentation; D-owned route | 1 |
| History filtering and session search | `viewHistoryBody`, `showHistorySession` | `(tabs)/history.tsx` is a reverse chronological list with no filter or search | S | D session detail route and native search state | 1 |
| Correct/delete a session or set, including side-pair repair | `openSessionEditor`, `editSetRowsHTML`, `applyPairsPlan` | No session editor; history cards are static | L | E0 safe mutation/deletion and parity | 2 |
| Session/workout export and history CSV | `downloadWorkout`, `openWorkoutExport`, `buildCSV`, `planHistoryCSV` | No export/share control in History | M | E0 serialization and native file/share sheet | 2 |
| Records depth: lift session history and trends | `viewRecordOne`, `liftHistoryHTML`, `rbSparkCol` | `records.tsx`/`RecordBook.tsx` has summary and lift detail; no full per-lift session history or trend chart | M | Existing `buildRecordBook` core; E0 for history figures | 2 |
| Bad-record audit and repair report | `badRecordsReport`, `exportBadRecords`, `haveBadRecords` | No data-quality report | S | E0 audit logic; H data tools | 3 |

## E · Body (Sonnet UI after E0)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Body tab: muscle map, volume bands, verdict and “Things to know” | `viewBody`, `bodyAnalysis`, `bodyKnowRows`, `openMuscleDetail` | No Body route or tab; synced state may contain `bodyLog` | L | E0 Body analysis/landmarks; lead tab wiring | 2 |
| Muscle detail, trends and plan fixes | `openGroupDetail`, `openLandmarkChain`, `fixPlanLabel`, `applyFixPlan` | No equivalent screen | L | E0 derived values and plan mutations; C plan UI | 2 |
| Weigh-ins, tape measurements and trends | `openBodyLog`, `weighDueHTML`, `measPair`, `bodyWeightNow` | No native input or chart; full sync can pull web entries | M | E0 measurement/unit rules; H unit choice | 2 |
| Sleep/recovery and injury records in Body | `checkinsOver`, `hurtLog`, `hurtsHTML`, `openHurt` | No Body UI; B can collect some prompts later | M | E0 recovery rules; B check-in handoff | 2 |
| Personalized landmarks, specialization, cycle calibration | `landmarkCalibration`, `specOfferCardHTML`, `runCycleCalibration` | No Body analysis controls | L | E0 safeguards; C plan builder | 3 |

## F · Research (Sonnet UI with existing Worker)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Research tab: feed, topics, filters and search | `viewResearch`, `researchFetchFeed`, `researchFilterList`, `researchSearch` | No Research route; native tabs have Today, Plan, History, Settings | M | Existing research Worker and offline cache; lead tab wiring | 1 |
| Paper detail, source links, saved/read state and offline copy | `researchDetailHTML`, `researchToggleSave`, `researchMarkRead`, `researchCacheWrite` | No reading UI; synced state may hold web bookmarks | M | Worker API; cache/storage policy | 1 |
| Personalized picks and “apply to my training” | `researchSignals`, `researchPicks`, `openResearchApply`, `researchMyNumbers` | No native relevance view | L | E0 local-only signal rules; C plan edits; research launch gate | 2 |
| Paper sharing/citation and reading progress | `researchShare`, `researchMarkSeen`, `researchArmReadWatch` | No native paper action or read state UI | S | Worker paper URL and native share sheet | 2 |

## G · first run and AI plan import (Opus)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Guided onboarding: goal, split, equipment, units, plan start | `startOnboarding`, `viewOnboarding`, `finishOnboarding`, `buildPlan` | `welcome.tsx` offers account sign-in/create/phone-only, then hands off to read-only Plan | L | E0 plan builder; C/H settings; lead route gating | 2 |
| First-use tour and demo | `startTour`, `tourPaint`, `tourDemoRest` | No native guided tour | M | Final screen order; native accessibility review | 3 |
| AI/PDF plan importer with review and name repair | `openAIImport`, `aiRun`, `aiPlanToProgram`, `aiResolveNames`, `aiUsePlan` | No importer or file picker | L | Existing Gemini proxy; E0 plan adoption; file/privacy review | 3 |
| Existing backup restore during import | `aiTryBackup`, `aiRestoreWholeBackup` | Sign-in pulls an account; no file restore | M | H data import, format validation | 3 |
| Move notice and release news | `openMoveNotice`, `viewMove`, `setMoveState` | No native notice or release-notes route | S | Owner-approved copy; lead route wiring | 3 |

## H · settings, profiles and local data tools (Sonnet UI after L6)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Unit conversion with backup and undo | `switchUnitsConverting`, `undoUnitSwitch`, `unitBackupInfo` | `(tabs)/settings.tsx` displays unit and says change it on web; `packages/core/src/units.ts` has conversion | M | Current L6 units lane; safe state replacement | 0 after L6 |
| Gym profiles, equipment, location choice, bar/plate settings | `prefsGymHTML`, `gymGearHTML`, `addGym`, `setHomeGym`, `plateDeriveCardHTML` | No gym or equipment controls | L | E0 gym rules; A/C consume settings; location permission only if chosen | 2 |
| Training preferences: goals, RPE, progression, overload tips, rest/sound | `prefsScreenHTML`, `prefsSessionHTML`, `settingsRestTimerHTML`, `trainingGoal` | Settings shows account, sync, units and support only | M | E0 preference semantics; A/B UI consumes | 2 |
| Text-size choice, haptics and quiet/notification preferences | `prefsScreenHTML`, `hapticsOn`, `settingsRestTimerHTML` | Native text follows platform defaults in places; no preference controls; workout haptics are unconditional in `workout.tsx` | M | Native accessibility settings; A/J consumption | 2 |
| Multiple local profiles / clients | `openProfilePicker`, `openProfileManage`, `openProfileEditor` | One credential/state in `AppState.tsx`; no profile picker | L | Account namespace model; lead approval of state API | 3 |
| JSON backup/import, CSV and GitHub gist/repo sync | `exportJSON`, `importJSON`, `buildCSV`, `repoBackup` | Account Worker sync only; `lib/api.ts` strips GitHub token from account blob | L | Native document picker/files; safe restore/merge; owner choice on legacy sync | 3 |
| Storage quota, rescue and data repair tools | `storageMeasureQuota`, `rescueBackupOnce`, `patchRestore` | SQLite local store, no storage/repair UI | M | Mobile storage design; explicit restore safeguards | 3 |
| Licence/help detail and privacy policy link | `settingsLicensingHTML`, `settingsHelpHTML`, `settingsDataHTML` | Report form, account and deletion are present; no licence or approved privacy-policy page | S | Approved store policy URL and owner contact; L3 docs | 3 |

## I · coach sharing (Sonnet UI; existing account Worker)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Create/list/revoke expiring coach links | `shareSnapshot`, `shareCreate`, `shareList`, `shareRevoke` | No native share route; account deletion does revoke server links | M | E0 snapshot allowlist; existing Worker `/share`, `/shares`; account required | 2 |
| Read coach snapshot and optional body/sleep/injury/notes choices | `shareViewHTML`, `shareOpts`, `setShareOpt` | No native reader/option screen | M | E0 snapshot semantics; privacy review; universal link decision | 2 |

## J · reminders and notifications (Opus; service dependent)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Training, sleep, wake, rest and soreness reminders | `plannedReminders`, `pushSyncSchedule`, `openPushSheet` | `expo-notifications` is in `mobile/package.json`, but no native reminder route or schedule | L | Native local-vs-server delivery design; permission; H settings | 3 |
| Push diagnostics, unsubscribe and test notification | `pushDisable`, `pushDiagHTML`, `pushTestLocal` | No native push controls | M | Owner-approved Worker/API changes and deploy; device test | 3 |

## K · release/docs/audit (Codex; no app files)

| Feature | Web function(s) in `index.html` | Phone today | Size | Depends on | Order |
|---|---|---|---|---|---|
| Accessibility and store disclosure audit | Web UI across `index.html`; `settingsDataHTML` | `docs/native/A11Y-AUDIT.md` and `store/` drafts exist; native fixes and approved policy links remain | M | Owner legal details, device checks and final feature set | 3 |

## Sequencing and cautions

1. Finish and merge current L5/L6 before A/H touch their owned files. E0 can specify shared APIs while independent Research feed (F) and History detail shell (D) begin. The lead merges and wires routes after each wave.
2. Extract parity-tested rules in E0, then run A–E and G's UI portions in parallel under the file boundaries above. Use the generated engine; do not copy web maths into screen code (`packages/core/src/engine.ts`, `handoff/HANDOFF.md` N3).
3. Run service or policy-dependent work (AI import, sharing, reminders, data restore, release notice) after data, privacy and owner decisions. Worker deploys and paid actions require the owner's explicit approval (`handoff/HANDOFF.md` section 0).

This table is a capability inventory, not a promise of complete parity. In particular, `mobile/src/app/finished.tsx` already shows grade, records and next-load advice, `mobile/src/ui/records/RecordBook.tsx` already has record summaries, and `mobile/src/ui/today/CycleStrip.tsx` already renders the cycle. The gaps above are the missing depth or actions around those surfaces. Snapshot only: recheck the native branch after the other lanes merge.
