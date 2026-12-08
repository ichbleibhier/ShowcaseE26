# Lane RM: phone-only reminders (owner decision #7) — branch `claude/native-reminders`

Status: done and pushed. No deploys, no Worker or proxy change, nothing posted to any server.
Gates (run 8 Dec 2026, real output): `cd mobile && npx jest` = **62 suites, 476 tests pass** (2 new suites, 17 new tests);
`npx tsc --noEmit` = no output; `node tools/native/extract-engine.mjs --check` = "engine.generated.js is current";
`node tests/specs/reminderparity.mjs` = "all good".

## What it does
Opt-in local notifications scheduled on the phone with expo-notifications: the web's three reminders (which session is up at an
hour you choose; start the sleep clock at your night-start time; the morning check-in at your predicted wake time), worked out on
the phone from the same rules as the web's `plannedReminders()`. Nothing is sent anywhere; the web's `/push/schedule` post has no
phone counterpart.

* **Permission is asked only when "Turn on reminders" is pressed.** Before that, nothing is asked or scheduled. Refused: the sheet
  says "Notifications for Element 26 are turned off in iOS Settings, so nothing can be shown. Open Settings, tap Notifications, then
  Element 26, and turn on Allow Notifications.", with "Open Settings" (`Linking.openSettings`) and "Check again". Nothing is stored.
* **Turning on** fills in the web's defaults (as `pushEnable`): `remindAt "18:00"` if empty, `remindBed`/`remindWake` true if unset.
* **Turning off** cancels every reminder this lane scheduled.
* **Rescheduled** on app start, on coming back to the foreground, and 400 ms after any state change (plan, session, rest, sleep,
  reminder settings, a sync pull) — via `ReminderKeeper` (see "For the lead"). An identical set is not rescheduled.
* **Ours only.** Every reminder has identifier `e26-rem-<kind>` and `data.e26 = "reminder"`; cancelling filters on exactly that.
  `cancelAllScheduledNotificationsAsync` is never called, so the rest alarm (`ui/workout/restAlarm.ts`) is never touched.
* **64 limit.** Counts what else is pending (e.g. the rest alarm) and keeps the soonest that fit in 64 (`capToLimit`). In practice
  the list is at most 5.
* **Quiet hours:** the web has none, so none here. The bedtime one skips a night already answered; training skips a day trained.
* **Rest clock:** the web posts the rest deadline as a reminder too (a tab can't keep a timer). The phone's rest alarm already
  does that natively, so it is left out of this list on purpose.
* **Signed out:** the keeper cancels ours (mode "welcome"); `wipeLocal` already clears the phone's on/off switch.

## Where the settings live
* `S.remindAt` / `S.remindBed` / `S.remindWake`: the web's own fields in the training state, written with
  `AppState.replaceState`. They sync and mean the same on both apps.
* Whether **this phone** shows reminders: phone-only, key `e26.native.reminders` in the app's SQLite kv store (`switch.ts`;
  `switch.web.ts` uses `e26.preview.reminders` in localStorage for browser previews). Deliberately **not** `S.pushOn`: that one
  says a browser holds a push subscription, and sharing it would make the phone ring because of a browser's choice, or make
  the web post a schedule for a phone that never asked.

## Files (all new, all this lane's)
* `mobile/src/ui/reminders/schedule.ts` — pure port of `plannedReminders()` and its helpers (`nextAtMinute`, `wakeSamples`,
  `medianOf`, `typicalSleepH`, `predictedWake`, `sleepNeedH`, `fmtMinOfDay`, `fmtHours`, `reminderVariant` and both lists of
  closing lines, the composition half of `reminderText`), plus `capToLimit`. No engine, no React; loadable by Node.
