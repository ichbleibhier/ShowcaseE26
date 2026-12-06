# L4b: accessibility part 2 (branch `claude/native-a11y-2`, based on `claude/native-staging` 36b36d6)

Checked here: `cd mobile && npx jest` 25 suites, 230/230 pass (209 before + 21 new in `__tests__/a11y2.test.tsx`);
`npx tsc --noEmit` clean; `expo lint` on my files: 22 errors, the same count as before my change (all older: `Date.now`/`Math.random`/ref-in-render
rules in WorkoutHero, RestBar, Celebration, Coach), 2 new warnings (exhaustive-deps on effects I added, disabled by comment where intended).
No existing assertion edited. Full web suite `node tests/run.js`: see the last section. Nothing here ran on an iPhone or with VoiceOver.

## Findings in my scope
| Finding | Status | File / test |
|---|---|---|
| Set rows need 296 pt (BLOCKER) | **Fixed in code, check on device.** Normal text: index 24 + three inputs (flex, min 44) + 44 tick + 4 gaps of 6 = 224 pt <= the 256 pt a 320-pt screen leaves. Large text (fontScale >= 1.3): the row stacks, tick beside "Set n", each input full width with its caption above. Every input/tick >= 44 x 44 | `workout.tsx` `SetRow`; a11y2 "at 320 pt ...", "at the largest text (2.4)..." (style-based: Jest has no layout engine) |
| Rest timer announcements | Fixed. No live region; one spoken label; "Rest window reached" and "Rest is over the target" announced once each at the thresholds, never per second; the exercise name wraps | `RestBar` (now exported); a11y2 rest tests |
| Load input unit | Fixed: "... set 1 load in pounds/kilograms" | a11y2 names tests (lb and kg) |
| RPE unexplained | Fixed: "... set 1 effort, RPE" + hint "1 is very easy, 10 is nothing left in the tank"; reps carry "Target 6-8" when planned | a11y2 |
| Exercise name one line | Fixed: wraps, is a heading. Reps/RPE caption `Label header={false}` | a11y2 |
| Warm-up rungs correctable | **Partly.** A ticked rung is now a 44-pt checkbox (checked, "done") instead of struck text. It cannot be UN-ticked: `AppState.tickWarm` only sets `true`. Needs a toggle in state (see lead notes). Done rungs use testID `warmdone-*` so the existing test (ticked rung stops being a `warm-*` button) still holds | a11y2 warm-up test |
| Finished: grade at large text | Fixed in code, check on device: line height 150 and no negative tracking at large text, growth capped at 1.3x | `finished.tsx`; a11y2 |
| "Next time" rows one element | Fixed: "Bench Press. Add 5 lb next time.. Written into your plan" (one element each) | a11y2 |
| Ask sheet (L5) | Fixed: question is a heading and gets focus on open; the backdrop is no longer a second "Leave the plan" stop; the yes/no result is announced | a11y2 |
| Settings recovery key + Show/Hide | Fixed: row reads "Recovery key, hidden" / "Recovery key, shown: 0 1 2 3 ..." (spelled out); toggle has `expanded` state, hint that it puts the key on screen, and an announcement | `(tabs)/settings.tsx` (own Pressable: kit `Button` has no hint/state props); a11y2 |
| Sync/deletion result announced once | Fixed: a message is spoken once (high priority); anything but "Synced." (failures, deletion errors) is a `role=alert` and takes focus; the status line has one label | a11y2 (key and status); the announce effect is not separately tested for sync |
| Report a problem kind | Fixed: a labelled radio group, each option a `radio` with selected/checked | `ReportProblem.tsx`; a11y2 |
| Report send result | Fixed: validation/sent/failed spoken once at high priority; errors are `role=alert` and take focus | a11y2 |
| Units switch (L6) | Checked: already `radiogroup` + `radio`/selected. Added `checked`, a "Units" group label, and an announcement for its result message | a11y2 |
| Celebration (L5) | Fixed: one modal element, label = score + headline (or "Full cycle complete, N moved") + "Tap to continue"; announced and focused on open; **with VoiceOver on it does not dismiss itself** (tap to go on); no overlay with Reduce Motion (already so) | `Celebration.tsx`; a11y2 |
| Cycle review slides (L5) | Fixed: each slide is one element read in order (kicker, headline, figure, unit, chips, rows, sub); "Slide n of N" progress; focus moves to the new slide; **with VoiceOver on there is no 5 s auto-advance and no hidden tap halves, Back/Next are real buttons** (same wording as the questions slide); plan answers are radios; plain review (Reduce Motion) rows are one element each | `cycle-review.tsx`; a11y2 |

## On-iPhone checks I affect (docs/native/DEVICE-CHECKS.md numbers)
10, 11, 12, 13 (workout); 14, 15 (finished); 24, 25, 26, 27, 29, 30, 31 (settings, report, units); and the empty L5 section: celebration,
ask sheet and cycle review (add these):
* L5-a. Finish a test workout with VoiceOver on: the celebration is read once (score + headline) and stays until you double-tap; then the grade card.
* L5-b. Odd-load question (if you can trigger it): the question is read first; Yes/No work; the answer line is spoken.
* L5-c. Close a cycle (or use a held review) with VoiceOver on: slides do not advance alone; swipe reads one slide per stop, "Slide n of N"; Next/Back work; Close works. Reduce Motion on: plain review.
* Item 13: record that a ticked warm-up rung cannot be un-ticked yet (known).

## Notes for the lead
* **Warm-up undo needs state:** `AppState.tickWarm(ei, wi)` (state/AppState.tsx ~154) does `w[wi] = true`; make it `w[wi] = !w[wi]` and the done rung's checkbox (which already calls `onTick` only when not done: change `if (!on) onTick(wi)` to `onTick(wi)` in `workout.tsx` Warm) becomes a real undo. Not mine (state/).
* kit `Button` takes no `accessibilityHint`/state; I used local Pressables where needed. A small additive prop in kit would let both go back.
* `RestBar` is exported from `workout.tsx` for the test (route files may export; `finished.tsx` already does).
* The jest window mock has fontScale 2, so the existing workout tests already run the stacked large-text set row; the 1.0 row is covered by the new tests.
