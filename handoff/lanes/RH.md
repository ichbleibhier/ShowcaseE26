# Lane RH: the glass heads in the phone screens (branch claude/native-heads)

Status: done and pushed after every screen. Gate: `cd mobile && npx tsc --noEmit` clean; `npx jest` 61 suites, 469 tests. In the one
full run `ds.test` (Sheet) failed once under load; it passes alone (19/19) and on the stashed tree, so it is timing, not this lane.
herolock untouched: `git diff origin/claude/native-staging -- mobile/src/ui/heroes.ts mobile/src/ui/Hero.tsx mobile/src/ui/glass` is empty.

## New files
* `mobile/src/ui/editorial/heads.ts`: `HEADS` (screen/state -> video, poster, baked word, canvas size, `crop` rows worth showing, `say` = what a
  screen reader says), `finishedHead(grade)` (a/b/c/d/f by the letter; +/- not baked), `sessionHead(workoutId)` (via GLASS_DAY; other days null),
  `WORKOUT` (the plate layout constants).
* `mobile/src/ui/editorial/GlassHead.tsx`: `GlassHead` (a cropped band, labelled header, art hidden from VoiceOver, optional invisible live
  `children`) and `GlassArt` (poster first, loop over it). Plays only when Reduce Motion is off AND the screen is focused (navigator focus/blur
  events; a bare render counts as focused); otherwise the still. Fixed band height, so no layout jump.
* `mobile/__tests__/heads.test.tsx` (10 tests), previews in `docs/native/redesign/phone/rh/` (BROWSER PREVIEW: workout, finished, records, welcome, settings, history).

## Per screen (only the glass-slot lines changed)
| Screen | Head | Notes |
|---|---|---|
| Workout (WorkoutHero) | `workout` (text-free plate) | live clock kept as text, plate over it at scale 0.7 (99 pt clock), right edge on the screen edge because the plate bleeds off the canvas there. Loop blended with `mixBlendMode: screen` (black adds nothing); the still is dropped once the first frame draws. First set row at y~560 of 852: above the fold. Digits are seen through the glass, not refracted (RS's accepted limit). A short clock ("0:05") has its last digits behind the plate. |
| Finished | `finished-<letter>` | the live `grade` Text (testID, large-text rules) stays, invisible; label stays "Workout graded A-, 80 of 90" (more than the letter). No head for a grade outside a-f: the old live word. |
| Cycle review (plain view) | `cycle` | live "Cycle review" label kept invisible. The Wrapped slideshow has no head. |
| Records | `records` | label "Records". |
| Session detail | `session-<day>` | live `session-title` kept invisible; other days keep the live display word. |
| History | `historyEmpty` (empty state only) | label "History, day one". History with sessions keeps the shipped capsule. |
| Body | `body` | label "Body". |
| Research feed / paper | `research` / `paper` | feed: small title + count row above the head (old GlassHero's top row, same testID `hero-top-right`); paper: head above the tags. |
| Settings | `settings` | testID stays `glass-settings`. One line changed (+ import). |
| Welcome | `welcome` | label "hello" (the old Hero said "element 26."). |
| Onboarding | `welcome26` on the plan step | the units step keeps its plain "units." Hero. |

## Spec changes (two old assertions)
`rp1-editorial.test`: records source now matches `GlassHead head="records"` (was `DisplayWord word="records"`). `rp2.test` Body: the head's label "Body"
replaces the live text "body.". No behaviour assertion changed.

## Not done / for the lead
* Rest: there is no head in RestDock/RestControls (a generic floating dock), so `hero-rest-drop` is mapped (`HEADS.rest`) but not shown anywhere.
* Low power: no `expo-battery` in the app and adding a native module breaks the size rule, so low power mode is not detected; Reduce Motion and
  unfocused do stop the loop. iOS Low Power Mode may pause video itself.
* The Today hero, Plan and History (with sessions) are untouched. Research and Settings are not otherwise migrated (they still read the old tokens).
* Video does not play in the browser preview (poster shown). Not seen on a device.
