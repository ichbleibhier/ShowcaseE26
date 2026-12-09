# Lane RW: the web redesign into Editorial + liquid shapes (branch claude/redesign-web3)

Started from `claude/native-staging` at fdc1da7 (index.html identical to 6bf87a8). Took only the
screenshot tooling from `claude/redesign-e2` (shoot.mjs, diff.py, adapted into `docs/native/redesign/web3/`);
nothing else from that branch. Every web screen except Today was redrawn toward
`docs/native/redesign/editorial/editorial-liquid.png`.

## How it is built

* **One scope class, `.ed3`.** `dgScreenHTML()` adds it to every screen it draws (History, Workout,
  Body, Plan, Research, Settings and its pages, the move notice). The screens it does not draw get it
  on their own root: Records and a lift's page (`viewRecords()` / `viewRecordOne()` now wrap their old
  bodies, `viewRecordsBody()` / `viewRecordOneBody()`), the day editor (`viewDayEdit()` wraps
  `viewDayEditBody()`), the research paper's `<article>`, the score card's `.scf`, the account and
  onboarding columns (`.ob-wrap`), the plan importer (`#aiFull`), every sheet (`showModal()` and the three
  other places that reset `#modal`'s class now write `modal ed3 ...`) and `#toasts`. Today is drawn by
  `viewToday()`/`dgHeroHTML()`, which were not touched, so it carries no `.ed3`.
* **A second stylesheet, `<style id="ed3-css">`, right after the first.** A theme layer has to name
  classes that thirty feature sections own; written into the first stylesheet it would cross every one
  of them (cssdupe) and its rules on `.dg-top` / `.hero-word` would change the Today-lock hash
  (webredesign). So it is its own sheet, after the first; cssdupe and webredesign still read the first,
  which this lane did not change (both pass). **The condition is held by a new spec, `tests/specs/web3.mjs`:
  every selector in the sheet must name `.ed3` and none may name Today** (with a planted control that
  must be caught). Lead: if you would rather have the rules folded into the owning sections, say so; it
  is mechanical but large.
* **Tokens remapped inside the scope.** `.ed3` points the old names (`--e26-ink*`, `--text`, `--dim`,
  `--faint`, `--acc*`, `--ds-acc*`, `--ok`, `--ds-good`, `--line`, `--slab*`, `--prism`) at the editorial
  values: cream `#ebe6dc`, `#bdb7ac`, `#8c877e`, hairline `#262421`, green `#9fd8b8`, and `--slab`
  transparent with no radius, so the hundreds of rules that read them became flat hairline rows at once.
  The page is `#0a0a0a` on `html`/`body` (`:has(#app .ed3)`); the screen element itself stays transparent
  because the hero art and the back glass shapes sit under `#app`.
* **Inter Display**, OFL, from the official rsms/inter v4.1 release zip (`web/InterDisplay-Bold.woff2`,
  `web/InterDisplay-ExtraBold.woff2`), self-hosted in `assets/fonts/` with `InterDisplay-LICENSE.txt`.
  800 for display words (tracking -0.065em), 700 for figures. Instrument Sans stays for body.
* **The display head for screens without a glass layer**: `edHeadHTML(word, slot)` draws the lowercase
  word ending in a full stop and a glass shape over it. **The shapes are placeholders**: existing
  cut-out stills from `assets/shapes/`, named per slot in `ED_SHAPES` (records: star, lift: x,
  dayedit: capsule-xs, finished: capsule-m, review: torus-m). Swapping in the shapes lane's renders is one
  line each in `ED_SHAPES`, plus a size/position line per `[data-ed-shape=...]` in the sheet. Screens with
  the glass layer (History, Workout, Body, Plan, Research, Settings) keep it; their head words are now
  Inter Display where they are live text (History 74, Workout clock, Body, Research 4). **Plan's ppl. and
  Settings' settings. are baked into the videos in the old face** (shapes lane).
* **The tab bar** on every screen but Today is the mockup's: smoked glass, words only (icons are kept in
  the DOM, visually hidden), the selected tab a cream pill, the workout tab with a green live dot. On
  Today the old bar stays, because the Today screenshot must not change. **Decision for the lead/owner**:
  the bar changes look as you leave Today. Either accept that, or unlock the bar (it is not the hero) so
  Today gets the same words-only bar.
