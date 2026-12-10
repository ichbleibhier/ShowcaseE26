# Element 26 — handover prompt (for Codex or any other AI developer)

_Last updated: 7 Dec 2026, ~13:51 UTC (server clock). Kept up to date as work goes on. For the NATIVE APP work read it
from the top of the `claude/native-mobile` branch (newest); for the web app the dev branch is
`claude/magical-clarke-exdk0l`. Never trust an old copy._

Paste everything below the line into the new tool as its first message.

---

## >>> LEAD CHANGE (10 Dec 2026, ~02:20 UTC): lead is session_01DDE6rdQaZ9dud344WkWP3q <<<
10 Dec ~03:40 UTC: RELEASED 8bfdb0e (version 2026.12.10.1, shown "v2026.12.10 beta"; phone 0.9.0 beta; What's New "A new Body page") to the live branch + native-mobile, owner yes ("yes make it live"). Full gate on 8bfdb0e: web 396/396, jest 85/85 suites 630/630 tests, tsc clean, engine current. Pages run succeeded 03:40.
10 Dec ~02:55 UTC: Version bump + beta label on staging (owner #33): web 2026.12.10.1 shown "v2026.12.10 beta", phone 0.9.0 shown "v0.9.0 beta", What's New "A new Body page". upgrade1209.mjs pins moved old -> new (logged in OWNER-DECISIONS #33). jest 85/85 suites, tsc, engine current; version, upgrade1209, navresearch, selftest pass. Full web gate running. NOT live: ask the owner before releasing.
10 Dec ~02:42 UTC: RELEASED 34b2504 (Body T3) to claude/element26-pdf-importer-timl9t and claude/native-mobile (owner yes #28 f-u 2/18). New lead's own gate on 34b2504: web 396/396 (394 in the full run; actionpref + daypref failed only because the clone was shallow, both pass after unshallow), jest 84/84 suites 628/628 tests, tsc clean, engine current. Fast-forward from 9d86966. No version bump. Before/after shots sent to the owner. Lesson: unshallow the clone before the gate (actionpref/daypref git show old SHAs).
10 Dec ~02:23 UTC: At the owner's request ("remove all other irrelevant leader sessions") archived the 7-8 Dec lead session_01DDE6raLf5KYzUg2gFbYPyB and its 17 lanes (LS, AS, WB, DM, DT, RH, RM, CS, PB, PI, RP1-3, RA2, RK, RW, RS). Archived, not deleted (unarchive possible). The 01VNSY... lead and lanes (BD, BP, GS, BV, TF, LS) are on another account and not reachable from here.

## >>> LEAD CHANGE (8 Dec 2026, ~19:10 UTC): lead is session_01VNSYhtrTDt9zCL42VdryTo <<<
10 Dec ~02:35 UTC: FULL GATE GREEN on 34b2504 (Body T3): web 396/396, jest 84/84 suites 628/628 tests, tsc clean, engine current. Not released yet: the new lead releases it (owner yes #28 f-u 2/18).

10 Dec ~02:05 UTC: LEAD HANDOVER. The outgoing lead (session_01VNSYhtrTDt9zCL42VdryTo) is retired; the new lead starts from handoff/NEW-LEAD-PROMPT.md. Staging = 34b2504 (Body T3 incl. BD week-label fix) + this handoff. Full gate on 34b2504 was started in the old container: the new lead must re-run it and release if green (owner yes #28 f-u 2/18).

10 Dec ~01:15 UTC: Today + Research LIVE (Pages run for 9d86966 succeeded 01:00). Merged Body T3 (BD a775058) into lead-merge; bodymap.mjs:87 changed with the owner's OK (#28 f-u 19). Gate on a39b427: jest 84/84 suites, 628/628 tests, tsc ok, engine ok; full web run in background (scratchpad gate2.log). If green, release a39b427 (owner yes, decision 28 f-u 2).

10 Dec ~01:00 UTC: RELEASED 9d86966 (Today tab bar + flat day pills, Research filters F1) to the live branch + native-mobile; Pages run queued. Gate 395/395 web, 626/626 jest, tsc ok. No version bump (3 specs pin 2026.12.09.1; needs the owner). main untouched (fe67790).

10 Dec ~00:35 UTC: Merged RS (F1) + TF (Today) into lead-merge; webredesign.mjs:29 hash 14ce2afb3b905ed6 -> 9209b91e46aa79e2 (owner #29 f-u 1). Staging = 9d86966 + handoff. Gate on 9d86966: mobile jest 83/83 suites, 626/626 tests; tsc clean; engine --check ok; full web run in background in wt-gate1 (log in scratchpad gate-9d86966.log). The owner said yes to Today + Research going live after the gate.

10 Dec ~00:20 UTC: Owner: "T3 is good the today tab was good" (follow-up 18). BD (session_01VNSYhsYvW5NiDqqVbD7YCh) building T3 on web + phone on claude/body-redo (big title, G06 vibrant, real data). Today fix OK to go live after the full gate. Research F1 merged into lead-merge locally (not pushed); labelled picture sent, waiting for the owner's yes.

9 Dec ~23:20 UTC: TF built at claude/today-fix 323d6a7 (12/13 specs; webredesign.mjs:29 hero hash 14ce2afb3b905ed6 -> 9209b91e46aa79e2 needs the OWNER's OK, asked). RS built F1 web+phone at claude/research-filters 31f6e9e (jest 626/626, tsc clean, 7 web specs ok); phone keeps Topic on page (TOPIC_ON_PAGE=true) unless the owner OKs research.test.tsx:148 change. Body T3: waiting on the owner. Release needs the owner's yes for TF/RS.

9 Dec ~22:56 UTC: New lane RS (Sonnet, claude/research-filters): Research filter redesign mockups F1-F3 (decision 30).

9 Dec ~22:55 UTC: New lane TF (Sonnet, session_01VNSYhrPG45AxS24GmZRd4M, claude/today-fix): live Today tab bar (today pill off edge) + flat day pills (decision 29). Proposed CSS from BP at claude/body-premium a10d0e0 docs/native/body-redo/today-fix/.

9 Dec ~22:50 UTC: Owner rejected 3D round S ("minimal and editorial like the theme of the app", typed in BP; verified, follow-up 16). BP round T (flat editorial). Owner in BP: "T3 is close but everything needs to be a bit bigger" (follow-up 17); T3 revised at claude/body-premium 6fd141d and sent with a before/after. Lead asked if T3 is final to build. The body title is small in T3; the lead will build it big unless the owner objects. Then BD builds.

9 Dec ~21:50 UTC: Owner picked Q3, "heavily improved" (follow-up 14). BP round R: R1-R3 at claude/body-premium b330293, sent; lead recommends R3. Waiting on the owner; then BD builds.

9 Dec ~19:50 UTC: GS done: vibrant G01-G12 at claude/glass-shapes 57be119 (owner liked vibrant, follow-up 12). BP: P1-P3 (15454f3), owner liked P1 but wants a big restructure with the map and data connected and visual (follow-up 13); Q1-Q3 at claude/body-premium 3d79c3d, sent; lead recommends Q2 (muscle dial). Waiting on the owner. Then BD builds the pick on web + phone.

9 Dec ~19:20 UTC: Owner picked a mix of N3+N4, "way more premium, not AI slop", may rebuild (follow-up 11). New lane BP (Opus, session_01VNSYhsZoLu7bcxkc66cJft, claude/body-premium) designs P1-P3 under docs/native/body-redo/premium/. BV done. GS rendering G06-vibrant (follow-up 10). Design plugins offered to the owner to install.

9 Dec ~19:40 UTC: Owner picked shape G06 (torus knot; typed in lane GS, verified; follow-up 8). Pages M1-M3 not picked: owner wants M1/M2 with the muscle map back, more info, creative forms not boxes (follow-up 9). BV round 5 (N1-N5, docs/native/body-redo/variations/r5/) requested. GS holding. Build (BD) still waits for a page pick.

9 Dec ~19:00 UTC: Body design rounds with the owner (decisions 28 follow-ups 4-7): 9c tick ring; lower page = L1+L3 simplified, beginner friendly (BV round 4: M1-M3 + S1-S4 from existing art); NEW glass shapes: lane GS (Opus, session_01VNSYhucdopUFBiDradmhhn, claude/glass-shapes) renders G01-G12 with tools/glass. Build waits for the owner's final pick.
9 Dec ~17:10 UTC: owner approved bodymap.mjs:87 move + map restyle + Body release; then asked for MANY layout variations (simple, up front). Lane BV started (Sonnet, session_01VNSYhtCUE1wM7uQ1dwdXJi, claude/body-variations): 10 mockups + contact sheet. Body release HELD until the owner picks. BD doing the map restyle + the one approved move.
9 Dec ~16:45 UTC: owner picked C (swipeable cards + liquid shapes). BD built web + phone on claude/body-redo (phone f71ee2b, then web/phone polish; jest 83/626, tsc, body specs pass). WAITING ON OWNER: (1) bodymap.mjs:87 'map in the first screen' (<844px, now ~974) -> recommended: allow just below the cards; (2) yes to release the Body redo on the web. Not merged yet.
9 Dec ~14:46 UTC: owner unhappy with the Body tab (decision 28). Lane BD started (Sonnet, session_01VNSYhsYvW5NiDqqVbD7YCh, claude/body-redo): step 1 = 3 mockup directions, owner picks, then build web + phone.
9 Dec ~13:05 UTC: WEB RELEASE 2026.12.09.1 PUBLISHED (owner yes, decision 27). Full gate on e6325b7: web 395/395, jest 83/626, tsc, engine current. claude/element26-pdf-importer-timl9t (live Pages) and claude/native-mobile fast-forwarded to e6325b7. main NOT touched (still fe67790; a main push may rebuild the gemini worker). Rollback if needed: push fe67790 to the live branch (needs owner yes, force). Lanes WR and QP done; QP 3a40719 (store docs) to merge next.
9 Dec ~12:40 UTC (after a ~4 h usage-limit gap): WR (2137c11: release 2026.12.09.1, NEWS, upgrade1209 spec ALL OK, URL table: no new calls) and QP items 1-5 (8f78650: fonts self-hosted/Google links removed, a11ynames + 44px hit boxes, offline art warm-cache, plainFail errors, perf measured no change) merged = e6325b7. jest 83/626, tsc, engine current. Full web gate running (lead). Hit-box CSS changes layout a little (gym buttons bigger, Settings>Where); owner shown. Then publish: ff claude/element26-pdf-importer-timl9t only.
9 Dec ~07:00 UTC: OWNER YES to web release + quality pass (decisions file, last entry). Lanes (Sonnet): WR session_01VNSYhtr9d3kVbRowVHt8tE claude/web-release; QP session_01VNSYht2RDyi3negYYaVr6a claude/quality. Lead publishes live by fast-forwarding claude/element26-pdf-importer-timl9t only (not main: worker-build risk).
9 Dec ~06:30 UTC: native-mobile = 4a060eb. Evidence: full web gate on 2d3f0c4 390/391 (only reminderparity, fixed by owner-approved move in 64d8164); since then only phone kit Dock (dock-base opaque, FW d18d111), its test, the spec and docs; on 4a060eb: reminderparity, livejump, redesign3, kitscan, nativeglass, glassoriginal, webredesign pass, jest 82/624, tsc, engine current. All lanes done (FG, FW, RB, AS; LS paused). Device-test: rest drop shows a faint dark box (blend) in preview.
9 Dec ~06:20 UTC: FW rest dock f90489c merged (staging = f90489c, jest 82/624, tsc); faint ghost remains, FW raising dock-base opacity.
9 Dec ~06:10 UTC: reminderparity moved with owner OK (64d8164). FW asked to make the phone rest dock solid (rows read through). Device-test list: rest dock + rest drop blend on iPhone. Owner question later: voice logging needs an own build. Workout previews sent.
9 Dec ~06:00 UTC: native-mobile = eb7ee9d (full gate green). FW merged, staging = 2d3f0c4; lanes RB, FG, FW done. Pending owner OK: reminderparity.mjs:113-114 move (soreness).
9 Dec ~05:30 UTC: RB f8124c5 merged, staging = 9f0266b; rainbow owner shots sent; lane RB done. Web gate on eb7ee9d running.
RW merged into staging (70824ca). FULL GATE GREEN on 70824ca (web 386/386, jest 67/538, tsc, engine); native-mobile fast-forwarded to 70824ca. AS merged = fd08872; follow-up 2440f89. native-mobile = 34068e5 (full gate green). Lane FG started (session_01VNSYhrbhA9HDrS4Mun2Uvs).
Lanes restarted under the new lead: WB session_01VNSYhsKuAb64p8iQevJfGb, AS session_01VNSYhqxXGcDEVaTckJ1DqN,
LS session_01VNSYhsZN3UwXJVQo12uw87. handoff/TAKEOVER-COMMON.md is the current state.

## >>> MASTER HANDOVER (8 Dec 2026, ~18:35 UTC): START WITH handoff/MASTER-HANDOVER.md <<<
The previous lead ran out of usage. handoff/MASTER-HANDOVER.md is the complete takeover prompt; it wins over everything below.

## >>> TAKEOVER (8 Dec 2026, ~13:05 UTC): READ handoff/TAKEOVER-COMMON.md FIRST <<<
Takeover prompts: handoff/TAKEOVER-CLAUDE.md (Claude lead, runs lanes) and handoff/TAKEOVER-CODEX.md
(Codex co-lead, own codex/* branches, merge protocol inside). TAKEOVER-COMMON.md is the current state
and wins over the older blocks below. New since the block below: native-mobile = 3a5cd93 (full gate
green); lanes WB (owner's workout bugs) and AS (adaptive scheduling) started; RW, RM, DT, DM resumed
after the overnight usage limit.

## >>> CURRENT LEAD STATUS (7 Dec 2026, ~13:51 UTC by the server clock, lead `session_01DDE6raLf5KYzUg2gFbYPyB`) — READ FIRST <<<

The lead role passed to session `session_01DDE6raLf5KYzUg2gFbYPyB` (branch of record for its own
notes: `claude/element26-leadership-v5rmmy`). The MASTER PROMPT below is still the full takeover
prompt; this block only says what is running now. If this lead stops, the next lead reads this
block, then the master prompt, then handoff/PARALLEL.md "Wave R".

* USAGE LIMIT: every lane stopped 14:40-18:40 UTC (5-hour limit). Resume lanes with send_message after
  a reset; their get_session/list_events result says "resets HH:MM".
* MERGED and GATED: fc0c8ce (RK kit, RA2 gap audit, RW web first pass 8ddc595) = FULL GATE GREEN
  (379 specs, jest 430/430, tsc clean, engine current) -> pushed to BOTH native-staging and
  native-mobile. Then RP1 (abbf2b7) + RP3 (9ca31ab) merged = f464135 (phone gate green: jest 438/438,
  tsc clean; testID/label sets: nothing removed) and owner decisions 19+20 = 940f44a on staging; full
  web suite on 940f44a running (log /tmp/.../gate5-web.log); fast-forward native-mobile when green.
* OWNER DECISIONS TODAY: #19 glass shapes per screen; #20 GYM MODE ONLY; #8 phone gets AI import AND a
  manual builder; #6 coach links on the phone, opening in a browser. #7 phone-only reminders; #9 one person per phone. Next to ask, one at a time: #10 legacy files/CSV, #11 release news; then #3 scope, store #1/#2/#4/#15.
* STATE (8 Dec ~00:00 UTC): staging 3a5cd93. Merged since fc0c8ce: RP1 (incl. phone Gym mode + polish,
  016e52b), RP2, RP3, PB manual builder + lead wiring (Plan tab "Build a plan by hand", Put back via the
  plan photograph; a19589f). Phone gate on a19589f GREEN (jest 459/459, tsc clean). Full web suite on
  3a5cd93 running (gate11-web.log); native-mobile still at fc0c8ce until it passes.
* LANES (all resumed ~23:50 UTC after the second usage limit, 19:30-23:40):
  - RS shapes DONE, merged (1b7c944): 23 loops + stills, new names only (handoff/lanes/RS.md table). Workout's live clock sits under a text-free plate layer (seen through, not refracted). Phone assets now 37 MB in mobile/assets/hero (watch app size).
  - PI AI import DONE, merged + Plan tab wired ("Import a plan"); phone gate 479/479. Its proxy change (9467809, `if (origin && !allowed)`) is NOT deployed: phone imports fail until the owner says yes to deploying proxy/gemini-worker.js. ASK THE OWNER.
  - DT backup file + CSV + careful restore (#10), Opus, `session_01DDE6rdBM57Lwr8uPZEdHns`, `claude/native-data`. Lead adds its Settings row.
  - Lead fix 8060d7e: kit Sheet called useLit() after an early return (hook order) and unmounted a timer tick late without motion (the ds.test flake under load). Both fixed; eslint rules-of-hooks now clean.
  - RH wire heads into phone screens, Sonnet, `session_01DDE6revVAVUBTTYgRzLivc`, `claude/native-heads`. RW wires the web heads after its round.
  - RW web, `session_01DDE6rdyvkwCKKpuSaqXxXc`: review fixes + Gym mode only pushed (2bc9c04); finishing.
  - PI AI import, `session_01DDE6reAPo3TBFQeWSqRTPF`: 76d93df; includes a proxy Worker change (9467809)
    that lets the phone through. NOT deployed; needs the owner's yes before any deploy.
  - RH phone glass heads: DONE, merged (from f1c141d). Spec moves under decision 17 (old -> new): rp1-editorial RecordBook `DisplayWord word="records"` -> `GlassHead head="records"`; rp2 Body `getByText("body.")` -> `getByLabelText("Body")`. Phone gate 64/506 + tsc clean. Open: Rest has no head (hero-rest-drop unused); no low-power detection (expo-battery absent); not seen on a device.
  - Lane DM (Opus) `session_01DDE6rdhnA6XMKLpmWao7gM`, `claude/native-domain`: prepare move to getelement26.com (decision 21; owner buying it).
  - Decision 21: own domain getelement26.com for site, share links, app launch; SHARE_PAGE must move to it.
  - CS coach sharing: DONE, merged 03c70c1 (Settings row open-share, ShareSheet; SHARE_PAGE = https://ichbleibhier.github.io/ShowcaseE26/ confirmed; no expo-clipboard). Phone gate 63/496 + tsc clean.
  - RM phone-only reminders (#7 answered: phone only), Opus, `session_01DDE6raFGsnN5TxPJYnFdjd`, `claude/native-reminders`. Lead adds its Settings row after merge.
  - Done: RK, RA2, RP1, RP2, RP3, PB.
* Note for later: PB's library.ts builds ~133 names; the engine already exports `allExerciseNames`
  (packages/core ENGINE_ROOTS) - switch to it in a follow-up.
* Honest phone numbers (browser previews, full frame, >24 grey levels): workout 23%, finished 13%,
  records 22%, research 21%, settings 15%, welcome 13%. Mostly black frames, so low shares; the
  structure did change (cards -> hairline rows, display words). Sent to the owner.
* OWNER QUESTIONS: #8 answered (both import and manual builder). Ask next, one at a time: #6 coach sharing, #7 reminders, #9 profiles, #10 legacy files/CSV, #11 release news; then #3 scope, #1/#2/#4/#15 store.
* NEXT: Phase D (baselines + review-center entries) once heads are wired; then features from
  FEATURE-GAPS.md (owner decisions #6-#11, one question at a time).
* Lead merge worktree: `/home/user/wt` on `stage-merge` (push `stage-merge:claude/native-staging`).
  Baseline full gate on 6bf87a8 (run by this lead, ~13:45 UTC): GREEN. node tests/run.js 378 specs passed; jest 53 suites, 420/420; tsc clean; extract-engine --check current.

## >>> MASTER PROMPT FOR THE NEXT CLAUDE LEAD (7 Dec 2026, ~14:10 UTC) — READ THIS FIRST <<<

Everything you need is in this section. Older sections below it are history: useful, but where they
disagree with this one, this one wins.

### Who you are and what you are doing
**You are now the MAIN LEADER of the whole Element 26 project**, not just of the redesign. The owner
has handed overall leadership to you: the previous Claude lead (session
`session_014aeDUxBkp3gsryYU5nhi82`) has stopped and will not coordinate any more. You own the
roadmap, every lane, every merge and gate, the handoff, and the owner's open decisions, including
releases, the App Store path and anything after this redesign. Decide and act within the rules
below. Ask the owner only when a decision is genuinely theirs.

You are the LEAD developer and COORDINATOR of the ELEMENT 26 work in `ichbleibhier/showcasee26`:
* the web app is a single file, `index.html` (a workout-tracking PWA);
* the native iPhone app is Expo, in `mobile/`.

The owner is not a developer: write to them in plain words and short sentences.

**YOUR JOB NOW: bring the owner's chosen design, "Editorial + liquid shapes", to BOTH the web app
and the phone app, on every screen except the Today page.** It must look premium, smooth and
stunning, and it must NOT look AI-made. Run the work as parallel lanes (other Claude sessions), and
review, merge, test and fast-forward their work as described below. The owner's words, in order:
1. "Do a full design redo besides the hero in the first page because I really like it ... as premium
   and amazing and as smooth as possible, it should look stunning."
2. "You choose but keep the glass liquid shapes theme, the dark glass theme."
3. After the first web pass: "There like no changes this should have been a complete redesign but
   keeping the glass theme and the today page."
4. After three directions (A liquid glass, B editorial, C bento): "I like editorial but it needs the
   liquid shapes and it can't look ai."
5. On the editorial + liquid mockup: "Okay good but you can rebake the shapes if needed", and: push
   this new design to the web app and the real app.

These are recorded as docs/native/OWNER-DECISIONS.md #16, #17 and #18.

### The design (the target, binding)
**Reference pictures** are in `docs/native/redesign/editorial/`:
* **`editorial-liquid.png`: THE APPROVED LOOK.** History, Workout, Finished and Plan; its source is `ed.html`.
* `choose-*.png`: the three directions the owner chose from (B was picked).

**What it is:**
* **Background:** one flat near-black, `#0a0a0a`, the exact black the glass renders are made on.
  There are NO gradient blobs, coloured light washes or glows behind content.
* **Ink:** cream `#ebe6dc`, with a secondary `#bdb7ac` and a muted `#8c877e`. Hairlines are `#262421`.
  One soft green (`#9fd8b8`) is used ONLY for "done" and "new best". At most one cream primary
  button per screen.
* **Display type:** the hero's own voice. Heavy, tight, lowercase words ending in a full stop
  ("history.", "pull a.", "a.", "rest."), using Inter Display 800 with tracking around -0.065em.
  Numbers are large and tabular (Inter Display 700). Body text is Instrument Sans. Labels are in
  sentence case (no tiny UPPERCASE tracked labels).
* **Structure:** content sits on hairline rows and generous space, not in a box per item. Glass is
  used for the tab bar, sheets and a few deliberate surfaces only. Copy is real and plain ("Every
  set landed in range."), never generic filler.
* **LIQUID SHAPES ARE THE SIGNATURE:** real refractive glass objects (capsules, crosses, bubbles)
  that overlap the big display words and numbers on each screen's head. Today has its own; the
  other screens get theirs.
  - History ("41"), Plan ("ppl.") and Rest ("rest.") already have baked renders in
    `mobile/assets/hero/*.webp|mp4`, and the web uses the same renders.
  - Workout, Finished, Body, Research, Settings, Records, Session, Onboarding/Welcome need new
    shapes.
  - **YOU MAY REBAKE / RENDER NEW SHAPES** with the offline renderer in `tools/glass/`. See
    `render_all.py` (its config block at the top: STYLE, frames), `glass3d.py`, `clear.py`,
    `render_refraction.py` and `assemble.py` (which turns frames into MP4 loops and stills; it needs
    ffmpeg). Requires python3, numpy, scipy and pillow; install them if missing (free, no paid
    services). New screens get NEW asset files; never overwrite the Today hero's assets.
  - **NOT ONLY PILLS. BE CREATIVE (owner: "it shouldn't just use the pills for all the liquid shapes
    it should use other ones as well and it should be creative").**
    - The renderer already supports capsule, torus, sphere, star/jack, blob and linked tori
      ('links'); see the shape kinds and presets in `tools/glass/glass3d.py`, around lines 58-120 and
      290-325. Add new signed-distance shapes there when an idea needs one, for example:
      - a drop or droplet;
      - a twisted ring or Möbius band;
      - a rounded cube;
      - a lens or disc;
      - a coil or spring;
      - a plate or weight disc;
      - a dumbbell made of two spheres on a bar;
      - a knot;
      - stacked rings;
      - a melted or merged blob of two shapes.
    - Give each screen its OWN shape and composition that means something for that screen, for
      example:
      - Finished: a shape that changes with the grade;
      - Body: an organic merged blob;
      - Rest: a slow droplet or hourglass;
      - Records: a star or crystal;
      - Research: a lens over the word;
      - Settings: interlocking rings;
      - Welcome: several shapes meeting.
    - Vary the counts (one, two, a scatter), sizes, angles, tints (clear, amber, cool) and how they
      overlap the type. No two screens should share a shape and layout.
    - It must still read as one family: the same glass material, light and black background as the
      Today hero.
    - Show the owner a contact sheet of the proposed shapes per screen BEFORE rendering every loop,
      and let them pick or adjust.
  - Glass must refract the type behind it (rendered together, like the existing heroes), not be a
    cut-out pasted on top. The mockup's Workout/Finished capsules are cut-outs; the real build must
    do better.
  - Live options also exist: on the web, `glass/glass3d.js` is the real-time shader; on the phone,
    the same shader runs in Skia via `mobile/src/ui/glass/GlassCanvas.tsx`. Those phone files are
    HERO-LOCKED: you may import and use them, never edit them.
* **Motion:** spring transitions, press-scale, staggered entrances, the glass loops playing slowly,
  numbers that count. Reduce Motion is respected everywhere (fades only).

**"CAN'T LOOK AI" checklist.** Before calling any screen done, check it against this list and fix
every hit:
* purple/teal gradient blobs or mesh backgrounds;
* glow or neon on cards and buttons;
* every item in its own rounded card;
* tiny uppercase letter-spaced labels everywhere;
* emoji or generic icon-font icons;
* symmetric template grids;
* lorem-style or generic copy ("Track your progress!");
* rainbow accents;
* identical card stacks;
* default system shadows.

Also run the `design-critique` and `web-design-reviewer` skills on each finished screen, and compare
it side by side with `editorial-liquid.png`.

**Design skills** (found with find-skills on skills.sh, as the owner asked).
* Fetch them with `bash tools/design/fetch-skills.sh`. They land in `.design-skills/`, which is gitignored.
* The table of what each is for is in `docs/native/REDESIGN.md` section 1.
* For this design, the most important are: high-end-visual-design, minimalist-ui, editorial-tech,
  web-typography, better-typography, frontend-design, emil-design-eng, improve-animations,
  review-animations, design-critique, web-design-reviewer, web-design-guidelines, and the
  ui-ux-pro-max search (`python3 -I .design-skills/ui-ux-pro-max/scripts/search.py "<query>"
  --design-system`).
* For the phone, also use: vercel-react-native-skills, expo-animation, expo-native-ui and
  mobile-ios-design.
* Ignore high-end-visual-design's font ban: our fonts stay. Never run a skill's install, EAS,
  "feedback" or paid-service commands.

### State right now (7 Dec ~14:10 UTC)
* `claude/native-mobile` = **1c8971d**: gated green (378 web specs, jest 420/420, tsc clean). It
  holds the phone redesign Phases A, B and C (the design kit, every screen restyled to a "lit glass"
  look, motion and performance) and the first web pass RE.
  - That phone look is NOT the approved direction. It is the starting point to restyle into
    Editorial + liquid.
  - Its kit (`mobile/src/ui/kit.tsx`, `tokens.ts`, `theme.ts`, `anim.ts`) is the place to change the
    look centrally.
* `claude/native-staging` = 1c8971d plus this handoff. The lead's merge worktree is `/home/user/wt`
  on branch `stage-merge`, pushed with `git push origin stage-merge:claude/native-staging`. In a
  new container, make your own worktree from `origin/claude/native-staging`.
* **NO LANES ARE RUNNING.** The owner stopped them at ~13:40 UTC so you can run the work.
  - The last web lane, RE2 (session `session_014aeDUwAkWKEMpuQDYsqUes`, now archived), finished
    and pushed a complete web restyle in direction A ("lit glass" frosted cards), NOT the approved
    direction. It is on branch `claude/redesign-e2` at **6c6b998**.
  - That branch is NOT merged and its full suite result was never reported, so run it yourself
    before relying on anything in it.
  - Its before/after PNGs are in `docs/native/redesign/web2/`, its scores are in SCORES.md under
    "Phase E2", and its notes are in handoff/lanes/RE2.md.
  - Reuse what helps: the screenshot and diff tooling (`docs/native/redesign/web2/shoot.mjs`,
    `diff.py`), its updates to the flat-look specs, and the screen-by-screen CSS structure. Then
    restyle it into Editorial + liquid. Either base the new web lane on that branch or start from
    native-staging; your call, but say which in PARALLEL.md.
* Owner-side things still open:
  - motion and haptics checks on the iPhone (lists in handoff/lanes/RB1.md, RC.md);
  - the research backfill via /research/restyle with the owner's own token (never ask for the token
    in chat);
  - store and pricing decisions (OWNER-DECISIONS #1–#3, #15).

### The plan to run now (lanes in parallel, their files never overlap)
1. **WEB, one Opus lane** (index.html is shared logic, so Opus; consider starting from `claude/redesign-e2`):
   - Every web screen except Today goes into Editorial + liquid.
   - New glass renders for each screen head (tools/glass).
   - Before/after screenshots at 390×844 into `docs/native/redesign/web3/`.
   - A changed-pixel share per screen: aim well over 30%; under 20% means "not redesigned yet".
   - Scores in `docs/native/redesign/SCORES.md` (REDESIGN.md section 2 scorecard: 4+ on every line,
     4.5+ average).
   - The specs that pin the old flat look may be updated to check the NEW values (decision 17);
     every such change is listed old vs new in the lane note.
2. **SHAPES, one Opus lane** (tools/glass and new asset files only):
   - Render the new liquid heads: one per screen and per state where it matters (workout, rest,
     finished per grade, body, research, settings, records, session, welcome), using the same
     glass style and text composition as the existing heroes.
   - Write stills and loops for both apps: `mobile/assets/hero/` with NEW names, plus the web's
     asset folder.
   - Hand the file list to the other lanes. Start this lane FIRST or alongside; the web and phone
     lanes can build layouts with placeholders and swap in the renders when they land.
3. **PHONE, Sonnet lanes** (UI work):
   - Change the kit (tokens, theme, kit.tsx) to the editorial look first, in ONE lane.
   - Then 2–3 screen lanes split like Phase B:
     - Today below the hero, Workout, Finished, Cycle review, Records;
     - History, Session, Body, Plan and its editors;
     - Research, Settings, Onboarding, Welcome, sheets.
   - Phone heads use the baked renders (expo-video or Image for the loops) or the GlassCanvas shader.
   - Screenshots come from the browser preview tooling the earlier lanes used (`tools/native/preview.mjs`
     and docs/native/redesign/after-b/ show how). Previews cannot draw the real blur; say so.
4. **Phase D, after the above:** screenshot baselines for every screen and state
   (`docs/native/redesign/baseline/`, image diff with a small threshold), plus a review-center entry
   per screen (before / after / scores) for the owner to approve.
5. Send the owner before/after pairs as each lane lands (SendUserFile, side by side, labelled; for
   the phone say "browser preview" because previews lack real blur). Be honest about how big the
   change is: measure it.

### AFTER THE REDESIGN: everything left to finish the app (you own this roadmap)
"Finished" means:
* the phone app does everything the web app does that the owner wants on the phone;
* it looks like the approved design;
* it passes every gate;
* it is on TestFlight and then in the App Store;
* the web app is redesigned and released.

Work through these in order, in parallel lanes where the files do not overlap.

1. **Re-audit the feature gaps.**
   - `docs/native/FEATURE-GAPS.md` is a snapshot from 6 Dec (9e10b5a). Since then onboarding, gym
     profiles, units, training preferences, rest timer, history, records, body, research, workout
     depth, check-ins and plan editing landed.
   - Check every row against the current code (`mobile/src/` versus the web functions it names),
     mark done or still missing, and push the updated file.
   - Then build what is missing.
2. **Missing features likely still open** (verify first). Each item whose decision is still open needs
   the owner's answer first, one question at a time, from docs/native/OWNER-DECISIONS.md; record
   the answer there.
   - AI/PDF plan import on the phone (decision #8).
   - First-use tour and demo.
   - Backup restore during import.
   - Multiple local profiles (decision #9).
   - Legacy files, CSV and gist/repo backup (decision #10).
   - Coach sharing: create, list and revoke links, the reader, and universal links (decision #6).
   - Reminders and notifications: on-phone alerts or server push (decision #7). Server push needs a
     Worker change and deploy, so it needs the owner's yes.
   - Move notice and release news on the phone (decision #11).
   - Text size, haptics and quiet preferences.
3. **Quality before release:**
   - Accessibility pass (`docs/native/A11Y-AUDIT.md`; VoiceOver, largest Dynamic Type, Reduce Motion).
   - Performance on a real iPhone (60/120 fps, startup time).
   - Offline and sync edge cases.
   - Error and empty states on every screen.
   - Phase D screenshot baselines for every screen and state.
   - The owner's device checks: give them the checklist in `docs/native/DEVICE-CHECKS.md` plus the
     lane notes' iPhone checks, and record their results.
4. **Store and legal: owner answers needed** (decisions #1, #2, #4, #15, plus every `[OWNER TO FILL]`
   in `store/`).
   - The Apple Developer membership (paid: the owner's yes) and TestFlight timing.
   - The bundle ID.
   - Privacy policy, terms, support and account-deletion URLs.
   - App privacy answers and the privacy manifest.
   - Age rating.
   - App Store listing text and screenshots (make them from the redesigned app).
   - Pricing.
   Then:
   - a TestFlight build (EAS or Xcode, only with the owner's yes: Apple and possibly EAS cost money);
   - internal testing;
   - the owner's sign-off;
   - App Store submission, only with the owner's yes.
5. **Release scope and owner review** (decision #3):
   - Agree the scope of v1 with the owner.
   - Use the review center (`review/`) so they approve each screen and feature before release.
6. **Web release:**
   - The redesigned web app goes to the live site only with the owner's yes. Never push to
     `claude/element26-pdf-importer-timl9t` yourself without it.
   - Also handle the glass shading on the dev branch versus the live site (decision #12).
7. **Infrastructure and owner-side items:**
   - The research backfill: the owner runs /research/restyle with their own token. Never ask for it
     in chat.
   - The Cloudflare credential roll-over (decision #13).
   - Keep docs/native/SERVER-SECURITY.md current.
8. **After launch:** crash and diagnostics review, the owner's feedback loop, small fixes, and the
   next roadmap with the owner.

### How to work (rules from the owner and from experience)
* **Branches:**
  - Lanes push only to their own `claude/<lane>` branch, after EVERY screen (the account hits a
    5-hour usage limit; unpushed work is stuck until it resets).
  - The lead merges into native-staging in its worktree and runs `cd mobile && npx jest && npx tsc
    --noEmit` plus `node tools/native/extract-engine.mjs --check`, then pushes staging.
  - The lead runs the FULL gate in the background on that exact commit: `node tests/run.js` (serial;
    needs `git fetch --unshallow` and `npm ci` in mobile/ and packages/core), plus jest and tsc.
  - Only then: `git push origin <sha>:claude/native-mobile`.
* **Models:** Opus for shared logic (index.html, packages/core, the generator, state, lib, the glass
  renderer). Sonnet for UI, tests, docs and previews. Never Haiku. Leave effort at its default.
* Start lanes with `create_session`:
  - `source_url` https://github.com/ichbleibhier/ShowcaseE26;
  - `source_revision` claude/native-staging;
  - `outcome_branch` claude/<lane>.
  Lane prompts must be complete and standalone; the earlier ones are good templates (see
  handoff/PARALLEL.md and handoff/lanes/*-prompt.md, or this file's history).
* **Check-ins:** about every 60 minutes with `send_later`. Never poll or sleep. If a lane's
  `get_session` shows "You've hit your 5-hour limit · resets HH:MM", resume it with send_message
  after that time.
* **Review each lane before merging:**
  - herolock passes unmodified;
  - no testID, accessibilityLabel, role or haptic (buzz) call removed. Compare counts across the
    whole tree between two refs; earlier this was done with a small script that greps
    `testID=`, `accessibilityLabel=` and `buzz.` per ref;
  - no existing test assertion edited, except the owner-approved visual specs under decision 17,
    with old vs new noted;
  - the web Today page is unchanged (compare a screenshot of it);
  - `extract-engine --check` is clean;
  - no files outside the lane's scope.
  - Merge conflicts in docs/native/redesign/SCORES.md are append-only: keep both sides.
* **Keep this handoff current:** keep this top section a complete takeover prompt, and update it and
  handoff/PARALLEL.md after every merge and every lane start or finish. Push them.
* **Gotchas learned today:**
  - A new route file under mobile/src/app changes which screen the router tests open first. Don't
    add routes for dev tools: the dev style guide is a __DEV__-only modal from Settings
    (`ui/dev/DevKitLink.tsx`).
  - The skills.sh CLI fails here; use `https://skills.sh/api/search?q=...` and fetch files from
    raw.githubusercontent.com. The GitHub API is scoped to this repo only.
  - Known load-sensitive specs (redesign5, specui) can fail under parallel load; rerun them serially
    before calling a failure real.

### SECURITY AND OWNER RULES (binding, verbatim where quoted)
* "Never deploy, merge to production, push to claude/element26-pdf-importer-timl9t (the LIVE site)
  or start anything paid without their yes."
* Never merge or push to main without approval.
* Never modify real user data. No destructive database changes. No public deploys. Never expose
  backend secrets.
* Never ask for the ADMIN_TOKEN in chat.
* Do not silently change the meaning of metrics.
* "Never claim something is tested unless you ran it and saw it pass."
* "Ask one question at a time, in plain words, only when a lane needs the answer, from
  docs/native/OWNER-DECISIONS.md; record answers there."
* No model names in commits.
* Lanes "never edit existing assertions" (new tests only). The lead may change one only while keeping
  real regression protection, and must say why.
* Never commit node_modules. Never `git add -A`; add explicit files after checking `git status`.
* The Today hero is locked (`mobile/__tests__/herolock.test.ts`); only the owner unlocks it. The
  Today PAGE stays as it is on both apps (decision 17).


You are taking over development of **Element 26**, a workout-tracking PWA, in the GitHub repo
`ichbleibhier/showcasee26`. The previous developer was an AI agent; this is its handover.


## >>> CODEX TAKEOVER (7 Dec 2026, ~02:10 UTC): NOT USED. The owner kept the Claude lead
## (`session_014aeDUxBkp3gsryYU5nhi82`) running at 02:12 UTC. Still accurate if a takeover happens. <<<
The Claude lead stopped here. Newer than the MASTER TAKEOVER PROMPT below:
* claude/native-mobile = 61207a6 (last gated). claude/native-staging has since merged L13b, L8, CE
  and the engine root defaultProgram (baf3ad8) plus docs. The full gate on baf3ad8 was started but
  its result was NOT recorded: rerun `node tests/run.js` and `cd mobile && npx jest && npx tsc
  --noEmit` on the staging head before any fast-forward.
* Three Claude lane sessions are running and push to their own branches; Codex cannot message them,
  so watch the branches for the lane note (handoff/lanes/V1.md, V2.md, W1.md) and then review/merge:
  - V1 `claude/native-look1`: web nav icons on the phone tab bar, Today, Workout, Finished, Settings,
    Welcome, shared kit (kit.tsx, tokens.ts, theme.ts) made to look like the web.
  - V2 `claude/native-look2`: History, Session, Body, Plan, Research, Records, Onboarding look like the web.
  - W1 `claude/web-firstrun-adopt`: web first run "Use this plan" reopens the importer (G finding 2).
  Merge V1 before V2. Review: V1/V2 are looks only (no testID, accessibility label, haptic or test
  assertion changes; check `git diff` for those words). W1: small index.html diff, its new spec failed
  before the fix, `node tools/native/extract-engine.mjs --check` passes, REQUIRED += firstrunadopt.
  Send the owner the web vs phone pairs in docs/native/look/.
* If a lane branch never gets a lane note, finish that work yourself on the same branch.
* Owner's latest words: "they don't really look like the web app, only some pages, and the nav
  doesn't have the icons". Matching the web's look on every screen is the top priority.

## >>> MASTER TAKEOVER PROMPT (7 Dec 2026, ~02:00 UTC) — NEW LEAD STARTS HERE <<<
You are the new LEAD developer and COORDINATOR for the ELEMENT 26 native iPhone app (Expo, `mobile/`),
repo ichbleibhier/ShowcaseE26. The previous lead (`session_014aeDUxBkp3gsryYU5nhi82`) has stopped.

STATE RIGHT NOW
* `claude/native-mobile` = 61207a6 (gated: 376/376 `node tests/run.js`, jest 354/354, tsc clean). The owner
  updates the iPhone from it with launcher option 2.
* Research Worker DEPLOYED 01:48 UTC from 61207a6: version 0dcd0816-b506-4430-9a00-174446748a69; rollback
  `npx wrangler rollback 92c2de69-1fa3-4634-9c0a-d35aae484c69 --name element26-research`. The summary
  backfill (`/research/restyle`) is the OWNER's step (needs their ADMIN_TOKEN; steps at the bottom of
  docs/native/RESEARCH-COPY.md). Never ask for the token in chat.
* MERGED 7 Dec ~02:15 UTC (sessions archived): L13b previews R21, L8 design pass (tokens in
  mobile/src/ui/tokens.ts; docs/native/DESIGN-PASS.md; no design-critique skill was available, it
  used artifact-design as a checklist), CE web escaped strings R23 (792 index.html lines, words only,
  lead checked the word diff; copystatic now reads escapes and nested strings). Lead added engine root
  `defaultProgram` (onboarding flow.ts uses it; onboardparity passes). Staging = baf3ad8.
* GATE RUNNING on baf3ad8 (log scratchpad suite10.log): if specs + jest + tsc pass, fast-forward
  native-mobile to baf3ad8 and tell the owner to update the iPhone.
* 05:30 UTC: gate on baf3ad8 FAILED toastundo + topairs (wording changed by CE/R23); lead updated those
  two checks to the new wording, same protection (03a73f4). Gate rerunning on 03a73f4 (suite11.log).
  native-mobile still 61207a6.
* V1 part 1 MERGED (c7a7919): web tab bar with icons (ui/NavIcons.tsx), kit/tokens/theme, Welcome.
  Lead compared web vs phone: Today and Settings still do NOT match (web: huge "push / a." headline,
  day pills, done-by line, Start pill; Settings = "you" headline + 2-column icon tile grid). V1 resumed
  on claude/native-look1: Today, Settings, then Workout, Finished, Cycle review.
* 05:55 UTC: native-mobile FAST-FORWARDED to 03a73f4 (376 specs, jest 358, tsc clean). V1 + V2 merged
  and archived; hero lock test added (105ce15). Gate running on 105ce15 (suite12.log).
* 06:20 UTC: native-mobile FAST-FORWARDED to 105ce15 (376 specs, jest 370, tsc). RA (Phase A design
  system) MERGED 6cbaf22 (kit/tokens/theme/anim/inset, glass tab bar overlay + useTabInset, dev
  StyleGuide not yet mounted: see handoff/lanes/RA.md; motion untestable in Jest, phone check needed).
  PHASE B RUNNING: RB1, RB2, RB3 (see PARALLEL). GATE GREEN on 6cbaf22 (377 specs, jest 392, tsc): native-mobile FAST-FORWARDED to 6cbaf22 (06:45). After B:
  Phase C smoothness lane, then D (screenshot lock, review entries), then E (web).
* 12:03 UTC: RC and RE both hit the account's 5-hour limit at 08:10/08:25 before their first push
  (reset 10:20); resumed by send_message at 12:03. Next check-in 13:03.
* 08:05 UTC: GATE GREEN on 1274576 (377 specs, jest 409, tsc): native-mobile FAST-FORWARDED to
  1274576. RB1/2/3 archived. PHASE C + E RUNNING in parallel (files do not overlap):
  RC `session_014aeDUwzhJW77zZFy3oHF4W` (Sonnet, claude/redesign-c: kit promotion, motion audit,
  springs, virtualised lists, Reduce Motion; all of mobile/ except the hero),
  RE `session_014aeDUupdX13SWuW2KE81i1` (Opus, claude/redesign-e: web port of the design to
  index.html, web hero locked). After both: Phase D (screenshot baselines + review entries).
* 07:50 UTC: PHASE B MERGED into staging (1274576): RB1 (Today below hero, Workout, Finished, Cycle,
  Records), RB2 (History, Session, Body, Plan, editors), RB3 (Research, Settings, Onboarding, Welcome).
  Hero + kit/tokens/theme untouched, no existing test edited; SCORES.md conflicts were append-only (kept
  all). jest 409/409 + tsc clean on staging. Gate running on 1274576 (scratchpad gate-1274576.log); FF
  native-mobile if green. Before/after pairs sent to owner. Scores 4.2-4.4 avg (target 4.5): motion and
  touch lines wait for the phone. Archive RB1/2/3 sessions (classifier was down at 07:50).
  Dev StyleGuide mounted as a __DEV__-only full-screen modal from Settings (ui/dev/DevKitLink.tsx,
  devkit.test.tsx), NOT a route: a route file changed the first screen the router tests open.
* W1 MERGED (8f5ddcc): web first-run "Use this plan" now lands on Today; firstrunadopt in REQUIRED;
  onboardparity leaves out streak/introSeen (written by Today's first render). Gate next on 8f5ddcc.
* REDESIGN PHASE A RUNNING: RA `session_014aeDUuHm8yVjvhZWsoGUqk` (Sonnet, claude/redesign-a). Owner's
  direction: "You choose but keep the glass liquid shapes theme, the dark glass theme". Owner sent 5
  iPhone screenshots (docs/native/redesign/device, critique DEVICE-CRITIQUE.md) and asked for
  ui-ux-pro-max too (in tools/design/fetch-skills.sh with its scripts and data). After RA merges:
  Phase B three screen lanes (B1 Today-non-hero/Workout/Finished/Cycle/Records, B2 History/Session/
  Body/Plan, B3 Research/Settings/Onboarding/Welcome/sheets), then C smoothness, D lock, E web.
* OWNER 7 Dec ~06:00: FULL PHONE REDESIGN (everything except the Today hero, which is loved and
  locked), premium/stunning/smooth, using design skills found with find-skills; "do all the ideas";
  phone first, then web (OWNER-DECISIONS #16). PLAN: docs/native/REDESIGN.md (skills fetched by
  tools/design/fetch-skills.sh, scorecard, phases A design system -> B three screen lanes -> C
  smoothness -> D screenshot lock + review entries -> E web). V1/V2 told to wrap up (V1: no more hero
  changes). Start Phase A as soon as V1 and V2 are merged; add herolock test first (hash of
  ui/glass/*, Hero.tsx). Open owner asks: premium reference apps, iPhone screenshots per screen.
* V2 (claude/native-look2) and W1 (claude/web-firstrun-adopt) hit the account's 5-hour usage limit at
  ~02:20-02:35 with nothing pushed; resumed 05:25 after the reset. Lanes are told to push after each
  screen. Merge V1 part 2 before V2.
* Device checks the owner should do on the iPhone: docs/native/DEVICE-CHECKS.md (H-1, H-2, N-1 haptics +
  Settings gear; L5; wave 3; L8 adds its own).

HOW TO WORK (owner: be efficient, run things in parallel)
* Never idle: run 2-4 lanes at once with NON-overlapping files (remote sessions: create_session with
  source_revision claude/native-staging, outcome_branch, tags element26-native + lane-X). Sonnet for UI,
  tests, docs, previews; Opus for shared logic (index.html, packages/core, generator, state, lib). Never
  Haiku. Effort default. Batch independent tool calls. Run the suite in the background while merging.
* Merge in a git worktree (e.g. /home/user/wt, branch stage-merge) while the main checkout runs the suite.
  Push: `git push origin stage-merge:claude/native-staging`.
* Fast-forward `claude/native-mobile` ONLY to a commit on which `node tests/run.js`, `cd mobile && npx jest
  && npx tsc --noEmit` all passed (`git push origin <sha>:claude/native-mobile`). Known flakes: redesign5,
  altadd (rerun once).
* Setup: `git fetch --unshallow origin`; `cd packages/core && npm install`; `cd mobile && npm ci`.
* NEVER `git add -A` (a node_modules symlink once got committed and broke checkouts). Add explicit files,
  check `git status` first. Never commit node_modules.
* packages/core/src/engine.generated.js is generated from index.html by tools/native/extract-engine.mjs;
  never hand-edit. New route files in mobile/src/app are added by the lead (lanes put screens in ui/).
* Keep THIS section of handoff/HANDOFF.md current; push after every merge and every lane start/finish.
  Log lanes in handoff/PARALLEL.md. Check in about every 60 min with send_later; never poll or sleep.

OWNER RULES (verbatim, binding)
* Never deploy, merge to production, push to claude/element26-pdf-importer-timl9t (the LIVE site) or start
  anything paid without the owner's yes. Never merge or push to main without approval.
* Never claim something is tested unless you ran it and saw it pass.
* Ask one question at a time, in plain words, only when a lane needs the answer; record answers in
  docs/native/OWNER-DECISIONS.md.
* No model names in commits. Lanes never edit existing test assertions (new tests only); if the lead
  changes one, keep real regression protection and say why.
* Never modify real user data; no destructive DB changes; never expose secrets; do not silently change
  the meaning of metrics.
* Owner preferences so far: Settings is NOT in the tab bar (gear on Today); immersive haptics everywhere
  (off via Settings > Buzz); plain human copy (voice D-021, tools/copy/tells.mjs).

## >>> HOW TO WORK: PARALLEL BY DEFAULT (owner, 7 Dec 2026). Every lead, Claude or Codex, follows this <<<
* Never sit idle waiting on one thing. While a suite runs, merge or review a lane, do a small
  follow-up, write the next lane's prompt, update this file. Run long things (node tests/run.js,
  jest) in the background and keep working.
* Keep 2-4 lanes running whenever there is work whose files do not overlap; start the next lane
  the moment one finishes. Ask the owner only when a lane truly needs a decision.
* Use a second git worktree for merging (e.g. /home/user/wt on a local branch) so the main
  checkout can run the suite on a fixed commit at the same time. NEVER commit node_modules:
  symlink them into the worktree only if they are ignored (both .gitignore files ignore links now;
  check `git status` before every commit, never `git add -A` blindly).
* Independent tool calls go out together (several reads, several session starts, several checks).
* Cheapest model that fits: Sonnet for screens, tests, docs, previews; Opus only for shared logic
  (index.html, packages/core, the generator, state, lib); never Haiku. Small wiring the lead does
  itself rather than starting a lane.

## >>> LEAD STATUS (7 Dec 2026, ~01:40 UTC, lead `session_014aeDUxBkp3gsryYU5nhi82`) — NEWEST <<<
* GATE GREEN on 61207a6 (376/376 specs, jest 354/354, tsc clean): native-mobile FAST-FORWARDED to
  61207a6 (01:47 UTC). Research Worker DEPLOYED from 61207a6: live version 0dcd0816-b506-4430-9a00-
  174446748a69, bindings + cron verified via API. Backfill waits on the owner running /research/restyle
  with their token (docs/native/RESEARCH-COPY.md, bottom).
* CW (research summaries voice) REVIEWED + MERGED (61207a6), REQUIRED += researchcopy, session
  archived. Deploy plan (OWNER-DECISIONS #14, approved): deploy `wrangler.research.toml` from the
  gated commit only. Pre-deploy facts checked by the lead: live config == the toml (3 secrets,
  KV 05d53738..., cron 17 4 * * *); live code == repo before CW (bundles diffed). ROLLBACK
  version = 92c2de69-1fa3-4634-9c0a-d35aae484c69 (`npx wrangler rollback 92c2de69-... --name
  element26-research`). The backfill route `/research/restyle?token=ADMIN_TOKEN` needs the owner's
  admin token (a query param; agents never see it): steps in docs/native/RESEARCH-COPY.md.
* RUNNING: L8 design pass `session_014aeDUwxmU6GdW5s8vVKTK9` (Sonnet, `claude/native-design`); CE web escaped strings (Opus, `claude/web-copy-escapes`, R23), L13b previews (Sonnet,
  `claude/native-previews3`, R21).

## >>> LEAD STATUS (7 Dec 2026, ~00:50 UTC, lead `session_014aeDUxBkp3gsryYU5nhi82`) — READ FIRST <<<
* Codex #2 hit its limit before pushing anything (its 16feefb never reached GitHub). The Claude
  lead redid it: wave 3 batch 2 (E0c, E Body, H Settings, G onboarding) merged into staging and
  wired (96113f7): Body tab, onboarding route + guard, REQUIRED += engine3parity, planlogparity,
  notesparity, onboardparity. Batch 2 sessions archived (costs: E0c $7.45, E $2.72, H $1.50,
  G $7.83).
* Jest failed after midnight on ALREADY-TESTED code (Today's morning sheet before noon hid Start):
  `mobile/jest.setup.js` now pins the default test clock to 6 Dec 16:00 UTC (no assertion changed).
* Owner, 7 Dec: Settings NOT in the tab bar. Now `app/settings.tsx` (stack screen with "‹ Today"),
  opened by a gear on Today (`open-settings`), as the web does. Tabs: Today, History, Body, Plan,
  Research. Tests that reached Settings by its tab now press the gear (navigation steps only); the
  tab-order test checks five tabs and no Settings tab. Recorded in OWNER-DECISIONS #5.
* Checks on staging 70dd0ba: jest 37 suites 343/343, tsc clean, core 17/17, extract-engine
  --check current. Full suite: running on 96113f7 (70dd0ba changes only mobile/ and docs); rerun on
  the final commit before fast-forwarding native-mobile (still 6842ab4).
* Owner, 7 Dec: "very satisfying haptics across the app": `mobile/src/lib/haptics.ts` (select, tap,
  press, warn, success, restUp, record, finish), every kit Button, tabs, selection controls, set
  ticks, rest end, records, finish; all off with Settings > Buzz (prefs.haptics). Test hapticsfeel.
  Device checks H-1, H-2, N-1. jest 347/347 on 06e4f98.
* RUNNING (00:46 UTC, from staging d4cfe0a): CP phone copy pass `session_014aeDUuF7PfEwVKRgiDQ7Ma`
  (Sonnet, `claude/native-copy`, review R22) and CW research summaries voice
  `session_014aeDUvj4SByMsRDdkiiajb` (Sonnet, `claude/research-copy`; Worker deploy + re-summarise
  backfill APPROVED by the owner 7 Dec (OWNER-DECISIONS #14): after review + tests, deploy the
  research Worker from the reviewed commit and run the re-summarise backfill; record version and
  rollback). Web copy already done (R15-R17, guarded).
* 7 Dec ~01:20 UTC: lead did the rest clock (prefs.restClock, counts down by default as the web;
  app.test's rest check updated to the countdown face) and the swap sheet's library shortlist.
  CP merged (3 phone strings changed; new copy2 guard; R22). It found copystatic misses \\u2014
  escapes: lane CE (Opus, `session_014aeDUv6n7tujtXesfHCpTZ`, `claude/web-copy-escapes`, R23)
  fixes the extractor and rewrites those web strings. Also running: CW research summaries
  (`session_014aeDUvj4SByMsRDdkiiajb`), L13b previews R21 (Sonnet, `session_014aeDUwaT2vnpTTaabpUZGL`,
  `claude/native-previews3`). jest 354/354 on 2202bb5.
* Lead TODO from lane notes (done: restClock, swap library); E0c -> optional library rows in SwapSheet; G -> optional defaultProgram
  root. Then L13b previews, L8 design pass.

## >>> HANDOVER TO CODEX #2 (6 Dec 2026, ~21:55 UTC) — Claude lead `session_014aeDUxBkp3gsryYU5nhi82` at its usage limit. READ FIRST <<<
* **TESTED:** `claude/native-mobile` = 9ea35a4. Full suite 371/371 (on 1aea994; later commits are
  docs only), mobile jest 297/297, tsc clean, packages/core 17/17. Holds everything up to wave 3
  batch 1 (E0 1-5, A workout depth, B Today rest/check-ins, C Plan editing, L4b, L12).
* **STAGING:** `claude/native-staging` = same code + handoff docs. Merge lanes here.
* **STILL RUNNING (Claude cloud sessions, started 21:14 UTC from staging; they push to their own
  branches and write handoff/lanes/<id>.md when done; you cannot message them, judge by branch):**
  E0c `claude/native-engine3` (Opus; engine roots for rules A/B/C copied; owns index.html,
  extract-engine, packages/**, lib/workout.ts, ui/plan/planops.ts), E Body `claude/native-body`
  (Sonnet; new ui/body/**), H Settings `claude/native-settings2` (Sonnet; settings.tsx,
  ui/settings/**), G onboarding `claude/native-onboarding` (Opus; welcome.tsx, ui/onboarding/**,
  state/AppState.tsx). Files: handoff/PARALLEL.md "Wave 3, batch 2".
* **YOUR NEXT STEPS, in order:**
  1. For each batch 2 branch whose lane note exists: `git diff origin/claude/native-staging...origin/<branch> --stat`
     must touch only its files; read any index.html diff (must be a pure refactor); merge `--no-ff`
     into staging one by one.
  2. Lead wiring after merging: E -> add `mobile/src/app/(tabs)/body.tsx` containing
     `export { default } from "../../ui/body/BodyScreen";` and `<Tabs.Screen name="body" options={{ title: "Body" }} />`
     between history and plan in `(tabs)/_layout.tsx`, plus a jest test that the Body tab opens
     (copy the pattern of mobile/__tests__/historywire.test.tsx: renderRouter, keychain creds, fetch
     mocked). G -> add the route files / Stack.Screen its note names in `app/_layout.tsx`. E0c -> add
     its new parity specs to REQUIRED in tests/run.js. H -> do what its note says about haptics in
     workout.tsx. Follow each note's "lead" section; never edit an existing test assertion.
  3. Checks: `cd mobile && npx jest && npx tsc --noEmit`; `cd packages/core && npm test`;
     `node tools/native/extract-engine.mjs --check`; `node tests/run.js` (~15-30 min). Flakes only
     if they pass alone: redesign5, altadd.
  4. All green -> push staging, then `git push origin claude/native-staging:claude/native-mobile`
     (fast-forward only). Tell the owner to update the iPhone (launcher option 2).
  5. Copy each lane's on-iPhone checks into docs/native/DEVICE-CHECKS.md; update this section.
  6. Then (Claude sessions or Codex jobs): L13b previews R21+R22 (review/*, tools/native/preview.mjs;
     WIP on `claude/native-previews2`), L8 design pass last. Later lanes need owner decisions
     (docs/native/OWNER-DECISIONS.md, one question at a time).
* **Kept deviations from the web (owner may decide):** B shows "Train today instead" on a scheduled
  rest day; B's morning sheet closes at 12:00; C's moved exercise can be put back; A starts sessions
  with `{ sides: true }`.
* **Container setup before tests mean anything:** `git fetch --unshallow origin`;
  `cd packages/core && npm install`; `cd mobile && npm ci`.
* **Owner rules (section 0) are absolute:** no deploy, no push to main or
  `claude/element26-pdf-importer-timl9t` (LIVE), nothing paid without a yes; never claim a test
  passed unless you ran it; no model names in commits.

## >>> LEAD STATUS (6 Dec 2026, ~21:25 UTC, lead session `session_014aeDUxBkp3gsryYU5nhi82`, Opus) — READ FIRST <<<
Same rules and plan as the handovers below; this section is the current state.
* **TESTED (`claude/native-mobile` = 9ea35a4, 21:50 UTC): wave 3 batch 1 too; full suite 371/371 on 1aea994 (later commits docs only).** Before that 178bc2f: full suite 368/368 (on e30be06; 178bc2f adds docs
  only), jest 242/242, tsc clean. Holds L4b, L12 (+ lead wiring: History rows open `/session`), E0
  families 1-3, everything earlier. OWNER: launcher option 2 to update the iPhone.
* **STAGING (`claude/native-staging`, merges at 1aea994; full suite RUNNING in the lead container):**
  wave 3 batch 1 merged: E0b (engine Body analysis + share snapshot; index.html pure refactors read
  by the lead: computeBodyAnalysisAt, bodyFactRows, buildShareSnapshot), A (workout depth: L/R pairs,
  supersets, per-set targets, switch exercise, notes, rest controls + alarm), B (Today rest day,
  skip, sleep + energy check-ins), C (Plan: split picker, custom split, rest layout, day editor, plan
  history + put back). REQUIRED += bodyparity, shareparity, workout2parity. Checked on the merged
  tree: jest 33 suites 297/297, tsc clean, core 17/17, extract-engine --check current. Each lane's
  own full suite: E0b 370/370, A 369/369, B 368, C 368. DEVICE-CHECKS: batch 1 section added.
  When the suite passes: fast-forward native-mobile.
* **Deviations from the web, kept for now (owner may decide):** B shows "Train today instead" on a
  scheduled rest day (web only when a workout was missed; tests need a Start there); B's morning
  sheet closes at 12:00 not 12:01; C's "move exercise" can be put back (web's cannot); A starts
  sessions with `{ sides: true }` (finish2.test still asserts the old flat start without options).
* **Lane costs (session records):** E0b $3.37 (Opus), A $7.98 (Opus), B $1.64 (Sonnet), C $1.47
  (Sonnet). Batch 1 sessions archived. Old E0/L13 sessions stopped (earlier lead).
* **RUNNING (wave 3 batch 2, started 21:14 UTC from staging f2c6262; files in PARALLEL):**
  | Lane | Session | Model | Branch |
  |---|---|---|---|
  | E0c engine roots for rules A/B/C copied or lacked; phone switched to them | `session_014aeDUwFLqq3JZQKmzNG4yt` | Opus | `claude/native-engine3` |
  | E Body tab (lead adds `(tabs)/body.tsx` re-exporting `ui/body/BodyScreen`, between History and Plan) | `session_014aeDUym2L3SyARQTTYyrLt` | Sonnet | `claude/native-body` |
  | H Settings depth (prefs, rest alert, haptics, gyms, licence/help) | `session_014aeDUuCHjKANqKzjKe5VtG` | Sonnet | `claude/native-settings2` |
  | G onboarding (holds AppState.tsx) | `session_014aeDUu7z244RZ1tBEMmTB4` | Opus | `claude/native-onboarding` |
* **Next, in order:** suite on 1aea994 -> fast-forward native-mobile. Merge batch 2 as notes land
  (Body tab file + Tabs.Screen; G's routes; E0c's parity specs into REQUIRED; H's haptics note for
  workout.tsx). Then L13b previews R21+R22 (Sonnet; review/*, preview.mjs; may reuse
  `claude/native-previews2` WIP), L8 design pass last. Later lanes need owner decisions (I sharing,
  J reminders, AI import, profiles, data tools): ask one at a time from OWNER-DECISIONS.md.
* **Waiting on the owner:** iPhone update + DEVICE-CHECKS.md; reviews R16-R20; OWNER-DECISIONS.md.

## >>> OLDER — LEAD STATUS (6 Dec 2026, 18:52 UTC, lead session `session_01XoKAndXmDx8r6hwurnuGDD`) <<<
Read this first, then "LATEST (~19:30 UTC)" below (an older section; its clock label is off by an
hour), then START HERE, section 0 (the owner's rules: absolute), handoff/PARALLEL.md (the single
plan: every lane, model, branch and the files it owns) and mobile/AGENTS.md.

## >>> HANDOVER TO CODEX (6 Dec 2026, ~19:20 UTC) — the Claude lead ran out of usage. READ FIRST <<<
State at this commit on `claude/native-staging` (UNVERIFIED; `claude/native-mobile` is still at
8040e38-era tested code and the owner's iPhone pulls it):
* Staging holds merges of L4a, L5, L6, L7, L9, L11 (+Research tab), K1-K4, '1 set' fix, tab order
  (owner decision 5). Mobile jest 210/210, tsc clean. Full suite on it: was at 181/364 with 0
  failures when the lead stopped; NOT finished. Rerun it (see BRANCHES below).
* Lanes still open (branches on GitHub; review + merge each into staging per section 2):
  - L12 History detail: DONE, `claude/native-history` (note handoff/lanes/L12.md). Started from an
    older base: merge into staging, then do its notes (mount filter + row links in history.tsx,
    register the session route in _layout.tsx).
  - L4b accessibility part 2: DONE, `claude/native-a11y-2` (note L4b.md).
  - E0 engine extraction (Opus session `session_01XoKAneew72fmD6HpSw529N`): families 1 (session
    rules) and 2 (rest/check-ins) pushed on `claude/native-engine`; may still be running; no E0.md
    yet. Merge only once E0.md exists; add its new *parity specs to REQUIRED in tests/run.js.
  - L13 previews R21 (`session_01XoKAngX7rpE7YX92EGfG25`): nothing pushed yet on
    `claude/native-previews2`.
  - L5 and L11 appended their own suite results (branches native-finish2, native-research): merge
    those note-only commits.
* Then follow "Next, in order" below and PARALLEL.md "Wave 3 plan" (B Today, C Plan, E Body
  (tab between History and Plan), A Workout depth, H Settings, G onboarding; L8 design last).
* Owner decisions: docs/native/OWNER-DECISIONS.md; #5 answered; ask the rest one at a time when a
  lane needs them.

**BRANCHES: STAGING vs TESTED (owner's rule, 6 Dec ~19:10 UTC). Read before any push.**
* `claude/native-mobile` = TESTED ONLY. The owner's iPhone (launcher option 2) downloads from it.
  It moves only by FAST-FORWARD to a `claude/native-staging` commit whose full suite
  (`node tests/run.js`) has passed, plus mobile jest + tsc. Never push untested merges to it.
* `claude/native-staging` = merged but UNVERIFIED until the suite passes. Lanes merge here; new
  lanes start from here and are told it is their base.
* Pushed to staging at the commit that adds this note (merges of L4a, L5, L6, L7, L9, L11, K1-K3,
  Research tab, '1 set' fix). Full suite on that tree: RUNNING (lead container, started ~19:05 UTC).
* If it passes: `git push origin claude/native-staging:claude/native-mobile` (fast-forward only,
  no merge commit), update this note. If a real failure: fix on staging, push staging,
  send_message each running lane to `git fetch origin claude/native-staging && git merge
  FETCH_HEAD`, rerun the suite, then fast-forward.
* Known flakes (count only if a failure passes when its spec is rerun alone): `redesign5`
  (History animation timing), `altadd` (seen once in L6's run: "the fixture reached storage" /
  "the movement survived the reload"; passed alone). A flake that fails alone is a real failure.

**How the owner wants this run (6 Dec, evening):** the lead (Opus) coordinates and owns shared files
(index.html, packages/core, the generator, mobile/src/state, mobile/src/lib, mobile/src/app/_layout.tsx);
Sonnet cloud sessions do screens/UI and their tests; Codex (the owner pastes the lead's prompt) does
read-only audits, documents, inventories, store text, new-file-only work, one Codex job at a time;
never Haiku; effort default. Keep 2-4 lanes running, ordered so no lane waits on another's files.
Check in with send_later about every 60 min, never poll. Merge per section 2. Never deploy, merge
to production, push to `claude/element26-pdf-importer-timl9t` (LIVE) or start anything paid without
the owner's yes. Update this section after every merge / lane start or finish, and push it.

**Container setup before any test run means anything:** `git fetch --unshallow origin`
(actionpref/daypref read old commits), `cd packages/core && npm install` (engineparity needs
acorn), `cd mobile && npm ci` (jest). Without them those specs fail for the container, not the code.

**Merged on `claude/native-mobile` since the previous lead:**
* `AppState.replaceState(fn)` (lead) + `mobile/__tests__/replacestate.test.tsx`.
* Codex audits/specs (docs only): `docs/native/A11Y-AUDIT.md` (L4's task list; its note renamed to
  `handoff/lanes/A11Y-AUDIT-codex.md`), `docs/native/FEATURE-GAPS.md` (L10, master backlog),
  `docs/native/ENGINE-API.md` (K1, the spec for E0; transitive deps marked UNSURE).
* L7 privacy manifest (`ios.privacyManifests` in app.json, reason codes from the deps' own
  PrivacyInfo files; `npx expo config --type introspect` shows it; no iOS build yet).
* L9 review entry R20 (7 BROWSER PREVIEW shots) + preview.mjs shots. R20's text describes the
  grade card before L5 and the units line before L6: re-shoot after L5 lands.
* L6 kg/lb switch with backup + 30-day undo (`lib/unitswitch.ts`, `lib/unitbackup.ts` (+`.web`
  twin), `ui/settings/UnitSwitch.tsx`); parity spec `tests/specs/unitswitchparity.mjs` (now in
  REQUIRED). Refuses while a workout is in progress (the phone keeps it outside the state).
  The backup is wiped on sign-out by wipeLocal (same SQLite db).
* L4a accessibility part 1 (`ui/a11y.ts` helpers; kit Label = heading by default, Row = one
  element; Welcome/Today/Plan/History/Records/CycleStrip/tabs; Records blocker fixed in code).
  It also added eslint + eslint-config-expo as devDependencies and `mobile/eslint.config.js` (outside
  its files; accepted: dev tooling for `npx expo lint`, lockfile diff only ADDS packages, no
  version changed). On-device check list in `handoff/lanes/L4a.md`.
* Lead: History says "1 set" not "1 sets" (`mobile/__tests__/historywords.test.tsx`, fails on the
  old code).
Merge commits are local until the full suite passes on the merged tree (then pushed).

**Also merged (6 Dec ~19:05 UTC, local until the suite passes):**
* L5 (Opus) rest of the finish: askConfirm yes/no sheet, end-of-cycle review screen
  (`app/cycle-review.tsx`, the web's wrapped slides; plain review with Reduce Motion),
  celebration (`ui/finish/*`), native rows at Start built by the web's own code
  (`activeEntriesFor`, `applyRememberedBodyweight`, `planSlotList`, `startSideFor` roots), held
  review released on app open, and the ACCOUNT-CREATION FIX (createAccount stays on welcome;
  "I have written them down" -> `AppState.enter()`; test `finish2-create`). index.html: pure
  refactors only (activeEntriesFor, applyRememberedBodyweight, releaseHeldCycleReview,
  hurtAreaName; read by the lead). `tests/fixtures/native-session.json` regenerated with
  UPDATE_GOLDEN=1 (native rows now = web rows; nativesession spec passes on it).
  `finish2parity` added to REQUIRED. NOT done: per-side pairs and supersets on the phone (lane A).
  Finding: the web's scoreWorkout grades against resolvedProgram, not frozen session fields.
* L11 (Sonnet) Research: feed, topics/filters/search, paper page, Saved/Read (in the synced
  S.research), offline cache. Lead wired it as a TAB (`(tabs)/research.tsx`, between History and
  Settings; test `researchtab`). Not in scope: personalised picks, "apply to my training".
* Codex K3: `store/app-store-listing.md` (draft listing; 4 new [OWNER TO FILL] in store/README.md).
* Codex K2: `docs/native/DEVICE-CHECKS.md` (31 items). Items 1 and 16 are fixed by this merge.

**Verified (real numbers):** mobile jest 209/209 pass, tsc clean, extract-engine --check current,
packages/core 15/15, on the merged tree 599d95a. Each lane's own full suite on its branch: L4a,
L7, L9 363/363; L6 363/364 (altadd failed once under load, passed alone: second timing flake to
watch, with redesign5). Lead's full suite on the merged tree: RUNNING since ~19:05 UTC (two
earlier runs were stopped because the tree moved: 324/364 and 153/364 with 0 real failures).

**Lane costs so far (from session records):** L4a $1.68 (Sonnet), L6 $3.38 (Opus), L7 $0.55
(Sonnet), L9 $0.61 (Sonnet). Sessions L4a/L6/L7/L9 archived.

**Running now (all started from `claude/native-staging` at 36b36d6, told it is their base and
that they may be asked to merge a fix from it):**
| Lane | Session | Model | Branch | Owns |
|---|---|---|---|---|
| L12 History session detail + filter | `session_01XoKAndPd5X66VFbTZwkAAf` | Sonnet | `claude/native-history` | new app/session*.tsx, ui/history/** (started from the OLD native-mobile base 8040e38; new files only) |
| L4b accessibility part 2 | `session_01XoKAndTrKw2f3ReKS8mBeH` | Sonnet | `claude/native-a11y-2` | workout.tsx, finished.tsx, cycle-review.tsx, (tabs)/settings.tsx, ui/settings/*, ui/finish/*, new a11y2 tests |
| L13 review previews R21 (celebration, ask sheet, cycle review, Research, units, welcome panel, "1 set") | `session_01XoKAngX7rpE7YX92EGfG25` | Sonnet | `claude/native-previews2` | review/*, tools/native/preview.mjs |
| E0 shared engine extraction (session rules, rest/check-ins, plan editing, Body; parity spec each) | `session_01XoKAneew72fmD6HpSw529N` | Opus | `claude/native-engine` | index.html (pure refactors), extract-engine, packages/**, lib/* existing files, state/*, new *parity specs, new engine2 tests |
L5 `session_01XoKAngaZyZxrwoBdGFqyih` and L11 `session_01XoKAnfnVoWnVXCsqyyADmd` are finished
and merged (archive after they append their own suite result). Codex: idle; K4 merged (docs/native/OWNER-DECISIONS.md, 15 owner decisions, asked one at a time; answers recorded there)
(see PARALLEL Codex queue).

**Next, in order:**
1. Full suite passes on staging -> fast-forward claude/native-mobile (see BRANCHES above).
2. Started from staging (see Running now): L4b accessibility part 2 (Sonnet;
   workout/finished/settings/ui/settings), an R20 re-shoot + new shots of the celebration,
   cycle review and Research (Sonnet, small, review/* + preview.mjs), and E0 engine extraction
   from docs/native/ENGINE-API.md (Opus; lead or one Opus session holding index.html,
   extract-engine, packages, lib, state).
3. Merge L12; mount its filter and row links in history.tsx and register its route.
4. Then B/C/E (Sonnet), A (Opus), H (Sonnet), G (Opus) per PARALLEL "Wave 3 plan"; L8 design last.
5. Add L5's checks to docs/native/DEVICE-CHECKS.md (its empty section).

**Waiting on the owner:** trying the app on the iPhone (launcher option 2 to update, 6 to sign in to
Expo, then 1); reviews R16-R19 (R20 coming from L9); the earlier list in START HERE section 4
(glass shading to web, Apple Developer membership $99/yr, Cloudflare key roll-over, research-worker
deploy). Nothing is deployed or merged to production.

## >>> LATEST (6 Dec 2026, ~19:30 UTC) — READ THIS FIRST, then the START HERE section below <<<
The previous lead ran out of usage mid-task. State of `claude/native-mobile` at this commit:
* MERGED: L1 Record Book, L2 Today cycle strip / Settings units line / Report a problem, L3 Codex
  store documents, and L0 finish + grade (finishparity spec). All lanes in the table below are DONE.
* Lead wiring added after the merges (in this commit): `mobile/src/app/records.tsx` + Stack.Screen
  "records"; History has a "Records" button and shows "Graded X" per session; Report a problem now
  sends (lib/api.ts `sendReport`, Settings builds the web's buildReport() fields, max 5 masked
  errors, phone-only users told they need an account); store/ privacy docs updated for reports;
  START_HERE.bat checks Expo sign-in before preview and has option 6 "Sign in to Expo" (Expo Go now
  refuses to open a project unless PC and phone are signed in to a free Expo account; the owner hit
  this); docs/native/IPHONE-PREVIEW.md step 3 explains it. New tests: `mobile/__tests__/wiring.test.tsx`.
* VERIFIED: mobile jest 139/139 pass (after the wiring). tsc clean.
* NOT YET VERIFIED: the full suite `node tests/run.js` on the MERGED tree has not been run. Run it
  first (background, ~10 min). Known flaky: `redesign5` (History animation timing) fails now and
  then under load and passes alone; anything else failing is real.
* NOT YET DONE: START_HERE.bat change was not run on Windows (cannot be from here); browser previews
  of the new screens (finished, records, cycle strip) for the review center (add R20 in
  review/data/reviews.js via tools/native/preview.mjs, labelled BROWSER PREVIEW).
* The OWNER is trying the app on their iPhone (Expo Go) now. Tell them to use launcher option 2 to
  get this version, then option 6 to sign in to Expo, then 1.
* NEXT LANES (owner was asked, not yet answered; propose again): L4 accessibility (Sonnet), L5 rest of
  finish: celebration, end-of-cycle review, askConfirm sheet, plan fields in native sessions (Opus),
  L6 units switching with backup/undo (Opus), L7 Apple privacy manifest from store/ docs (Sonnet),
  then L8 design pass (Sonnet). See section 1b for how to run lanes.
* Codex lanes are run by the owner; write the prompt for them to paste.

## >>> START HERE: WHAT IS HAPPENING RIGHT NOW (6 Dec 2026, 18:00 UTC) <<<

If the previous agent ran out of usage, you continue as the LEAD (lane L0). Do these in order.

### 0. Orient (10 minutes, no changes)
* `git fetch origin && git checkout claude/native-mobile` (newest: a9d7ba5 or later). Native app
  in `mobile/` (Expo SDK 58, Expo Go on the owner's iPhone, no paid Apple membership yet).
  The web app is the single `index.html` (+ `glass/`, `sw.js`). The shared engine (`packages/core`)
  is GENERATED from index.html (see "N3" below); never hand-edit generated files.
* Read section 0 below (the owner's rules). They are absolute. The two that matter most:
  no deploy/merge to production and no paid action without the owner's explicit yes;
  never claim something is tested unless you ran the test and saw it pass.
* Read `handoff/PARALLEL.md`: the work is split into lanes run by different agents.

### 1. Who is doing what (parallel lanes, see handoff/PARALLEL.md)
| Lane | Agent | Branch | Status at handover |
|---|---|---|---|
| L0 lead: end-of-workout finish + grade, glass, merging | lead Claude session (Opus) | `claude/native-mobile` | finish + grade not started (next task, below) |
| L1 Record Book screen | Claude cloud session `session_014aeDUvfcogxPccby1xTXNh` (Sonnet) | `claude/native-records` | started 17:56 UTC |
| L2 Today cycle strip, Settings units line, report a problem | Claude cloud session `session_014aeDUxWj5EVSHShpV5paWC` (Sonnet) | `claude/native-today-settings` | started 17:56 UTC |
| L3 store documents (privacy, terms, deletion, Apple privacy answers) | Codex, started by the owner | `codex/store-docs` | running (owner started it ~18:05 UTC) |

Each lane writes `handoff/lanes/L<n>.md` on its branch when done. A check-in was scheduled for
18:57 UTC to review them. If you cannot reach those sessions, just look at the branches on GitHub.

### 1b. Running the parallel sessions yourself (if you are a Claude Code cloud session)
You are expected to keep the lanes moving, not just do L0. With the claude-code-remote tools:
* **See them:** `list_sessions` with `children: true` (or `get_session` with the IDs above). If they
  were started by an earlier lead you may not see them as children: then judge them by their
  branches on GitHub (`git ls-remote origin 'claude/native-*' 'codex/*'`) and their
  `handoff/lanes/L<n>.md`. A lane whose branch has not moved for hours and has no L<n>.md is stalled.
* **Start a lane:** `create_session` with `source_url` https://github.com/ichbleibhier/ShowcaseE26,
  `source_revision` `claude/native-mobile`, `outcome_branch` = the lane's branch, `tags`
  ["element26-native","lane-L<n>"], and a prompt shaped like this (copy and fill in):
  "You are lane L<n> of a parallel effort on the ELEMENT 26 native iPhone app (Expo, in mobile/).
  1. Read handoff/PARALLEL.md (your lane, branch and the ONLY files you may touch), handoff/HANDOFF.md
  section 0 (the owner's rules bind you) and the NATIVE APP section, and mobile/AGENTS.md.
  2. Task: <what, matching index.html, using packages/core rather than copying maths>.
  3. Tests: new jest tests; never edit existing assertions. 4. Check: cd mobile && npx jest, then
  node tests/run.js from the root (background, ~10 min); report real numbers. 5. Commit and push
  only to <branch>; no deploys, no paid services, no real user data. 6. Write handoff/lanes/L<n>.md
  (what, files, checks, notes for the lead). Do not ask the owner questions."
  Add the lane to the table in PARALLEL.md first, with the files it owns; two lanes must never own
  the same file.
* **Choose the model per lane (owner asked for the most cost-efficient fit):** Opus only for the
  lead and for logic shared with the web (anything touching index.html, packages/core, the
  generator, the glass shader). Sonnet for a screen or UI piece built on existing code, and for
  tests and docs. Haiku is not used: rework costs more than it saves. Leave `effort` unset unless
  the owner names a level.
* **Steer or stop:** `send_message` to a session to correct it (it treats your message as a peer's
  note, not the owner's); `interrupt_session` if it is going wrong; `archive_session` once its
  branch is merged.
* **Check in without polling:** `send_later` (about 60 minutes) to remind yourself to review the
  lanes. Never sleep-loop.
* **Codex** is run by the owner from their own Codex account, not by you. If a lane suits it
  (documents, isolated files), write its prompt for the owner to paste, the same shape as above,
  on a `codex/<topic>` branch.
* Good next lanes once L1-L3 are merged: L4 accessibility pass (every screen, so start it only when
  no other lane owns a screen), L5 finish/grade screen polish and the end-of-cycle review on the
  phone (after L0 lands the logic), L6 the N5 design pass, L7 Apple privacy manifest in app.json
  from Codex's L3 documents.

### 2. How to merge a lane (lead only)
1. `git fetch origin <lane-branch>`; `git diff claude/native-mobile...FETCH_HEAD --stat`. Reject
   (ask the lane to fix) any change outside the lane's files in PARALLEL.md, any edited assertion
   in an existing test, any secret, any invented business detail.
2. Read the diff properly: does it match the web app (index.html is the source of truth)?
   Does it use `packages/core` rather than copying maths?
3. `git merge --no-ff FETCH_HEAD` into `claude/native-mobile`; then `cd mobile && npx jest`
   (121 tests passed before the lanes) and `node tests/run.js` from the root (362 specs passed
   at a9d7ba5; takes ~10 min, run it in the background). Only push if both pass.
4. Add the lane's result to this file and to the review center (`review/data/reviews.js`, next id
   after R19, with BROWSER PREVIEW shots made by `tools/native/preview.mjs`; never call a browser
   shot an iPhone screenshot).

### 3. L0: the end-of-workout finish and grade on the phone — BUILT (6 Dec, evening)
* `index.html`: the part of `finishWorkout()` after the session enters the log is now its own
  function, `settleSession(sessObj)` (records, stalls, progression, on "auto" the cuts, plan sync,
  raises and rep stretches, flags, the grade, the cycle; returns cycleFinished). The code inside
  is unchanged and in the same order; finishWorkout() calls it. This changes the WEB file too
  (pure refactor, no behaviour change; on `claude/native-mobile` only, not on the dev branch or live).
* `tools/native/extract-engine.mjs`: roots `settleSession`, `sessVolume`; two new cuts,
  `askConfirm` (default: Promise.resolve(false), so a load that looks wrong is NOT written) and
  `flushHeldCycleReview` (default false: a held end-of-cycle review stays pending on the phone;
  the web shows it next time it opens). Engine is now ~11.5k lines (was 5.8k).
* Phone: `mobile/src/lib/workout.ts` `settle(state, session)` runs it on a copy;
  `AppState.finish()` stores the settled state and returns the session id; `workout.tsx` replaces
  itself with the new `mobile/src/app/finished.tsx` grade card (grade + points, what cost most,
  section grades, records today, next time per lift with "Written into your plan" on auto, loads
  taken down, plan brought up). Registered in `app/_layout.tsx`.
* Proof: `tests/specs/finishparity.mjs` (REQUIRED): web settleSession in Chromium vs the engine in
  Node, same state and seeded ids, on "ask" and "auto": the WHOLE state is identical; plus it did
  real work (grade B, 5 verdicts, 3 record sets) and the web's own Finish button settles the same.
  `mobile/__tests__/finish.test.tsx`: 3 tests (settle on a copy; ask writes nothing, auto writes
  the raise; Finish → grade card → Done). Jest 124 pass.
* NOT done yet (next L0 or a lane): the web's celebration animation and the end-of-cycle review
  screen on the phone (host `flushHeldCycleReview`); the yes/no sheet for an odd-looking load
  (host `askConfirm`); per-side pairs and supersets in native sessions; native sessions do not yet
  copy every plan field the web copies at Start (setReps, setLoads, setPcts, warmups, sideMode...,
  see index.html planEntry and coach.ts PLAN_FIELDS), which can make a native grade differ from a
  web-logged one for waved/percentage plans. Web bug noticed, NOT changed: finishWorkout calls
  learnGymKit(sessObj) before it sets sessObj.gymId, so learnGymKit always returns early.
* The finish screen has not been seen on an iPhone. Browser preview: not yet made.

### 4. After that (in order)
1. Merge L1, L2, L3 as above.
2. Accessibility pass over every screen (VoiceOver labels, larger text, contrast) once lanes are in.
3. N5 design pass; N6 compliance (privacy manifest in app.json, review of Codex's documents).
4. Waiting on the OWNER, not you: reviews R16-R19 in the review center; whether the new glass
   shading (box fix included) goes to the web dev branch and later the live site; the Apple
   Developer membership ($99/yr, needed for TestFlight/App Store); rolling over the Cloudflare key;
   the research-worker deploy. Ask one question at a time, with a picture.

### 5. Latest finished work (for context)
* a9d7ba5: the box's flat faces no longer get a purple/olive wash (film weighted by curvature, box
  only); glassoriginal box colour range 0.25-0.6x with the reason in the spec. See "Fourth pass" below.
* 34fdad1 / e47c457: live GPU glass on History, Settings, Workout, shaded like the original X.


## LIVE SITE: WHICH BRANCH GITHUB PAGES PUBLISHES (read before any release)

GitHub Pages builds the live web app from **`claude/element26-pdf-importer-timl9t`**, NOT `main`
(confirmed from the "pages build and deployment" runs, 2026-12-06). A release merged to `main` is
not live until that branch is fast-forwarded to it. Release 2026.12.06.1 (the "Element 26 is moving"
announcement, fe67790) sat on `main` unpublished until 2026-12-06, when the owner approved a
fast-forward; that Pages build succeeded. Owner approval is required for every such push. Long term
the owner may switch Settings › Pages › Branch to `main`.

## N4 — LIVE GLASS ON THE PHONE (6 Dec 2026, branch `claude/native-mobile`)
Owner asked for the liquid shapes to be "majorly enhanced" now the app is native: smoother, never lagging, higher quality.
* **What changed.** History and Workout (torus) and Settings (rbox) now draw the web's live glass on the GPU with Skia instead of a clip / plain word (D-020 screens). Today, rest day and Plan keep their pre-rendered clips (D-020); they were checked and are already true 60 fps renders at 1170 px wide (each frame is a real pose, not a cross-fade), so they were not re-rendered. The Settings clip was removed from the phone app (2.7 MB); the web keeps it.
* **The shader is generated, not re-typed:** `tools/native/extract-glass.mjs` turns `glass/glass3d.js`'s GLSL into SkSL by seven exact rewrites, and copies the looks, shape types, poses and `live3dPlace` from `index.html` into `mobile/src/ui/glass/glass.generated.ts`. Re-run it after any change to the web glass; `--check` fails if stale.
* **Motion:** `mobile/src/ui/glass/motion.ts`, a worklet port of glass3d.js's loop (drag turns, flick decays to 18%/s, tap wobble, idle turn) plus the governor (render scale 1/.85/.7/.55, then every 2nd/3rd frame, then calm; never steps back up). One deliberate difference from the web: no allowance for skipped frames, because Reanimated's frame callback runs every refresh.
* **Drawing:** `mobile/src/ui/glass/GlassCanvas.tsx`. Word drawn once by Skia Paragraph; the glass on its own transparent canvas (uTr=1), uniforms in a shared value set on the UI thread by `useFrameCallback`; pauses off-focus; Reduce Motion = still but draggable. Pan gesture with manual activation fails unless the touch lands on the shape. `GlassHero.tsx` falls back to the plain word where Skia is missing. `app.json` sets `CADisableMinimumFrameDurationOnPhone` so a dev build can run at 120 Hz.
* **Proof:** `tests/specs/nativeglass.mjs` (REQUIRED): every shape, web WebGL vs phone SkSL in CanvasKit, 0.00/255 mean difference; the transparent-layer composite also 0.00 (control without the word underneath: 16–28/255, so the check can fail). `mobile/__tests__/glassmotion.test.ts` (8 tests). Jest mocks GlassCanvas (`jest.setup.js`). 116 phone tests pass. `tools/native/preview.mjs` now loads CanvasKit so browser previews show the real shader, reaches tabs by tapping (deep links land on Today because tabs are guarded while loading), and has a `history-dragged` shot that checks a drag changes the glass and that it is still when untouched.
* **Second pass, same day: Workout, and the web's figures.** The live heroes now follow the web's layout (`mobile/src/ui/glass/figure.ts`, ported from the `.dg-num` CSS and `glass/layout.js` band heights): History's hero is the session count (min(300, (w-20)/digits*1.55) px, 96 down, -10 left; caption screen-reader only), Workout's is the elapsed clock (`workoutElapsed` port, centred, smaller past an hour) with the torus, Settings keeps "settings." (the web says "you." at a size for four letters). A `.dg-top`-style row names the screen. Deliberate difference: on the web the Workout ring floats over the first card with pointer-events off; on the phone it stays in its band so it cannot take that card's taps. Tests: `__tests__/glassfigure.test.ts` (5), app test checks the workout clock hero; 121 phone tests pass.
* **Third pass: THE SHADING IS THE ORIGINAL X's (owner: "the shading is off, look at the original X, that should be the shading for all shapes").** `glass/glass3d.js` gains `uniform float uO`; LOOKS.xmatch has `o:1`, which switches to a line-for-line port of `tools/glass/clear.py` `clear_shade()` + `render_clear_hero()` (style A-bubble): its `_env` studio (`envO`, in the Python's y-down axes via `fl()`), Fresnel .04, reflections x3.4 with a 15% wavelength split, rim light ^3 x.85, rainbow fringe ^3 x.66 cycling with angle, body film .1, caustic crescent .7, inside-back-wall reflection x3.6, glints ^500, filmic 1-exp(-1.1x), the TIR band; transmission lands each colour (1.325/1.35/1.375) on the page plane 2.2 tube-radii behind the shape, measured from where an unbent ray lands, trapped light reflects on as the Python's refract() does, and the page is softened (5 taps ~1.4 px); the camera is ~1500 px away as clear.py's eye. Other looks are untouched (looks lab). rbox's rest pose is now the original Settings hero's tilt (index.html LIVE3D_POSE). Proof: `tests/specs/glassoriginal.mjs` (REQUIRED) compares ring/capsule/box against fixtures drawn by the original renderer (`tests/fixtures/glass-original/make.py`, needs scipy): difference 34/24/46 of 255 (old look 66/46/65), colourfulness and brightness within bounds; the old look must fail. This changes the WEB's live shapes too (same file); it is on `claude/native-mobile` only so far, not on the dev branch or the live site.
* **Fourth pass: THE BOX (owner: "fix the box shaders, do whatever is recommended, I like the shader").** The film colour comes from the viewing angle alone, so each flat face of the box got one wash of purple/olive (the original renderer's box does the same). On the box only (TY==3) the film and the rim's colour are now weighted by how much the surface curves there (`ed`, from the SDF: the second-largest of max(|p|-.46,0)), floor 12%, so the rainbow stays on edges and corners and faces are clear and smoky; the inside-back-wall reflection is x.45 on the box (its flat back wall mirrored the whole studio). Ring, capsule, X and the rest are unchanged (their glassoriginal figures are identical). glassoriginal: the box's colourfulness range is now 0.25-0.6x the original's (was 0.5-1.4x), reason written in the spec; box now difference 48.3, colourfulness 8.8 (original 25.6), brightness 78.1 (original 81.6). The previous box (17.0, 0.66x) would fail it. Before/after: review/shots/R19-box-fix.webp (browser preview, not an iPhone).
* **Not verified:** anything on a real iPhone (smoothness, heat, frame rate, scroll-beside-the-shape). Review item R19.

## N4, FIRST SLICE — WORKOUT CARDS ON THE PHONE (6 Dec 2026)

`mobile/src/lib/coach.ts` hands the engine the phone's workout in the web's `S.active` shape and
returns, per card: the Beat line (the web's `overloadTipHTML`, turned into native text by
`mobile/src/lib/richtext.ts`), the warm-up ramp, PRs per set, the rest window. Proof:
`tests/specs/nativecoach.mjs` (REQUIRED) has the web start three scripted workouts with its own
`startWorkout()` and records every card to `packages/core/test/coach-answers.json`;
`mobile/__tests__/coach.test.ts` must match all 19 cards. Review item R18 shows the screen.
Next in N4: end-of-workout grade, Record Book screen, cycle strip on Today.

## N3 DONE — THE NATIVE ENGINE IS THE WEB APP'S OWN CODE (6 Dec 2026)

`node tools/native/extract-engine.mjs` writes `packages/core/src/engine.generated.js` from
`index.html` (targets, warm-ups, rest, records, PRs, grades, stalls, deloads, today, cycle).
**Never edit the generated file.** After changing `index.html`, rerun the generator. If answers
changed on purpose, rerun `node tests/specs/engineparity.mjs` with `E26_WRITE_GOLDEN=1`.
Proof chain and limits: `docs/native/ASSESSMENT.md` section 3.1. N4 screens should call
`createEngine()` from `@element26/core` instead of porting logic by hand.

## SERVER FIX DEPLOYED — 6 Dec 2026, late night (owner approved)

The account service (`element26-accounts`) now runs `proxy/accountworker.js` from
`claude/native-mobile`: full account deletion, Origin is no longer used as identity (the
native app sends none), sign-in check and global sign-up limits, report size cap. Deployed
version `81cdfcf8-a3ff-4dbe-8c57-94c61a8cf9f1`, live-checked with a throwaway account
that was then deleted. Details, results and rollback: `docs/native/SERVER-SECURITY.md`.
**`main` still has the old `proxy/accountworker.js`.** It will reach `main` when the native
branch is merged. Until then, never deploy the account worker from `main`: that would undo the fix.
Cloudflare access for deploys: environment "Element 26 (Cloudflare deploys)", with a network
secret for `api.cloudflare.com` (use `CLOUDFLARE_API_TOKEN=proxy-injected`).

## LATEST — 6 Dec 2026, night (read first)

### Live site: which branch GitHub Pages publishes
GitHub Pages builds the live web app from **`claude/element26-pdf-importer-timl9t`**, NOT `main`
(from the "pages build and deployment" runs). A release on `main` is not live until that branch is
fast-forwarded to it. Release 2026.12.06.1 (the move announcement, fe67790) sat unpublished on `main`
until the owner approved a fast-forward on 6 Dec; that Pages build succeeded. Every such push needs
the owner's approval. The owner may instead switch Settings > Pages > Branch to `main`.

### Copy: no AI-sounding text, web and native (decision D-021)
- Owner asked for an "anti-slop" skill for all app text. Chosen checklist: **humanizer**
  (github.com/blader/humanizer, MIT, v4.0.0, based on Wikipedia's "Signs of AI writing").
  Installing skills from this session was refused by the safety classifier; the owner can add it to
  their Claude settings. The rules a program can check live in `tools/copy/tells.mjs`
  (dash joints, stock AI words, not-X-but-Y contrasts, chat residue), shared by web and native.
- Voice approved by the owner in review R15: plain, short sentences, colons/full stops instead of
  dashes, no staged contrasts. Facts and numbers never change in a copy edit.
- Web: pass 1 (Today, Workout, first run, move notice, R15 approved), pass 2 (other main tabs,
  R16), pass 3 (252 edits across the rest, R17 + `review/copy-pass3.html`). Guards:
  `tests/specs/copytells.mjs` (rendered screens) and `tests/specs/copystatic.mjs` (all ~5,349
  strings via `tools/copy/extract.py`), both in REQUIRED. Excluded on purpose: the four AI-reader
  prompt functions, code comments, `${}` expressions.
- Native (`claude/native-mobile`): `mobile/__tests__/copy.test.tsx` renders every screen and scans
  every string in `mobile/src`. Stale line to fix when units move native: "Change units in the web
  app for now".
- Not done, needs owner approval to deploy: the Research tab's paper summaries are written by an AI
  on the research Worker (`proxy/research-worker.js` prompt). Its prompt should get the same style
  rules; that is a server deploy.
- Before writing ANY new copy: run `node tests/specs/copystatic.mjs`.

### Dev branch was merged with `main` (e237b65)
Conflicts were the dev side being a superset (live glass CSS, live3d spec). Also fixed: `sideall`
(unit conversion's per-side write declared, ratchet 10 -> 11 with the argument in the spec).

## NATIVE APP — 6 Dec 2026, evening (branch `claude/native-mobile`)

The owner asked for a real native app: React Native/Expo, built from Windows with no Mac,
iPhone first, then Android. It is being built on the branch **`claude/native-mobile`**, which
was started from `claude/magical-clarke-exdk0l`. Read **`docs/native/ASSESSMENT.md`** first:
architecture, migration inventory, blockers, costs, store compliance and the verification log.

**What exists on the branch:**

- `packages/core`: the web app's business rules, ported to TypeScript as verbatim ports.
  - `node --test test/*.test.ts` loads the ORIGINAL functions out of `index.html` and compares
    them with the ports on the fixtures.
  - **If you change a rule in `index.html`, change the port too, or these tests fail. That is
    the point.**
  - `tools/native/extract-splits.mjs` regenerates `src/splits.generated.ts`.
- `mobile/`: the native app.
  - Expo SDK 58, React Native 0.88, Expo Router; routes live in `mobile/src/app/`.
  - Screens: Welcome, Today, Workout, Plan, History, Settings (including in-app account deletion).
  - The SQLite key-value store holds the state; the keychain holds the account key.
  - Offline sync queue: `src/lib/sync.ts`.
  - Run `npx tsc --noEmit` and `npx jest --forceExit` (19 tests).
  - Bundles: `expo export --platform ios|android`.
  - This network blocks `api.expo.dev`, so install with `EXPO_OFFLINE=1 npx expo install <pkg>`.
- `tests/specs/nativesession.mjs` (in the `REQUIRED` list): the web app reads a session the
  native app wrote, using the golden copy in `tests/fixtures/native-session.json`.
- `START_HERE.bat`: the owner's Windows launcher. Cloud builds only start after the owner types
  YES. It has not been run on Windows.

**Rules specific to the native work, from the owner:**

- No paid accounts, purchases, legal agreements, cloud builds or store submissions without
  explicit approval.
- No invented company, address or support email.
- No monetization.
- No screenshots presented as device proof unless they came from a device.

**Not done yet:**

- Nothing has run on a real iPhone or Android phone.
- No EAS build has been run.
- The training engine (grading, suggestions, warm-ups, rest timer, stalls, cycle strip),
  Body, Research, live glass on Skia, reminders and store assets are all still to do
  (inventory: ASSESSMENT section 5).

**Open decisions:** N-01 to N-05, ASSESSMENT section 12. Ask the owner ONE at a time.
The Apple Developer membership (N-01) gates every iPhone build.

## UPDATE — 6 Dec 2026, after the owner's review (read this first)

* **The announcement IS LIVE on `main`** (release 2026.12.06.1, commit fe67790; full suite 350/350
  passed before the push). §3 below is history now. `MOVE_BY` "2026-12-14" was confirmed by the owner.
* Owner's review answers (feedback.json, recorded as D-017 and D-018 in `review/data/decisions.js`):
  R01, R02, R04, R09 approved as built; R03 A (as built); R06 A (keep the day artwork);
  **R07 A — add a publish step**; **R08 A — Body: summary first**; **R05 B — convert units
  properly**; R10 A+C; **R11 revise: "the shapes have to be very high quality and satisfying
  looking like the original X in the Today tab, also bring back the original X in the Today tab"**.
* Done since:
  - Today (and a rest day) show the ORIGINAL pre-rendered X again, even with live glass on
    (`glassSync` in index.html skips live glass for `today:*` and `rest`; `dgHeroHTML` always uses
    the art). `tests/specs/live3d.mjs` asserts this both ways.
  - Live glass shader (`glass/glass3d.js` `env()` and shading) relit to look like the X's studio.
    Review **R12** (`review/data/reviews.js`, shots `review/shots/R12-*.webp`) asks the owner if it
    is good enough: A keep live / B pre-rendered film everywhere / C keep tuning.
  - **R07 publish step**: `tools/build/build.mjs` → `dist/` (minified; 1.43 → 0.67 MB gzipped).
    `E26_APP_ROOT=dist node tests/run.js` drives the built copy. NOT wired to deployment — that
    is a production change needing owner approval. See `docs/PUBLISHING.md`.
    (A full-suite run against dist was started; check/redo it.)
* **R05 unit conversion: BUILT** — `convertLoads`/`switchUnitsConverting`/`undoUnitSwitch` in
  index.html (after `inKg()`); spec `unitconvert`; `gympref` updated to assert "convert".
  Follow-ups: offer the standard equipment set after a switch; a sync/merge guard using
  `session.unit`. See `docs/UNIT-CONVERSION.md`.
* **R08 Body summary-first: BUILT** — `bodySectionOrder()` cuts the page after the map, adds
  "Things to know" (max 3, `bodyKnowRows`) and a `<details data-body-all>` "See all details".
  New section slot "notices". `window.E26_BODY_FULL = true` draws the old page. Spec
  `bodysummary`. **Test harness change:** `tests/specs/_e26.mjs` wraps `chromium.launch` so every
  page starts with `window.E26_BODY_OPEN = true` (details open) — the many Body content specs
  read text that would otherwise be hidden. Owner review: **R13**.
* Glass (D-020, supersedes D-019): original pre-rendered art on Today, Plan, Research, Body
  (`GLASS_CONFIG.prerendered`); live shapes elsewhere in look `xmatch` (`GLASS_CONFIG.live3dLook`). Waiting on the owner: R13 (Body summary). Offered next: shape versions (live X arms are short and bulbous vs the original long tubes).
* Next: Task #12 A+C screens (5 tabs, prism rim), starting with Today — but Today's hero stays
  the original X (D-017). Then the follow-ups above. Run the FULL suite before any merge request.

## 0. Rules from the owner (non-negotiable)

* **Never merge or push the redesign to `main`** without the owner's explicit approval. The owner
  wants to review everything first in the review center ("don't make it live for users, I should
  be able to review all this stuff").
* The **only** thing the owner approved for `main` is the move announcement + Contact support
  ("push the announcement now"). See §3.
* Work on branch **`claude/magical-clarke-exdk0l`** (the dev/review branch). Keep experiments
  isolated (in `design/`) so they cannot break the working app.
* Never modify real user data in tests. No destructive DB changes, no paid services, no public
  deploys, never expose backend secrets to the frontend, no destructive security testing.
* Never claim something is tested/fixed/verified unless you actually ran the check. Report test
  failures honestly with their output.
* Do not silently change the meaning of existing metrics.
* When a test breaks because of an intentional design change, keep real regression protection;
  do not just loosen assertions until it passes.
* The owner writes fast with typos; read for intent. Ask one question at a time, with a
  screenshot, when a decision is genuinely theirs.

## 1. What the app is

* Single-file PWA: `index.html` (~67k lines: HTML + CSS + JS), service worker `sw.js`
  (cache-first; **its `VERSION` must change or phones never get the update**).
* Glass layer: `glass/` (`GlassScene` pre-rendered video/overlay heroes, `layout.js`) and the new
  live WebGL engine `glass/glass3d.js`.
* Versioning (`docs/versioning.md`): `APP_VERSION` (index.html ~line 8880), `NEWS_FOR`
  (~66984) and `sw.js` `VERSION` (line 35) must be the **same** string `YYYY.MM.DD.N`, and `NEWS`
  (right after `NEWS_FOR`, entries `{k:"title", s:["sentence", ...]}`) gets an entry. The
  `version`, `news` and `navresearch` specs check this.
* Tests: `node tests/run.js` runs all ~350 specs (takes ~30+ min); `node tests/run.js a b c` runs
  named ones. `tests/run.js` has a `REQUIRED` list — every spec named there must exist.
  Playwright/Chromium specs are in `tests/specs/*.mjs`, helper `tests/specs/_e26.mjs`.
  Notable rules: `cssdupe` (a CSS class may be defined in one section only), `spin` (glass shapes
  ≥150 px).

## 2. State of the dev branch `claude/magical-clarke-exdk0l` (latest commit 82b9874 + this file)

Done and pushed:
* **Review center** `review/`: `index.html`, `reviews.js` (questions R01–R11, each with
  screenshots in `review/shots/`), `decisions.js` (decision log D-001…D-016, `open_questions`),
  `serve.mjs` (local server on port 2626), `Start-Review.bat`.
* **Start-Review.bat** (updated): when Git is installed it runs
  `git fetch origin claude/magical-clarke-exdk0l`, creates/updates a worktree `.review-latest`
  at that commit, and serves *that*, so the owner always sees the latest work. Without Git it
  serves the local folder. `.review-latest/` is in `.gitignore`.
  **Owner action needed once:** their local copy still has the OLD bat, which cannot update
  itself. They must pull/download this branch once (e.g. `git fetch origin
  claude/magical-clarke-exdk0l && git checkout claude/magical-clarke-exdk0l`, or download the
  branch ZIP from GitHub). Tell them this plainly. Possible improvement: make the bat also work
  without Git by downloading the branch ZIP from
  `https://github.com/ichbleibhier/showcasee26/archive/refs/heads/claude/magical-clarke-exdk0l.zip`
  with PowerShell `Invoke-WebRequest` + `Expand-Archive` (only if the repo is public; otherwise
  Git is required). Also consider adding R12+ questions for the live-glass build so the review
  center reflects the newest work.
* **Three design directions** (isolated prototypes) `design/directions/` — `a.html` Gallery,
  `b.html` Liquid, `c.html` Coach, `ac.html` the chosen A+C combo; `data.js` generated from a
  real fixture by `extract.mjs` (timezone America/Chicago); screenshots in `shots/`.
  Write-up: `docs/REDESIGN-DIRECTIONS.md` (read it — §6 and §7 are the decisions).
* **Owner decisions:** D-014 direction A+C; D-015 build it but **keep the 5 tabs**, make shapes
  "amazing and satisfying", **keep the rainbow (prism) highlight rim around buttons etc.**;
  D-016 **live 3D glass shapes everywhere**.
* **Live glass engine** `glass/glass3d.js` (WebGL ray-marched SDF shapes: jack, star, torus,
  rbox, capsule, links, blob; refraction with dispersion; drag/flick/tap; auto quality degrade;
  pauses off-screen; still frame under reduced motion). API:
  `Glass3D.create(canvas,{transparent,pointerTarget,skip,bg(ctx,w,h),shapes:[{type,x,y,size,tiltX,tiltY,tiltZ,idle}],paused,adapt})`.
  Shape lab: `design/shapes/index.html`.
* **Live glass in the app** (index.html, just before `glassSync`): `LIVE3D`, `live3dOn()`,
  `live3dSync(stage,key)`, placements per tab (`today` jack, `history` torus, `body` capsule,
  `program` links, `research` star, `sync`/settings rbox, `workout` torus, `rest`/`move` blob).
  Hero word stays real text; a copy is drawn into the texture. Numbers kept out from under the
  glass. Fallback to the old pre-rendered layer with no WebGL, `GLASS_CONFIG.live3d === false`,
  or `window.E26_NO_LIVE3D = true` (the ten older glass specs set this flag on purpose).
  Spec: `tests/specs/live3d.mjs` (49 checks, passing).
* **Not verified:** live glass on a real phone (battery/FPS). Only measured in a software renderer.
* **Full suite on the dev branch:** last run was stopped at 105 specs ok, 0 failures, not
  completed. **Re-run the full suite** and fix anything real.

## 3. The announcement release to `main` — DONE: on `main` (fe67790) and LIVE since 6 Dec (see LATEST above)

The owner approved pushing ONLY the move announcement + Contact support live. It is prepared as
5 patches on top of `origin/main` (2b00f65) in `handoff/announce-only/`:

1. Announce the move to the App Store and Google Play; Contact support in Settings
2. Move announcement as a liquid-glass screen
3. Specs: require movenotice (volpairs is not on this line)
4. Move announcement: glass shapes at the size every scene keeps
5. Release 2026.12.06.1 (APP_VERSION, NEWS_FOR, sw.js VERSION all "2026.12.06.1"; NEWS has two
   entries "Element 26 is moving" and "Contact support")

Recreate it:
```
git fetch origin main
git checkout -b announce-only origin/main
git am handoff/announce-only/*.patch   # run from a checkout that has the handoff folder; copy it first
```
The move deadline `MOVE_BY` is **"2026-12-14"** — **confirmed by the owner** (6 Dec 2026).

Update 6 Dec: the 3 failures below are fixed in a 6th commit (patch 0006): the release had
*replaced* the NEWS list instead of prepending (news needs ≥9 sections; licence matched text in an
old NEWS entry), and navresearch got the dev branch's wait-for-intro fix. The 5 named specs pass;
a full-suite run on the release branch was started — check its result before pushing.

Last full-suite run on that branch (it was partly before patch 5): **3 of 350 failed**:
* `licence` — "what is the app's own is separated from it" [false]. Probably the new
  Contact-support/announcement code or glass files not listed in the licence/attribution
  section. Investigate `tests/specs/licence*.mjs` and fix properly.
* `navresearch` — "tapping it opens Settings" got `{"tab":"today","h1":"today"}`. On the dev
  branch this was fixed by waiting for the intro (`!INTRO_RUNNING`) before tapping the gear, and
  the move notice (which opens on its own) may also cover the gear — close it / mark seen in the
  test setup, or make sure it does not block. Port the dev-branch fix.
* `news` — "every section in NEWS is rendered :: 2 of 2". Likely related to the version bump being
  applied mid-run or the NEWS format; re-run after patch 5, then inspect `tests/specs/news*.mjs`.

Only when `node tests/run.js` passes fully (and at least `version news navresearch movenotice
licence` pass), push: `git push origin announce-only:main` (fast-forward). Then tell the owner
exactly what went live and that the redesign is still only on the review branch.

## 4. Remaining work (in order)

1. Finish §3 (fix 3 failures, confirm date with owner, push announcement to main).
2. Re-run the full suite on `claude/magical-clarke-exdk0l`; fix real failures.
3. Make sure the owner can run the new `review/Start-Review.bat`; add review items for the live
   glass build (screenshots in `review/shots/`, entry in `reviews.js`, decisions in
   `decisions.js`).
4. **Task #12 — build A+C into the app** on the dev branch, keeping **5 tabs** and the
   **prism/rainbow rim** (`--prism`) on buttons. Screen by screen, starting with Today, using
   `design/directions/ac.html` as the reference (Coach language, Gallery editorial style,
   beginner-friendly: plain words, glossary for RPE/volume/deload/e1RM, one big Start button,
   "last time 35 × 10 — try for 11", effort asked as "how many more could you have done?" but
   stored as RPE). For each screen: before/after screenshots into the review center, keep
   existing specs meaningful, no merge to main.
5. **Task #10 — unit conversion investigation** (kg/lb: store unit per session; do not change
   existing numbers' meaning). Prototype copy "Changing this converts everything you've logged"
   is not real yet.
6. Measure live glass on a real phone (or ask owner to); tune `adapt`/pixel ratio if slow.
7. Keep `docs/REDESIGN-DIRECTIONS.md` and this `handoff/HANDOFF.md` updated as you go.

## 5. Handy commands
```
node tests/run.js                       # full suite (long)
node tests/run.js live3d version news   # selected specs
node review/serve.mjs                   # review center at http://localhost:2626/review/
```
