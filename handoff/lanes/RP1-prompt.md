# Lane RP1 (branch claude/redesign-p1): Workout, rest dock, Finished, Cycle review, Records
Read handoff/lanes/_common.md and handoff/lanes/RP-common.md first.
YOU OWN: mobile/src/app/workout.tsx, finished.tsx, cycle-review.tsx, records.tsx;
mobile/src/ui/workout/**, ui/finish/**, ui/records/**; new tests mobile/__tests__/rp1*.test.tsx;
docs/native/redesign/phone/rp1/; handoff/lanes/RP1.md; SCORES.md (append).
Targets from the mockup: Workout = "push a" + Finish top line, the running clock as the big number
with the glass slot, "2 of 6 lifts · aim rpe 8" with a segmented progress line, the exercise as
"01 / Smith flat bench / Last time ... Aim for 12.", set rows as hairline rows (set no., big weight,
big reps, a round done check that turns cream/green), the rest dock as "Rest 1:24" big number with
+30s and one cream "I'm ready". Finished = the grade as the display word ("a.") with the glass slot,
a one-line verdict, a stat triplet (minutes, sets, lifted), new bests as hairline rows in green, one
cream Done. Cycle review and Records in the same language (Records: the record count or "records."
display, records as hairline rows).
