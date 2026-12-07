# Lane RE2: the complete web redesign (branch claude/redesign-e2)

Started from claude/redesign-e at efc2b6f (Phase E, lane RE). The owner's verdict on Phase E: "There like no changes this should have been a complete redesign but keeping the glass theme and the today page" (OWNER-DECISIONS #17). This lane redraws every screen of `index.html` except Today, keeps the dark glass and the liquid shapes, and brings the glass cards to the web (the old "web cards stay flat" rule is lifted by #17). Styling and markup only: no behaviour, data, sync, engine or metric meaning changed; every id, data attribute, scripted class name, aria label and role is where it was.

## How it is built

* **One scope switch.** `dgScreenHTML()` (the shell every themed screen but Today goes through) adds one class, `.dg-e2`, to its root; the research paper's article gets it too. Today is not built by `dgScreenHTML()`, so nothing below can reach it. Its markup, its rules, `dgHeroHTML()` and its cards are byte-for-byte as they were (webredesign's hashes still match).
* **The glass card is three tokens.** `.dg-e2` redefines `--slab`, `--slab-r` and `--slab-shadow`, so the hundreds of rules that read them became glass together: a fill lit from the top (white 7.5% to 1.2% over a 62% dark tint, so it frosts without going milky), a border-box gradient that is a specular top edge, 24 px corners, an inner glow and two shadows (long soft drop, short contact). Panels that sit alone get `backdrop-filter: blur(22px) saturate(140%)`; History's long list of session tiles takes the same fill without the blur, for scroll cost. The plain pages (Records, the day editor) get the same tokens through `#app:has(> .hdr)`, the score card through `.scf`. Today keeps the flat cell because it is outside every one of these.
* **Ambient light.** `.dg-e2` paints three soft blooms (indigo, violet, teal) that repeat every 1,500 px down a screen, so the glass has colour to catch at the bottom of History as well as under the hero. It replaced Phase E's three fixed blooms (and the workout's own), which stopped at 950 px.
* **Placed where cssdupe wants it.** Every new rule was inserted at the end of the stylesheet section that owns its classes (the guard forbids a class being defined in a second feature's section; nothing was added to its allowlist). Rules on shared classes and the new `.dg-e2` / `e2Rise` live in one new block at the end of "DARK GLASS: THE OTHER SCREENS" (search "PHASE E2: THE COMPLETE REDESIGN"). Rules that had to beat an existing `[data-dg-screen=...]` rule are prefixed `#app`. Every block carries a "PHASE E2" comment saying what it does.
* **One cream thing per screen.** The selected tab is no longer a cream fill (it was a second primary on every screen); it is lit glass. Body's advice actions became accent glass. The new spec counts cream buttons per tab.
* **Kickers are sentence case.** dgbody and dgsettings forbid labels in capitals, so the section labels are 13.5 px semibold in the third ink, never uppercase.
* **Motion.** Panels under a screen's hero rise in order on the render that changed tab (`e2Rise`: 320 ms, 40 ms apart, capped at the sixth, transform and opacity only); buttons, tiles, rows, chips, the record feature and the tool tray press to .97 and spring back on `--ds-spring-snap`. The global Reduce Motion switch is untouched and covers all of it. No blur is animated.

## Per screen

Pixel change: `python3 docs/native/redesign/web2/diff.py` (greyscale difference > 24 over the first 844 px of each 390 px screenshot). On screens that keep the liquid-shape hero band, the second figure is the same share below the band (its top edge measured in the app).

| Screen | Changed (first 844 / below hero) | Score before → after | What changed |
|---|---|---|---|
| Tab bar | in every screen | 4.3 → 4.6 | Selected tab is a drop of lit glass (accent bloom from below, specular top edge, inner glow), icon lit in the accent with a halo, label in full ink. |
| History | 33.3% / 49.4% | 4.4 → 4.8 | Recessed segmented track with a lit-glass choice; the new record is the feature (accent glass, 44 px record figure, round lit chevron); frosted heat-grid panel with a count chip; week headings at 22 px with totals chips; session tiles (20 px name, grade pinned top right over the date, 26 px volume figure, lit chips). |
| Session | 25.5% / 53.2% | 4.1 → 4.7 | Opens from the new tile; detail in the same glass; liquid keys; delete coral. |
| Records | 56.1% | 4.1 → 4.7 | Large-title header with a chip; "in reach" accent panel with the gap as a 30 px figure in a lit well; one grouped glass list, 60 px rows, lit marks, right-aligned figures. |
| Workout | 22.8% / 31.1% | 4.5 → 4.9 | Frosted HUD (three recessed figure cells, luminous progress, glass Finish); lit "what changed" strip; the four tools as one glass tray; each lift a chapter with a 40 px accent-lit numeral and a 26 px title; glass cards. |
| Rest dock | 13.9% / 21.2% | 4.5 → 4.9 | 78 px liquid capsule, cool light pooled under it, 34 px clock, orb dot, 54 px glass keys; overtime pools amber. |
| Finished | 34.6% | 4.4 → 4.7 | Lit stage (day colour, cool and mint blooms); date chip; 32 px verdict; 112 px score on a glass stage with its band's light; glass figure cells; glass pills. |
| Cycle review | 20.8% | 3.8 → 4.6 | Floating sheet; 46 px volume on an accent glass stage; glass rows for moved and held lifts. |
| Body | 17.6% / 31.9% | 4.0 → 4.6 | Verdict as a glass headline panel with a 22 px haloed orb; recessed metric track with a lit choice; the figures on a lit recessed stage; legend chips; grouped "things to know"; advice actions in accent glass. |
| Plan | 10.6% / 21.7% | 4.1 → 4.7 | One cream pill (Full plan), three glass keys; the split as a glass card (two siblings drawn as one panel); under-target rows with glyph squares, 22 px figures and 10 px luminous tracks; findings as tinted glass notes; the rotation as a grouped list with today lit. |
| Plan day editor | 15.3% | 4.0 → 4.6 | Large title, glass keys, glass cards with a lit order disc and 18 px names. |
| Research | 10.5% / 17.4% | 4.1 → 4.7 | "Research Lab" 30 px title; search and filters as one frosted dock; editorial paper cards (accent kicker, 23 px balanced title, round glass save key). |
| Settings | 13.2% / 24.5% | 4.3 → 4.7 | Each group opens with a full-width feature row, then tall glass tiles two across with accent-lit line icons (no discs). |
| Settings pages | 22.5% (sess) / 16.8% (sleep) | 4.3 → 4.8 | Left-aligned display lockup (30 px word or 76 px figure); grouped glass; tall choices as separate glass options with a radio light. |
| Welcome / first launch | 20.0% | 4.1 → 4.6 | Ambient light, 36 px title, glass secondary pill, mint-lit reassurance, quiet glass pills for paste and restore, glass option cards (units, days). |
| History, empty | 18.6% | 3.6 → 4.6 | A glass invitation panel with a lit orb, 30 px title, one cream action. |
| Sheets | 10.0% | 4.2 → 4.7 | Floating pane: inset 10 px, 32 px corners all round, grabber, cool corner light, 26 px title, pill keys, blue-tinted dim. Score card and sleep page stay full-screen. |
| Toasts | 24.5% | 4.2 → 4.6 | Lit glass capsule, kind colour round the rim and on the leading edge, 30 px lit icon disc. |
| Today | 0.8% (rest day 0.8%, scrolled 2.8%) | not scored (locked) | Unchanged. The only differing pixels are the selected tab, the live "done by" clock and the hero glass's animation frame; checked with a difference box on all three Today shots. |

Mean 4.1 before, 4.7 after; every line 4+, every screen 4.5+ (docs/native/redesign/SCORES.md, "Phase E2 (web, complete)").

**Where the pixel bar is not met, and why.** The full-viewport share is under 20% on Body, Plan, Research, Settings, the rest dock, the sheet, the day editor and the sleep settings page. On the first four, the hero band (the giant word or number and its liquid glass shape, 45 to 52% of the first screen) is unchanged on purpose: it is the "liquid shapes theme" the owner asked to keep, and the live glass art is positioned relative to the band. Below it the share is 17 to 53%. The dock and the sheet sit over a page that is mostly unchanged by design. The day editor and settings pages keep their structure and change in material and type, much of which moves pixels by less than the 24-level threshold. **Decision for the owner:** if the per-tab hero bands should change too (smaller, or a different composition), say so; it is not part of the Today lock, but it needs the art placement checked on a phone.

## Screenshots (docs/native/redesign/web2/)

`node docs/native/redesign/web2/shoot.mjs <before|after> [screen ...]` from the repo root (before = run it in a worktree of efc2b6f). 390x844, Chromium, test fixture. Screens: today, today-rest, today-below, workout, workout-rest, finished, history, session, records, history-empty, body, plan, plan-edit, research, settings, settings-page, settings-units, cycle-review, welcome, sheet, toast. `before-*.png` (efc2b6f), `after-*.png` (this branch). `diff.py` prints the shares.

## Spec assertions changed (owner-approved under decision #17)

Each keeps its measurement and asks for the new value; none was deleted or loosened to accept anything.

| Spec | Old | New | Why |
|---|---|---|---|
| redesign6 (section 4) | `the cards are 12px and flat`: radius `12px` and the fill's two stops equal | `the cards are 24px glass lit from the top (decision #17)`: radius `24px` and the fill's first stop more opaque than its second (a new `stops` read of the same background; the old `flat` read is still computed) | #17: the owner wants the glass card on the web; this is the exact flat-vs-glass measurement, pointed at the glass. |
| dgresearch (section 5) | takeaway slab radius `12px` (with heading `30px`, rule `1px`) | radius `24px` (heading `30px`, rule `1px` unchanged) | Same: the slab is the 24 px glass card again. |
| redesign2 (section 2) | sheets have the `28px` corner (and a sentence-case title) | sheets have the `32px` sheet corner (title unchanged) | The sheet is now a floating pane on the phone's sheet radius (`--ds-r-sheet`, 32 px in tokens.ts). |

Behavioural, accessibility and data assertions are untouched. Two visual specs that failed during the work were satisfied by changing the design instead of the spec: dgbody / dgsettings ("no label is left in uppercase") made the kickers sentence case, and redesign2 ("an ordinary toast's rail is the cream accent") kept a cream leading edge on ordinary toasts.

## New spec: tests/specs/webredesign2.mjs

In the browser: (1) Today carries no `.dg-e2` and keeps the flat cell's 12 px radius token, and its view does not add the class; (2) on History, Body, Plan, Settings and a settings page the cards are inside `.dg-e2`, 24 px or rounder, lit from the top, frosted and specular-edged; (3) on each tab at most one button is cream, and the selected tab is lit glass with its label in ink (Settings has no tab, checked as a control); (4) a sheet has 32 px corners at the bottom too, floats 10 px off the bottom and sides and has a grabber, and the score card and sleep page faces stay full-screen; (5) the arrival keyframes move only transform and opacity, run only on `#app.view-in`, and the global Reduce Motion switch is present. It passes on this branch and fails 37 checks on efc2b6f (run with `E26_APP_ROOT` pointed at a worktree of it), so it can tell the difference. Suggest adding `"webredesign2"` to REQUIRED in tests/run.js (not edited by this lane).

## Test results

RESULTS_PLACEHOLDER

## Check in a real browser (the owner)

1. **iPhone Safari blur.** Cards on every screen but Today now use `backdrop-filter` (with `-webkit-`). Scroll History (70+ tiles, the tiles themselves are not blurred), Body and Settings and say whether scrolling stays smooth; check that the glass reads as glass over the ambient blooms and not as grey.
2. **Desktop Safari** (and Chrome): the same screens at 1440; the column stays 600 wide.
3. **The selected tab** is lit glass now, not cream. Confirm you like it over the Today hero (Today itself is unchanged).
4. **Press feel**: tiles, rows, chips, the record feature, the tool tray, keys: in fast, out with a little overshoot. Switch tabs: panels should rise in order once, then stay still.
5. **Rest dock**: a taller capsule; check it does not cover the set you are about to log (the page still gains a tail for it).
6. **Sheets** float 10 px off the bottom with a grabber. Check one with the keyboard open (Rename, notes) and the long ones (plan pages) still scroll.
7. **Reduce Motion on**: nothing should rise or spring.
8. **The hero bands** on History, Body, Plan, Research and Settings are unchanged. Decide whether you want them redesigned too (see above).
