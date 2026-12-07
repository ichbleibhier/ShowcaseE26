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

## Phase P (RP3): Research, Settings and its pages, Onboarding, Welcome (phone, 7 Dec 2026)

BROWSER PREVIEW, not an iPhone screenshot (react-native-web through tools/native/preview.mjs-style script `docs/native/redesign/phone/rp3/rp3-shots.mjs`; the browser draws no real blur and the live settings glass is the only glass shape on these screens until the shapes lane delivers). Before = staging 5d0766c, after = this branch; shots in `docs/native/redesign/phone/rp3/before/` and `after/`. Scored from the screenshots and the code; lines 5 (material), 6 (motion) and 7 (touch feel) cannot be verified without a phone, so they are held at 4 at most. Changed-pixel share (luma difference above 24, banner strip excluded) is 6.5 to 20 percent per shot (research.png 20.1, settings.png 15.6, welcome.png 12.2, onboarding-units.png 15.6, research-saved.png 6.5), below the aim of 30: these screens were already a near-black page with cream text, so the change is in type, structure and removed boxes rather than in area.

| Screen | Shots | Before avg | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | After avg | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Research feed | before/research.png, after/research.png | 3.2 | 3→4 | 3→4 | 3→5 | 4→4 | 3→4 | 3→4 | 4→4 | 3→5 | 3→4 | 3→4 | 4.2 | "research." display word with the glass slot ready, a quiet search line, topic chips, papers as hairline rows (title in Inter Display, two-line plain takeaway, type · author · year), no card per paper, no tinted "new" washes. The glass slot is empty (the old history-style hero was dropped), so delight stays 4. |
| Paper detail | before/research-paper.png, after/research-paper.png | 3.3 | 3→4 | 3→5 | 3→5 | 3→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.3 | An article: type, a 32 px display title, the takeaway set large, then hairline-separated sections; one cream button (Original paper), the rest quiet. |
| Saved research | before/research-saved.png, after/research-saved.png | 3.2 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 4→4 | 3→5 | 3→4 | 3→4 | 4.0 | Same rows as the feed; the back chip and the Saved / Read chips stay. Empty state is a hairline note, not a card. |
| Settings | before/settings.png, after/settings.png | 3.4 | 4→4 | 3→4 | 3→5 | 3→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.2 | "settings." in display type with the live settings glass behind it (D-020 kept), the five pages as hairline rows with their current value on the right (no tile grid, no icon discs), account / sync / units as plain rows, no card per group. |
| Settings pages | before/settings-training.png, settings-rest.png, settings-more.png | 3.2 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.1 | Each page opens with its own display word ("training.", "rest timer."), groups are a sentence-case label over a hairline, the chosen option has a cream outline (not a cream fill), so the page holds one cream button at most. |
| Welcome | before/welcome.png, welcome-create.png, after/... | 3.6 | 4→5 | 3→4 | 3→5 | 4→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.2 | "hello." / "sign in." / "create." / "keys." as the big word; Sign in is the one cream pill, the two other ways in are hairline rows. |
| Onboarding | before/onboarding-*.png, after/onboarding-*.png | 3.5 | 4→5 | 3→4 | 3→5 | 4→4 | 3→4 | 3→4 | 4→4 | 3→5 | 4→4 | 3→4 | 4.2 | "units." / "plan." as the big word; pounds and kilos are hairline rows with a cream check; the builder's eight questions each carry a display word and answers are hairline rows with a cream check; one cream button per step. |

Mean before: 3.3. Mean after: 4.2. Not reached: the 4.5 average. What holds it: motion and touch feel are unverified without a device, the glass slots (Research, Welcome, Onboarding) are empty until the shapes lane delivers, and the kit's display word clips the descender of "g" in the browser preview ("settings.", "training.", "goal." show a flat-cut g); check it on a phone.