* **Motion**: the body's blocks rise in order on a tab change (520 ms, 40 ms apart, transform and
  opacity); Reduce Motion turns that into a fade (and the global switch in the first sheet still stops
  everything); buttons and rows press to .97 on a spring; the Sessions/Records and metric switches draw
  their rule in; the placeholder glass floats slowly; new figures use the app's own `data-countup`.

## Per screen (markup changes, not only paint)

* **History**: `histStatsHTML()` (new) puts three figures under the count: sessions in the heat map's
  span, sessions a week over the last eight weeks, records in the book. The session row was rebuilt: name
  and the grade (34 px, the % under it) on one line, date / minutes / volume / feel as one quiet line, what
  stood out as plain words (new bests green); the day-colour dot and the badge pill are gone. Every id,
  data attribute, role, tabindex, aria label, `.card.sess`, `.row1`, `.hn`, `.detail` kept.
* **Records**: display head, in-reach gap as a figure, rows. **A lift**: the best as an 80 px figure.
* **Empty History**: `day one.` head.
* **Workout**: `--lifts` on the progress rule so it is cut into one segment per lift; the "LAST/CUE/NOTES"
  chip labels are sentence case ("Last time", "Cue", "Notes"). Rest dock restyled (body-scoped).
* **Finished**: the grade is the display word; the kicker is the day and the date as the top line.
* **Cycle review**: `cycle.` head (its h3 stays for screen readers), volume as a counting figure, figures
  on a ruled row.
* **Plan**: `planNextHTML()` (today's day as the display line + `dgBriefFor()`), `planDayMeta()` (lifts
  and minutes per row) and `planRotationHTML()`, the rotation moved from the foot of the tab to the top.
* **Day editor**, **Research**, **paper**, **Body**, **Settings (+pages)**, **Welcome/first run**,
  **sheets**, **toasts**: restyled through the scope (rows on hairlines, words for switches, radio rows,
  cream toggles, Inter Display heads). Body's long "see all details" panels are restyled by the shared
  rules, not redrawn one by one.

## Files changed

`index.html`, `assets/fonts/InterDisplay-Bold.woff2`, `assets/fonts/InterDisplay-ExtraBold.woff2`,
`assets/fonts/InterDisplay-LICENSE.txt`, `tests/specs/web3.mjs` (new), `tests/run.js` (lists web3),
`tests/specs/{dgtoday,redesign2,redesign6,dgresearch,dgfirst}.mjs` (see below),
`docs/native/redesign/web3/**`, `docs/native/redesign/SCORES.md` (appended), this note.

**Outside my files, for the lead**: `sw.js` does not precache the two new font files (the app still
starts offline; the display face falls back to Instrument Sans until they are fetched once). Add
`"./assets/fonts/InterDisplay-Bold.woff2"` and `"./assets/fonts/InterDisplay-ExtraBold.woff2"` to its
shell list.

## Spec assertions changed (decision #17 visual specs that pinned the old look)

Each keeps its measurement and asks for the new value.

