# Lane RC: redesign Phase C, smoothness (branch claude/redesign-c)

Started from claude/native-staging at 3a531d9. Hero untouched (`mobile/src/ui/glass/*`, `Hero.tsx`; `herolock.test.ts` passes unmodified). No behaviour, data, engine or navigation-destination change; no new routes; no new dependencies; no existing test edited. Audit and review verdict: `docs/native/redesign/MOTION-AUDIT.md`.

## What changed, per file

| File | Change |
|---|---|
| `mobile/src/ui/anim.ts` | added `usePop`, `useRing`, `useLanded`, `usePunch`; `useTicker` throttled (~30 fps, 520 ms) |
| `mobile/src/ui/kit.tsx` | promoted `Tick`/`TICK`, `Cell`, `Dock` (+ `RestDock`, `DOCK_SPACE`), `Rise` (new `delay`, `leave`, `reflow`), `Landed`; `Chip lit`; `Sheet` gets `keyboard` (lift, scroll, title focus) and `sub`, and now springs up when created open; `Toggle` and `Segmented` on `PressableScale` |
| `ui/workout/{Tick,Cell,RestDock}.tsx`, `ui/rb1/{motion,GlassSheet}.tsx` | now one-line re-exports of the kit (old import paths work; the existing tests import them) |
| `ui/reveal.tsx` | `Reveal` is the kit `Rise` with a delay (UI thread, no JS timer) |
| `ui/today/Sheet.tsx`, `ui/workout/Sheet.tsx` | use the kit `Sheet keyboard` directly |
| Onboarding, Welcome, ResearchScreen | local `Rise` copies deleted; kit `Rise` |
| `app/(tabs)/history.tsx` | memoised `HistoryRow`, `useMemo` week totals, FlatList windowing |
| `ui/research/ResearchScreen.tsx` | memoised `PaperCard`, stable `open`/`save` |
| `ui/records/RecordBook.tsx` | memoised `LiftRow` |
| `app/workout.tsx` | exercise cards `Rise reflow` (spring layout transition when sets are added) |
| `app/_layout.tsx` | welcome, onboarding, finished cross-fade; full-screen back swipe on Records, Session, Settings |
| `mobile/__tests__/rc.test.tsx` | 9 new tests |
| `docs/native/redesign/MOTION-AUDIT.md` | audit, cleared items, left-as-is, review-animations verdict |

## Perf notes

List rows are memoised and fed primitives or stable callbacks; entrances run on the UI thread; no per-frame `setState` remains except the Stat ticker (throttled, on change only). Not done, with reasons: no FlashList (new dependency), Research and Records stay in a ScrollView (paged / bounded), Workout `Rows` not memoised (per-render handlers). Nothing was profiled: no device.

## Not done / honest gaps

* True shared-element transitions (card to Workout, row to Session): not used (experimental, untestable here); see the audit.
* One-off pill styles in `workout.tsx` and `CycleStrip` were not migrated to `Chip lit`; the prop exists.
* Haptic timing was left alone: the buzz already fires in the same frame as the state change that starts each pop.
* All motion is untested by Jest (Reanimated is off there).

## Test results

* `cd mobile && npx tsc --noEmit`: clean.
* `cd mobile && npx jest`: 53 suites, 420 tests pass (411 before plus 9 new). One suite failed once on the very first baseline run and passed on every later run; I did not find which.
* `node tests/run.js`: 302 specs ok, 14 failed, and all 14 failed for reasons outside this lane. Thirteen (actionpref, daypref, gymkit, gympick, gympref, planpref, progexport, remindpref, renderpure, screenpref, sesspref, sharepref, smithmode) read `index.html` at an old commit and the container's clone was shallow. After `git fetch --unshallow` I ran those 13 directly: all print "All good". The 14th, engineparity, could not find `acorn` (only under `mobile/node_modules`); run with `NODE_PATH=mobile/node_modules` it printed "all good". I did not get one clean single run of the whole command; the first attempt also hung once with no output and was killed and rerun. No file outside `mobile/` and the docs was touched, so the web specs cannot be affected by this lane.

## iPhone checks for the owner

1. Workout: log a set. Squash, pop, mint ring, buzz together. Six in a row: any lag?
2. Workout: add a set to one exercise. The cards below should slide down on a spring, not jump. If it feels busy, say so and the `reflow` goes.
3. Add a note, Switch exercise (keyboard sheets): the sheet springs up even on first open, the field stays above the keyboard, flick down closes.
4. Body and Research filter sheets (no keyboard prop): unchanged, still spring and flick.
5. History with many sessions: scroll fast; type in the filter. Rows should not flicker or blank at the edges (`removeClippedSubviews`).
6. Research: type in search, star a paper; the other cards must not re-animate.
7. Records: search a lift; open one; back.
8. Settings toggles and the Sessions | Records switch: press feedback (toggle shrinks, segments dim), one buzz each.
9. Stat figures (Today streak, Finished, Body): the count-up looks smooth, not steppy.
10. First run and Finish: welcome, onboarding and the grade card cross-fade. Back swipe from the middle of the screen on Records, Session, Settings.
11. Reduce Motion on: no travel or scale anywhere, short fades, no reflow.
12. 120 Hz phone: nothing drops frames on the Today scroll (the hero is unchanged).
