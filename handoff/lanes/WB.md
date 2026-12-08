# Lane WB: workout bugs from the owner's iPhone screenshots (8 Dec 2026)

Branch `claude/workout-bugs`, from `claude/native-staging` at 4fbb9d4. Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Owner decision 23 ("real plate amounts") is implemented as approved: plan entries gain an additive
`beltAdd` on the plate grid, `weight` keeps its meaning, sessions are never rewritten, prescriptions round
to the nearest plate and "lower the load" fixes round down.

## Which bugs were live, which were on staging

Reproduced in Playwright at 393x852 with a seeded state (old weigh-in 139.8, today 138.4, plan 154.8,
Dec 3 = bw+15 x 6, 6, 1 @ RPE 10) on the live commit fe67790 and on native-staging 4fbb9d4.

| Bug | live fe67790 | staging 4fbb9d4 | now |
|---|---|---|---|
| 1 belt reads bw+16.4 (box, load line, hint), warm-up ramps 16.4 | yes | yes | bw+15 everywhere, total 153.4 |
| 2 "load is wrong" off a stopped set; "drop to 153.4"; Apply writes a total | yes | yes | not flagged; real cuts speak belt, round down, Apply writes `beltAdd` |
| 3 dumbbell swap of a known lift: placeholders, empty boxes | yes | yes | conservative estimate, marked, real warm-up |
| 4a chips/tools over "+ set" and the banner (transparent sticky bar) | yes | partly: the editorial bar has a background, but the strip above it showed cards through | solid strip |
| 4b "bw+" drawn over the number | yes | yes (`#app .ed3 .set input{padding:8px 2px}` took the room back) | label above the figure |
| 4c rest dock lets the next title read through | yes | yes (90% dock) | solid dock |
| 5 at 320 pt: tools cut to "Gym m...", belt clipped to "1"; gym mode boxes ~30 px at every width | - | yes | fixed |

## What changed (all in index.html unless noted)

1. **Belt on plates** (new helpers next to `roundLoadableOn`): `onBeltMove`, `beltStep` (smallest plate you
   own, else 2.5 lb / 1.25 kg; one plate on a chain, no "each side"), `snapBelt(near|down|up)`,
   `beltRawOf` (the belt a stored total was written WITH: the plan's paired `beltAdd`/`beltOf`, else the
   newest session of the lift stamped `bwOn` that holds that total as a set or a verdict target, else
   total minus today's weight), `beltOfTotal`, `beltTotalOf`.
   * `roundLoadableOn` snaps a belt to plates (it did no rounding at all: a dip has no gear step).
   * `planLoadPh` (now a wrapper over `planLoadPhRaw`) says every suggestion at today's weight with the belt
     on plates, so the boxes, the load line and the tick-to-copy all agree.
   * Warm-up ramp on a belt reads the same belt and rungs are plates, all below the working belt, never
     lighter than the old 5 lb smallest rung (so bw+5 still warms up at bodyweight, warmbw.mjs).
   * "Why?" hint: `bw+15 lb · last time bw+15 × 6, 6, 1` (last time said at the weight it was logged at).
2. **Load is wrong here** (`impossibleLoadCheck`): when the failing set is quoted from history, that
   session's own earlier sets now count as proof (the quoted session itself, matched by identity; other
   sessions on or before its date stay out as before). Six, six, then a 1 at
   RPE 10 is a stopped set and no longer flags. On a belt the verdict carries `beltFrom/beltTo/beltBw`,
   quotes belts ("bw+25 lb for 6-8 reps is not reachable ... set 3 was bw+25 lb for 4 reps"), and the fix
   is "Take the belt down from 25 to 5 lb", rounded down. The grade card row says "Put 5 lb on the belt in
   your programme, down from 25 lb", its box holds the belt (`data-progbelt`), Apply writes today's weight
   plus that belt. `toohardBelt()` rebuilds this for verdicts stored before the change.
3. **`applyProgression`** (every plan-load write): on a belt lift, the written total is today's weight plus
   the snapped belt, and `beltAdd`/`beltOf` are stored beside it. Any other edit of `weight` unpairs it, so a
   stale `beltAdd` is never trusted. A total below body weight (old belt-only numbers) is left alone.
   `progressionApplied` compares belts for belt cuts.
