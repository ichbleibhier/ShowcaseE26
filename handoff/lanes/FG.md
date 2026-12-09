# Lane FG: missing features outside the workout screen (done, 9 Dec)

Branch `claude/features` from `claude/native-staging` 640c9d8. Brief: handoff/lanes/FG-prompt.md.
Build order and the re-audit: docs/native/FEATURE-GAPS.md (top). Previews: docs/native/features/shots/
(made by `tests/sim/fg-phone-shots.mjs`, browser previews at 393 x 852, not iPhone screenshots).

## Built so far

| # | Feature | Commit | Phone files | Engine roots added |
|---|---|---|---|---|
| 1 | Soreness check and weigh-in line on Today (one hairline row each, under Start, only when due) | b20ee09 | ui/today/due.ts, ui/today/DueRows.tsx, app/(tabs)/index.tsx | domsDueToday, domsCheckOpen, domsCheckTime, domsCheckTimeLearn, soreWrite, soreSkipMark, bodyLogDue, bodyDueLine, rbDays, reminderText, sessionNameFor, domsCheckMin, gName; constants SORE_WORDS, SORE_BY_PEAK |
| 1b | Soreness reminder on the phone (owner approved) | 5b7e796 | (ui/reminders/facts.ts picks it up by itself) | domsRemindFor |
| 2 | Fix a past session from History | 9727e35 | ui/history/edit.ts, ui/history/SessionEditor.tsx, ui/history/SessionDetail.tsx | sweepSessionPRs, scoreWorkout, suppressFromSession, unsuppressFromSession, sideTarget, bwSeedSet |
| 3 | Per-lift chart and session list on the Record Book lift page | e21b640 | ui/records/RecordBook.tsx, ui/records/model.ts | liftSessions |
| 4 | Text size: by design the phone follows iOS Text Size (lead's ruling) | - | - | - |
| 5 | First-run tour (five plain cards, Next / Back / Skip; Settings > Help: Take the tour) | 360be94 | ui/tour/tour.ts, ui/tour/Tour.tsx, app/(tabs)/index.tsx, ui/settings/LicenceHelp.tsx | - |
| 6 | Share the plan as a document (.doc through the share sheet) | 9b9d316 | ui/plan/planDoc.ts, app/(tabs)/plan.tsx | buildPlanHTML; `profileName` became a host cut (default "Me") |
| 7 | Research: Relevant to your training, first (up to three, each with its reason) | f0308e4 | ui/research/picks.ts, ui/research/ResearchScreen.tsx | researchPicks, researchSignals, researchPersonalOn |
| 8 | Plan builder searches the web's whole exercise library | a85e3cc | ui/plan/build/library.ts | constant EX_LIBRARY |
| 9 | Low Power Mode: glass heads show their still | ba0b106 | ui/anim.ts (useLowPower), ui/editorial/GlassHead.tsx; mobile/package.json adds expo-battery ~58.0.4 | - |

Tests added: mobile/__tests__/todaydue, sessionedit, liftchart, tour, plandoc, researchpicks, library, lowpower.

## Existing test assertion changed (owner approved)

* `mobile/__tests__/reminders.test.ts:164`, test "nothing in the past is scheduled; sleep tracking off drops bedtime
  and morning": old `toEqual(["train"])`, new `toEqual(["train", "sore", "sore2"])`. Why: the pin recorded the
  phone's old gap (no soreness reminder). The owner's words, relayed by the lead on 9 Dec: "Turn the soreness
  reminder on for the phone". No other assertion was changed.

## Gate results (seen, not assumed)

* b20ee09 (#1): web `node tests/run.js` 387 specs passed, WEB EXIT 0; jest 69 suites / 555 tests; tsc clean;
  engine --check current; core 19/19.
* 5b7e796 (soreness reminder): jest 73 suites / 577 tests; tsc clean; engine current; core 19/19.
* f0308e4 (#7, index.html changed): jest 74 / 581; tsc; engine; core 19/19. Full web suite on it: running when
  this note was written (93 specs passed, none failed so far); result to be sent to the lead.
* ba0b106 (#9, last feature): jest 76 suites / 586 tests; tsc clean; engine --check current.
* Not run on ba0b106: the full web suite (the lead runs it before merging; only #7 touched index.html).

## Web change (index.html), one line of behaviour-neutral code

`researchSignals()` calls `exById()`, which is defined nowhere in the app, so its "what they actually train" block
has always thrown inside its try and left `sig.muscles` unset. FG adds `function exById(id){ return null; }` with a
comment: the web returns exactly what it did before, and the engine can carry researchSignals. Making that signal
real would change the web's research order (sessions carry a name, not an ex id; RESEARCH_MUSCLE_WORDS uses its own
muscle keys): a decision for the owner, not done.

## Not done, and why

* #4 in-app text size: lead's ruling, the phone follows iOS Text Size.
* Session editor parts not ported: renaming an entry, converting plain sets to L/R pairs, per-session bar weight,
  adding a new exercise to a past session. "Apply to my training" on a paper. A standalone exercise library screen.
* The Rest glass head: lane FW.
* Previews are browser previews (react-native-web), not iPhone screenshots; Low Power Mode cannot be switched on in a
  browser, so its preview is the still frame, the same one Reduce Motion shows.

## Notes for the lead

* Today now opens the tour for anybody whose state has only the old `tourDone` flag (generation 1), as the web
  does. The shared fixture is such a state, so other lanes' Today previews will show the tour unless they set
  `tourGen: 2`.
* Web typo seen in the plan document (index.html buildPlanInner): "eight to eleven days. ." (double full stop).
* The Rest glass head goes to FW (lead's ruling).
