# Lane RP1 (branch claude/redesign-p1): Workout, rest dock, Finished, Cycle review, Records

Status: all five screens restyled and pushed. Gate: `cd mobile && npx jest && npx tsc --noEmit` = 55 suites, 438 tests pass (430 old untouched + 8 new in `rp1-editorial.test.tsx`), tsc clean.
herolock untouched (no file it hashes was edited).

## What changed (files)
* `app/workout.tsx`: all type/colour from `E`/`ETYPE`; exercise cards are hairline blocks (no GlassCard); heading is "01 / Smith flat bench" in display numerals; new `LiftsLine` ("2 of 6 lifts · aim rpe 8" plus one segment per lift, green when every set is done); the clock is still `GlassHero scene="workout"` (the existing glass slot, its testIDs `glass-figure-workout`, `hero-top-right` are pinned by app.test); rest dock clock is `numXL`, no glow; Finish is the one `PrimaryButton`; Close and Discard stay quiet/danger.
* `ui/workout/*` (PairSet, RestControls, SetTag, Sheet, NoteSheet, SwapSheet): same tokens, flat outline pills, cream "I'm ready", no glow.
* `app/finished.tsx`: the grade is the display word (`testID="grade"` child is still the bare grade, lowercased by `textTransform` + a separate full stop, so `a11y2` large-text and `finish*` tests hold); verdict line (first advice, else the points); `StatTriplet` (minutes from startedAt/finishedAt, sets, lifted); new bests as green hairline rows with `DoneCheck`; part-by-part, next time, loads, plan sync as hairline sections; one cream Done. Stat "records" tile dropped (new bests are listed right below).
* `app/cycle-review.tsx`: bloom gradient removed, slides left-aligned in display type, rows hairline, plan answers outline pills (chosen = cream), one cream "Let's go" / Done; plain review is hairline sections, "Moved up" in green.
* `ui/finish/Celebration.tsx`: bloom gradient, prism disc and text glows removed (cream disc, Inter Display number).
* `ui/records/RecordBook.tsx`: "records." display word under a "Record book" / count top line (count stays `records-count`), in-reach and lift rows are hairline rows, lift page "your best" is one big figure between hairlines, green only for a beaten-this-month dot and an upward trend.
* new test `__tests__/rp1-editorial.test.tsx`.

## Glass slots (placeholders until the shapes lane sends files)
* Workout: the live `GlassHero` ring (kept).  Finished, Records, Cycle review: a marked `GLASS SLOT` comment where the render goes; compositions leave the big word/number unobstructed.

## How I checked
* `npx tsc --noEmit` clean; full `npx jest`: 55 suites / 438 tests pass. (a11y2 caught two of my breakages mid-way, the exercise-name heading text and the grade's large-text metrics; both fixed, tests untouched.)
* Browser previews, BROWSER PREVIEW not an iPhone screenshot: `docs/native/redesign/phone/rp1/{before,after}/` (before = commit 5d0766c). Changed pixels (>24 luma delta, 786x1704): workout 23.6%, workout-logged 22.1%, finished 12.3%, finished-more 12.4%, records 19.7%. Under the 30% aim: these are mostly black pages and the restyle is type/structure, not fills; I did not pad it.
* Not checked: a real iPhone, Dynamic Type beyond the jest cases, the cycle-review slideshow and the ask sheet visually (cycle preview step timed out in the browser script).

## Spec changes old vs new
None. No existing assertion edited.

## Left
* The real glass shapes (Finished, Records, Cycle review); `AskSheet` in finished.tsx still uses the old blur/sheen sheet (it keeps its look; restyle with the kit Sheet if wanted); lint has 15 pre-existing react-hooks errors in Celebration/finished, unchanged.

## Round 2: Gym mode is the only workout layout (OWNER-DECISIONS #20)
* `app/workout.tsx` shows ONE unit at a time (a lift, or a superset/pair pair which is one unit). New `ui/workout/gym/Gym.tsx`: `LiftStrip` (chips "01 Name", done = green with a check, the next unfinished one has a dot, tap = jump), `LiftNav` (Previous lift / Next lift buttons, labels say where they go, "none, this is the first/last" at the ends), `useSwipe` (clearly horizontal drag only, so scrolling and the number wells are untouched), `nextUnfinished`.
* Auto-advance: when the lift in focus gets its last set done, focus moves to the next unfinished one (the entry fades in via `Rise`, which is fade-only under Reduce Motion). Starts on the first unfinished lift. Rest dock, Finish/Close/Discard, swap, notes, warm-up, pairs, the odd-load confirm (Finished) all unchanged; set wells for load and reps are bigger (26).
* testIDs: a non-focused lift's own testIDs (set-, w-, r-, d-, swap-, note-, warm-, tip...) exist only while it is in focus; the strip chip leading to it is `lift-<ei>` (ei = the unit's first entry; a superset's chip is the first leg's index). New: `lift-strip`, `gym-focus`, `lift-prev`, `lift-next`.
* Test changes under decision 20 (assertions kept, setup only, except one):
  * `workout2ui` superset test, old: render then `getByTestId("superset-4")`; new: `press("lift-4")` first. Same for the pair test (`side-5-0-L`...).
  * `workout2ui` switch/note test, old: `press("swap-1")` directly; new: `press("lift-1")` before it, and `press("lift-0")` before `note-0`.
  * `app.test` advice test, old: `getAllByTestId("tip").length > 3` (every card on one page); new: exactly 1 tip in focus, then tap lift-1..3 and see 1 tip each. THIS ONE CHANGES AN ASSERTION'S SHAPE (the "more than 3" cannot hold with one lift on screen); the Beat-line content assertions are unchanged.