4. **Variant estimate** (`variantEstimate`, `variantEstimateFor`, `variantCore`): a lift with no plan load
   and no history opens on an estimate from the same movement on another implement. Used by the box
   placeholder, the warm-up (src "est") and a line on the card: "30 lb a hand is an estimate from your
   Smith Machine Shoulder Press (Thu, Dec 3), rounded down. Nothing logged here yet, so treat the first set
   as the test and adjust." Never written to the plan.
   **Ratios and where they come from**: the app's existing `DB_HAND_OF_WHOLE` = 0.40 (a dumbbell pair is
   about 80% of the bar, a coaching rule of thumb); published bench-press comparisons of bar, Smith and
   dumbbells put the pair between the mid-70s and mid-80s per cent and disagree on Smith vs free bar, so:
   bar/Smith -> dumbbells x0.40 a hand x0.90; dumbbells -> bar/Smith /0.40 x0.90; Smith <-> bar x0.90 both
   ways; machines and cables never a source. Max from the related lift's newest session (Epley with RPE),
   working load at the top of today's range with 2 in reserve, rounded DOWN to your dumbbell step (5 lb /
   2 kg when unknown). The code comment says the evidence is thin.
5. **Layout** (editorial layer CSS): solid strip above the pinned session bar (`.sess-bar::before`), "bw+"
   rides above the figure inside the same field, gym-mode set grid `26px 1fr 1fr 74px 48px`, the four tools
   wrap 2x2 under 380 px, rest dock solid `#121110`.
6. `packages/core/src/engine.generated.js` regenerated: the phone's engine now rounds belt raises and cuts
   to plates and writes `beltAdd` through `applyProgression`/settle.

## Specs

New: `tests/specs/beltplates.mjs` (bugs 1-2), `tests/specs/variantest.mjs` (bug 3),
`tests/specs/wblayout.mjs` (bug 4, measured at 320/393/430 pt in the session view and gym mode), all in the
run.js manifest. Each fails on the old builds: beltplates 7+ BROKEN on staging and live (and the 6,6,1 check
BROKEN on staging), variantest 5 BROKEN lines on both (placeholders, empty boxes), wblayout 13 BROKEN on staging, 15 on live.

Existing assertions changed (owner-approved under decision 23, off-grid belt -> loadable value), both in
`tests/specs/bwauto.mjs` section 1, nothing else:
* `r.ph === "9.8"` -> `r.ph === "10"` (149.6 at 139.8 is 9.8 on the belt; the 2.5 lb grid makes it 10)
* `/bw\+9\.8/` -> `/bw\+10\b/` (label "and the line leads with bw+9.8" -> "bw+10")

## Commands and results

All on the final commit 5e9a796 (unshallowed clone, `npm ci` in mobile/ and packages/core/):
* `node tests/run.js`: **388 specs passed, exit 0** (2 failed on the previous commit, bwsay and warmbw,
  both from this lane's changes; fixed in 5e9a796, then the whole suite re-run).
* `cd mobile && npx jest`: 67 suites, 538 tests passed. `npx tsc --noEmit`: exit 0.
* `cd packages/core && npm test`: 17 pass, 0 fail.
* `node tools/native/extract-engine.mjs --check`: engine.generated.js is current.

## Screenshots (393 pt, deviceScaleFactor 2), docs/bugs/2026-12-08/after/

1-dips-belt-before-staging / -after (rest running), 2-dumbbell-swap-before-staging / -after,
3-load-is-wrong-before-staging / -after, 4-320pt-before-staging / -after. Headless Chromium has no
safe-area inset, so the strip above the bar is checked by measurement (wblayout), not by picture.

## Left over / for the lead

* Commit dc55209's trailer names a model ("Co-Authored-By: Claude Opus 5.5"), from the session's default
  attribution. Rewriting a pushed commit was refused by the permission check; later commits use
  "Co-Authored-By: Claude". Squash on merge if that matters.
* The phone app does not speak bw+ anywhere (its set boxes show totals and it has no load line), so bug 1's
  display does not exist there; its engine now rounds belts. Saying the belt on the phone is UI work in
  mobile/ for a phone lane.
* The floating "Your set" pill and the glass tab bar still float over scrolling content by design;
  livejump.mjs pins the pill just above the rest dock. Fully scrolled, the last row clears both (measured
  681 px vs dock top 684 px at 393 pt).
* Warm-up rungs for a dumbbell estimate step in 2.5 lb when the dumbbell step is unknown (12.5 / 20 / 27.5);
  the working estimate itself is on 5s. Cheap to tie to the same default if wanted.
* The cut arithmetic itself (Epley off the last failing set, H4) is unchanged: 5, 5, 4 at RPE 10 with
  bw+25 for 6-8 still says bw+5.
