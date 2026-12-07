# Lane RA2: feature-gap re-audit (branch `claude/feature-gaps2`, base `claude/native-staging` at 7c943ea)

Rewrote `docs/native/FEATURE-GAPS.md` against the current code. No code changed.

- 66 rows: DONE 27, PARTIAL 16, MISSING 23, UNVERIFIED 0 (summary table at the top, totals by script).
- Each DONE row has a phone file:line; each PARTIAL/MISSING row has size, files and the owner decision it waits on (#6 to #11, plus #2, #3, #14 where they apply).
- Proposed lane order: wave 1 (S1 to S4, no decisions), wave 2 (E1 engine extraction, then S5 to S7), wave 3 (S8 to S12, owner decisions), with file ownership per lane and an overlap check.

Limits: a source read, not a device test. Two sub-points are flagged UNVERIFIED inside cells (reading-progress watch in Research; a note on the Body/A11Y device checks). Source of "DONE" is the route or control existing in code, not how it behaves.
Reading order used: old doc, then `mobile/src/app`, `ui/*` headers, `lib/workout.ts`, greps for each web function name.
