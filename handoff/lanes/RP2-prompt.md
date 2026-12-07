# Lane RP2 (branch claude/redesign-p2): History, Session detail, Body, Plan and its editors
Read handoff/lanes/_common.md and handoff/lanes/RP-common.md first.
YOU OWN: mobile/src/app/(tabs)/history.tsx, (tabs)/body.tsx, (tabs)/plan.tsx, app/session.tsx;
mobile/src/ui/history/**, ui/body/**, ui/plan/**, ui/scales.ts; new tests mobile/__tests__/rp2*.test.tsx;
docs/native/redesign/phone/rp2/; handoff/lanes/RP2.md; SCORES.md (append).
Targets from the mockup: History = "history / 74 sessions" top line, the big session count with the
glass slot, a stat triplet (trained, a week, records), "This week 3 sessions · 2h 51m", sessions as
hairline rows (name, date · minutes · note, the grade big on the right). Plan = "plan / week 3 of 6",
the split word ("ppl.") with the glass slot, "Today / pull a." display, a one-line summary, one cream
Start workout, then the week as hairline rows (day, name, lifts · minutes). Body and Session detail
and the plan editors in the same language.
