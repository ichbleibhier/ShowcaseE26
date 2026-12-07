# Motion audit (Phase C, lane RC)

Method: the improve-animations categories, applied by reading the code (no device, no profiler: motion can only be judged on the phone).
Stack: Reanimated 4 (UI thread) through `ui/anim.ts`, guarded off under Jest; Expo Router native stack; gesture-handler for the sheet drag.
Tokens already exist (`MOTION.dur / ease / spring / press / stagger`); fixes extend them, no parallel set.
Frequency tiers: tab switches and press feedback are 100+ a day (no travel, press scale only); sheets and screens occasional; celebration rare.

## Findings and what was done

| # | Sev | Category | Where | Finding | Fix (done unless noted) |
|---|---|---|---|---|---|
| 1 | HIGH | Performance | `reveal.tsx` Reveal, local `Rise` in Onboarding, Welcome, Research | Entrances were driven by `setTimeout` + `setState` on the JS thread, three copies | One `Rise` in the kit on Reanimated `entering` (UI thread); `Reveal` is now a `Rise` with a delay; three copies deleted |
| 2 | HIGH | Performance | `(tabs)/history.tsx` | Row JSX inline in `renderItem`, week totals recomputed per render, every keystroke in the filter re-rendered every mounted row | `HistoryRow` is `memo`, takes primitives, `weeks` is `useMemo`; FlatList windowing props (`initialNumToRender 8`, `windowSize 7`, `removeClippedSubviews`) |
| 3 | HIGH | Performance | `ResearchScreen` | `PaperCard` got fresh closures per render, no memo; search re-rendered every card | `PaperCard` is `memo`, `open(id)` / `save(id)` are stable (ref-backed `useCallback`). The feed is already paged (`RESEARCH_PAGE`), so a virtual list was not added (it sits in a ScrollView with a hero and sheet) |
| 4 | MED | Performance | `RecordBook` | Lift rows inline in a map, re-rendered on every search keystroke | `LiftRow` is `memo`, stable `setOpen`. One row per lift, bounded by the lifts a person trains, so it stays in the ScrollView |
| 5 | MED | Performance | `anim.ts` `useTicker` | `setState` every frame for 600 ms on each Stat change | Throttled to about 30 fps and 520 ms (half the renders, same look). Still JS frames, on a change only: a UI-thread text ticker needs `TextInput` animated props, not safe to ship untested |
| 6 | MED | Touch feel | `Toggle`, `Segmented` | Plain `Pressable`: no press feedback | On `PressableScale` (toggle scales, segments dim). testIDs, roles, state, single buzz kept |
| 7 | MED | Cohesion | rb1/*, workout/Tick, Cell, RestDock, GlassSheet | B-lane motion pieces lived in lane folders, `GlassSheet` was a second sheet | Promoted: `Tick`, `Cell`, `Dock` (`RestDock` is a preset), `Rise`, `Landed`, `usePop`, `useRing`, `useLanded`, kit `Sheet keyboard`, `Chip lit`. Old paths re-export |
| 8 | MED | Origin / interruptibility | `Sheet` | A sheet created already open appeared without springing (GlassSheet hid this with its own mount trick) | Kit `Sheet` mounts hidden and flips shown a frame later with motion on; the trick is gone |
| 9 | MED | Missed | Workout cards | Adding a set made the cards below jump | `Rise reflow`: a spring `LinearTransition` on the exercise cards (UI thread) |
| 10 | LOW | Missed | list exit | Removed rows vanished | `Rise leave` fades a row out on unmount (available; used where rows can be removed) |
| 11 | LOW | Screens | `_layout.tsx` | First-run and Finished replaced each other with the default slide | `welcome`, `onboarding` and `finished` cross-fade; Records, Session and Settings get the full-screen back swipe. Pushes and full-screen modals keep the platform's own spring (iOS push, modal rise). Reduce Motion: iOS swaps slides for a fade itself |
| 12 | LOW | Cohesion | `Rise` stagger | Stagger cap and step vary by screen | All through `MOTION.stagger` (40 ms), cap 6 |

## Cleared (looked at, fine)

* Press: 0.97 in 110 ms, spring out (snap), rows dim instead of shrinking. Reduce Motion: no scale. Correct and frequency-appropriate.
* Tab switches do not animate. Correct (100+ a day).
* Tick: squash 70 ms then liquid spring, ring 400 ms ease-out, nothing from `scale(0)`. The buzz runs in `onPress` in the same frame as the state change that starts the pop, so it lands at the squash-to-pop turn (the peak of the motion). Timing not moved; every buzz call kept.
* Blur is never animated; layers crossfade. Only transform and opacity animate; `ProgressTrack` slides a full-width fill (transform).
* `Skeleton` loops are one shared-value per skeleton, still under Reduce Motion.
* Sheet drag runs entirely in worklets; `scheduleOnRN` only in `onEnd`.

## Left as is, on purpose

* Today hero and the gear button above it: locked by the owner.
* `cycle-review` prev/next zones, `Celebration` tap, `finished` ask backdrop: invisible full-screen tap areas, not controls; scale would be wrong.
* Shared-element transitions (Today card to Workout, History row to Session): Reanimated's `sharedTransitionTag` is experimental on the new architecture and untestable here. Instead the destination panels rise in with the same `Rise` and the source row dims on press, and the native push/modal gives the spatial direction. Revisit with a device.
* `Workout` `Rows` are not memoised: their handlers close over per-render state. The per-second timers live in small leaf components, so the screen itself does not tick.

## review-animations verdict

Applied to the diff (`anim.ts`, `kit.tsx`, `reveal.tsx`, `_layout.tsx`, the three memoised lists).

| Before | After | Why |
| --- | --- | --- |
| JS `setTimeout` entrance | Reanimated `entering` | UI thread |
| per-frame ticker at full rate | ~30 fps, 520 ms | fewer renders |
| `Pressable` on Toggle / Segmented | `PressableScale` | press feedback |

1. Feel-breaking regressions: none found in code. Feel itself is unjudged (needs the phone).
2. Missed simplifications: `Rise reflow` on every Workout card is the one to delete if it feels busy.
3. Performance: ticker still on JS frames (finding 5); `removeClippedSubviews` can clip glass edges on some Android builds (iOS is the target).
4. Interruptibility: springs and `LinearTransition` retarget; the Sheet and press are interruptible.
5. Accessibility: every new piece drops travel and keeps a short fade under Reduce Motion; `Rise reflow` is off under Reduce Motion.

Decision: **Approve, conditional on the iPhone checks in `handoff/lanes/RC.md`.** Nothing here was seen running.