| Spec | Old | New |
|---|---|---|
| dgtoday (section 13) | a workout lift's radius >= 10 (the 12 px cell) | radius 0, a `1px solid` top rule and a transparent fill ("a hairline chapter"); measures two more properties of the same element |
| redesign2 (section 2) | primary button background `rgb(233, 230, 225)` | `rgb(235, 230, 220)` (#ebe6dc, the editorial cream) |
| redesign2 (section 3) | ordinary toast rail `rgb(233, 230, 225)` | `rgb(235, 230, 220)` |
| redesign6 (section 4) | settings cards 12 px with a flat two-stop fill | radius `0px` and no fill (`none`) |
| redesign6 (section 4) | "two across" (2 grid columns) | "one column of rows" (1) |
| dgresearch (section 5) | the takeaway's radius `12px` (heading 30 px, rule 1 px) | radius `0px` (heading 30 px, rule 1 px unchanged) |
| dgfirst | main action: cream gradient over the prism rim, padding/border-box clips, 2 px border | solid editorial cream fill, no prism stop anywhere in the paint, 1 px border; the arrow disc and case unchanged. The light-split rim is a rainbow accent, which the approved look rules out. |

Behavioural specs that failed during the work were satisfied by changing the design, not the spec:
logger ("every input is drawn as an input": the set fields keep a ruled line), polish P5 (the plan
check's muscle mark stays, as quiet text, so it can fly into its sheet), dangerbtn (destructive buttons
keep `--bad`).

## New spec: tests/specs/web3.mjs

Passes on this branch (all good); against staging (`E26_APP_ROOT` = a 6bf87a8 worktree) it fails 20
checks, so it can tell the difference. Covers: the sheet's scope (every selector names `.ed3`, none names
Today, planted control), the font files, licence and no font host, Today without `.ed3` and with its own
face and tab bar, each other tab in cream on #0a0a0a with an Inter Display head, at most one cream
button, hairline rows not boxes and a cream tab pill, Records' display word, sheets in the layer, and the
motion rules.

## How it was checked

* Screenshots: `node docs/native/redesign/web3/shoot.mjs after` (and `WEB3_ROOT=<6bf87a8 worktree> ...
  before`), 390x844, every screen and state: today, today-rest, today-below, workout, workout-rest,
  finished, history, session, records, record-one, history-empty, body, plan, plan-edit, research, paper,
  settings, settings-page, settings-units, cycle-review, welcome, sheet, toast.
* Changed pixels: `python3 docs/native/redesign/web3/diff.py` (numbers in SCORES.md). The plain share is
  under 20% on most screens because the frame is mostly black in both builds; diff.py now also prints the
  share of the inked area, 45-97% on every redesigned screen except Settings (34%, the unchanged hero
  video fills half the frame), Sheets (26%) and Toasts (36%).
* **Today**: 2.0% (rest day 0.0%, scrolled 4.0%); the difference box is y 102-536 (the hero video's
  frame) and y 609-620 (the live "done by" clock). Nothing else differs.
* Layout (web-design-reviewer): no horizontal overflow on any editorial screen at 320 and 1440 wide.
* design-critique / web-design-reviewer / the CAN'T-LOOK-AI list were applied per screen; their findings
  are in the SCORES.md evidence column. Fixed on the way: the icon-tile settings grid (symmetric grid +
  icons), the rainbow rim on the first-run pill, the coloured squares and coral bars on the plan check,
  four cream buttons on Body, the day-colour dots on History rows, two display titles on the review sheet.
* Tests: see "Test results".

## Test results

Baseline, staging 6bf87a8 (shallow clone at the time): `node tests/run.js` → 16 of 378 failed, all
environmental: 13 "could not read index.html at <commit> out of git" (shallow clone) and engineparity
(`Cannot find module 'acorn'`), glassoriginal and nativeglass (`Cannot find module 'canvaskit-wasm'`).
I then unshallowed the clone (`git fetch --unshallow`), which cures the first 13.

This branch, full `node tests/run.js` (379 specs, web3 added) → **10 of 379 failed**. That run started
before my last fixes and while I was taking screenshots in parallel:
* engineparity, glassoriginal, nativeglass: the same missing modules as staging (environment, not this lane).
* barstamp: load-sensitive; passes alone and in the rerun below.
* livejump, plategap, redesign1, redesign3, screenpref, sesspref: **real regressions from this lane**,
  fixed in "W3: touch floors, the rest dock height and the warm-up hold" (44 px controls, 48 px tick,
  dock height, no press-scale on a hold-to-open rung, tighter workout rhythm).

Rerun after the fixes, `node tests/run.js barstamp livejump plategap redesign1 redesign3 screenpref
sesspref web3 a11yfloor webredesign cssdupe dgtoday dgworkout dgrest logger rest2 motion navstick
redesign2 redesign5 redesign6 dgfirst dgresearch dgbody dgsettings dgprogram polish dangerbtn sheets
whyfit history recbook gradeup finish2 specui` → **35 specs passed**.

