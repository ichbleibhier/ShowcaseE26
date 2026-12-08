# Lane AS: adaptive training and scheduling (Opus, shared logic)

Lead: session_01DDE6raLf5KYzUg2gFbYPyB. Branch `claude/adaptive-schedule` from `claude/native-staging`.
THE BRIEF: docs/native/ADAPTIVE-SCHEDULING-BRIEF.md (the owner's message verbatim at the bottom; it
gives you wide freedom and asks you to challenge it). Read it in full.

Also read first: handoff/HANDOFF.md (top block and "MASTER PROMPT"), docs/native/OWNER-DECISIONS.md
(#20 Gym mode only, #9 one person per phone, #7 phone-only reminders), docs/native/FEATURE-GAPS.md,
and how cycles, slots, missed/rest days and "what's next" work today in index.html and
packages/core (inferCycleStart, recomputeCycle, the Today/next-session logic, planLog, adopt/undo).

Work in phases and push a doc after each:
1. docs/native/scheduling/AUDIT.md: how scheduling works now, and exactly why the real user could not
   do his missed workout on the rest day (reproduce it in a spec).
2. docs/native/scheduling/RESEARCH.md: the evidence, with citations (use web search; prefer systematic
   reviews and meta-analyses; mark each claim strong / limited / heuristic / assumption).
3. docs/native/scheduling/DESIGN.md: the model (modes, decision rules, data fields, UI flows, undo).
   STOP after this doc and send the lead a short summary with any OWNER-LEVEL questions (product
   direction, existing user data, design identity). Continue with the parts that do not depend on
   the answers while you wait.
4. Build: one deterministic engine in index.html extracted to packages/core (tools/native/
   extract-engine.mjs ROOTS), web UI in the Editorial look (handoff "The design"), phone UI in mobile/
   (kit in mobile/src/ui/editorial; Sonnet-quality UI is fine, but you own it). Planned date vs actual
   date, missed, skipped, rescheduled, partial, extra must be distinct and must not corrupt history,
   records, progression, achievements, analytics or sync. New fields are additive; old data stays
   readable; never rewrite completed sessions.
5. Tests: specs for the engine and edge cases in the brief; simulated users over weeks and months,
   old vs new on identical histories (software validation only, no muscle-growth claims).
6. docs/native/scheduling/REPORT.md: the final review the brief asks for, with screenshots.

Rules: handoff/lanes/_common.md (rules part). Never push to main or claude/element26-pdf-importer-timl9t;
never deploy; no paid APIs; no model names in commits; never `git add -A`; do not edit existing test
assertions; do not silently change the meaning of a metric. Gate before every push: `node tests/run.js`,
`cd mobile && npx jest && npx tsc --noEmit`, `node tools/native/extract-engine.mjs --check`.
Report to the lead with send_message at the end of phase 3 and when done.
