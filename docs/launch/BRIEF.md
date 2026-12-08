# Creative brief and source ledger (launch site)

Method: the owner's `uncommon` skill (ichbleibhier/uncommon-, read-only), its art direction, interaction, motion and QA references, plus the anti-AI checklist in handoff/lanes/_common.md and the voice rules in tools/copy/tells.mjs.

**Thesis.** For people who lift and are tired of apps that hide their reasoning, make Element 26 feel heavy and exact through the app's own editorial type and refractive glass, and one defining interaction: a real set you can tick, with the working shown. The primary action, "Open the web app", is in the top bar and twice in the page.

**Tension.** Heavy (800 weight display words) against exact (tabular numbers, hairlines, plate maths).

**Directions considered.** (1) A scroll film of the glass shapes, rejected: decoration with no task. (2) A feature grid, rejected: it is the default pattern. (3) Chosen: an editorial page where every section holds one working demo, with the plain feature index last.

**What is not done, on purpose.** No gradient washes, no glow, no card per feature, no stats, ratings, reviews or prices, no store badge, no emoji or icon fonts, no cursor takeover, no scroll hijack.

## Page
| Section | One job | Interaction and purpose |
|---|---|---|
| hero | say what it is, give the true action | glass lens follows a fine pointer or Enter on the focused art, to show the material; the loop plays only when seen |
| log a set. | show gym mode | the app's set row: load and reps steppers, tick with the app's spring, a rest clock that really counts, units lb/kg, a "new best" in green only when reps beat last time |
| the bar. | show the plate maths and bodyweight rule | slider to a target load; greedy plates per side with lb and kg gyms; belt adds to bodyweight |
| why +5? | show progression explains itself | edit three sessions, the rule decides and names the session that failed |
| what's in it. | the honest feature list | an index; the open row drives one image (hover, focus, tap) |
| the app. | real screens | sideways scroll with buttons and a counter |

## Motion score
Signature: the glass lens and the plate settle (a 500 ms spring, the app's own curve). Supporting: entrance fades below the fold, row slide. Feedback: press-scale on every control, tick pop. Reduced Motion: no entrances, no video, no lens, no slide, only 200 ms opacity changes. Cleanup: one rAF for the lens, one interval for the rest clock (cleared on stop), the video pauses offscreen and when the tab is hidden.

## Sources
- Inter Display and Instrument Sans: the app's own files (SIL OFL, licence beside them). No CDN.
- Glass renders: lane RS (assets/heroes). Screens: tools/site/appshots.mjs from the web app and tests/fixtures/state-2026-11-17.json (sample data, 74 sessions).
- Patterns borrowed as ideas only, from the uncommon references: circular reveal lens, editorial image follow, magnetic-free controls, native-scroll deck. No third-party code or assets.
- Facts: store/privacy-policy.md, store/app-store-listing.md, docs/native/FEATURE-GAPS.md, and index.html (progression rule comments, load totals for bodyweight lifts).

## Feature availability: what each row claims, and the file that proves it
Checked 8 Dec against `origin/claude/native-staging` (the phone app in `mobile/`, the shared engine in `packages/core/`) and `index.html` (web). Every row is tagged "web + iPhone" on the page.

| Row | Web | iPhone (staging) |
|---|---|---|
| gym mode | `index.html` | `mobile/src/app/workout.tsx` |
| progression and its reasons | `index.html` (`progressionFor`) | `mobile/src/app/finished.tsx` (prints `session.progression`, the web's own words); rule in `packages/core/src/engine.generated.js` (`progressionStep`) |
| bodyweight lifts | `index.html` (`loadTotalOf`) | `mobile/src/lib/workout.ts` (`applyRememberedBodyweight`), `mobile/src/ui/body/BodySheets.tsx` |
| your plan (import and builder) | `index.html` | `mobile/src/lib/planimport.ts`, `mobile/src/ui/plan/import/ImportPlanSheet.tsx`, `mobile/src/ui/onboarding/Builder.tsx`, `mobile/src/app/(tabs)/plan.tsx` |
| research | `index.html` | `mobile/src/app/(tabs)/research.tsx` |
| records | `index.html` | `mobile/src/app/records.tsx` |
| history | `index.html` | `mobile/src/app/(tabs)/history.tsx` |
| body | `index.html` | `mobile/src/app/(tabs)/body.tsx` |
| coach link | `index.html` (`shareSnapshot`) | `mobile/src/ui/shares/ShareSheet.tsx`, `client.ts` |
| backup and CSV | `index.html` | `mobile/src/ui/data/DataSheet.tsx` (`backupFile`, `csvFile`) |
| reminders | `index.html` (`plannedReminders`) | `mobile/src/ui/reminders/ReminderKeeper.tsx` |

Caveat: these are file-level checks by search, not a run of the phone app. The store docs in `store/` were written earlier and still say several of these are missing on the phone; they predate the staging merges and should be refreshed by whoever owns them.

## Decisions on the lead's review (8 Dec)
- Hero line is lowercase, ending in a full stop, like every other display word.
- Header "Open the web app" is a hairline outline; the cream button is the hero's, then the closing one. The "I'm ready" dock button is cream only while it is live.
- Edge probe: `node tools/site/probe.mjs` reads the pixels on a ring at each glass render's box. The renders' own black was 8 to 10; they are clamped to exactly 10 and blended with `lighten`. Result at 1440 and 393: 0 to 3 levels off #0a0a0a at and outside the edge, for the hero and the feature image.

## Photoreal pass (lead note relaying the owner, 8 Dec): first section, "log a set"
The plate in that section is no longer the live three.js one. It is baked with the app's own glass renderer (`tools/glass`, style A-bubble, the same material, light and #0a0a0a as every hero): `python3 tools/site/render_plate.py OUT` renders 30 seamless frames of a bumper plate rocking on its rim, refracting a small cream "45" that sits fully behind it (seen only refracted, like the clock in the app's heads), with a bumper plate's real proportions (thick rim, thin web, raised hub, 50 mm bore in 450 mm: `Bumper` in render_plate.py), and encodes `launch/video/plate-glass.mp4` (371 KB at 640 px). It loops while the section is on screen (paused offscreen and in a hidden tab); a tick drops it with a bounce and a short shake; "Flip it" turns it over. The live three.js scene stays for the parts you touch (the atom, the bar, the belt, the configurator) and has NOT been brought up to this quality yet. Needs `scipy` for the renderer (`pip install scipy`). The "45" is part of the render (decorative); the real weight is in the page text.

A/B against the app's own plate: `docs/launch/shots/plate-ab.png` (left: this render, right: assets/heroes/hero-workout-plate.webp). Luma histograms over the same size crop: mean 78.8 vs 76.1; share of pixels brighter than 200: 23.7% vs 23.9%; darker than 30: 61.2% vs 63.7%.

Instrument Sans (SIL OFL 1.1, the Instrument Sans Project Authors): subset to Latin by `pyftsubset` into launch/fonts/InstrumentSans-subset.woff2 (55 KB, was a 190 KB ttf).
