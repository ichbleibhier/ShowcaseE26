# Before-scores (Phase A, 7 Dec 2026)

Scorecard from docs/native/REDESIGN.md section 2, 1 to 5 per line. A screen is done at 4+ on every line and 4.5+ on average.
Columns: 1 hierarchy, 2 spacing, 3 type, 4 colour, 5 depth, 6 motion, 7 touch, 8 consistency, 9 states, 10 delight.

**Source honesty.** Five screens are scored from the owner's real iPhone screenshots (docs/native/redesign/device/). Browser previews cannot draw the glass, blur or the hero shader, so they only support spacing, type and structure. Rows marked *code only* were not rendered by this lane: their scores are provisional, from reading the screen's code against the kit, and Phase B lanes must re-score them from a device screenshot before they start. Motion and touch feel (6, 7) cannot be judged from a still: they are scored from the code (press states, springs, haptics) and need a device check.

| Screen | Source | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Today, rest day | device today-rest-before.png | 3 | 2 | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 4 | 2.8 | Hero is strong; under it plain text, a lone pill and a flat centred dialog card; tab bar covers the last card. |
| Today, training day | preview (hero blank in browser) | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3.0 | Start pill and day pills are on-theme; the copy under the hero is two plain columns with no panel. |
| Workout | preview | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 2.9 | Big clock and glass are good; set table and chips are flat grey tiles, inner boxes sharp against the card. |
| Rest (floating timer) | code only, no image | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 3 | 2.9 | Not rendered in this lane. Local sheet styles, not the kit. |
| Finished + celebration | code only, no image | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 4 | 3.2 | Not rendered in this lane. The celebration is the delight moment; the review cards are flat. |
| Cycle review | code only, no image | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3.0 | Not rendered in this lane. |
| Records | code only, no image | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | 3 | 2 | 2.6 | Not rendered in this lane. Flat cells, grade colours (olive, mustard) muddy on black. |
| History | device history-before.png | 3 | 2 | 3 | 2 | 2 | 3 | 3 | 2 | 2 | 4 | 2.6 | Big count with a glass blob is strong but 'history' overlaps the 7 and a blob covers 'sessions logged'; record card and heatmap are flat grey; legend under the bar. |
| Session detail | code only, no image | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | 3 | 2 | 2.6 | Not rendered in this lane. |
| Body | device body-before.png | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | 2 | 3 | 2.6 | Muscle map colours are muddy olive and mustard; chips heavy; status dot is flat coral; last row under the bar. |
| Plan | device plan-before.png | 2 | 2 | 3 | 2 | 1 | 3 | 2 | 2 | 2 | 2 | 2.1 | Four equal outlined pills fight; '366' badge reads as an error; muddy brown card with coral bars; no glass. |
| Plan editors (split, day, history) | code only, no image | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 2 | 2.7 | Not rendered in this lane. |
| Research | device research-before.png | 2 | 2 | 3 | 3 | 2 | 3 | 3 | 2 | 2 | 2 | 2.4 | Filters fill the first screen and push papers below the fold; huge chips, underlined link, floating labels. |
| Settings and its pages | preview | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 3 | 2.8 | Tiles are flat slabs with thin outline; hero cube is on-theme; pages not rendered. |
| Onboarding | code only, no image | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 3 | 2.8 | Not rendered in this lane. |
| Welcome / sign-in | code only, no image | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 3 | 2.9 | Not rendered in this lane. Uses the Start pill (hero Button). |
| Sheets and alerts | code only, no image | 3 | 3 | 3 | 3 | 2 | 2 | 3 | 2 | 3 | 2 | 2.6 | Three separate local Sheet implementations (today, workout, body), none glass, no spring. |

Mean across screens: 2.7.

## Cross-cutting findings (all screens)

* Tab bar covered the last content on every tab screen. Fixed in this lane: the bar overlays, every tab screen pads with `useTabInset()`.
* Cards were flat grey slabs. Fixed where a screen uses `Card`, `WebCard` or `GlassCard`: they are now frosted glass automatically. Screens with their own slab styles (settings tiles, today panels, plan parts, body tiles, workout set rows, sheets) are still flat: Phase B.
* Equal-weight outlined pills: the kit now has primary / secondary / quiet / danger; screens must choose one primary.
* Section labels had no rhythm: `Section` / `SectionLabel` give one (GAP.section 32).

## After Phase A (kit only, browser previews in docs/native/redesign/after-a/)

Plan, History, Body and Workout panels turned to glass with no screen edits, and the tab bar is glass. Not re-scored: scores are for the finished screens in Phase B, from device screenshots.

## After Phase B, lane RB3 (Research, Settings, Onboarding, Welcome)

Scored from browser previews (docs/native/redesign/after-b/) and the code. Browser previews cannot draw the real blur, so depth, motion and touch feel (5, 6, 7) are scored from the code and need the owner's phone. Same columns as above.

| Screen | Source | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Research | preview after-b/research-*.png | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.2 | One search row plus a "Filters · N on" glass sheet; papers are glass reading cards with evidence tone and takeaway; skeleton cards while loading; no underlined links. The locked hero still sits above the list. |
| Settings and its pages | preview after-b/settings*.png | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.2 | Glass tiles with accent icon discs, glass segmented choices, native Switch tinted with the accent, glass sync card that glows by state. |
| Onboarding | code + preview | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.3 | Display headline, Start pill for the one action, glass unit tiles, builder with a progress track and glass option rows; panels rise in. |
| Welcome / sign-in | preview after-b/welcome*.png | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.1 | Kit Field inputs with a focus glow, panels rise in, the account key in an inset tile. |

Mean for these four: 4.2. The 4.5 average target is not reached: depth and motion are unverified without a device, and Research cannot score 5 on hierarchy while the locked hero fills the first screen (see the lane note).
