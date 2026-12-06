# Lane B: Today rest days and check-ins (Sonnet, branch claude/native-today2)

## What it does
All rules are the shared engine's, run on a copy of the state (`rest.ts` `withEngine`), stored with `AppState.replaceState`.
* **Rest day**: `takeRestDay`, `releaseRestDay`, `restOwedNow`, `scheduledRestToday`, `isRestToday`, `restCreditsLeft`, `restsFloat`. On a training day whose rests float, a "Take today as a rest day" card (the web's confirm words; "Both rest days are used this cycle." when none left). On a rest day the web's screen: "N days done. Nothing to do today.", the Rest day card (plan's rest, or "Recovery is where the growth happens."), "Cancel rest day" for a rest you took, the "You missed a workout" offer (Train X instead / Keep the rest day), and Tomorrow's session.
* **Skip day**: `takeSkipDay`/`releaseSkipDay` are in `rest.ts`; the screen lists this cycle's skipped days on the rest view with "I trained on <date>" (the web's release).
* **Sleep**: moon-style "Sleep" button while the night window is open (`sleepWindowNow`) or the clock runs; "turning in?" sheet (Good night / Not yet / Don't ask at night), "asleep since" sheet (cancel it), morning sheet ("you woke up at", wake and bed times as hh:mm, saves `checkins[date].wokeAt/bedAt/sleep`). Opening rules are the web's `openingPrompts`/`maybeMorning`, once per open.
* **Energy**: the web's five words (Empty, Low, OK, Good, Great, stored 2/4/6/8/10) as an inline card on Today while `energyDue`.
* Files: `mobile/src/app/(tabs)/index.tsx`, `mobile/src/ui/today/{rest.ts,RestDay.tsx,CheckIns.tsx,Sheet.tsx}`, `mobile/__tests__/today2.test.tsx` (18 tests).

## Decisions and differences from the web
* **Energy is a card, not a sheet at Start.** The web asks as the session opens (S.active). Existing tests press Start and expect /workout at once, and Workout is lane A's, so it sits on Today. `EnergySheet` (the web's sheet) is exported and tested if the lead wants it in Workout/preflight (lane A).
* **"Train today instead" on a scheduled rest** (testID `start`): the web does not offer it unless a workout was missed. Existing tests (a11y2 cycle review) need a Start button on that date; it writes the same tombstone as the web's "train instead". Remove it if the owner wants the web exactly.
* **Morning sheet stops at 12:00, not after 12:00** (web: minute > 720). One minute earlier; a test clock sits at exactly noon and the modal hid Start.
* Morning sheet takes hh:mm text, not a time picker (no native picker dependency added).

## Advice stack: nothing shown
The web's Today no longer draws `todayNotes` (owner stripped it: see viewToday comments). `deloadNote`, `sleepNote`, `asymNote`, `focusNote`, `ruleNotes`, `readinessNoteHTML` are not in the engine (only `deloadActive`, `deloadDue`, `sleepWindow`, `sleepProjection`, `trimForSleep`), so nothing is shown. Needs an E0 family if wanted: the five note builders and `readinessToday`. `sleepProjection`/`trimForSleep` exist in the engine but are unused: the web shows them in the pre-workout flow (lane A / preflight).
Also not done: bodyweight in the morning sheet, push reminder sheet (`pushAskDue`), the plate/data-issue/weigh-in notices (Body lane).

## Checks
mobile jest 28 suites, 260/260; tsc clean. Full suite (node tests/run.js): 368 specs passed, 0 failed.

## Lead wiring
None: no route files. Nothing outside my files changed.

## On-iPhone checks to add to docs/native/DEVICE-CHECKS.md
* Float-rest plan: Today > Take today as a rest day > confirm > rest screen shows; Cancel rest day returns it.
* After 22:30 (or your sleep time): Sleep button appears; Good night starts the clock; relaunch next morning shows "you woke up at" with the night; Save logs it; "I'm not asleep, cancel it" drops the clock.
* Energy card: tap Good; it disappears and stays gone for the day.
* VoiceOver: sheets are modal, every button is 44 pt, five energy words read as buttons.
