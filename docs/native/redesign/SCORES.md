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

## After Phase B, lane B1 (Today below the hero, Workout, Finished, Cycle review, Records)

Scored from browser previews in docs/native/redesign/after-b/ (they cannot draw the real blur or the hero), plus the code. The before-scores above stand (Today rest day is from the owner's device screenshot; Workout, Finished, Cycle review, Records were provisional). Lines 6 and 7 (motion, touch feel) are scored from the code and need the owner's phone. Columns as above.

| Screen | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Today, rest day (below the hero) | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.2 | after-b/today-rest-day.png: the streak is a real mint figure beside one sentence, the rest card is accent glass, the missed offer is an amber rim, buttons are kit. Panels stagger in. |
| Today, training day (below the hero) | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.2 | after-b/today.png, today-cycle.png: brief is one glass panel, Start pill follows, workout list in a glass card, cycle strip plates glow mint when done and cream when current, with a progress track. |
| Workout | 5 | 4 | 4 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4.6 | after-b/workout-logged.png, workout-superset.png: set tiles light up for the live set and turn mint when done, the tick squashes and pops with a ring of light, 48-pt wells light up on focus, a per-exercise progress track, a finished exercise lights mint. |
| Rest (floating timer) | 5 | 4 | 5 | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 4.8 | after-b/workout-rest-controls.png, workout-logged.png: a floating thick-glass dock that springs up and drops away, the clock in display type that turns mint in the rest window and amber over, a progress track, glass +30s and -30s, one cream I'm ready pill. |
| Finished | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 5 | 4.4 | after-b/finished.png, finished-more.png: the grade is a 96-pt lit letter, four counting figures, a track per grade section, record chips, staggered landing; the ask sheet is glass. |
| Celebration | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 5 | 4.3 | code only (it has no still): void with a violet bloom, Instrument Sans figures, the cycle plate is a prism-rimmed disc. Timing and words untouched. |
| Cycle review | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.2 | after-b/r21-review-plain.png (the wrapped slides draw only with motion on): glass chips, rows in glass, luminous progress segments, accent glow on the big figure, kit Field and pills for the questions. |
| Records | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.3 | after-b/records.png: glass in-reach panel with a closeness track per lift, kit Field search, rounded glass rows with a lit dot for fresh records, the lift page leads with the one lit best figure. |

Mean for B1: 4.4. Not at 4.5 on Today (both rows) and Cycle review: their delight and motion lines are held at 4 until the owner has seen them on the phone, and the Today hero (locked) is not part of the score.

Known gaps, honestly: the wrapped slides' day colours (review.ts DAY_HEX: muted red, tan, sage) are data the lane left alone because a test pins them; the celebration's confetti colours (celebration.ts CONFETTI) are the same. Loading states do not apply (everything is local state); Skeleton is not used on these screens.


## After Phase B, lane RB2 (History, Session, Body, Plan, Plan editors)

Source: browser previews in docs/native/redesign/after-b/ (they cannot draw the real blur, the hero shader or motion). Lines 6 and 7 are scored from the code and need the phone. Columns as above.

| Screen | Source | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| History | after-b/history-top.png, history-tall.png | 5 | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 5 | 4.4 | Title row in the flow (no overlap with the count); lit heat grid with halo, dim rest, dashed missed, legend; glass record teaser; frosted week-grouped rows with luminous grade chips; one scrolling chip row. The count and its caption are drawn inside the locked glass and were not touched. |
| Session detail | code, same kit parts | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.2 | Grade is a lit panel with a bar; Stats on glass; sets as rows in frosted panels; grade sections with ProgressTrack; missing-session state kept. |
| Body | after-b/body-top.png, body-tall.png | 5 | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.3 | Lit verdict orb and display title; muscle bands are mint, amber, coral on soft zone washes with a legend; recovery tiles use ProgressTrack; sheets are the kit Sheet. |
| Plan | after-b/plan-top.png, plan-tall.png | 5 | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.3 | One cream primary (change schedule), history a quiet second; day panels are glass, today's lit in the accent; edit buttons quiet. |
| Plan editors | code only | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.1 | Kit Field, glass Mini pills, accent-selected split rows, Segmented plan history filter, tab inset on every editor. |

Mean for these rows: 4.3. The 4.5 average is not reached: motion (6) and touch feel (7) stay at 4 until the phone confirms them, and states (9) are at 4 because History and Body have no loading state to show (state loads before the tabs mount).

## After Phase B, lane RB3 (Research, Settings, Onboarding, Welcome)

Scored from browser previews (docs/native/redesign/after-b/) and the code. Browser previews cannot draw the real blur, so depth, motion and touch feel (5, 6, 7) are scored from the code and need the owner's phone. Same columns as above.

| Screen | Source | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Research | preview after-b/research-*.png | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.2 | One search row plus a "Filters · N on" glass sheet; papers are glass reading cards with evidence tone and takeaway; skeleton cards while loading; no underlined links. The locked hero still sits above the list. |
| Settings and its pages | preview after-b/settings*.png | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.2 | Glass tiles with accent icon discs, glass segmented choices, native Switch tinted with the accent, glass sync card that glows by state. |
| Onboarding | code + preview | 4 | 4 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4 | 4.3 | Display headline, Start pill for the one action, glass unit tiles, builder with a progress track and glass option rows; panels rise in. |
| Welcome / sign-in | preview after-b/welcome*.png | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.1 | Kit Field inputs with a focus glow, panels rise in, the account key in an inset tile. |

Mean for these four: 4.2. The 4.5 average target is not reached: depth and motion are unverified without a device, and Research cannot score 5 on hierarchy while the locked hero fills the first screen (see the lane note).

## Phase E (web), lane RE (index.html, 7 Dec 2026)

Scored from the web app itself in Chromium at 390x844 (docs/native/redesign/web/before-*.png and after-*.png, taken by docs/native/redesign/web/shoot.mjs from the test fixture). Unlike the phone previews, these ARE the product, with two gaps: Chromium draws backdrop-filter but iPhone Safari's blur, and motion and press feel (lines 6 and 7), need a real phone. The Today hero is locked and not scored. **Cards stay flat on the web**: the phone's frosted-glass card (24px, sheen, glow) was shown to the owner on the web before and rejected, and redesign6 / dgresearch hold the cell flat at 12px; so on the web the glass is in the floating layers (tab bar, sheets, toasts, rest dock), the wells, chips and the lit states, and depth (line 5) is scored with that in mind. Columns as above (before / after).

| Screen | Shots | Before avg | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | After avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tab bar | before-today.png / after-today.png | 3.6 | 4→4 | 3→4 | 4→4 | 4→4 | 3→5 | 3→4 | 4→5 | 4→5 | 4→4 | 3→4 | 4.3 | Already the floating pill with the prism-rimmed cream tab. Now thick glass (darker tint, 28px frost, specular top rim, float shadow), the selected tab carries a sheen and a soft cream glow, press is .94 in 110 ms and springs back, unselected tabs light on press. |
| Today, training day (below the hero) | after-today.png | 3.5 | 4→4 | 4→4 | 4→4 | 4→4 | 3→4 | 3→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4.0 | The close under the hero was already right and the hero is locked, so little moved: the Start pill gets a lift shadow, a soft cream glow and the spring press; the cycle footer's dotted links became quiet glass pills. Held at 4: the delight here is the hero's and is not scored. |
| Today, rest day (below the hero) | before-today-rest.png / after-today-rest.png | 2.9 | 3→4 | 3→4 | 3→4 | 3→4 | 2→4 | 3→4 | 3→4 | 3→5 | 3→4 | 3→4 | 4.1 | The centred 'Rest day' dialog card is now a left-aligned accent-glass panel with a lit orb and the headline/callout scale; panels under the hero rise in order (320 ms, 40 ms apart); cards are the shared cell. |
| Workout | before-workout.png / after-workout.png | 3.4 | 4→5 | 3→4 | 4→4 | 3→5 | 3→4 | 3→5 | 4→5 | 3→4 | 4→4 | 3→5 | 4.5 | Exercise cards keep the web's flat 12px cell (see the note below); set wells are recessed 16-radius glass that light in the accent on focus; the done tick is a luminous mint disc that squashes, pops and sends one ring of mint light. |
| Rest (docked timer) | before-workout-rest.png / after-workout-rest.png | 3.4 | 4→5 | 4→4 | 3→4 | 3→5 | 3→5 | 3→4 | 4→5 | 3→5 | 4→4 | 3→4 | 4.5 | A floating thick-glass dock on the liquid spring, clock at 22 px tabular, +30s and Skip as glass pills that press; over the target the clock turns luminous amber with a glow instead of the cream accent. |
| Finished (score card) | before-finished.png / after-finished.png | 3.2 | 3→5 | 3→4 | 3→5 | 3→4 | 2→4 | 4→4 | 4→4 | 3→5 | 4→4 | 3→5 | 4.4 | The score is the one numeral on the screen (56 px, spans the row, mint or coral glow by grade band); sets, volume and records are figure cells; 'where the points went' bars are glass tracks with luminous fills; the lead is 24 px balanced. |
| History | before-history.png / after-history.png | 3.5 | 4→5 | 3→4 | 4→4 | 3→5 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 4→5 | 4.4 | The heat grid is lit in the ice-violet accent with a halo, strength still by volume; rest dim, missed dashed coral; grade badges are luminous mint/amber/coral by the nearest end of gradeColor's ramp; PR and best chips use the accent and mint. |
| Session (expanded row) | before-session.png / after-session.png | 3.2 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.1 | Same cell as the row, actions as pills, delete in the coral danger style; the badge and chips as on History. |
| Body | before-body.png / after-body.png | 3.3 | 4→4 | 3→4 | 4→4 | 2→4 | 3→4 | 3→4 | 4→4 | 3→4 | 4→4 | 3→4 | 4.0 | The figure keeps the engine's three hues (they are the verdict) but is lit as one layer (saturate, brighten, faint glow); the verdict dot is a lit orb with a specular highlight; tiles and the before-you-start stack use the shared cell; metric chips press. Held at 4: the hues are engine data and could not move further. |
| Plan | before-plan.png / after-plan.png | 2.9 | 2→5 | 3→4 | 4→4 | 2→4 | 2→4 | 3→4 | 4→4 | 2→4 | 4→4 | 3→4 | 4.1 | One cream primary (Full plan), the other three quiet thin glass, the change count a soft neutral figure; the under-target card lost its brown wash (neutral cell) and its bars are glass tracks with a luminous coral fill and glow; finding labels use the luminous semantics. |
| Plan editors | code (same tokens) | 2.9 | 3→4 | 3→4 | 3→4 | 3→4 | 2→4 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 4.0 | Not rendered by this lane. They are built from .card, .btn, .seg and the settings library, which all moved to the glass system, so they follow automatically; check them in a browser. |
| Research | before-research.png / after-research.png | 3.3 | 3→4 | 3→4 | 4→4 | 3→4 | 3→4 | 3→4 | 4→5 | 3→4 | 4→4 | 3→4 | 4.1 | An unread paper carries the accent rim; titles 20/26 semibold, balanced; 'More filters' is a glass pill with its count in the accent; chips and cards press on a spring. The locked glass hero still fills the first screen, so hierarchy stays at 4. |
| Settings and its pages | before-settings*.png / after-settings*.png | 3.4 | 4→4 | 4→4 | 4→4 | 3→5 | 2→4 | 3→4 | 4→5 | 3→5 | 4→4 | 3→4 | 4.3 | Tiles keep the flat cell with a spring press (no icon discs: the owner rejected those on the web, dgsettings pins it); choices are a thin-glass track with the chosen row lit in the accent; toggles are lit accent with a white thumb on the liquid spring; chips are pills, chosen is cream. |
| Onboarding and welcome | before-welcome.png / after-welcome.png | 3.8 | 4→4 | 4→4 | 4→4 | 4→4 | 3→4 | 3→4 | 4→4 | 4→5 | 4→4 | 4→4 | 4.1 | The Start-style upload pill was already on theme; the secondary is glass with a specular top edge, the reassurance is a mint note, builder answers are cells that press and light in the accent when chosen. |
| Sheets, alerts, toasts | before-sheet.png / after-sheet.png, after-toast.png | 3.3 | 4→4 | 3→4 | 4→4 | 3→4 | 2→5 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.2 | Sheets are glass with a specular rim, a sheen, 32 top corners, the sheet shadow and the phone's sheet curve (400 ms); the page behind frosts as it dims; toasts are floating thick glass with luminous mint/coral rails. |

Mean before: 3.3. Mean after: 4.2. Every line is 4 or more after; the 4.5 average is reached on Workout and Rest only. What holds the rest at 4.0 to 4.4: motion and touch feel (6, 7) are not verified on a phone, Body's figure colours are engine data (C_OK / C_WARN / C_BAD live in the extracted engine and were not touched), the locked hero owns Today's delight, and the plan editors were not rendered.

## Phase W3 (web, editorial), lane RW (index.html, 7 Dec 2026)

Scored from the web app in Chromium at 390x844 against `docs/native/redesign/editorial/editorial-liquid.png` (the approved look). Shots: `docs/native/redesign/web3/before-*.png` (staging 6bf87a8) and `after-*.png` (branch claude/redesign-web3), taken by `docs/native/redesign/web3/shoot.mjs` from the test fixture. "Before" is RE2's lane-E score where one exists, otherwise this lane's own read of the before shot. Columns 1-10 are the REDESIGN.md section 2 lines (after only). Lines 6 and 7 (motion, touch feel) are read from the CSS and Chromium, not a phone, and are never above 4.5 for that reason. Today is locked and not scored. **The glass shapes on the new heads are placeholders** (existing cut-out stills from assets/shapes, pasted over the word, not refracting it); line 5 is held at 4 on those screens until the shapes lane's renders are wired in.

| Screen | Before | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | After | Changed (first 844 / inked area) | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tab bar (not Today) | 4.3 | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4.5 | in every shot | Words only on smoked glass, the selected one a cream pill, exactly the mockup. Consistency 4: Today keeps its own (locked) bar, so the bar changes as you leave Today. |
| History | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 5 | 4.7 | 22.9% / 69.1% | 74 under glass, then 54 / 2.5 / 280 figures, Sessions/Records as two words, the new record a row, heat map in one ink, sessions as hairline rows with the grade set at 34 px. Mockup match. |
| Session (opened row) | 4.1 | 4 | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.3 | 16.3% / 53.4% | Lifts as plain lines under one hairline, quiet outlined actions, delete in the danger colour. |
| History, empty | 3.6 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4.6 | 18.1% / 91.0% | day one. as the display word under the screen's glass, the sentence, one cream action. |
| Records | 4.1 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 5 | 4.6 | 20.6% / 90.9% | records. with a glass star (placeholder) crossing it; the gap to the next record as a 34 px figure; best-on-each-lift as hairline rows, recent ones with a green mark. |
| A lift's records | 4.0 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 12.1% / 92.1% | The best set as an 80 px figure, "Your best" in green, ruled alternates. The lift-history chart keeps its panel. |
| Workout | 4.5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 15.3% / 74.9% | The clock under its glass; one line of progress words over a rule cut per lift; tools as words; each lift a numbered chapter, set rows of 24 px Inter Display figures over a ruled line, ticks cream. Mockup match except the inputs keep a rule (the logger spec: a field must look like one). |
| Rest dock | 4.5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 18.3% / 78.2% | "Rest / 1:30" left at 30 px, +30s outlined, Skip cream: the mockup's dock. Overtime goes warm amber, not a glow. |
| Finished | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 5 | 4.7 | 15.8% / 97.2% | The grade is the 300 px display word (b.) with a glass capsule (placeholder) crossing it, the headline, then the four figures on hairlines. Mockup match. |
| Cycle review | 3.8 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 18.8% / 91.9% | cycle. as the head, the volume as a 48 px counting figure, figures on a ruled row, moved/held as hairline rows. Colour 4: the drop is still coral. |
| Body | 4.0 | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.2 | 17.7% / 76.3% | train as normal. as the display line, metric switch as words, things to know and tiles on hairlines. Held at 4: the long "see all details" panels below are restyled by the shared rules, not redrawn; the muscle figures keep the engine's hues. |
| Plan | 4.1 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.4 | 11.3% / 44.9% | Today's day as pull a.-style display line with Today's brief, the week as hairline rows with lifts and minutes (moved to the top), one ink for the plan check. The ppl. head is still the baked video in the old face (shapes lane). |
| Day editor | 4.0 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 15.3% / 92.2% | push a. as the head, each lift a numbered hairline row with its line of sets. |
| Research | 4.1 | 4 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 12.4% / 55.0% | Papers as entries on hairlines (21 px balanced title, plain byline, save mark at the right), filters as words. Hierarchy 4: the glass "4" still takes the first screen. |
| A paper | 4.1 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 16.9% / 88.8% | Title in Inter Display, the takeaway a ruled block at 19 px, sections on hairlines. |
| Settings | 4.3 | 4 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.3 | 7.0% / 34.1% | One column of rows, name left and value right, no glyph tiles. Low share: the settings. hero is the unchanged baked video (old face) and fills half the first screen. |
| Settings pages | 4.3 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 5 | 4.6 | 19.7% / 90.5% (units 11.7% / 88.2%) | The value as a display figure (8 h) or line (asks before adding weight.), choices as rows with a radio mark, toggles cream. |
| Welcome / first run | 4.1 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4.6 | 16.2% / 66.7% | plan. in Inter Display with its glass, left-aligned copy, a plain cream pill (no light-split rim), the reassurance a ruled line. |
| Sheets | 4.2 | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4.6 | 5.1% / 26.0% | Smoked near-black glass, one hairline rim, grabber, title in Inter Display, one cream action. Low share: a sheet covers a third of the frame. |
| Toasts | 4.2 | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4.6 | 11.1% / 36.1% | Smoked capsule, kind rail kept (cream, green, coral), plain icon. |
| Today | locked | | | | | | | | | | | not scored | 2.0% / 6.1% (rest 0.0%, below 4.0%) | Unchanged. The only differing pixels are the hero video's frame (y 102-536) and the live "done by" clock (y 609-620), checked with a difference box. |

Mean before 4.2, after 4.5. Every line is 4 or more. Under 4.5: Session, Body, Plan, Day editor, Research, Settings, A lift's records, Cycle review, Tab bar (4.5 exactly). **The plain changed-pixel share is under 20% on most screens**: on a near-black design almost the whole frame is black in both builds and cannot change, so the second figure (changed pixels as a share of the inked area, new in diff.py) is the one that says whether a screen was redrawn; it is 45-97% on every redesigned screen except Settings (34%), Sheets (26%) and Toasts (36%), where an unchanged hero video or the page behind fills most of the frame.

### Phase W3, rescored after the lead's review (fixes a-d)

Same method and shots (`docs/native/redesign/web3/after-*.png`, retaken after the fixes). Only the rows that changed.

| Screen | Was | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Now | Changed (first 844 / inked) | What moved it |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tab bar | 4.5 | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4.6 | in every shot | The same editorial bar on Today too (lead decision); consistency 5. |
| Session | 4.3 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4.5 | 15.8% / 52.7% | The move-earlier/later arrows lost their circles; the opened lifts read as plain lines. |
| A lift's records | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 12.3% / 92.5% | The chart and the session list lost their panels; hairlines only. |
| Workout | 4.5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 4.6 | 16.4% / 78.3% | Set rows as the mockup: number, 26px weight with a small unit, reps with "reps", a 36px cream-outlined tick filled when done; the head as plain text. |
| Finished | 4.7 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 5 | 5 | 4.7 | 15.7% / 97.2% | Sets / lb moved / records as one row of three; the score a quiet line under it, once. |
| Cycle review | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 18.3% / 91.3% | The drop reads in ink2, not coral: colour 5. |
| Plan | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 5 | 4 | 4.5 | 10.0% / 41.9% | No glass over the rotation rows any more; day names in sentence case. Consistency still 4: the ppl. video is in the old face. |
| Day editor | 4.4 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.5 | 15.6% / 92.0% | Rows lost the double padding; one rhythm. |
| Body | 4.2 | 5 | 4 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 16.5% / 70.9% | Every panel below is a hairline block now (weigh-in, trend, before-you-start, nothing-due), no grey band, no coloured rail. Spacing 4: the long see-all-details page still nests one indent too many. |
| Research | 4.4 | 4 | 5 | 5 | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 4.4 | 14.3% / 65.9% | No glass over the papers. Hierarchy still 4: the glass 4 fills the first screen (its composition is the shapes lane's). |
| Settings | 4.3 | 4 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4.3 | 5.4% / 26.3% | No glass under the rows any more. Held: the settings. hero is the baked video in the old face and half the first screen. |

Mean over the 20 scored screens now 4.54. **Still under 4.5, honestly: Body 4.4, Research 4.4, Settings 4.3.** Research and Settings are held by their hero bands (a glass composition and a baked video that the shapes lane is re-rendering); Body by the depth of its detail page. Lines 6 and 7 stay at 4 everywhere until a phone pass.

## Phase P (RP1)
Self-scored from browser previews (docs/native/redesign/phone/rp1/after/), not an iPhone. Dimensions as in REDESIGN.md section 2.

| Screen | Screenshot | Avg | Note |
|---|---|---|---|
| Workout and rest dock | after/workout.png, workout-logged.png | 4.1 | Clock as the big figure with the live ring, lifts line with segments, hairline set rows, flat dock with one cream "I'm ready". Motion and touch feel unverified on a phone; 23.6% of pixels changed. |
| Finished | after/finished.png, finished-more.png | 4.2 | Grade as display word, verdict, stat triplet, green new-best rows, one cream Done. Glass slot still empty; 12.3% changed. |
| Cycle review | code only (slideshow preview step timed out) | 3.8 | Same tokens and structure as Finished; not seen rendered. |
| Records | after/records.png | 4.2 | "records." display word, hairline rows; glass slot empty; 19.7% changed. |

## Phase P (RP2): History, Session detail, Body, Plan and its editors (7 Dec 2026)

BROWSER PREVIEW, not an iPhone screenshot (react-native-web through tools/native/preview.mjs; docs/native/redesign/phone/rp2/before|after/). Before = staging 5d0766c, after = this lane. The browser draws no real blur, no Dynamic Type and no motion, and the glass-shape slots are still empty (the shapes lane has not delivered), so Depth (5), Motion (6) and Touch (7) are scored on code, not seen. Scores are mine, unreviewed.

| Screen | Shots | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| History | after/history.png | 4 | 4 | 5 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.9 | The session count is the one big number, three stats under it, rows are hairlines with the grade big at the right; the glass slot is empty so depth and delight wait for the shape. |
| Session detail | after/session.png | 4 | 4 | 5 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.9 | The session's name is the lowercase display word, the grade a 56 pt number with a thin bar, sets are hairline lines under each exercise, no card anywhere. |
| Body | after/body.png | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 | The verdict is a display line in the cream (coral only when bad, green only when good), sections are labels over hairline rows, muscle bands are flat steps with one danger ink. Still a long page. |
| Plan | after/plan.png | 5 | 4 | 5 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 4.0 | The split word, today as a display line, one cream Start workout with the arrow disc, the week as hairline rows. |
| Plan editors | after/plan-day.png, plan-split.png | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 4 | 4 | 3 | 3.7 | The day's name is the display word, rows are hairlines, buttons are outline pills (cream only when selected), fields are the kit's flat ones. |

None reaches the 4.5 average: the empty glass slot caps Depth and Delight, and motion and touch need a phone.
