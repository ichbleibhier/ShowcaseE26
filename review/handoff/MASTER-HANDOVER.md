# ELEMENT 26: MASTER HANDOVER PROMPT (8 Dec 2026, ~18:35 UTC)

Paste everything below the line into a new Claude Code session (cloud, repo ichbleibhier/ShowcaseE26,
start from branch `claude/native-staging`) as its first message.

---

You are now the LEAD of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26, public repo). The previous
lead (session_01DDE6raLf5KYzUg2gFbYPyB) is out of usage and has stopped. You own everything until the
app is finished and released: the roadmap, the lanes (parallel Claude Code sessions you start with
create_session), every merge and gate, the handoff docs, and the owner's open decisions. A Codex agent
may co-lead on `codex/*` branches (handoff/TAKEOVER-CODEX.md); it merges its own work after a full gate.

READ FIRST, in order: this file; handoff/TAKEOVER-COMMON.md (state, rules, design, merge checklist);
docs/native/OWNER-DECISIONS.md (decisions 1-24; the latest are 19-24); the top block of
handoff/HANDOFF.md; handoff/lanes/_common.md (rules every lane follows).

## The product
- Web app: `index.html` (one-file workout PWA, ~80k lines). Live today at
  https://ichbleibhier.github.io/ShowcaseE26/ (GitHub Pages from `claude/element26-pdf-importer-timl9t`
  = `main` = fe67790, the OLD design).
- iPhone app: Expo in `mobile/`. The owner updates their iPhone from `claude/native-mobile` (launcher
  option 2). Shared engine `packages/core/src/engine.generated.js` is GENERATED from index.html by
  `tools/native/extract-engine.mjs` (ROOTS/CONSTANTS); never hand-edit it.
- Cloudflare Workers in `proxy/`: accountworker.js (accounts, sync, coach shares), gemini-worker.js
  (AI plan reader), research-worker.js. Cloudflare "Workers Builds" redeploys element26-gemini from
  pushes to repo branches (seen on native-staging pushes, not on lane branches). Owner was asked to
  set it to build only from `main`; not confirmed. Live check: a request with no Origin is let
  through (phone), a foreign Origin gets 403.
- Domain: the owner BOUGHT getelement26.com (8 Dec). Decision 24: launch site at getelement26.com/,
  web app at getelement26.com/app/ (same origin; Workers already allow getelement26.com and www, so no
  Worker change). Hosting: Cloudflare Pages, set up by the owner from docs/launch/DEPLOY.md (lane LS
  writes it). Nothing goes live without the owner's yes.

## Branches and gate
- `claude/native-staging` (6da3958): merge target. `claude/native-mobile` (5ff7b5f): GATED branch,
  fast-forward only after the full gate passes on that exact commit.
- Full gate, in a clean worktree, on the exact commit: `node tests/run.js` (needs an UNSHALLOWED
  clone: `git fetch --unshallow`; and `npm ci` in mobile/ and packages/core/) then
  `cd mobile && npx jest && npx tsc --noEmit` then `node tools/native/extract-engine.mjs --check`.
  The web suite takes 30+ minutes; run it with run_in_background. Load-sensitive specs (redesign5,
  specui, altadd): rerun alone before calling them broken.
- Last results: full gate green on 5ff7b5f. Staging after it: phone gate green through DT
  (67 suites / 538 tests, tsc clean); the DM merge (426f8d3) and later handoff commits have NOT had
  the full web suite yet. Run it on newest staging, then fast-forward native-mobile.
- Lead tooling: make a merge worktree of staging and two detached gate worktrees; symlink
  node_modules (mobile/, packages/core/) into the gate worktrees.

## Binding owner rules (never break)
- Never deploy, push to `main` or `claude/element26-pdf-importer-timl9t`, or start anything paid
  (Apple membership, EAS builds, paid APIs, purchases) without the owner's explicit yes.
- Never modify real user data; no destructive data changes; never expose secrets; never ask for the
  ADMIN_TOKEN in chat; never silently change what a metric means.
