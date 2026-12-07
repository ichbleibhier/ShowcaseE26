# Lane H: the rest of Settings (branch `claude/native-settings2`, base `claude/native-staging` at f2c6262)

Sonnet session, 6 Dec 2026. Nothing here ran on an iPhone.

## What the phone does now
Settings keeps account, sync, units switch, report a problem, sign out and deletion exactly as
they were. A new "More settings" card opens five pages inside the same screen (a "‹ Settings"
back button; no new route):

1. **Training preferences** (web prefsSessionHTML + goal page): goal (`S.setup.goal`), progression
   auto/ask/hold, warm-ups auto/planOnly/manual, rate your sets (`rpe`), number to beat
   (`overloadTips`), research picks, ask me why (`S.askWhy`), how fast sets climb (`volClimb`),
   deloads, which day you train (`dayOrder`; going back to the rotation clears `S.override` as the
   web does), and, only when the plan has one-limb work, how a one-limb set is counted (`sides`)
   and which side goes first (`startSideFlip`, only once one-limb sets are logged). Web words, web
   defaults (`ui/settings/prefs.ts` PREF_DEFAULTS).
2. **Rest timer** (settingsRestTimerHTML + the rest rows of prefsScreenHTML): fixed rest in 15 s
   steps (15 s to 10 min, `restDefault`, "Go back to automatic rest" writes null), example ranges
   for big and small lifts from the engine's `restTargetFor`, rest clock up/down (`restClock`),
   when the rest is up: Nothing / Buzz / Notify my phone (`restAlert`), and Buzz on/off.
3. **Haptics**: `prefs.haptics` = "on" | "off" (the web's `hapticsOn()` is `haptics !== "off"`).
4. **Gyms and equipment** (prefsGymHTML, gymGearHTML): list with home gym star, add by typed name
   (no location read, no permission), rename (also renames `gymName` on its sessions and the
   active one), forget (confirm; sessions keep the name), equipment per gym: plates, dumbbell gap,
   stack step, smallest plate (when no plates ticked), heaviest dumbbell, Smith carriage, bar,
   "Use my usual kit at X"; plus the usual kit (bar mode total/plates, bar weight chips, plates,
   dumbbell gap, stack step, Smith carriage). A gym's first plate tap starts from the list shown.
5. **Licensing and Help**: the web's text, the MuscleMap MIT notice in full (offline), links.
   Help points to "Report a problem" on Settings (Contact support).

All writes go through `AppState.replaceState(fn)` on a copy (`ui/settings/useEdit.ts`); the
helpers in `ui/settings/prefs.ts` are pure and write the fields the web writes. Each change is
spoken once through `announce`.

## Files (all inside the lane's list)
`mobile/src/app/(tabs)/settings.tsx`; new `mobile/src/ui/settings/`: prefs.ts, controls.tsx,
useEdit.ts, TrainingPrefs.tsx, RestTimer.tsx, Gyms.tsx, LicenceHelp.tsx; new
`mobile/__tests__/settings2.test.tsx` (15 tests). No existing test or assertion edited.

## Checks (real numbers)
* `cd mobile && npx jest`: 34 suites, 312 tests, all pass. `npx tsc --noEmit`: clean.
* `node tests/run.js` from the root: see the line at the bottom of this note.

## What the lead must wire (outside my files)
* **workout.tsx must read `prefs.haptics`**: its `Haptics.impactAsync` (set tick, ~line 156) and
  `notificationAsync` (finish, ~line 343), and lane A's rest-up buzz, should be skipped when
  `state.prefs.haptics === "off"`. Until then the Buzz switch changes the stored value only.
* `prefs.restClock` ("down" is the web default): the workout's rest bar should follow it if it
  does not already.
* `prefs.restAlert = "notify"` asks for notification permission today only when lane A schedules
  the first notice (`scheduleRestNotice`); choosing it here asks nothing.
* `prefs.warmups`, `rpe`, `overloadTips`, `progression`, `deloads`, `dayOrder`, `sides`, `askWhy`,
  `S.setup.goal`, per-gym kit: written here; every consumer must read them as the web does.

## Left out, and why
* **Sound**: the phone plays none, so no switch (a switch that does nothing is worse than none).
* **Gym mode / view mode** (`S.viewMode`), **text size** (`prefs.textSize`) and the **rest-day
  soreness time** (`domsCheckTime`): no native consumer yet.
* **Location**: the web's "file sessions by gym" geolocation is not built, by the brief. Gyms are
  typed names with empty `spots`.
* **Undo toasts** (web "Undo" after each change): not built; each change is announced instead.
* One-limb detection (`anyUnilateralInPlan`) checks `sideMode`, `perSide` and `unilateral` on plan
  rows; the web also calls isSingleArm/isCrossover (name-based, not in the engine). Worth rooting.
* Tour, "what changed" and the move announcement from the web's Help page have no native screen.

## On-iPhone checks for docs/native/DEVICE-CHECKS.md
1. Settings > More settings: each of the five rows opens, "‹ Settings" returns; VoiceOver reads
   each page title as a heading and each choice as "name, selected".
2. Training preferences: change progression and Rate your sets, force-quit, reopen: both kept.
3. Rest timer: + and − step 15 s; the example time reads aloud; Notify asks for permission at the
   first rest.
4. Gyms: add "Garage" by name (no location prompt appears), star it, rename it, tick a plate, set
   a dumbbell gap, "Use my usual kit"; Forget asks first.
5. Licensing: "Show the licence" shows the full MIT text; links open.
6. Largest accessibility text: every chip stays 44 pt and nothing is cut off.

* `node tests/run.js` from the root: 371 specs passed, 0 failed (6 Dec 2026, on f748444; no timing flakes hit).