So: every spec passes on this branch except the three that need `acorn` / `canvaskit-wasm`, which fail
identically on staging. A clean full run after the final commit was not repeated (it takes about an hour
here); the lead should run it once before merging. Note for plategap: its hold lands on the first warm-up
rung without scrolling in a 1000 px viewport, and the rung now clears the tab bar by about 6 px; a later
change that makes the workout head taller will fail it again for that reason, not for the hold.

## What is left

1. **Wire in the shapes lane's renders** (ED_SHAPES and the per-slot size lines; the glass layer's own
   scenes for the tab screens), and re-bake Plan's and Settings' videos with the Inter Display word.
   Then line 5 (depth) can go above 4.
2. The tab bar on Today (decision above).
3. Body's long detail panels, the lift-history chart panel and the weigh-in row deserve their own
   redraw rather than the shared restyle.
4. A real-phone pass: iPhone Safari backdrop blur on the bar and sheets, press feel, Reduce Motion.
5. `sw.js` precache for the fonts (not my file).

## After the lead's review of 8ddc595 (decisions 1-3, fixes a-d)

* **Tab bar on Today (decision 1)**: `<nav>` carries `.ed3` and the bar rules are written on `nav.ed3`,
  so Today has the editorial bar too. Proof that the page above it did not move:
  `node docs/native/redesign/web3/todaylock.mjs <6bf87a8 checkout>` shoots both builds with time frozen
  (Playwright clock), every video paused at frame 0 and all animation off. Today and today-rest:
  **0 pixels differ above row 724**; rows 724-757 differ by at most 14/255, which is the OLD bar's drop
  shadow spilling 34 px above its top edge (row 758); the new bar has no shadow. Shots:
  `web3/lock-{before,after}-{today,today-rest}.png`. webredesign does not hash the bar (it still passes);
  no Today spec changed. My own web3 spec now asks for the editorial bar on Today (it asked for the old one).
* **sw.js (decision 2)**: the two InterDisplay woff2 files are in the precache list. VERSION is not
  bumped: it must equal index.html's APP_VERSION (version.mjs), so the fonts are precached on the next
  release's install. version, glassmedia, mark pass.
* **Shapes (decision 3)**: ED_SHAPES placeholders kept.
* **Fix a, Workout set rows**: CSS only, the logger's markup untouched. Each set is a hairline row: set
  number, a 26 px tabular weight with a small unit drawn inside the field (lb or kg read from the field's
  own aria label, so kg users see kg), reps with "reps", a quiet RPE (16 px, redesign3), and a tick drawn
  as a 36 px circle inside its 48 px target, cream outline, filled cream when done. The exercise head is
  plain text; bar weight, warm-ups and plate lines lost their pills.
* **Fix b, glass over rows**: glass/layout.js places shapes down each tab by page y; the new layouts put
  rows there. The shapes BELOW each hero band are hidden on Plan, Settings, Research, Body and History
  (by `data-still`, never the element with `data-glass-hero`). **For the shapes lane**: those screens need
  their below-the-hero shapes recomposed for the editorial layouts, or none.
* **Fix c, Finished**: sets / lb moved / records as one row of three; the score (the tile gradeup needs
  to count up) is a quiet "Score 83 out of 100" line under it. Layout only.
