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

## Phase E2 (web, complete), lane RE2 (index.html, 7 Dec 2026)

The owner's verdict on Phase E: "There like no changes this should have been a complete redesign but keeping the glass theme and the today page" (OWNER-DECISIONS #17: every screen but Today redesigned; dark glass and liquid shapes kept; glass cards now wanted on the web). Scored in Chromium at 390x844 from `docs/native/redesign/web2/before-*.png` (efc2b6f, the Phase E result) and `after-*.png` (this lane), taken by `docs/native/redesign/web2/shoot.mjs` from the test fixture. "Before" here is Phase E's after. Motion and press feel (lines 6, 7) and iPhone Safari's blur still need a real phone; where a line depends on that it is scored on what Chromium shows and the code does.

Pixel change is `docs/native/redesign/web2/diff.py` (greyscale difference > 24, first 844 px). The screens that keep the liquid-shape hero band (the giant word or number and its glass shape, the theme the owner asked to keep; ~380 to 440 px of the 844) are also measured below the band, which is the part this lane redrew.

| Screen | Shots | Pixels changed (first 844 / below hero) | Before avg | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | After avg | What changed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tab bar | after-today.png | (in every screen) | 4.3 | 4→5 | 4→4 | 4→4 | 4→5 | 5→5 | 4→4 | 5→5 | 5→5 | 4→4 | 4→5 | 4.6 | The selected tab is no longer a second cream fill: it is a drop of lit glass (accent bloom from its foot, specular top edge, inner glow), the icon lit in the accent with a halo, the label in full ink. Each screen's one cream thing is now its own primary. |
| History | before/after-history.png | 33.3% / 49.4% | 4.4 | 5→5 | 4→5 | 4→5 | 5→5 | 4→5 | 4→4 | 4→5 | 5→5 | 4→4 | 5→5 | 4.8 | Segmented control is a recessed track with a lit-glass selection; the new record is the screen's feature (accent glass, the lift as a headline, the record as a 44 px display figure, a round lit chevron); the heat grid is a frosted panel with a count chip; weeks are chapter headings (22 px) with a totals chip; each session is a glass tile: 20 px name, the grade pinned top right over the date, the volume as a 26 px figure, lit PR / best chips. |
| Session (expanded) | before/after-session.png | 25.5% / 53.2% | 4.1 | 4→5 | 4→5 | 4→5 | 4→5 | 4→5 | 4→4 | 4→5 | 5→5 | 4→4 | 4→4 | 4.7 | The row it opens from is the new tile; the detail sits under a hairline in the same glass, actions as liquid glass keys, delete coral. |
| Records | before/after-records.png | 56.1% | 4.1 | 4→5 | 4→5 | 4→5 | 4→5 | 3→5 | 4→4 | 4→5 | 4→5 | 4→4 | 4→4 | 4.7 | Large-title header with a count chip; "in reach" is an accent glass panel whose gap is a 30 px figure in a lit glass well; the record list is one grouped glass panel, rows 60 px with lit marks and right-aligned figures. |
| Workout | before/after-workout.png | 22.8% / 31.1% | 4.5 | 5→5 | 4→5 | 4→5 | 5→5 | 4→5 | 5→5 | 5→5 | 4→5 | 4→4 | 5→5 | 4.9 | The session bar is a frosted HUD: sets, lifts and aim as three recessed figure cells (24 px), a luminous progress track, clock and a glass Finish; "what changed" is a lit accent strip; the four tools are one glass tray; each lift is a chapter with a 40 px accent-lit numeral and a 26 px title; cards are glass. |
| Rest (dock) | before/after-workout-rest.png | 13.9% / 21.2% | 4.5 | 5→5 | 4→5 | 4→5 | 5→5 | 5→5 | 4→5 | 5→5 | 5→5 | 4→4 | 4→5 | 4.9 | The dock is a 78 px liquid capsule (28 corner) with cool light pooled under it, the clock a 34 px display figure, the dot an orb with a halo, +30s and Skip as 54 px glass keys; overtime pools amber instead. |
| Finished (score card) | before/after-finished.png | 34.6% | 4.4 | 5→5 | 4→5 | 5→5 | 4→5 | 4→5 | 4→4 | 4→4 | 5→5 | 4→4 | 5→5 | 4.7 | A lit stage behind the verdict (the day's colour, a cool bloom, a mint one); the date is a glass chip; the verdict a 32 px title; the score a 112 px figure on a glass stage with its band's light pooled under it; the other three are glass cells with 28 px figures; "where the points went" and "what you did" are glass pills. |
| Cycle review | before/after-cycle-review.png | 20.8% | 3.8 | 4→5 | 4→5 | 4→5 | 4→5 | 3→5 | 4→4 | 4→4 | 4→5 | 4→4 | 3→4 | 4.6 | Floating sheet; the cycle's volume is a 46 px figure on an accent glass stage; stats as quiet lines; moved-up and held lifts as glass rows. |
| Body | before/after-body.png | 17.6% / 31.9% | 4.0 | 4→5 | 4→5 | 4→5 | 4→4 | 4→5 | 4→4 | 4→5 | 4→5 | 4→4 | 4→4 | 4.6 | The verdict is a glass headline panel (34 px title, a 22 px orb with a halo in the verdict's colour); metrics are a recessed track with a lit-glass choice; the figures stand on a lit, recessed stage; legend chips; "things to know" is one grouped glass panel with accent kickers; advice actions are accent glass so the screen keeps one cream thing. Colour stays at 4: the figure's three hues are engine data. |
| Plan | before/after-plan.png | 10.6% / 21.7% | 4.1 | 5→5 | 4→5 | 4→5 | 4→5 | 4→5 | 4→4 | 4→5 | 4→5 | 4→4 | 4→4 | 4.7 | Full plan is the one cream pill; Build, Import, What changed are glass keys; the split is a glass card (23 px title over its note); under-target rows have glass glyph squares (coral-lit when under), 19 px names, 22 px figures and 10 px luminous tracks; plan-check findings are tinted glass notes; the rotation is a grouped glass list with today lit. |
| Plan day editor | before/after-plan-edit.png | 15.3% | 4.0 | 4→5 | 4→5 | 4→5 | 4→5 | 4→5 | 4→4 | 4→4 | 4→5 | 4→4 | 4→4 | 4.6 | Large-title header; glass keys; each lift a glass card with a lit order disc and an 18 px headline. |
| Research | before/after-research.png | 10.5% / 17.4% | 4.1 | 4→5 | 4→5 | 4→5 | 4→5 | 4→5 | 4→4 | 5→5 | 4→5 | 4→4 | 4→4 | 4.7 | "Research Lab" is a 30 px title over its line; search and filters are one frosted dock (56 px recessed search, glass chips, lit-glass selection); papers are editorial glass cards (accent "why" kicker, 23 px balanced title, round glass save key, unread papers lit from the corner). |
| Settings | before/after-settings.png | 13.2% / 24.5% | 4.3 | 4→5 | 4→5 | 4→5 | 5→5 | 4→5 | 4→4 | 5→5 | 5→5 | 4→4 | 4→4 | 4.7 | Each group opens with a full-width feature row (lit icon, 19 px name, value, chevron, a cool light in its corner), the rest as tall glass tiles two across with accent-lit line icons (no discs: dgsettings); group labels are quiet kickers. |
| Settings pages | before/after-settings-page.png, settings-units | 22.5% / 16.8% | 4.3 | 4→5 | 4→5 | 4→5 | 5→5 | 4→5 | 4→4 | 5→5 | 5→5 | 4→4 | 4→5 | 4.8 | The current choice is a left-aligned display lockup (accent kicker, 30 px word or a 76 px figure); groups are grouped glass; tall choices are separate glass options with a radio light that glows when chosen. |
| Welcome / first launch | before/after-welcome.png | 20.0% | 4.1 | 4→5 | 4→5 | 4→5 | 4→5 | 4→5 | 4→4 | 4→4 | 5→5 | 4→4 | 4→4 | 4.6 | Ambient light behind the column; a 36 px title; the secondary a 58 px glass pill; the reassurance a mint-lit glass note; paste and restore as quiet glass pills; unit and day options as glass cards that light in the accent. |
| History, empty | before/after-history-empty.png | 18.6% | 3.6 | 3→5 | 4→5 | 4→5 | 4→5 | 3→5 | 4→4 | 4→4 | 4→5 | 4→4 | 3→4 | 4.6 | A glass invitation panel: a lit orb as its mark, a 30 px title, body copy, the one cream action. |
| Sheets | before/after-sheet.png | 10.0% | 4.2 | 4→5 | 4→5 | 4→5 | 4→5 | 5→5 | 4→4 | 4→4 | 5→5 | 4→4 | 4→5 | 4.7 | A floating pane of glass: inset 10 px, all corners 32, a grabber, a cool light in its corner, a 26 px title, pill keys, a deeper blue-tinted dim. Full-screen faces (score card, sleep) are not inset. |
| Toasts | after-toast.png | 24.5% | 4.2 | 4→5 | 4→5 | 4→5 | 4→5 | 5→5 | 4→4 | 4→4 | 5→5 | 4→4 | 4→4 | 4.6 | A lit glass capsule (22 corner): kind colour round the rim and on the leading edge, a 30 px lit icon disc, 15 px text. |

Mean before 4.1, after 4.7. Every line is 4 or more; every screen averages 4.5 or more. Line 6 (motion) stays 4 everywhere: the new arrival (panels rise in order, 320 ms, 40 ms apart, transform and opacity only) and the spring presses are in the code and visible in Chromium, but nothing is verified on a phone. Line 9 (states) stays 4: the fixture covers first run, empty History, lots of data and Reduce Motion, not the largest text size.

**The pixel bar, honestly.** The full-viewport share is under 20% on Body, Plan, Research, Settings, the rest dock, the day editor, the settings-units page and the sheet. On the first five the reason is the hero band (word or number plus liquid glass shape, 45 to 52% of the first screen), kept deliberately as the theme: the redrawn part below it changed 17 to 53%. The dock and the sheet sit over a page that is mostly unchanged by design (the workout hero, a dimmed Plan). The day editor and the settings pages keep their structure (a list of the same cards, a stack of the same controls), so their change is material, type and the lockup at the top: a glass surface on near-black moves many pixels by less than the 24-level threshold, which this measure does not count. If the owner wants the per-tab hero bands themselves redesigned (smaller, or a different composition), that is a decision for them: the glass art is placed relative to the band, and the band is not part of the Today lock.