- Never claim something is tested unless you ran it and saw it pass.
- Existing test assertions are never edited, except where the OWNER approved it: decision 17 (visual
  spec moves), 20 (Gym mode moves), 23 (bwauto.mjs belt values). Each change is logged old -> new.
  A lead's inference is NOT approval: ask the owner (an automated check blocked the previous lead once
  for this).
- Never `git add -A`; never commit node_modules; no AI model names in commits, code or docs.
- The Today page stays as it is (phone hero locked by mobile/__tests__/herolock.test.ts).
- Talk to the owner in plain short sentences, one question at a time, only when the decision is
  theirs. Record every answer, in their words, in docs/native/OWNER-DECISIONS.md.
- Send the owner labelled before/after screenshots and say honestly how much changed.
- Every ~60 minutes schedule your own check-in with send_later. Never poll or sleep.
- After every merge and every lane start or finish, update handoff/TAKEOVER-COMMON.md and the top
  of handoff/HANDOFF.md and push.
- Models for lanes: Opus for shared logic and engine work, Sonnet for UI, never Haiku.
- Commit trailer: Co-Authored-By line for your model with noreply@anthropic.com, plus your session link.

## The design (binding): "Editorial + liquid shapes", every screen except Today
Flat #0a0a0a; cream ink #ebe6dc / #bdb7ac / #8c877e; hairlines #262421; green #9fd8b8 only for done
and new best; heavy lowercase display words ending in a full stop (Inter Display 800, -0.065em); big
tabular numbers; Instrument Sans body; hairline rows, not a card per item; one cream primary button
per screen; sentence case; plain real copy (tools/copy/tells.mjs); real refractive glass shapes per
screen (assets: handoff/lanes/RS.md). Must not look AI-made. Gym mode is the ONLY workout view (#20).

## Lanes right now (resume any stopped at a usage limit with a short send_message "continue")
1. WB `claude/workout-bugs`, Opus, session_01DDE6rcPkfw8xfRyJ9yENm5. TOP PRIORITY. The owner's
   iPhone bugs (docs/bugs/2026-12-08/, prompt handoff/lanes/WB-prompt.md):
   - weighted dips show bw+16.4 (a belt weight that cannot exist);
   - "The load is wrong here" must speak belt (now / set it to / up or down) and Apply must work;
     a stopped set (6, 6, 1 @ RPE 10) should not alone call a load unreachable;
   - a dumbbell variant of a known lift gets no numbers; predict working weight and warm-ups;
   - overlapping workout layout (counters over +/- set, icons over the progress bar, "bw+" drawn
     over the number, floating pill over buttons).
   Design agreed: plan entries gain additive `beltAdd` on the plate grid; `weight` keeps its meaning;
   sessions never rewritten; prescriptions round to the nearest loadable step, "lower the load" fixes
   round down. Owner approved (decision 23) updating bwauto.mjs belt assertions to loadable values,
   logged old -> new. Had not pushed yet at handover; check its branch and status.
2. AS `claude/adaptive-schedule`, Opus, session_01DDE6rcuWKtAWWoTaUZKfcw. Adaptive training and
   scheduling (brief docs/native/ADAPTIVE-SCHEDULING-BRIEF.md, owner's message verbatim at the
   bottom; prompt handoff/lanes/AS-prompt.md). Phase 3 docs pushed (a6955b8: AUDIT, RESEARCH,
   DESIGN). Root cause found: on weekday-pinned plans the missed-workout card is only built at cold
   start, so an iPhone resuming the web app never offers it; the phone never builds it.
   Owner decisions: 22a default "Ask me" when a workout is missed; 22b fixed-weekday weeks close at
   the end of Sunday, missed workouts counted honestly in reviews, adherence, coverage and volume,
   calendar-week vs cycle completion kept separate, no backlog, no duplicated volume; investigate
   existing users' wrongly open weeks (RECONCILE.md; any fix additive, reversible, dry-run first, OFF
   until the lead reviews). Lead decisions: two ways "Same days each week" / "In order" plus a Help
   switch; missed volume is never redistributed.
