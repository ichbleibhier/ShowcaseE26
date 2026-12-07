# Lane RE: redesign Phase E, the phone design on the web (branch claude/redesign-e)

Port of the phone's dark glass system (mobile/src/ui/tokens.ts, theme.ts, anim.ts, kit.tsx) to `index.html`, screen by screen. CSS and markup only: no behaviour, data, sync, engine or metric meaning changed. The Today hero is untouched and is now locked by a new spec (below). Started from claude/native-staging 15e5bdb.

## How it is built

* **One token block.** A single `:root{}` of `--ds-*` custom properties sits right after the legacy `:root` (index.html, search "PHASE E: THE PHONE'S DESIGN SYSTEM"): depth layers, the three text tiers, the one cool accent (`--ds-acc` #A9BCFF, for focus, selection and progress light, never a button fill), luminous semantics (mint / amber / coral with fill, line, glow), glass thin / regular / thick, specular edges and sheen, elevation, radii (16 / 24 / 28 / 32 / pill), spacing and rhythm, the type scale, motion durations and curves (strong ease-out, the sheet curve, a liquid overshoot curve standing in for the phone's springs), press scale .97, 44 / 48 touch sizes.
* **Cards stay flat cells (important for the owner).** I first retargeted `--slab` (the "cell" behind hundreds of rules) to the phone's GlassCard (sheen, specular rim, glow, 24px). Four existing specs failed, and they say why: redesign6 and dgresearch hold the web's cards flat at 12px because the owner was shown exactly that glowing glass card on the web and rejected it as looking generated; dgfirst pins the generic `.btn` at a 12px corner; redesign2 pins sheets at 28px; polish pins `.btn:active` .96 and the .99 floor. I did not touch those assertions, so `--slab` is back to one flat surface (now on the phone's raised depth `--ds-raised`) with one hairline and no shadow, buttons keep 12px corners (first-launch and Start stay pills), sheets 28px. The glass lives where it reads as material: the tab bar, sheets and their frosted backdrop, toasts, the rest dock, input wells, chips, and the lit states (mint tick, accent selection, luminous grades and tracks). If the owner now wants the phone's glass cards on the web, those assertions are theirs to change, and `--slab` is the one line to flip. `--r-sm/--r/--r-lg/--r-xl` moved to 10 / 14 / 18 / 28 (no spec pinned them).
* **Each feature edited in its own section.** cssdupe forbids a class being defined in a second feature's section, so there is no override layer: every rule was changed where it lives. The cream ink stays the one primary (`.btn` gets a specular highlight and a lift); `.btn.ghost` is regular glass.
* **Motion.** Press: in to .97 in 110 ms with the strong ease-out, out on a spring-like overshoot (`--ds-spring-snap`) so a release feels physical; on buttons, tabs, the tick, chips, tiles, cards, rest-dock buttons and onboarding answers. Entrances: panels under the Today hero rise in order (320 ms, 40 ms apart, capped at six). Sheets ride the phone's sheet curve (400 ms). Transform and opacity only; no blur is animated. Reduce Motion: the app's existing global switch (`*{transition:none!important;animation:none!important}`) still covers all of it, and the new spec checks it is still there.

## Per screen (before, after: averages from docs/native/redesign/SCORES.md, "Phase E (web)")

| Screen | Before | After | What changed |
|---|---|---|---|
| Tab bar | 3.6 | 4.3 | Thick glass (darker tint, 28px frost, specular top rim, float shadow); selected tab sheen and cream glow; spring press; pressed state on unselected tabs. |
| Today below the hero | 3.4 training / 2.9 rest | 4.0 / 4.1 | Rest-day card (it read as a centred dialog) is a left-aligned accent-glass panel with a lit orb, headline + callout scale; panels rise in; Start pill lift, glow, spring press; "last review / reset cycle" dotted links are quiet glass pills. |
| Workout | 3.4 | 4.5 | Recessed 16-radius glass wells with an accent focus glow; the done tick is a luminous mint disc with a squash, pop and one ring of light (`dsTick`). |
| Rest (docked timer) | 3.4 | 4.5 | Floating thick-glass dock on the liquid curve, 22px clock, glass pill buttons; over target turns luminous amber. |
| Finished (score card) | 3.2 | 4.4 | Score is the one 56px numeral spanning the row (mint or coral glow by band); figure cells; glass tracks with luminous fills; balanced 24px lead. |
| History, Session | 3.5, 3.2 | 4.4, 4.1 | Heat grid lit in the accent with a halo (volume still sets strength), missed dashed coral; grade badges luminous by the nearest end of gradeColor's ramp; PR / best chips accent and mint. |
| Body | 3.3 | 4.0 | Figure lit as one layer (the three hues are engine data and were not changed); verdict dot is a lit orb; cells for tiles and stack; chip press. |
| Plan + editors | 2.9 / 2.8 | 4.1 / 4.0 | One cream primary (Full plan), three quiet glass actions, neutral change count; the brown under-target wash is gone, bars are glass tracks with a luminous coral fill. Editors follow through the shared tokens (not rendered by this lane). |
| Research | 3.3 | 4.1 | Accent rim on unread papers, 20/26 semibold balanced titles, "More filters" as a glass pill, chip and card press. |
| Settings and pages | 3.4 | 4.3 | Tiles press on a spring (no icon discs: dgsettings pins the owner's rejection of those); choices lit in the accent; toggles lit accent with a white thumb on the liquid spring; pill chips. |
| Onboarding / welcome | 3.8 | 4.1 | Glass secondary, mint reassurance, glass answers that press and light in the accent. |
| Sheets, alerts, toasts | 3.3 | 4.2 | Glass sheet (specular rim, sheen, 32 corners, sheet shadow, phone sheet curve), frosted dim backdrop, glass toasts with luminous rails. |

Mean 3.3 before, 4.2 after. Every line is 4+; the 4.5 average is reached only on Workout and Rest. What holds the rest: motion and press (lines 6, 7) are unverified on a phone; Body's colours are engine data; Today's delight is the locked hero's; the plan editors were not rendered.

## Screenshots (docs/native/redesign/web/)

`shoot.mjs` (run from the repo root: `node docs/native/redesign/web/shoot.mjs after [screen ...]`) renders every screen from the test fixture at 390x844. Before: `before-*.png` from 15e5bdb. After: `after-*.png`. Screens: today, today-rest, today-below, workout, workout-rest, finished, history, session, body, plan, research, settings, settings-page, welcome, sheet, toast.

## New spec

`tests/specs/webredesign.mjs`: (1) the web Today hero is locked: the stylesheet rules for `.dg-hero`, `.hero-word`, `.dg-cy`, `.dg-cycle`, `.dg-top*`, `.dg-scrim`, `.dg-tick` and the `dgHeroHTML()` function are hashed and must equal the pre-redesign build (both hashes were computed from 15e5bdb and match this branch, which is the proof the hero was not touched); (2) one `:root` block defines the `--ds-*` tokens and the meaningful values match tokens.ts / theme.ts, and every `--ds-*` the stylesheet reads is defined; (3) the global Reduce Motion switch is still present. **It should gate**: I suggest adding `"webredesign"` to REQUIRED in tests/run.js (I did not edit run.js).

## Check in a real browser (the owner)

1. **iPhone Safari blur.** The tab bar, rest dock, toasts and sheet backdrop use `backdrop-filter` (with `-webkit-`). Check the tab bar over the hero art and over bright cards, the rest dock over set rows, and that scrolling stays smooth with a sheet open.
2. **Cards.** They are deliberately flat (see above). Decide whether you want the phone's glass cards on the web after all; if yes, say so and the four pinned assertions get updated with you.
3. **Press feel.** Tap buttons, tabs, chips, settings tiles, the done tick: in fast, spring back with a little overshoot. Log a set: the mint tick should squash, pop and send one ring.
4. **Rest dock.** It should spring up, sit above the tab bar, and turn amber after the target.
5. **Reduce Motion on** (iOS Settings, Accessibility, Motion): nothing should move.
6. **Body figure.** The colours are brighter and slightly glowing; confirm fresh / getting tired / very tired still read at a glance.
7. **History heat grid** is now violet-lit rather than cream: confirm it reads as "how much, how often".
8. **Plan.** "Full plan" is the one cream button; the other three are quiet.
9. Desktop width (1440): the column and the bar stay 600 wide.

## Test results (all run by this lane, output seen)

* `node tests/run.js` on 0502f5a (the last commit touching index.html, the specs or the screenshots; run in a clean worktree of that commit): **378 specs passed**, exit 0. Includes the new `webredesign` and `share-worker`. Earlier, a parallel run on 7b36a9b found 9 failures; 7 were mine and were fixed (cssdupe, dgfirst, dgresearch, motion, polish, redesign2, redesign6: see "Cards stay flat cells"). The other two (redesign5 reduce-motion animation count on History, specui) also failed on the untouched base 15e5bdb under the same parallel load and passed in both serial runs, so they look load-sensitive, not caused by this lane.
* `cd mobile && npm ci && npx jest`: 52 suites, 411 tests passed. `npx tsc --noEmit`: clean.
* `node tools/native/extract-engine.mjs --check`: "engine.generated.js is current" (checked after every screen too). Needs `npm ci` in packages/core first in a fresh container (acorn).
* Environment notes: the clone was shallow, and the conversion specs read old commits with `git show`, so I ran `git fetch --unshallow`. glassoriginal and nativeglass need `mobile/node_modules` (canvaskit-wasm).
