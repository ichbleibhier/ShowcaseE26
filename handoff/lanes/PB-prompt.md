# Lane PB: manual plan builder on the phone (Sonnet)
Branch `claude/native-builder` from `claude/native-staging`. Lane note `handoff/lanes/PB.md`.
Owner decision #8: "Yes and also make a manual one". This lane is the manual (no AI) half.

YOU OWN: new `mobile/src/ui/plan/build/**`, new tests `mobile/__tests__/planbuild*.test.tsx`, new
`docs/native/redesign/phone/pb/`, `handoff/lanes/PB.md`. Read-only: everything else. NOT plan.tsx (the
lead wires your entry point), NOT ui/plan/*.tsx existing files, NOT state/lib/packages (use existing APIs;
if one is missing, describe it in PB.md).

First read what already exists: the onboarding plan builder (mobile/src/ui/onboarding/Builder.tsx,
flow.ts: adoptBuiltPlan), the split and day editors (ui/plan/SplitEditor.tsx, DayEditor.tsx, planops.ts)
and the web's own manual plan editing in index.html. Reuse their engine calls; do not reinvent plan rules.
BUILD: a `BuildPlanSheet` (export from ui/plan/build/index.ts) that lets someone make a plan from scratch:
name the days (or pick a split as a starting point), add lifts to each day from the exercise library
(search), set sets / rep range / RPE per lift, reorder and remove, preview the week, then confirm -> adopt
it the same way onboarding/plan editing does (with a plan history entry so it can be reverted). Clear
empty and error states; one cream primary per step; editorial look (`mobile/src/ui/editorial/*`, `E`/
`ETYPE`, handoff/lanes/RK.md); every control labelled for VoiceOver; works at the largest text size.
Tests for: build a 3-day plan, reorder, remove, validation (a day with no lifts), adopt creates a history
entry. Browser previews into docs/native/redesign/phone/pb/ (labelled BROWSER PREVIEW).
`cd mobile && npx jest && npx tsc --noEmit` must pass. Push after every step. Read
handoff/lanes/_common.md for the general rules.