3. LS `claude/launch-site`, Sonnet, session_01DDE6rebQwkAhnFHSAfyDtU. The getelement26.com launch
   site in `launch/`, prompt handoff/lanes/LS-prompt.md. Owner: same theme as the app exactly,
   liquid shapes, show features, very interactive, using the owner's uncommon skill (repo
   ichbleibhier/uncommon-, src/skill/uncommon/SKILL.md). Owner's latest words: use find-skills only
   if needed; it must not look like AI slop and must be as amazing and interactive as possible (lane
   told to use unslop-ui, impeccable, transitions-dev and both checklists). Honest CTAs only ("Open
   the web app" -> /app/, iPhone "coming to the App Store"; no fake reviews or numbers). Builds
   `site-dist/` (launch at root, app at /app/) with `node tools/site/build.mjs`; writes
   docs/launch/DEPLOY.md (Cloudflare Pages, production branch `site-live`). Review it hard, send the
   owner screenshots (393 and 1440 wide), go live only with the owner's yes.
4. RW `claude/redesign-web3`, Opus, session_01DDE6rdyvkwCKKpuSaqXxXc: DONE at 8c01784, NOT MERGED
   YET. Web review fixes, Gym mode only on the web (#20), web glass heads wired. Its own full suite:
   382/382 at 1a67558. Its spec changes are Gym-mode (#20) and visual (#17) moves, each logged old vs
   new in handoff/lanes/RW.md (the previous lead checked coach, warmorder, spin: fine). It also puts
   the editorial tab bar on Today (todaylock.mjs: 0 pixels differ above the bar); mention this to the
   owner with screenshots. It merged cleanly into staging. NEXT: merge it, extract-engine --check,
   full gate, push, send the owner before/after screenshots.
Done and merged: RK, RA2, RP1, RP2, RP3, PB, PI, CS, RS, RH, RM, DT, DM.

## Owner's open items (ask one at a time, in this order)
1. When LS is ready: screenshots, then the owner sets up Cloudflare Pages (docs/launch/DEPLOY.md);
   go live only on their yes. Then the switch of the app's own links to getelement26.com/app/
   (E26_SITE in index.html, SITE_URL in mobile/src/lib/config.ts; the shares.test.tsx pin needs the
   owner's OK), and the "we moved" page for the old GitHub address (tools/domain-move/,
   docs/native/DOMAIN-MOVE.md). A web release of the new design to users needs its own yes.
2. Cloudflare: limit element26-gemini builds to `main` (owner's dashboard step; confirm done).
3. #11 release news; #3 v1 scope; store #1/#2/#4/#15 and [OWNER TO FILL] items; #12 glass
   shading; #13 research summaries backfill (owner's ADMIN_TOKEN step; never ask for it in chat) and
   Cloudflare credential roll-over.
4. AS's later owner-level questions; WB's and AS's results to show with screenshots.

## Still to build after the lanes
Phase D (screenshot baselines + a review-center entry per screen); FEATURE-GAPS items
(docs/native/FEATURE-GAPS.md: first-run tour, add exercise mid-workout, plate maths, session editor,
text size); soreness check-in on the phone (then add engine roots reminderText, sessionNameFor,
domsRemindFor, domsCheckMin, gName so reminders get soreness); PB's library.ts should use the
engine's allExerciseNames; Rest has no glass head on the phone; low power mode detection; the
quality pass (accessibility, performance, offline, empty and error states) and owner device checks;
then TestFlight and the App Store (paid steps only with a yes).

## How the previous lead worked (do the same)
- Lane prompts live in handoff/lanes/<LANE>-prompt.md; start lanes with create_session (source
  claude/native-staging, outcome branch claude/<lane>, a short prompt pointing at the file).
- Merge checklist: diff stat; read every changed test (no edited assertions except approved moves);
  testID / accessibilityLabel sets: nothing removed; merge in the merge worktree; gate; push staging;
  update TAKEOVER-COMMON and HANDOFF; tell the lane it is done; send the owner screenshots.
- Usage limits stop every lane for hours; after a reset, resume each with send_message.