* **Fix d**: an audit of every filled or bordered-and-rounded surface left in the scope (Body's panels,
  the before-you-start stack, a lift's chart and list, the rest layout editor, the night-start field, the
  session arrows), each now a hairline block or plain text; the cycle review's drop is ink2, not coral;
  sentence case restored where the old design lowered labels. Rescore in SCORES.md ("rescored after the
  lead's review"): mean 4.54 over 20 screens; **still under 4.5: Body 4.4, Research 4.4, Settings 4.3**
  (two held by their hero bands, which are the shapes lane's; Body by its long detail page).

### Full suite after the review fixes

That run was stopped part-way (36 specs, 0 failures) when decision #20 arrived, because the gym-mode
change needed a full run of its own; see the next section.

## OWNER-DECISIONS #20: gym mode is the only workout screen

Owner: "make it so you can only use the gym mode not the original with the extremely long page that's
default". Staging (940f44a) merged into this branch first.

* **The screen.** `viewActiveSession()` always draws one lift. It is built from the LONG page's own
  exercise card (not the old gym-mode card), so every per-lift control the long page had is there for
  the lift you are on: plates, warm-ups, last time, the hint and its Why, technique, the ⋯ menu (move
  earlier / later, note, switch, skip), +/− set. Around it: the session tools (Less time, Other gym,
  Voice), the rebuilt-for-this-gym and cut-to-time cards, the plan-edits and plan-held cards, the bar
  loader from the old gym mode, Prev / Next, session note and feel, add exercise, Finish, Discard.
* **Every lift reachable.** A new lift index above the lift (`workoutLiftIndexHTML`, rows with
  `data-fjump`, sets done of sets, the current one marked; a superset is one stop). The fold's open
  state is screen state (`WL_OPEN`), never saved. The back-to-your-set arrow now works in gym mode:
  when the set you are on is on another lift it points that way and a tap goes there.
* **Data.** `migrate()` sets `viewMode = "focus"` (a stored "regular" or "list" reads as gym mode);
  nothing else changes. The long page created each one-limb set's L/R objects as it drew every row;
  gym mode creates them for every lift on each render with the same `sideTarget()` /
  `pairSidesWanted()`, so a stored session has exactly the shape it had (pairnote checks it).
* **Removed.** The Gym mode / All lifts tool (`gymModeToolHTML`, `#gymModeBtn`) and its handler, the
  Settings segment (`data-vmode`) and its handler, the layout picture (`prefsScreenMockHTML`, `.wsm*`
  rules), the old gym-mode view (`viewFocusSession`, `focusFooter`, `focusNoteCardHTML`) and the long
  page's collapsed previews (`details[data-workout-preview]`). The Settings page now says "Gym mode.
  One exercise at a time, with bigger controls. Every other lift is one tap away in the list above it."
  and keeps the rest-timer and the other settings.
* **New spec `gymonly`** (in run.js): no switch on the session or in Settings, and the old switch code
  is gone; stored "regular", "list" and nothing all read as gym mode; the index reaches every lift with
  one card per step; each long-page action is present; Prev / Next move without writing into the
  session. Passes here; against staging it fails 9 checks (the commit message said 21; 9 is the
  measured number).

### Spec assertions changed under decision #20 (old vs new)

| Spec | Old | New |
|---|---|---|
| logger 1-3, 5 | one render of the long page: 3 cards, 10 set rows, 6 banked, one live row at 1:2, >= 3 targets | the same counts summed over the three gym-mode steps (focusIdx 0..2), plus "one card per step" |
| logger 6 | "there is a switch on the session", it turns gym mode on and off | no switch; a stored regular opens gym mode with one card; the index offers 3 lifts and a row takes you to Cable Fly |
| screenpref 1 | every old attribute (data-vmode included) still present; every old value reachable | every attribute but data-vmode present, and data-vmode absent; every value but the data-vmode ones reachable |
| screenpref 2 | the two data-vmode taps; state compared with viewMode; >= 6 taps moved | no data-vmode taps; state compared without viewMode, and the new build's viewMode is focus; >= 5 taps moved |
| screenpref 3 | the layout picture shows rows for the session and a card for gym mode, no words, aria-hidden | no picture, no switch, and the page names Gym mode |
| gympref 2 | state compared with viewMode | compared without viewMode; the new build's viewMode is focus |
| warmorder 3 | the cards read off the long page | the same reading, lift by lift (focusIdx) |
| pairline 6, coach B/D, redesign6 1, logstill 1 | the lift read was already on the long page | it is brought on screen first (focusIdx), as the lift index does |
| dgworkout | 4 cards on one page, Pec Deck in a collapsed preview | 4 stops in the lift index, 1 card per step, the superset's step draws the superset card, Pec Deck reached from the index with its fields editable; the superset rounds fold as before |
| dgtoday 13 | CONTROL: more than one lift rendered | exactly one lift rendered |
| livejump 2-3 | scroll to the foot of the long page, the card above the screen, the arrow points up | go to the third lift from the index while the set you are on is on the first; the arrow points up and a tap brings it back |
| livejump 4 | the live row read off the page (data-e 3) | the live set read from the session (sessionLiveSet, 3) |
| livejump 5 | scroll down while resting | go to another lift while resting; the arrow and the dock still do not overlap |
| livejump 6 | "nor in gym mode, where there is nowhere else to be" | from another lift the arrow is offered, a tap lands on your lift with your set on screen, and it goes |
| plategap 5 | the rung held where the long page drew it | scrolled into view first (the index and loader sit above the lift in gym mode) |

### Full suite after the review fixes and decision #20

Environment first: `git fetch --unshallow` (done), `npm ci` in `mobile/` and `packages/core/` (done;
engineparity, glassoriginal and nativeglass then pass).

Full `node tests/run.js`, serial, at 8c836f2: **378 of 380 passed**. The two failures, both fixed after:
* **addsetdd**: a superset's +set menu and its move arrows were read off the long page. The spec now
  brings the pair on screen (focusIdx), and the APP now keeps you on the lift you moved: `moveEntry()`
  carries `focusIdx` to the moved lift's new place (in gym mode, moving a lift used to leave you looking
  at whichever lift slid into its old slot). addsetdd passes.
* **spin**: History's two ornaments must take turns playing; fix b had hidden the small torus, so only
  one played. The torus is shown again and History's three figures moved below it (96px under the hero
  band) so no glass sits on a figure. spin, web3, history pass.
