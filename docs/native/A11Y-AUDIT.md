# Native iPhone accessibility audit

Source snapshot: `codex/a11y-audit` at `e2ff3e1` (6 December 2026). Static review of every route in `mobile/src/app/` and its `mobile/src/ui/` components. **25 findings: 2 blockers, 20 should fix, 3 nice to have.** No device or VoiceOver session was available; behavior that depends on iOS focus, gestures or scaling is marked **check on device**. The app's code and tests were not changed.

## Shared UI and navigation

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/ui/kit.tsx:29` | `Label` renders every visual section title as plain text. Account, Sync, Training, Leave, Today, and many other cards have no heading in VoiceOver's heading navigation. | VoiceOver users navigating long screens | Should fix | Add `accessibilityRole="header"` to section-title `Label` uses, or introduce a separate heading component where a label is not a section title. |
| `mobile/src/ui/kit.tsx:20` | `Row` exposes left, optional subtext and right value as separate items. On Plan and Settings the value can be read without its field or exercise name. | VoiceOver users | Should fix | Make the row one accessible element with a composed label such as `"Units, Kilograms. Change units in the web app…"`; keep order and number formatting explicit. |
| `mobile/src/ui/Hero.tsx:24` | The parent clip is an accessible header, while the child `VideoView` also has an accessibility label. Whether iOS exposes the video twice is uncertain. | VoiceOver users | Nice to have; check on device | Inspect the element tree on an iPhone. If both are reachable, hide the decorative `VideoView` and poster from accessibility and keep only the parent header. |
| `mobile/src/ui/Hero.tsx:24` | Clip heroes have fixed heights of 240–520 points from the callers; plain hero has a fixed height and 64-point text (`Hero.tsx:35`, `theme.ts:9`). Large Text can enlarge the word while the band stays fixed. | Dynamic Type users | Should fix; check on device | At the largest accessibility text sizes, allow the text band to grow or cap only decorative art; verify the heading does not crop or overlap the following card. |
| `mobile/src/ui/glass/GlassHero.tsx:20` | Glass hero height is fixed by `heroBand`; the Skia figure uses fixed pixel sizes and a one-line paragraph (`GlassCanvas.tsx:52-60`). It has no Dynamic Type input. The fallback also forces one line (`GlassHero.tsx:24`). | Dynamic Type users | Should fix; check on device | Keep the decorative glass fixed if needed, but render a scalable native `Text` equivalent outside the canvas for large text, with a band that can grow; test History count, Settings title and the long workout clock. |

## Welcome (`mobile/src/app/welcome.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/welcome.tsx:30` | Start, sign-in, create and credentials panels replace one another in place without a focus move or announcement. After Create, the new ID and key can appear away from VoiceOver focus. | VoiceOver users, especially at account creation | Should fix; check on device | Give each panel a heading and move accessibility focus to it after `step` changes; announce that credentials were created without reading the secret in an unsolicited announcement. |
| `mobile/src/app/welcome.tsx:54` | The error uses `accessibilityLiveRegion`, which does not establish that an iPhone VoiceOver user hears an async error. | VoiceOver users signing in | Should fix; check on device | On failure, send a deliberate iOS accessibility announcement and move focus to the error; keep the visible error text. |

## Today (`mobile/src/app/(tabs)/index.tsx`, `mobile/src/ui/today/CycleStrip.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/ui/today/CycleStrip.tsx:19` | Past plates use `opacity: 0.5` on the whole plate. Against the card, effective text ratios are about **4.32:1** for the main name and **2.24:1** for the 11-point weekday; both fail 4.5:1. | Low-vision users | Should fix | Remove whole-plate opacity. Show completion with the existing tick and a solid colour meeting 4.5:1 for both text lines; preserve `plateLabel` for VoiceOver. |
| `mobile/src/app/(tabs)/index.tsx:38` | “Done today” / “In progress” and the exercise list change after a workout, but the screen has no status announcement or focus move when it becomes active again. | VoiceOver users | Nice to have; check on device | On return from Workout, announce the new state once or focus the Today heading; avoid speaking the whole list automatically. |

## Plan (`mobile/src/app/(tabs)/plan.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/(tabs)/plan.tsx:23` | Each day title is plain `Text` and the rows inherit `Row`'s fragmented reading order. “Today” is separated from the day name; `sets × reps` has no spoken explanation. | VoiceOver users | Should fix | Mark day names as headings and give each exercise row one label: exercise, sets, reps, load, then note; say “by” or “sets of” instead of relying on `×`. |
| `mobile/src/app/(tabs)/plan.tsx:25` | Exercise rows are horizontal and `Row` keeps the right value on one line (`kit.tsx:20-25`); long names or enlarged text can squeeze or overflow the load. | Dynamic Type users | Should fix; check on device | Let the right value wrap below the exercise name at large text sizes; test long exercise names and 200%+ text. |

## History (`mobile/src/app/(tabs)/history.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/(tabs)/history.tsx:37` | A session card is three or four separate VoiceOver stops: date, workout name, optional grade, and sets/volume. The date is not bound to the figures. | VoiceOver users scanning sessions | Should fix | Group the card as one accessible element with a composed label containing date, workout, grade if present, set count and volume; mark History's section heading as needed. |

## Settings and support (`mobile/src/app/(tabs)/settings.tsx`, `mobile/src/ui/settings/ReportProblem.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/(tabs)/settings.tsx:67` | The masked key is exposed as bullet characters in a separate row value; showing it changes the text without an announcement, and the Show/Hide button lacks an exposed toggle state. | VoiceOver users managing credentials | Should fix | Give the key row a single label such as “Recovery key, hidden” or “Recovery key, shown”; give the control its current state and an explicit hint that showing the key exposes it on screen; check spoken key formatting on device. |
| `mobile/src/app/(tabs)/settings.tsx:73` | Sync status and the result message (`:78`) change asynchronously but have no iOS announcement. | VoiceOver users checking sync or deletion errors | Should fix; check on device | Announce completion or failure once, and move focus to the error if deletion fails; do not announce each retry/timestamp change. |
| `mobile/src/ui/settings/ReportProblem.tsx:34` | The three report-kind buttons differ only in visual style; no `accessibilityState.selected` or equivalent tells VoiceOver which kind is chosen. | VoiceOver users submitting reports | Should fix | Expose the selected state on each option, preferably as a single-choice control, and include the choice in its accessible name. |
| `mobile/src/ui/settings/ReportProblem.tsx:26` | Send/validation results only appear as text with `accessibilityLiveRegion` at `:43`; that alone does not establish an iOS announcement. | VoiceOver users submitting reports | Should fix; check on device | Announce the send result or validation error through the iOS accessibility API and focus the result for errors. |

## Workout (`mobile/src/app/workout.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/workout.tsx:123` | Each set row requires at least 296 points before card padding: 28-point index + three 64-point cells + 44-point checkbox + four 8-point gaps. A 320-point screen leaves only 256 points inside the card (`kit.tsx:31`), so essential fields overflow even before Dynamic Type grows them. | Small-screen and Dynamic Type users trying to log a workout | **Blocker** | Give set rows a responsive stacked layout or horizontal scroll with explicit labels; keep each input and checkbox at least 44×44 points and test the smallest supported width at largest text sizes. |
| `mobile/src/app/workout.tsx:81` | Rest timer changes every second, but the live-region prop is on a `View` and is not a reliable iOS announcement; the exercise name is forced to one line at `:84`. Colour also changes as the rest window is reached. | VoiceOver and Dynamic Type users | Should fix; check on device | Announce only meaningful thresholds (“rest window reached” / “over target”), give the status one complete spoken label, and let the exercise name wrap. |
| `mobile/src/app/workout.tsx:133` | Each load input's accessible name omits the current unit, while the visible unit appears only in a separate header. The RPE input name also uses an unexplained acronym. | VoiceOver users logging sets | Should fix | Include `pounds` or `kilograms` in each load input label and give RPE an accessible hint explaining the effort scale; retain exercise and set number. |
| `mobile/src/app/workout.tsx:51` | Completed warm-up rungs become struck-through plain text and cannot be reached as controls to correct a mistaken tick. | Users with motor impairments or accidental taps | Nice to have | Keep completed rungs as 44-point checkboxes with `checked` state and an undo action, if the underlying warm-up state permits reversal. |

## Finished (`mobile/src/app/finished.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/app/finished.tsx:55` | The 120-point grade uses a fixed 118-point line height and negative tracking. At large Dynamic Type sizes, its line can clip or overlap the score below. | Dynamic Type users | Should fix; check on device | Scale or constrain the display grade separately, let the header grow, and verify the grade plus score at every accessibility text size. |
| `mobile/src/app/finished.tsx:91` | “Next time” rows expose exercise, message and auto-applied status as separate items. The relationship can be lost when swiping through advice. | VoiceOver users | Should fix | Make each row one accessible element with exercise, advice and “written into your plan” in the label. |

## Records (`mobile/src/app/records.tsx`, `mobile/src/ui/records/RecordBook.tsx`)

| File:line | Problem | Affects | Severity | Exact fix |
|---|---|---|---|---|
| `mobile/src/ui/records/RecordBook.tsx:28` | Opening a lift or going back swaps the screen's content without moving VoiceOver focus to the new heading. | VoiceOver users opening records | Should fix; check on device | After `open` changes, focus the lift name or Record book heading and announce the new page. |
| `mobile/src/ui/records/RecordBook.tsx:54` | Search can filter every row away but provides no “No matching movements” result or count announcement. | VoiceOver users searching | Should fix | Render an empty-search message and announce the result count after a short typing debounce. |
| `mobile/src/ui/records/RecordBook.tsx:100` | The band label has a fixed 56-point width and the date shares its row; enlarged text can overlap or clip. The record-book heading and count also share one line (`:29`). | Dynamic Type users | **Blocker**; check on device | Stack band, value and date vertically at large text sizes; let header count wrap under the title and verify the lift detail at the largest text size. |

## Colour calculation and device limits

Ratios use WCAG 2.x relative luminance from `mobile/src/ui/theme.ts:3-5`; normal text needs 4.5:1 and large text 3:1. Columns are foreground on `bg` / `card` / `card2`:

| Token | Background `#0A0A0A` | Card `#141416` | Card2 `#1C1C1F` |
|---|---:|---:|---:|
| text `#E9E6E1` | 15.91:1 | 14.78:1 | 13.66:1 |
| dim `#A9A9A9` | 8.42:1 | 7.83:1 | 7.23:1 |
| faint `#8E8E8E` | 6.04:1 | 5.62:1 | 5.19:1 |
| ok `#4A9358` | 5.28:1 | 4.91:1 | 4.54:1 |
| warn `#E8C547` | 11.79:1 | 10.96:1 | 10.13:1 |
| bad `#DB6259` | 5.57:1 | 5.17:1 | 4.78:1 |

The base text combinations pass 4.5:1. Whole-plate opacity in `CycleStrip.tsx:20` creates the text failure above. The `✓` on green in `workout.tsx:141-143` is 3.01:1, just over the 3:1 non-text icon threshold; check antialiased rendering on device. Colour alone is not the only state cue: the strip has a tick and the checkbox has an accessibility state. The liquid-glass pan in `GlassCanvas.tsx:115-150` appears decorative, with no task locked behind that gesture; **check on device** that it does not intercept scrolling or VoiceOver navigation. Also check tab targets, native alerts, route focus and actual font scaling on an iPhone; those cannot be established from source alone (`mobile/src/app/(tabs)/_layout.tsx`, `mobile/src/app/_layout.tsx`).
