# Adaptive training and scheduling: the owner's brief (8 Dec 2026, verbatim summary)

The owner's full message is kept below as the brief for lane AS. Binding points:
- A real user missed a workout; the next day was a rest day; he wanted to do the missed workout and the
  app did not let him, so he used an outside script. Find out why the existing missed-workout and
  rest-day handling failed him.
- Support both habits: skip a missed workout and carry on (the owner's own habit), or do every workout
  in order. Investigate Fixed, Rolling and Adaptive scheduling; rename, merge or simplify if better.
- Evidence first: systematic reviews, meta-analyses, RCTs on volume, frequency, recovery, proximity to
  failure, missed sessions, deloads. Separate strong evidence, weak evidence, coaching heuristics and
  assumptions. Cite sources. No fake precision (no "every muscle needs 48 h", no invented weights).
- Missed-workout help at the right time, plain kind copy, never guilt. Options: do it today, shift the
  sequence, keep the schedule, pick a day, see other options. Explain only with real data
  ("Why this?"). The user is always in control; preview before applying; undo; can turn it off.
- Muscle coverage: direct vs indirect sets (research fractional sets), planned vs done, repeated gaps.
- Recovery-aware but honest about what the app cannot know. Never push extra volume to make up for a
  miss, never encourage training through pain, illness or injury.
- Long-term patterns (always missing Mondays, a muscle always short) lead to suggestions, never silent
  program changes.
- Goals (hypertrophy, strength, general, maintain, priority muscles) and experience level matter.
- Data integrity: planned date vs actual date, missed, skipped, rescheduled, partial, extra, rest.
  Rescheduling must not duplicate history, inflate volume, break records, progression, achievements,
  calendar, sync or web/phone parity.
- One shared, deterministic engine (no LLM, no paid API), testable; web and phone behave the same.
- Tests: simulated users (beginner to advanced, strength/hypertrophy, chaotic and strict schedules,
  frequent missers, limited days) over weeks and months; compare old vs new on identical histories;
  do not claim simulated results prove more muscle.
- Privacy: collect nothing new that is not needed; no diagnosis; no guarantees.
- Phases: audit, research, design, build, integrate, test, refine, final review with screenshots,
  test results, limitations, open owner decisions and how to try it. Deliver working functionality.