The suite is run once more, in full, after the glass heads are wired (next section).

## The glass heads from lane RS (staging e207764, handoff/lanes/RS.md)

| Screen | Head | How |
|---|---|---|
| Body | `hero-body` ("body.", two cells) | baked head in the hero band (420), layer steps aside |
| Research | `hero-research` ("re / search.", lens) | baked head (420); the count stays in the header in words |
| A paper | `hero-research-paper` ("paper.", knot) | baked head (300) above the title |
| Settings | `hero-settings-band` ("set / tings.", band) | baked head (420), replacing the layer's video |
| Records | `hero-records` ("rec / ords.", amber star) | baked head on the page |
| Finished | `hero-finished-{a,b,c,d,f}` | the grade's letter picks the head; the plus or minus is said live in the top line ("Mon, Nov 16 · B+") |
| Cycle review | `hero-cycle` ("cycle.", discs) | baked head in the sheet; its h3 stays for screen readers |
| History, empty | `hero-history-empty` ("day / one.", jack) | baked head; the layer steps aside when nothing is logged |
| Welcome (account, first screen) | `hero-welcome` ("hello.") | baked head in dgFirstHead |
| Last first-run step | `hero-welcome-26` ("26.", atom) | baked head in dgFirstHead |
| Workout | `hero-workout-plate-glass` (text-free plate) | over the live clock; see below |
| History, Plan | shipped art | unchanged |

* `edBakeHTML(name, word, h, cls)`: a box of the render's proportions; a muted, inline, looping
  `<video>` from `assets/hero-video/<name>.mp4` with the still as its poster, or the still alone when
  Reduce Motion is on. The baked word is the element's `aria-label` (role img); the screen's own
  heading stays the heading. No live display word is drawn where the word is baked (no doubling).
* **Loops copied** byte for byte from `mobile/assets/hero/` into `assets/hero-video/` under their own
  (new) names: body, research, research-paper, settings-band, records, cycle, history-empty,
  finished-a/b/c/d/f, welcome, welcome-26 (9.2 MB). Nothing overwritten. **sw.js unchanged**: it does
  not precache hero media (neither assets/heroes nor assets/hero-video), so the new files follow suit.
