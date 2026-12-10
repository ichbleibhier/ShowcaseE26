# ELEMENT 26: shared state for whoever leads (updated 8 Dec 2026, ~19:10 UTC)

>>> 10 Dec ~02:45 UTC: lead = session_01DDE6rdQaZ9dud344WkWP3q. LIVE + native-mobile = 8bfdb0e (Body T3 + version 2026.12.10.1 "beta", phone 0.9.0 beta; released 03:40, gate 396/396 web, 630/630 jest). Staging = 8bfdb0e + handoff docs. No lanes running. Next owner question: App Store prep (NEW-LEAD-PROMPT §8 #2).
>>> 10 Dec ~02:05 UTC: NEW LEAD TAKES OVER. Read handoff/NEW-LEAD-PROMPT.md first; it is newer than this file. <<<

LEAD NOW: session_01VNSYhtrTDt9zCL42VdryTo (took over 18:50 UTC from session_01DDE6raLf5KYzUg2gFbYPyB, out of usage).
The old lane sessions (session_01DDE6...) are on another account and cannot be reached; lanes were restarted
under the new lead (ids below).

Read this, then your own file (TAKEOVER-CLAUDE.md or TAKEOVER-CODEX.md). Where this disagrees with
older parts of handoff/HANDOFF.md, this wins. Keep this file current and push it after every merge.

## The project
- Repo `ichbleibhier/ShowcaseE26` (PUBLIC). Web app = `index.html` (one-file workout PWA, ~80k lines).
  iPhone app = Expo in `mobile/`. Shared engine = `packages/core/src/engine.generated.js`, GENERATED from
  index.html by `tools/native/extract-engine.mjs` (ROOTS + CONSTANTS lists). Never hand-edit it.
- Proxies (Cloudflare Workers) in `proxy/`: accountworker.js (accounts, sync, coach shares),
  gemini-worker.js (AI plan reader), research-worker.js. WARNING: Cloudflare "Workers Builds" rebuilds
  element26-gemini from pushed branches (seen on claude/native-staging pushes), so any push that changes
  proxy/gemini-worker.js can go live. Owner was asked to limit builds to `main` (not confirmed done).
- The owner is not a developer. Plain short sentences. One question at a time. Record every answer in
  docs/native/OWNER-DECISIONS.md (latest: #24).

## Branches
- `claude/native-mobile` = 4a060eb (9 Dec ~06:30; see HANDOFF top for the evidence). `claude/native-staging` = 4a060eb + handoff. Lane BD (Body tab redesign, session_01VNSYhsYvW5NiDqqVbD7YCh, claude/body-redo) running: mockups first. Lanes WR and QP done (merged; QP store docs 3a40719 pending merge); LS paused. Owner said yes to the web release 9 Dec.
- `claude/native-staging` (older 2d3f0c4: + FW lane (bw+, plates, add/move/travel, gym start check, rest drop; voice not built, needs own build = owner question); jest 82/623, tsc, core tsc, engine; full web gate running. KNOWN: reminderparity.mjs:113-114 pins the old phone soreness gap -> needs owner OK to move to 'phone == web, whole list'. native-mobile = eb7ee9d (full gate green: web 390/390, jest 68/546, tsc, engine). Before: 9f0266b: + RB f8124c5 (web Finished 'Got it' rim + owner shots); before it 42bf969 = FG batch 2; 2a49ae0: + FG batch 1, RB, AS rest-days-only; jest 77/600, tsc; full web suite
  on newest not yet run. Older head 2440f89 = AS + its follow-up; fd08872 = AS merged; phone gate green 68/546, tsc, core 19/19, engine; full web suite running. Before it: 70824ca = RW merged): merge target for all work. FULL GATE GREEN on 70824ca
  (web 386/386 specs, jest 67 suites / 538 tests, tsc clean, engine current).
- `claude/native-mobile` (34068e5 = RW + AS + follow-up; full gate green 8 Dec ~23:59 UTC: web 386/387 with altadd
  (load-sensitive) passing alone, jest 68/546, tsc clean, engine current): the GATED branch. Fast-forward only after a full gate passes on the
  exact commit. The owner updates the iPhone from it.
- LIVE WEB SITE = GitHub Pages from `claude/element26-pdf-importer-timl9t` = e6325b7, release 2026.12.09.1 (published 9 Dec ~13:05 UTC, owner yes). `main` is still fe67790 (left alone: worker-build risk).
  Never push there or to `main` without the owner's explicit yes.
- The full gate (run on the exact commit, in a clean worktree):
  `node tests/run.js` then `cd mobile && npx jest && npx tsc --noEmit` then
  `node tools/native/extract-engine.mjs --check`. Last results: web 3a5cd93 all pass (WEB EXIT 0, EX
  EXIT 0); phone 9b65890 jest 64 suites / 506 tests, tsc clean. Staging after 3a5cd93 is phone-gated
  only; run the full web suite on the newest staging before fast-forwarding native-mobile.
  Load-sensitive specs: redesign5, specui (rerun alone before calling them broken).

## Binding rules (owner)
- Never deploy, push to main or the live branch, or start anything paid (Apple membership, EAS builds,
  paid APIs, domain purchase) without the owner's yes.
- Never modify real user data; no destructive database changes; never expose secrets; never ask for
  the ADMIN_TOKEN in chat; never silently change what a metric means.
- Never claim something is tested unless you ran it and saw it pass.
- Lanes never edit existing test assertions. Exceptions: owner-approved visual-spec moves under
  decision 17 and Gym-mode moves under decision 20, each logged old -> new in HANDOFF.
- Never `git add -A`; never commit node_modules. No AI model names in commits, code or docs.
- Today page stays as it is (phone hero locked by mobile/__tests__/herolock.test.ts).
- Send the owner labelled before/after screenshots and be honest about how much changed.

## The design (binding): "Editorial + liquid shapes" on every screen except Today
Flat #0a0a0a; cream ink #ebe6dc / #bdb7ac / #8c877e; hairlines #262421; green #9fd8b8 only for done
and new best; heavy lowercase display words ending in a full stop (Inter Display 800, -0.065em); big
tabular numbers; hairline rows, not a card per item; one cream primary button per screen; sentence
case; plain real copy; real refractive glass shapes per screen. Must not look AI-made. Gym mode is the
only workout view (decision 20). Reference: docs/native/redesign/editorial/.

## Work in flight (Claude lane sessions under lead session_01VNSYhtrTDt9zCL42VdryTo; branch -> state)
- WB `claude/workout-bugs` (Opus, session_01VNSYhsKuAb64p8iQevJfGb, restarted 18:51; the earlier session
  pushed nothing): owner's iPhone bugs 8 Dec (docs/bugs/2026-12-08/): belt weight that cannot exist
  (bw+16.4), "The load is wrong here" must speak belt and Apply must work, predict weights for a dumbbell
  variant of a known lift, overlapping workout layout. Decision 23 (beltAdd on the plate grid; bwauto.mjs
  belt moves approved, logged old -> new). Prompt handoff/lanes/WB-prompt.md. HIGHEST PRIORITY.
- AS `claude/adaptive-schedule` (Opus, session_01VNSYhqxXGcDEVaTckJ1DqN): MERGED fd08872 (missed-workout
  offer web + phone, Settings > Your week, week closes Sunday, schedLog union sync, reconcile dry run; legacy
  repair OFF, SCHED_RECONCILE_LEGACY=false, reversible). Lead: >2-week repairs skip calibration. Follow-up MERGED 2440f89
  (phone Your week in the editorial look; every repair skips calibration so the revert stays exact). Lane done. Owner questions (ask one at a
  time): (1) missed card under Today's start button on training days, or rest days only? (2) weekly review as a
  line in Settings > Your week, or its own screen / Monday reminder?
- LS PAUSED by the owner 9 Dec ~00:10 UTC ("stop the launch site for now I'll work on that later"); work stays on
  claude/launch-site, not merged. Do not restart it until the owner asks.
  Was: LS `claude/launch-site` (Sonnet, session_01VNSYhsZN3UwXJVQo12uw87, restarted 18:51; the earlier
  session pushed nothing): the getelement26.com launch site in launch/, owner's uncommon skill
  (ichbleibhier/uncommon-), site-dist build, docs/launch/DEPLOY.md. Live only after the owner connects
  Cloudflare Pages and says yes. First version f3dca81 reviewed; then the OWNER asked for a truly
  interactive 3D site like a scroll-driven product site (decision 24 addendum): persistent photoreal or
  bubble-look glass object (Blender / three.js / tools/glass), HUD overlays, physics, configurator. Hero = RS bake;
  log plate baked with tools/site/render_plate.py (A/B vs app plate matched, 70005fe). Now baking every plate
  size (lb + kg) so bar/belt/configurator compose any load; three.js only if still needed. Owner has v2 videos.
- FG first batch MERGED 2f8cee0 (Today soreness/weigh-in rows, fix a past session, lift chart, tour, plan
  share, soreness reminder with the owner-approved reminders.test.ts:164 move; text size = follows iOS by design;
  jest 73/577, tsc, core 19/19, engine 1241 names; full web suite on 2f8cee0 not yet run). Batch 2 MERGED a6c6cd9:
  research picks (exById stub, web behaviour unchanged; making that signal real = owner decision), full
  EX_LIBRARY in the builder, Low Power Mode stills (NEW dependency expo-battery: the next iPhone build needs it).
  Lane FG DONE. jest 77/600, tsc, core 19/19, engine 1247 names.
- FG `claude/features` (Opus, session_01VNSYhrbhA9HDrS4Mun2Uvs, started 20:05 at the owner's request "make a lane
  for all the features that need to be added"): re-audit FEATURE-GAPS, then build the missing features outside
  the workout screen (prompt handoff/lanes/FG-prompt.md). WB MERGED 43e52c7 + its bw+ box fix (eb7ee9d; lead restored the tools guard in wblayout). WB's own full
  suite on fde1c21 390/390; lead's full web gate on eb7ee9d running; native-mobile still 34068e5.
- RB `claude/rainbow` (Sonnet, session_01VNSYhuRjxTLJHDfAu1RUsp): rainbow rim back (decision 26): ONE thin rim
  per screen on the main button only; spec moves dgfirst + rp1-editorial C.prism approved by the owner.
  MERGED (narrowed, da732f9) into staging; jest 590/590, tsc, rainbow + dgfirst pass. f8124c5 merged (9f0266b); owner shots sent 9 Dec. Lane RB done.
- Owner decisions 9 Dec: #25 soreness reminder on the phone (FG moves reminders.test.ts:164, approved);
  #22 follow-up: missed card on rest days only (AS MERGED 2a49ae0; lane AS done); text size on the phone = follows iOS (lead).
- Usage limit stopped every lane and the lead again ~00:30-05:05 UTC 9 Dec; all resumed 05:08.
- FW `claude/workout-features` (Opus, session_01VNSYhupxxqQitBtqbZ5NA1, started 00:03 9 Dec): phone workout
  screen: bw+ belt like the web, plate maths, add/reorder/travel, start check, Rest glass head, voice if free
  (prompt handoff/lanes/FW-prompt.md).
- RW web redesign: MERGED 70824ca (review fixes, Gym mode only #20, web glass heads; spec moves under
  #17/#19/#20 logged in handoff/lanes/RW.md, checked by the lead). It also puts the editorial tab bar on
  Today (todaylock.mjs: 0 pixels differ above the bar); show the owner.
- DM own domain: MERGED 426f8d3. Decision 24: launch site at getelement26.com/, web app at /app/.
  Still to switch: E26_SITE / SITE_URL to /app/ (shares.test.tsx pin needs owner OK).
- Done and merged: RK, RA2, RP1, RP2, RP3, PB, PI, CS, RS, RH, RM, DT, DM, RW, AS.
Usage limit stopped every lane and the lead ~20:10-23:55 UTC 8 Dec; all resumed 23:59. WB reviewed by the lead
(only spec move: bwauto 9.8 -> 10, decision 23, logged); merge when its full suite is green.
Lanes stop at the 5-hour usage limit; resume them with a short "continue" message after the reset.

## Merge checklist for a lane branch
1. `git diff --stat staging...lane`; read every changed test (no edited assertions except allowed moves).
2. testID / accessibilityLabel sets: nothing removed (`git grep -ohE 'testID=...' REF -- mobile/src`).
3. Merge in a clean worktree, run the gate, push staging, update this file and HANDOFF's top block.
4. Send the owner labelled screenshots for anything visible.

## Owner decisions still open (ask one at a time, in this order)
- Launch: when LS is ready, screenshots, then the owner sets up Cloudflare Pages (docs/launch/DEPLOY.md);
  live only on their yes. Then the app links to getelement26.com/app/ and the "we moved" page.
- Cloudflare: limit element26-gemini builds to `main` (owner's dashboard step).
- #11 release news; #3 v1 scope; store #1/#2/#4/#15 and [OWNER TO FILL] items; #12 glass shading;
  #13 research backfill + Cloudflare credential roll-over.
- AS's owner-level questions when it sends them.

## Still to build after the lanes
Self-host the web app's Google Fonts (IBM Plex, Instrument Sans; index.html lines ~45-58, 76762, 77054; sw.js FONT_HOSTS).
store/ docs say the phone lacks features it now has: refresh them.
Phase D (screenshot baselines + review-center entry per screen); FEATURE-GAPS items (first-run tour,
add exercise mid-workout, plate maths, session editor, text size); PB's
library.ts should use the engine's allExerciseNames; Rest has no glass head; quality pass
(accessibility, performance, offline, empty and error states, owner device checks); then TestFlight
and App Store (paid steps only with a yes); web release only with a yes.
