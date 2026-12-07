# Lane RB1: redesign Phase B1 (branch claude/redesign-b1)

Today (everything below the hero), Workout, rest timer, Finished, Cycle review, Records, on the Phase A kit. The hero is untouched (`herolock.test.ts` passes unmodified); no behaviour, data, engine or navigation change; every testID, accessibility label and role is kept; every haptic is kept (the tick still buzzes in the screen's handler).

## Files

| File | What changed |
|---|---|
| `mobile/src/app/workout.tsx` | exercise cards are `GlassCard` (mint rim when all sets are done), set tiles, Beat tile, warm-up rungs, glass pills for Switch and Note, per-exercise `ProgressTrack`, rest clock as a display figure with a track, toast via the kit `Toast`, the floating dock, empty state via `Empty`. `restClockText`, `RestBar`, `SET_GAP`, `SET_INDEX_W`, `SET_TICK` still exported |
| `mobile/src/ui/workout/Tick.tsx` (new) | the done tick: 0.97 press, squash then springy pop, ring of mint light, luminous mint fill |
| `mobile/src/ui/workout/Cell.tsx` (new) | glass input well (48 tall via minHeight), accent glow on focus |
| `mobile/src/ui/workout/RestDock.tsx` (new) | the rest timer as a floating thick-glass panel; springs up, drops away; `DOCK_SPACE` is the scroll room under it |
| `mobile/src/ui/workout/PairSet.tsx`, `RestControls.tsx`, `SetTag.tsx`, `NoteSheet.tsx`, `SwapSheet.tsx`, `Sheet.tsx` | restyled on the kit (Tick, Cell, Chip, Field, PressableScale); the local Sheet is now the shared glass sheet |
| `mobile/src/ui/rb1/motion.tsx` (new) | `Rise` (staggered entrance), `usePop`, `useRing`, `Landed` |
| `mobile/src/ui/rb1/GlassSheet.tsx` (new) | the kit `Sheet` plus keyboard lift, scrolling and title focus; used by Today's and Workout's sheets |
| `mobile/src/app/(tabs)/index.tsx` | only below the hero: sleep chip, empty state, brief, Start, workout card. Hero block untouched |
| `mobile/src/ui/today/RestDay.tsx`, `CycleStrip.tsx`, `Brief.tsx` (BriefColumns), `CheckIns.tsx`, `Sheet.tsx` | composed glass panels, streak as a `Stat`, plates, check-in sheets on the glass sheet and kit `Field` |
| `mobile/src/app/finished.tsx`, `src/ui/finish/Celebration.tsx` | the grade moment, `Stat` figures, section tracks, record chips, glass ask sheet (its testIDs and `accessible=false` backdrop kept), glass celebration |
| `mobile/src/app/cycle-review.tsx` | glass slide parts, kit `Field` and pills, progress segments, plain review in glass |
| `mobile/src/ui/records/RecordBook.tsx` | glass panels, closeness tracks, kit `Field`, lift page lead figure |
| `mobile/__tests__/rb1.test.tsx` | 9 new tests (Tick, Cell, dock, rest controls, Rise, GlassSheet) |
| `docs/native/redesign/SCORES.md` | B1 after-scores appended |
| `docs/native/redesign/after-b/*.png` | browser previews (no real blur, no hero) |

## Scores

Before (SCORES.md Phase A): Today rest 2.8, Today training 3.0, Workout 2.9, Rest 2.9, Finished 3.2, Cycle review 3.0, Records 2.6. After: 4.2, 4.2, 4.6, 4.8, 4.4 (Celebration 4.3), 4.2, 4.3. Mean 4.4. Lines 6 and 7 are from the code and need the phone.

## States covered

Empty (no plan, no active workout, no records, no review, nothing found in search), first run, lots of data (long plan list shows "and N more", long record book, many sets), largest Dynamic Type (the set row stacks as before, the new tiles and wells grow by minHeight, display numbers cap at 1.3 to 1.4), Reduce Motion (Rise fades only, no pop, no ring, dock fades, celebration skipped as before), error (none new: nothing here loads). Loading does not apply, everything is local state.

## Motion added (all Reanimated, UI thread, transform and opacity, nothing animates blur)

Tick: press 0.97, 70 ms squash to .84 then the liquid spring, a ring that opens to 1.9x and fades. Panels: `Rise`, 320 ms ease-out, 40 ms stagger capped at index 6. Rest dock: spring in, 160 ms out. Rest and exercise progress: the kit track (settle spring, retargets every second). Toast: sheet spring. Sheets: the kit's spring and flick. Records and Today rows: `Rise`.

## Pieces to promote to the kit (lead)

`Tick`, `Cell` (a Field variant for number wells), `RestDock` (a floating glass dock, would suit any bottom bar), `Rise`, `usePop` and `useRing` (anim.ts), `GlassSheet` (the keyboard lift and scroll the kit Sheet lacks), `Landed`. A lit-tone `Chip` for the tick would also remove a few one-off pill styles in workout.tsx and CycleStrip.

## iPhone checks for the owner

1. Workout: log a set. The tick should squash, pop and send out a mint ring, with the buzz at the same moment. Log six sets in a row: does it ever lag?
2. Rest dock: it should spring up from the bottom after a tick, sit clear of the home indicator, and drop away on I'm ready. Check the real blur over the set rows and that the last set can be scrolled above it (DOCK_SPACE is 236).
3. Toast over the dock: the position is estimated, check it does not overlap the dock.
4. Type in a set well with the keyboard up: the screen should not jump. Open Add a note and Switch exercise: the field must stay above the keyboard (GlassSheet lifts it).
5. Today rest day and a training day below the hero: spacing under the hero, the Start pill, tab bar clearance on the last card.
6. Finish a workout: the celebration, then the grade card landing in order. Finish the last day of a cycle: the plate drop, the review slides, the plain review with Reduce Motion on.
7. Records: open a lift, the big lit figure; open the search with the keyboard.
8. Largest Dynamic Type on Workout and Records.
9. Reduce Motion on: no pop, no ring, panels fade.

## Things the lead should know

* Browser previews cannot draw blur, so panels over the void look like flat dark glass there; the phone is the judge.
* Tones: the warm amber and mint tints turned muddy brown and grey-green when used on big panels (the same complaint as the Plan card), so large panels are neutral and only small things (tiles, chips, the letter's glow, rims) carry a tone.
* `review.ts` DAY_HEX and `celebration.ts` CONFETTI keep their old colours (a test pins them).
* The sleep chip on Today now uses the kit `Chip`, which adds a select buzz on press (the old text link had none).
* `Choice` in sheets and the warm-up rungs use `PressableScale`; the rung keeps minHeight on its outer element because an existing test reads it there.

## Test results

* `cd mobile && npx tsc --noEmit`: clean.
* `cd mobile && npx jest`: 49 suites, 401 tests pass (392 before plus 9 new). `herolock.test.ts` untouched and passing.
* `node tests/run.js`: see the line at the bottom.
