# Lane RA2: refresh the native feature-gap list (Sonnet)

Branch: `claude/feature-gaps2` (start from `claude/native-staging`). Lane note: `handoff/lanes/RA2.md`.
YOU OWN: `docs/native/FEATURE-GAPS.md` and `handoff/lanes/RA2.md`. Nothing else: no code changes.

`docs/native/FEATURE-GAPS.md` is a snapshot from 6 Dec (9e10b5a). Since then onboarding, gym
profiles, units, training preferences, rest timer, history, records, body, research, workout depth,
check-ins and plan editing landed (see git log and handoff/lanes/*.md). Check EVERY row against the
current code (web `index.html` vs phone `mobile/src/`) and mark it:
* DONE: give the phone file:line that does it;
* PARTIAL: say exactly what is missing;
* MISSING;
* UNVERIFIED if you cannot confirm it in code (never guess).
For each PARTIAL or MISSING row add: size (S, M or L), files it would touch, and whether it waits on
an owner decision in `docs/native/OWNER-DECISIONS.md` (#6 to #11). Put a short summary table at the
top, then a proposed build order of the missing work as non-overlapping lanes (file ownership per lane).
Rules: no deploys, no paid services, never `git add -A`, no AI model names in commits. Push when done.
