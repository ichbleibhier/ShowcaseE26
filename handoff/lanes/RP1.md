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
