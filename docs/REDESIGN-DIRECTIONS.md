# Element 26 — Redesign directions (6 Dec 2026)

Status: **concepts for the owner's choice.** Nothing in the shipped app (`index.html`) changes
because of this document. The prototypes are isolated in `design/directions/` and are reviewed
as **R10** in the review center (`review/Start-Review.bat`).

## 1. Honest reassessment: refinement or redesign?

The work before this point was **refinement**, not a redesign:

| Change | Kind |
|---|---|
| One back-button header across Settings, distinct icons (R01) | refinement |
| Named workout tools, "aim RPE 7" explained (R02) | refinement |
| Body headline colour, larger helper text, "Packed day" label (R03, R04, R09) | refinement |
| Move announcement and Contact support in Settings (D-011, D-012) | new feature in the existing style |
| Glass returned to every tab (D-013) | restored the existing identity |

The screens are still mostly stacks of cards. A first-week user meets *RPE*, *volume*, *deload*,
*e1RM* and *block* before the app tells them what to do. The brief asks for a clean slate, so
the three directions below start from the job of each screen, not from its current layout.

## 2. Clean-slate review: what each screen has to do

* **Today** — answer *what am I doing today, am I fit to do it, and how do I start* in one glance.
* **Workout** — let you log a set with one thumb, mid-set, and say what comes next.
* **Progress / Record Book** — show that the work is paying off, in words a beginner understands.
* **Settings** — sensible defaults, and each choice asked as a question with its effect stated.

## 3. Research: principles, not copies

| Source | Principle we take |
|---|---|
| Apple HIG, Materials — https://developer.apple.com/design/human-interface-guidelines/materials | Liquid Glass belongs to the **control / navigation layer**, not behind dense content. |
| Oura app redesign — https://ouraring.com/blog/new-oura-app-experience/ · https://9to5google.com/2025/10/20/oura-app-redesign/ | Three tabs; Today leads with the **one thing that matters**; detail by progressive disclosure. |
| WHOOP home screen — https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/ · critique https://the5krunner.com/2023/03/28/new-whoop-home-screen-looks-pretty-but-is-it-as-intuitive/ | A few big summary dials with deep dives; the critique warns that beauty without labels costs clarity. |
| Gentler Streak (Apple design award) — https://developer.apple.com/news/?id=3m0ht22s | Plain-language, kind guidance; rest is presented as part of the plan, not as failure. |
| Hevy — https://help.hevyapp.com/hc/en-us/articles/36011896355479 | A "previous" value beside each set; logging in 1–2 taps. |
| Apple Fitness awards — https://www.macrumors.com/2022/07/07/apple-fitness-gains-dedicated-awards-in-ios-16/ | Records as distinct, collectible moments; show what you are close to earning. |

## 4. The three directions

All prototypes use the same 74-session fixture, computed by the app's own functions
(`design/directions/extract.mjs` → `data.js`), at 393×852. Screens: Today, Workout,
Progress (Record Book) and Settings. Side-by-side pictures: `design/directions/shots/compare-*.png`.

### A — Gallery (editorial) · `a.html`
Huge type, hairlines instead of boxes, one rendered glass object per screen treated like a museum
piece with a caption, and glass used only for the floating nav and the primary button. Workout is
a "score sheet" table with inline steppers.
*Strengths:* calm, premium, dense data stays legible, cheap to run.
*Weaknesses:* gives a beginner the least guidance; the large type pushes content below the fold.

### B — Liquid (the glass is the interface) · `b.html`, `liquid.js`
A live WebGL ray-marched metaball sculpture: one drop per day of the cycle, today's drop leaving
the centre. Pebble stats, a workout drop that fills as you log sets and drains during rest, and a
nav bar with a goo effect.
*Strengths:* the most original direction, and the art carries meaning.
*Weaknesses:* live 3D costs battery and is the hardest to make accessible; round shapes hold
little text; there is the most risk of decoration over clarity. It stills itself under reduced motion.

