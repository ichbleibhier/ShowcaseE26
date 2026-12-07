# Lane RB3: redesign Phase B, Research / Settings / Onboarding / Welcome (branch claude/redesign-b3)

## Files changed
Research: `mobile/src/ui/research/ResearchScreen.tsx`. Settings: `mobile/src/app/settings.tsx`, `ui/settings/{Tiles,controls,Gyms,LicenceHelp,ReportProblem,RestTimer,UnitSwitch}.tsx`. Onboarding: `ui/onboarding/{Onboarding,Builder}.tsx` (styles only, flow.ts untouched). Welcome: `app/welcome.tsx`. New test: `mobile/__tests__/rb3.test.tsx`. Docs: `docs/native/redesign/SCORES.md` (RB3 rows), `docs/native/redesign/after-b/*.png`.

## Scores
Before (SCORES.md Phase A): Research 2.4, Settings 2.8, Onboarding 2.8, Welcome 2.9. After: 4.2, 4.2, 4.3, 4.1 (the 4.5 target is not met; see below).

## What changed
* Research: search row plus "Filters · N on" pill opening the kit Sheet (type and published chips, Clear all, Done); topics are one scrolling chip line; papers are `GlassCard blur={false}` reading cards (evidence chip tone, takeaway preview, accent rim and "new" chip when unseen, star in a 44pt PressableScale); Skeleton cards when loading; kit-styled notes for offline, busy, server error, empty; paper detail with a takeaway card and one glass card per section; glass back pill. Labels read lowercase through textTransform, so every test string is unchanged.
* Settings: glass tiles (accent icon disc), glass pages header with a back pill, controls.tsx rebuilt (Seg, Chip on PressableScale with glass and cream selected state; Tog keeps RN `Switch`, tinted ACCENT, because settings2 fires `valueChange` on it), sync card glows good or warn, unit tiles, report-a-problem kinds, gym rows as inner glass tiles, rest time as a numeral.
* Onboarding and builder: display headline, Start pill ("Build me a plan"), glass unit tiles with a numeral, builder options as glass rows with a check disc, a ProgressTrack for the question count, the underlined "skip" link is now a quiet press target.
* Welcome: kit `Field` inputs, panels rise in, the new key in an inset tile.

## States covered
Research: loading (Skeleton), empty, offline, busy, server error, search no-result, filters no-match, saved/read empty, paper without summary, lots of data (paging). Settings: signed out, syncing, synced, waiting, error. Onboarding: units, plan, every builder step, preview. Welcome: start, sign in, create, made, error.

## Motion added (Reanimated through the kit; NOT run under Jest, check on the phone)
Paper cards rise on a liquid spring with a small stagger (first six only); onboarding and welcome panels rise on step change; PressableScale spring on every tappable; kit Sheet for filters. Reduce Motion: `useEnter` and the kit drop travel and keep short fades.

## Pieces to promote to the kit
* `Rise` (ResearchScreen / Onboarding / welcome each have a copy): a once-on-mount spring rise with optional stagger.
* A lowercase `SectionLabel`/`CardLabel` variant (these screens must keep original-case text for tests but show lowercase).
* A glass search field with a trailing filter button.
* A settings `Seg` (multi-line radio choices with a description under the chosen one) could replace local copies.

## Issues for the lead
* Research feed: the locked `GlassHero` (scene "history") fills most of the first screen in the browser preview, so the first paper starts near the fold. I may not touch `glass/*`; the owner's device screenshot showed a short header there, so please check on the phone. If it is still tall, the lead can lower the hero's height for Research or unlock it.
* The 4.5 average needs a device check of blur, motion and the sheet drag.
* `tools/native/preview.mjs` crashed at its end (after most shots were written); not investigated.

## iPhone checks for the owner
Research: open Filters, pick a type and a period, Clear all, flick the sheet down; star a paper; offline. Settings: tiles, every page, the switches (should tint ice-violet), units tiles, report a problem. Onboarding: fresh install, units, "Build me a plan", all eight questions, progress bar. Welcome: Sign in, Create, the key tile. Largest Dynamic Type and Reduce Motion on each.

## Test results
`cd mobile && npx tsc --noEmit` clean; `npx jest`: 49 suites, 394 tests pass (392 before plus 2 new); herolock untouched. `node tests/run.js`: see the line below.
node tests/run.js: 377 specs passed (run before the final Tiles layout tweak; the web specs do not touch the native files).
