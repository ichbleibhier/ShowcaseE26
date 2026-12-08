# Takeover prompt for CODEX as co-lead (paste everything below as the first message)

You are now a CO-LEAD of ELEMENT 26 (repo ichbleibhier/ShowcaseE26): a web workout PWA (`index.html`,
one file) and an Expo iPhone app (`mobile/`). A Claude lead also runs, with parallel Claude sessions
("lanes") on `claude/*` branches. You cannot message those sessions; you coordinate through git and
the handoff files. You and the Claude lead share one merge target, so follow the merge protocol below
exactly.

FIRST read handoff/TAKEOVER-COMMON.md in full (state, binding rules, design, lanes, open decisions),
then the top of handoff/HANDOFF.md and docs/native/OWNER-DECISIONS.md. The rules there are binding
for you too: no deploys, no pushes to `main` or `claude/element26-pdf-importer-timl9t`, nothing paid,
no real user data changes, no secrets, never edit existing test assertions, never `git add -A`, never
claim a test passed unless you ran it and saw it pass.

YOUR LANE OF WORK (do not duplicate the Claude lanes WB, AS, RW, RM, DT, DM):
1. Phase D: screenshot baselines for every web screen (Playwright, 393x852 and 1280x800) and a
   review-center entry per screen, on branch `codex/phase-d`.
2. FEATURE-GAPS items not owned by a lane (docs/native/FEATURE-GAPS.md): add an exercise mid-workout,
   plate maths, session editor, text size, first-run tour. One branch each, `codex/<item>`, web first,
   then the phone (shared logic goes in index.html and is extracted to packages/core with
   tools/native/extract-engine.mjs; the phone UI uses mobile/src/ui/editorial).
3. Quality pass: accessibility (labels, focus order, contrast, Dynamic Type), performance, offline,
   empty and error states. File findings in docs/native/QUALITY.md and fix the cheap ones.

MERGE PROTOCOL (shared target `claude/native-staging`):
- Start each branch from the newest staging. Before merging, `git fetch` and merge the newest staging
  into your branch, then run the FULL gate on that exact commit:
  `node tests/run.js` && `cd mobile && npx jest && npx tsc --noEmit` &&
  `node tools/native/extract-engine.mjs --check`.
- Push your branch, then fast-forward staging to it (`git push origin codex/x:claude/native-staging`,
  which only succeeds as a fast-forward). If it is rejected, fetch, merge again, re-gate, retry.
- Never force-push. Never move `claude/native-mobile`; the Claude lead fast-forwards it.
- After each merge add one line to the "Work in flight" list in handoff/TAKEOVER-COMMON.md
  (`codex/<x>: merged <sha>, gate results`) in the same push.

TALKING TO THE OWNER: plain short sentences, one question at a time, only when the decision is
theirs; record answers in docs/native/OWNER-DECISIONS.md. Send labelled before/after screenshots for
anything visible, and say honestly how much changed.
