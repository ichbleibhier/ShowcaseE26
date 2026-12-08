# ELEMENT 26: shared state for whoever leads (updated 8 Dec 2026, ~13:05 UTC)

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
  docs/native/OWNER-DECISIONS.md (latest: #21).

## Branches
- `claude/native-staging` (head 7ca435d): merge target for all work.
- `claude/native-mobile` (5ff7b5f, full gate green 8 Dec: web suite + engine check, phone 66/523 + tsc): the GATED branch. Fast-forward only after a full gate passes on the
  exact commit. The owner updates the iPhone from it.
- LIVE WEB SITE = GitHub Pages from `claude/element26-pdf-importer-timl9t` (fe67790, same as `main`).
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

## Work in flight (Claude lane sessions; branch -> state)
- WB `claude/workout-bugs` (session_01DDE6rcPkfw8xfRyJ9yENm5): owner's iPhone bugs 8 Dec, screenshots
  in docs/bugs/2026-12-08/: belt weight that cannot exist (bw+16.4), "The load is wrong here" must
  speak belt and Apply must work, predict weights for a dumbbell variant of a known lift, overlapping
  workout layout. Prompt handoff/lanes/WB-prompt.md. HIGHEST PRIORITY.
- AS `claude/adaptive-schedule` (session_01DDE6rcuWKtAWWoTaUZKfcw): adaptive scheduling and missed
  workouts. Brief docs/native/ADAPTIVE-SCHEDULING-BRIEF.md, prompt handoff/lanes/AS-prompt.md. Stops
  after DESIGN.md for owner-level questions.
- RW `claude/redesign-web3` (session_01DDE6rdyvkwCKKpuSaqXxXc): web editorial redesign, review fixes,
  Gym mode only, then wire the web glass heads (names in handoff/lanes/RS.md).
- DM own domain: MERGED 426f8d3 (owner bought getelement26.com 8 Dec). Decision 24: launch site at getelement26.com/, web app at getelement26.com/app/ (same origin, no Worker change). Still to switch: E26_SITE / SITE_URL to /app/ (shares.test.tsx pin needs owner OK); build SKIP for mobile/, packages/, store/ (lane LS).
- LS `claude/launch-site` (Sonnet, session_01DDE6rebQwkAhnFHSAfyDtU): the launch site in launch/, built with the owner's uncommon skill (repo ichbleibhier/uncommon-), site-dist build, docs/launch/DEPLOY.md. Live only after the owner connects Cloudflare Pages and says yes.
- Done and merged: RK, RA2, RP1, RP2, RP3, PB, PI, CS, RS, RH, RM (reminders 72fc2ed; lead added the Settings row open-reminders and mounted ReminderKeeper in app/_layout.tsx; engine roots for soreness reminders left out on purpose until the phone has a soreness check-in). Phone gate 66 suites / 523 tests, tsc clean.
  DT (backup file, CSV, careful restore, c4b3723) merged; lead added Settings row open-data. New deps expo-file-system + expo-sharing (expo-sharing app.json plugin left out; only needed to receive shares). Phone gate 67 suites / 538 tests, tsc clean, backupparity all good.
Usage limits hit again 13:15-17:50 UTC 8 Dec; WB, AS, DM, RW resumed 17:58.
Lanes stop at the 5-hour usage limit; resume them with a short "continue" message after the reset.

## Merge checklist for a lane branch
1. `git diff --stat staging...lane`; read every changed test (no edited assertions except allowed moves).
2. testID / accessibilityLabel sets: nothing removed (`git grep -ohE 'testID=...' REF -- mobile/src`).
3. Merge in a clean worktree, run the gate, push staging, update this file and HANDOFF's top block.
4. Send the owner labelled screenshots for anything visible.

## Owner decisions still open (ask one at a time, in this order)
- #21 domain: owner buying getelement26.com at Cloudflare Registrar; then the switch-over (DM's guide).
- Cloudflare: limit element26-gemini builds to `main` (owner's dashboard step).
- #11 release news; #3 v1 scope; store #1/#2/#4/#15 and [OWNER TO FILL] items; #12 glass shading;
  #13 research backfill + Cloudflare credential roll-over.
- AS's owner-level questions when it sends them.

## Still to build after the lanes
Phase D (screenshot baselines + review-center entry per screen); FEATURE-GAPS items (first-run tour,
add exercise mid-workout, plate maths, session editor, text size); PB's
library.ts should use the engine's allExerciseNames; Rest has no glass head; quality pass
(accessibility, performance, offline, empty and error states, owner device checks); then TestFlight
and App Store (paid steps only with a yes); web release only with a yes.