* **The glass layer steps aside** on Body, Research (and a paper), Settings, Workout and empty History
  (`glassSceneFor()` returns ""), and those five are dropped from `GLASS_LIVE_SCREENS`, so they are not
  warmed (redesign4's rule: nothing warmed that is never drawn). The live WebGL glass (live3d) is now
  History's alone.
* **Workout**: the clock is set exactly where the plate was composed (Inter Display 700, 142 at 390
  wide, 4 left, baseline 250 on the 420 canvas, using Inter's .863em baseline), inside the unchanged
  340 band, so the first content below does not move. The plate is the transparent still in every
  motion setting (its loop is on black and needs screen blending, which made the cream digits read as
  printed on top of the glass), and it sits BEHIND the digits: in front, its near-opaque rim hid the
  minutes. Honest limit (RS.md): the digits are not bent by the glass.
* **Not wired, and why**: *Session* (`hero-session-<day>`): the web has no session detail screen, a
  past session opens inline as a row in History, so there is no head to put it in. *Rest*
  (`hero-rest-drop`): the web's "rest." head is Today on a rest day, which is the locked Today page.
  The day editor keeps its placeholder (RS rendered no head for it); a lift's records page has no head.
* **Spec assertions changed (lane RS, old vs new)**: dgbody 1b (layer glass + live word body. -> the
  baked head counts as the glass, its word read from aria-label); dgresearch 2 (layer glass; "lab." or
  the count as the word -> the baked head is the glass, the word research. in both states, the count in
  the header only); dgsettings 1 (layer .hero-media -> or the baked settings head); dgtoday (Settings
  mounts the layer hero -> Settings shows its baked head, GLASS_AT ""); redesign4 2 (Body, Research,
  Settings draw a layer scene; the warm list includes body, research, research-paper, settings,
  workout -> they show baked heads with scene ""; the warm list is history, intro, move, program, rest,
  today); spin 1 (art counted from layer glass -> layer glass plus baked heads); live3d (live canvas on
  history, sync and workout; Research and Body keep layer art -> live canvas on History only; Settings
  and Workout show their heads with no live glass; Research and Body their baked heads); dgworkout (one
  glass layer -> the plate in the workout's hero band); web3 (Records' live word and cut-out star ->
  the baked records head, named records.).

### Final full suite

`node tests/run.js`, serial, at 1a67558 (clone unshallowed, `npm ci` done in mobile/ and
packages/core/): **382 specs passed, 0 failed, exit 0.**

Screenshots retaken at that commit (`docs/native/redesign/web3/after-*.png`; `before-welcome-first.png`
added from 6bf87a8). Changed pixels, plain share of the first 844 rows and share of the inked area:

```
body              33.3%   of the inked area:  93.0%   below the hero:  22.0%
cycle-review      32.0%   of the inked area:  94.7%
finished          21.8%   of the inked area:  96.4%
history           19.7%   of the inked area:  61.5%   below the hero:  23.1%
history-empty     25.2%   of the inked area:  92.4%
paper             26.2%   of the inked area:  94.8%
plan              10.2%   of the inked area:  42.6%   below the hero:  19.8%
plan-edit         15.8%   of the inked area:  92.6%
record-one        12.8%   of the inked area:  94.4%
records           28.8%   of the inked area:  93.8%
research          22.7%   of the inked area:  78.6%   below the hero:  14.4%
session           15.7%   of the inked area:  52.3%   below the hero:  22.1%
settings          19.1%   of the inked area:  69.7%   below the hero:   9.0%
settings-page     19.8%   of the inked area:  90.5%
settings-units    11.7%   of the inked area:  88.2%
sheet             17.8%   of the inked area:  69.0%
toast             38.3%   of the inked area:  87.6%
today              1.6%   of the inked area:   4.8%
today-below        1.6%   of the inked area:   4.9%
today-rest         1.9%   of the inked area:   9.5%
welcome           16.2%   of the inked area:  66.7%
welcome-first     19.9%   of the inked area:  74.6%
workout           23.1%   of the inked area:  88.7%   below the hero:  13.5%
workout-rest      25.5%   of the inked area:  89.9%   below the hero:  16.4%
```

Today lock re-proved with `todaylock.mjs` after the heads: today and today-rest, **0 pixels differ above
row 724** (the bar's top edge is 758; rows 724-757 are the old bar's drop shadow).