* `facts.ts` — what only the engine knows (which day is up, rest due, the session's movements, the hook), from `createEngine`.
* `notify.ts` — the expo-notifications wrapper (lazy, guarded, ours-only, capped, DATE triggers).
* `control.ts` — on/off, permission flow, the state edits (as the web's handlers), `applyReminders`.
* `switch.ts`, `switch.web.ts` — the phone-only on/off switch.
* `RemindersSheet.tsx` — the full-screen sheet. `ReminderKeeper.tsx` — keeps the schedule current. `index.ts`.
* `mobile/__tests__/reminders.test.ts` (9 tests), `mobile/__tests__/reminders-sheet.test.tsx` (8 tests).
* `tests/specs/reminderparity.mjs` (+ listed in `tests/run.js` REQUIRED, after onboardparity: the only change to run.js).
* `docs/native/redesign/phone/rm/` — browser previews + `rm-shots.mjs`.

## How it was checked
* **reminderparity.mjs** (real web app in Chromium, page clock fixed; phone code in Node, types stripped, same fixture and clock),
  14 steps: reminders off; all on with no wake samples; after the training hour; five logged mornings plus an approx one and a
  7.5 h target; trained today; the sleep clock running at 23:40; the morning after with "not yet"; a wake time and 7:05; last session
  of the cycle; a load the app moved; a rebuild; sleep tracking off with a bad time; back on late evening; a rest taken this morning.
  1. **The rules:** schedule.ts given the web's own facts equals `plannedReminders()` (minus "rest") exactly — kind, time, title,
     body — at every step; `predictedWake`/`typicalSleepH`/`sleepNeedH` equal the web's.
  2. **The facts:** facts.ts on the generated engine gives the same training sentences and session names as the web at every step,
     and the whole list equals the web's wherever no soreness check is due (where one is, the phone has the rest of the list and no
     soreness reminder — see "Left").
  3. Real work: every kind appears (train, bed, wake, sore, sore2); trained today → tomorrow; sleep clock → bedtime tomorrow and
     a morning titled "Looks like …h …m last night"; "Asleep by … for your 7.5 h"; 7:05 used; sleep off drops both; bad time drops
     training; "Last session of the cycle", "Smith Flat Bench Press is up to 100 lb", "… at 100 lb, rebuilding", "Rest day. Nothing
     to log" all appear; the 64 cap.
  4. Control: the same phone code a day later answers differently.
* **Jest, expo-notifications mocked as an in-memory pending list:** off by default with nothing asked; on → one permission prompt,
  the web's defaults, exactly the computed list scheduled with DATE triggers and our ids; denied → stays off, nothing stored, no
  re-prompt; permission removed later → ours cancelled at the next check; a change reschedules, an identical state does nothing;
  a session today moves training to tomorrow; off cancels ours and leaves a pending rest-alarm notification (also across a
  reschedule), `cancelAll` never called; 63 others pending → 1 of ours (the soonest), 73 → 0; nothing in the past; sleep off drops
  bed/wake. Screen: off state (word "reminders." as a header, one cream button), on (switches with role "switch" and checked state,
  previews "Today at 6:00 PM: “…”"), the hour stepper (role "adjustable", ±15 by button and by VoiceOver increment/decrement, the
  scheduled time follows), wake switch refused with the web's words when there are under 3 mornings, denied panel + Open Settings,
  off message, largest text (fontScale 3: rows stack in a column), the keeper (schedules at start, follows a change, cancels on
  sign-out).
* Copy: every string in the sheet run through `tools/copy/tells.mjs` lint: 62 strings, 0 flagged. `copystatic` all good.
* **Browser previews** (react-native-web, NOT iPhone screenshots; banner on each), `docs/native/redesign/phone/rm/`:
  rm-1-off, rm-2-on, rm-3-on-scrolled, rm-4-denied. Made with a temporary LOCAL patch mounting `<RemindersSheet visible/>` in
  settings.tsx (reverted; settings.tsx is unchanged in git) and the browser's Notification permission stubbed for on/denied.
  New screen, so there is no before image and no changed-pixel figure.

## Spec changes old vs new
None. No existing test or assertion edited.

## For the lead (files I may not touch)
1. **Settings row** (settings.tsx): e.g. a `HairlineRow label="Reminders"` that opens
   `<RemindersSheet visible={open} onClose={() => setOpen(false)} />` from `../ui/reminders`.
2. **Mount the keeper once** inside `AppProvider` in `mobile/src/app/_layout.tsx`: `<ReminderKeeper />` (renders nothing).
   Without it, reminders are rescheduled only while the sheet is open, so a reminder text goes stale and the next day's training
   reminder is not set after the one-shot fires.
3. **Engine roots** (tools/native/extract-engine.mjs, then regenerate): `reminderText`, `sessionNameFor`, `domsRemindFor`,
   `domsCheckMin`, `gName`. facts.ts already uses them when the engine exports them (`typeof E.reminderText === "function"`), so
   nothing else changes. Until then facts.ts approximates two things: the hook's load (planLoadFor) for percentage-of-max rows and
   for "plates only" without a stored `barAdd` (the hook then reads "Opens with X" with no load), and exercise-name matching by case
   and spacing instead of canonical aliases. Parity on the fixture is exact.
4. **Soreness reminders** need a soreness check-in on the phone to answer them; until there is one the phone computes none, even
   after the roots exist only the list is computed — decide whether to enable it once that screen exists.

## Left / not checked
* Not run on an iPhone (no device here): delivery, the iOS permission dialog, Focus/Low Power behaviour, a tap on a notification
  (it opens the app; no deep link to the sleep clock or the session — a later step could add a response listener).
* Only the next occurrence of each kind is scheduled (as on the web); if the app is not opened for days, the keeper cannot run, so
  later days get no reminder until it is opened. Scheduling several days ahead would mean guessing future sessions; not done.