* New tests `__tests__/rp1-gym.test.tsx` (4): one lift in focus, jump via strip, Previous/Next labels and moves, auto-advance after the last set, `nextUnfinished`.
* Gate: `npx jest` 56 suites / 442 tests pass, `tsc --noEmit` clean.
* Preview: `docs/native/redesign/phone/rp1/gym/` (BROWSER PREVIEW; before = `phone/rp1/after/workout*.png`, the long page). Swipe is untested in jest (PanResponder, browser preview not driven); I used RN's PanResponder rather than gesture-handler to keep jest simple. Auto-advance is not yet checked with a superset as the finishing unit.

## Round 3: gym polish (lead's 5 points)
1. Compact head: the old 340-pt `GlassHero` is gone from the workout. `WorkoutHero` is now the session name + "N sets done" on one top line and the clock at 52 pt under it; the same test IDs are kept on it (`hero-top-right`, `glass-workout` label "0:0x elapsed, since ...", `glass-figure-workout`), so app.test is untouched. The live glass ring is therefore NOT on the workout any more: a marked `GLASS SLOT` in `WorkoutHero` (right of the clock) is where the shapes lane's small render goes. At 390x844 (previews `phone/rp1/gym/`) the first set row starts at about y=420 and rows 1-3 are above the fold with the rest dock open.
2. Set rows: weight and reps are 34 pt tabular wells (56 tall), RPE 22, the done check is the kit's 44 pt round tick, hairline between rows.
3. Heading: "01" is a small muted line above the name; the name wraps on its own line (superset legs show "A1"/"A2" the same way).
4. Dock: compact (clock 56 pt, "Target" line dropped from the screen but still in the rest bar's spoken label), scroll padding is its real height (168) instead of 236, and the warm-up ramp, Switch exercise and Add a note moved BELOW the set rows (`Tools`), the Beat line is 2 lines + a one-line footnote, so the next set to log is never under the dock.
5. Tests (`rp1-gym.test.tsx`, now 6): auto-advance after a SUPERSET finishes (focus returns to lift 1, wrapping, `superset-4` gone); swipe left/right and a too-small drag, driven through PanResponder's responder handlers with a hand-made touch history (it works in jest). No existing test assertion changed in this round; `rp1-editorial.test` (mine) now looks for `ETYPE.num` instead of `numXL` because the clock got smaller.
* Gate: jest all pass, tsc clean (see the push message for the counts).

## Round 4: sentence-case labels
* "WEIGHT PR / REP PR / STRENGTH PR" (engine words, untouched in data) now show as "New best, weight / reps / strength" in the green under a set (`ui/workout/prLabel.ts`), and the same label on Finished's new-best rows and their spoken label.
* The cycle celebration's "FULL CYCLE COMPLETE" keeps its string (finish2ui pins it) but is drawn lowercase (`textTransform`).
* Swept workout, finished, cycle-review, records, ui/workout, ui/finish for uppercase/tracked text: nothing else left ("RPE 8" is an abbreviation).
* Spec change under decision 17, old vs new: `app.test` `pr-0-0` `toHaveTextContent("WEIGHT PR")` -> `("New best, weight")` (the real check stays: the badge appears on a record set).
* Gate: 58 suites / 448 tests pass, tsc clean.
