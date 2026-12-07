# Lane RM: phone-only reminders (Opus)
Branch `claude/native-reminders` from `claude/native-staging`. Lane note `handoff/lanes/RM.md`.
Owner decision #7 (docs/native/OWNER-DECISIONS.md): "Yes phone only": opt-in local notifications
scheduled on the phone; NO server push, NO Worker change.

YOU OWN: new `mobile/src/ui/reminders/**` (the sheet, the schedule logic, the notification
scheduling wrapper), new tests `mobile/__tests__/reminders*.test.ts(x)`, a new parity spec
`tests/specs/reminderparity.mjs` (+ list it in tests/run.js; tests/run.js is otherwise not yours),
`docs/native/redesign/phone/rm/`, `handoff/lanes/RM.md`. Read-only: everything else. NOT settings.tsx
(the lead adds the entry row), NOT a new route file under mobile/src/app (use a full-screen sheet),
NOT state/lib/packages/index.html/proxy (if you need an AppState field to store the reminder
preferences, first look for an existing prefs object the web uses for reminders and store them there
through AppState.replaceState; if impossible, describe the API in RM.md).

Mirror the web's reminder rules (index.html ~29722-29755 computes which reminders are due and when:
training day, sleep/wind-down, wake, rest, soreness check-in, etc.; and ~29889-29920 posts a schedule
to the server, which the phone must NOT do). Port the pure schedule computation into
ui/reminders/schedule.ts and prove it matches the web with reminderparity.mjs (load index.html in the
spec's usual way, run both on the same fixtures/times, compare). Then schedule them with
expo-notifications (already a dependency; see ui/workout/restAlarm.ts for how it is loaded lazily and
safely): ask for permission only when the person turns reminders on, explain plainly what they get,
handle denied permission (say how to change it in iOS Settings), reschedule when the plan or the
preferences change and on app start, cancel all when turned off, never more than iOS's pending
limit (64). Quiet hours if the web has them. Respect the existing rest alarm (do not cancel its
notifications). Editorial look (mobile/src/ui/editorial/*, E/ETYPE; handoff/lanes/RK.md); VoiceOver
labels; largest text. Tests with expo-notifications mocked: on/off, permission denied, reschedule on
change, the 64 cap, rest alarm untouched. `cd mobile && npx jest && npx tsc --noEmit`, the new spec
and `node tools/native/extract-engine.mjs --check` must pass. Push after every step; message the lead.
Read handoff/lanes/_common.md for the general rules.
