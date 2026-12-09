# Lane FW: the missing workout-screen features on the phone (9 Dec 2026)

Branch `claude/workout-features`, from `claude/native-staging` at f94ca3f. Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Brief: handoff/lanes/FW-prompt.md. Every rule is the web's own code through the engine; the phone only carries
its workout to that code and back (lib/workout.ts).

## What was built

| # | Feature | How (web code used) | Test | Preview |
|---|---|---|---|---|
| 1 | Lifts that count you say bw+ | The load box holds what you add under a fixed "bw+" (bwBoxOn, bwBoxText; storing is bwBoxStore's arithmetic: you + typed, blank stays blank). A belt lift opens on planLoadPh, so the belt stays on the plates at today's weight (decision 23: 154.8 at 139.8 becomes 153.4 at 138.4, still bw+15). Each card gets the web's hint line (exHintHTML): "bw+15 lb · last time bw+15 × 6, 7, 7". Warm-up rungs already said the belt (warmupPlan, lane WB). | `fw-bw.test.tsx` | `fw-bw.png` |
| 2 | Plate maths | One quiet line under the set you are on: "105 lb = 25 lb bar + 35 + 5 a side" (plateLine) from the gym's plates (plateBreakdown / kitNow), "you 139.8 + 15 lb on the belt" on a lift that counts you, or the web's gap sentence (plateGapFor/plateGapSay). Tap: the breakdown sheet (bar, each side, a flat drawing, "x a side short" when inexact). A missing plate step is answered in the sheet (writes prefs.plateStep like the web's chips). | `fw-plates.test.tsx` | `fw-plates.png`, `fw-plates-sheet.png` |
| 3 | Add, reorder, travel | "+ Add an exercise": type or pick (allExerciseNames), the web's suggestion fills sets × reps @ RPE (suggestProgramming), sets can be changed, the row is the web's planEntry (+ bwApply when it counts you). "↑ Earlier / ↓ Later" on each lift (entryOrderAfterMove; a done lift keeps its place, the rest clock follows, the screen stays on the lift). "Somewhere else today": presets and kit chips, the full preview, then switch (travelPlan / applyTravel; today only, started movements untouched). | `fw-session.test.tsx` | `fw-move.png`, `fw-add.png`, `fw-travel.png` |
| 4 | Start check | With more than one gym, a fresh workout asks once "Where are you training?" (home first, each gym's kit line). Picking one runs setSessionGym + applyGymPlan (that gym's remembered swaps); plates and kit are then that room's; the finished session carries gymId/gymName (as index.html finishWorkout). "Somewhere else" opens the travel sheet; "Skip" stops the question for this workout. | `fw-gym.test.tsx` | `fw-gym.png` |
| 5 | Rest glass head | A small crop of lane RS's hero-rest-drop (the drop only, no baked word) at the rest dock's top right, hidden from VoiceOver. GlassArt plays the loop only with Reduce Motion off and the screen focused; otherwise the still. | `fw-rest.test.tsx` | `fw-rest.png` |
| 6 | Voice entry | NOT BUILT. See below. | - | - |

Previews are browser renders (react-native-web, 393 x 852, Reduce Motion on), not iPhone screenshots: each carries
a yellow banner. Made by `node docs/native/features/fw-shots.mjs` after `cd mobile && EXPO_OFFLINE=1 npx expo export
--platform web --output-dir .expo-export/web`.

### 6. Why there is no voice entry on the phone

The web's voiceStart uses the browser's Web Speech API, which is free. React Native has no built-in speech
recognition. The free route on iOS is Apple's on-device SFSpeechRecognizer through a community module (for example
expo-speech-recognition). That is native code: it does not load in Expo Go, which is how the owner runs the app today
(docs/native/IPHONE-PREVIEW.md), so it needs a development build or a store build, i.e. EAS or Xcode, which is a paid
or owner-approved step. It also adds microphone and speech permission prompts. No paid service is involved, but it
cannot ship without that build decision. Owner question for later: "Do you want voice logging on the phone once we
move off Expo Go to our own build?"

## Files changed

Mine: `mobile/src/app/workout.tsx`, `mobile/src/lib/workout.ts`, new `mobile/src/ui/workout/{Plates,AddSheet,TravelSheet,GymSheet}.tsx`,
new tests `mobile/__tests__/fw-{bw,plates,session,gym,rest}.test.tsx`, `docs/native/features/fw-shots.mjs` and
`docs/native/features/shots/fw-*.png`.

Outside my list, kept small, for the lead to check at merge:
* `tools/native/extract-engine.mjs`: new ROOTS in one labelled "lane FW" block, and three CONSTANTS (TRAVEL_GEAR,
  TRAVEL_PRESETS, GEAR_TIERS). `packages/core/src/engine.generated.js` regenerated (1203 names); the extractor found
  no browser access in any of them. `packages/core/src/engine.ts`: types for the new roots, one block at the end.
  If FG also adds roots, the merge is the two lists side by side, then rerun the generator.
* `mobile/src/state/AppState.tsx`: ONE new generic action, `changeActive(fn)` (fn gets the open workout and the state,
  returns a new workout or null). Nothing else in the file changed.
* Read-only imports from `mobile/src/ui/settings/prefs.ts` (setPref, gymBits, gymById, fmtNum).
* `ActiveWorkout` gains optional `gymId`, `gymName`, `travelGear`, `gymAsked`; a session gains `gymId`/`gymName` when
  a gym was picked (the web's own fields). No metric, sync or stored-data meaning changes.

No testID, accessibilityLabel, role or haptic was removed. No existing test assertion was edited.

## How it was checked (real output)

* F1 commit e6a8ddf / c02967f: web suite in a clean worktree `node tests/run.js`: 389 of 390, the one failure
  `wblayout` (bw+ label at 430 pt, BROKEN: 9). The same spec on staging f94ca3f without my changes: the same
  BROKEN: 9, so it is pre-existing (font/environment dependent here). `extract-engine.mjs --check`: current.
* F2-F4 commit 0e4a018, in a clean worktree: `npx tsc --noEmit` exit 0; `npx jest` 72 suites, 567 tests passed;
  engine `--check` current; web suite: see the update below.
* F5 commits d53b0cf + 8525af3: in a clean worktree `npx tsc --noEmit` exit 0, `npx jest` 73 suites / 569 passed,
  engine `--check` current. Pushed before its web suite finished, at the lead's request.
* Merged `claude/native-staging` (9090969) at b0c0cc3: the only conflicts were the two root lists in
  extract-engine.mjs (FW and FG kept side by side; FG's CONSTANTS after FW's), engine regenerated (1266 names).
  On b0c0cc3: tsc 0; jest 82 suites / 623 tests passed (after `npm ci` for staging's new expo-battery);
  engine `--check` current; `wblayout` alone: all good (staging's eb7ee9d fixed it). Full web suite on b0c0cc3:
  PENDING when this was written (running).
* Copy: every new string run through tools/copy/tells.mjs lint: 0 hits.

## Left / notes

* Voice entry (above).
* The web's other start-check steps (energy, soreness, time) are not part of this lane; energy is on Today (FG).
* The travel/gym swaps are not undoable from the phone yet (the web has undoGymPlan); a single movement can be
  switched back with "Switch exercise".
* The web's "load under your bodyweight" fix line on a bw lift is not on the phone (the box already says bw+).
* Rest drop: blended with `screen` so the clip's black adds nothing to the dock's glass. In the browser preview a faint
  edge of the crop still shows (react-native-web blends a wrapper differently); check on the iPhone. The preview also
  shows the dock letting the set rows read through it: that is the kit's Dock (not this lane), the same problem WB
  fixed on the web (4c).