### C — Coach (one thing at a time) · `c.html`
Three tabs. Today is a sentence ("Today is Push A"), with a body check in plain words, one Start
button and a "how today goes" preview. Workout shows one set per screen with big thumb steppers,
"last time 35 × 10 — try for 11", and effort asked as "how many more could you have done?"
(stored as RPE underneath). Progress is told as a story. Settings are questions with inline answers.
Jargon terms open a glossary sheet.
*Strengths:* by far the most beginner-friendly; mid-workout controls are the biggest of the three.
*Weaknesses:* the least glass on screen; experienced lifters may want a "show all sets" view.

Prototype copy that is **not** backed by the real app yet: the rest options "Always 2 min /
Choose…", "Add it for me", and "Changing this converts everything you've logged" (unit
conversion is still under investigation — see open work). The workout clock 18:42 is a static value.

## 5. Recommendation

**A+C:** Coach's structure and language, drawn in Gallery's editorial style with its larger glass
pieces and glass navigation. B's live liquid is kept for one moment, finishing a workout.
Next step if approved: prototype the combined direction on the same four screens, review it
against the current app side by side, then build it in the app screen by screen behind the
existing tests.

## 6. Owner's choice and the combined prototype (D-014)

The owner chose **A+C** (review R10, 6 Dec 2026). `design/directions/ac.html` is the combined
prototype: Today, Workout (with the effort sheet and the rest timer), **Workout done** (the one
live-liquid moment, built from the fixture's most recent real session), Progress and You.
It is reviewed against the app as built in **R11** (`design/directions/shots/vs-*.png`).

Information architecture proposed in A+C:

| Now (5 tabs + workout) | A+C (3 tabs) |
|---|---|
| Today | Today: the plan is one tap away ("See the whole plan") |
| History, Record Book (inside History), Body | Progress: one story, with links to every workout, every exercise and the body page |
| Plan | from Today, and from You › Your plan |
| Research | You › Research |
| Settings | You: the main choices asked as questions, then the rest as a list |

Verified on the prototype (Playwright, 393×852 and 320×640): the glossary sheet opens from
underlined terms; − and + change weight and reps; Done asks for effort, and an answer starts the
rest timer; the sculpture renders a still frame under reduced motion; there is no sideways
scroll at 320 px; no page errors.

Known prototype limits: the glass pieces are still renders. The real build keeps the app's live
glass, which refracts the type. On some frames an arm of the turning star asset runs past its
image edge. The workout clock is static.

Fixed while building: prototype dates were rendered in the container's UTC, which put every label
one day late (the fixture was logged on US evenings). `extract.mjs` now renders in a US zone, so
labels match each session's stored local date. The app itself was not affected.

## 7. Live glass (D-015, D-016)

Owner, answering R11: build A+C but **keep five tabs**, make the shapes "amazing and satisfying
to look at", and keep the rainbow (prism) highlight throughout. After seeing the shape lab, the
owner chose **live shapes everywhere**.

* Engine: `glass/glass3d.js`, one WebGL fragment shader. It ray-marches signed-distance shapes
  (the X, linked rings, star, torus, rounded box, capsule and blob). Light refracts in and out
  of the solid with per-channel dispersion, so edges split into the prism colours. Lighting is
  a studio of softboxes and strips, with a thin-film rainbow rim. Drag spins a shape with
  momentum; a tap makes it wobble.
* In the app: `live3dSync()` beside `glassSync()` in `index.html`. One transparent canvas lives
  on `#stage` and takes no taps itself. It listens on the page, ignores touches that start on a
  control or miss the shape, and lets vertical swipes scroll. The hero word stays real text,
  and the glass bends a copy drawn from the page's own measurements. Numbers (History's count,
  Research's count, the workout clock) are kept out from under the glass.
* Fallback: with no WebGL, or `GLASS_CONFIG.live3d === false`, the pre-rendered layer
  (`GlassScene`) draws the heroes exactly as before. `tests/specs/live3d.mjs` checks both paths.
* Cost: only pixels inside a shape's circle are ray-marched. Pixel ratio is capped at 1.5 on
  touch screens and lowered automatically if frames run slow. Rendering pauses off screen and in
  a hidden tab, and reduced motion shows one still frame. **Not yet measured on a real phone**;
  the screenshots here come from a software renderer.
* Shape lab: `design/shapes/index.html` shows every shape over its word.
