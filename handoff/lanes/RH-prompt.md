# Lane RH: put the new glass heads into the phone screens (Sonnet)
Branch `claude/native-heads` from `claude/native-staging`. Lane note `handoff/lanes/RH.md`.
Owner decision #19 picked the shapes; lane RS rendered them (merged; file table and composition notes
in handoff/lanes/RS.md: read it in full). Assets: mobile/assets/hero/hero-<screen>*.{webp,mp4}.

YOU OWN: new `mobile/src/ui/editorial/heads.ts` (the map screen/state -> {video, poster, word, size}) and
new `mobile/src/ui/editorial/GlassHead.tsx` (plays the loop with the poster first; under Reduce Motion or
low power show the still only; pauses when the screen is not focused; no layout jump; the baked word is
given to screen readers as the accessibility label, exactly like mobile/src/ui/heroes.ts does for Today),
and ONLY the glass-slot lines (the `glass=` prop of ScreenHead / the marked "GLASS SLOT" places) in:
app/workout.tsx (the WorkoutHero slot), app/finished.tsx, app/cycle-review.tsx, app/records.tsx,
app/session.tsx (ui/history/SessionDetail.tsx), (tabs)/history.tsx (empty state only; History keeps the
shipped capsule), (tabs)/body.tsx or ui/body/BodyScreen.tsx, (tabs)/research.tsx / ui/research/
ResearchScreen.tsx (+ the paper detail), app/settings.tsx, app/welcome.tsx, ui/onboarding/Onboarding.tsx
(last step: the "26." atom), the rest dock (ui/workout/RestDock.tsx or RestControls.tsx: rest drop, if
there is a head there). New tests `mobile/__tests__/heads*.test.tsx`, previews in
docs/native/redesign/phone/rh/, handoff/lanes/RH.md. Do not change anything else in those files;
another lane may be editing settings.tsx (one entry row) at the same time, so keep your diff minimal.
NEVER touch ui/heroes.ts, ui/Hero.tsx, ui/glass/* or anything herolock hashes; the Today page is not
changed.

Rules: when a head has its word baked in (most do), the screen must NOT also draw the same display
word as live text (no doubled word); keep the live text hidden visually but present for VoiceOver, or
use the baked word as the label. Dynamic content: Finished picks hero-finished-<letter> by the grade
letter (a, b, c, d, f; +/- not baked: the live grade line elsewhere shows the exact grade); Session picks
hero-session-<day> by the GLASS_DAY mapping in ui/heroes.ts (other days: no head, the live display word);
Workout: the clock is live text, so use the text-free plate layer (hero-workout-plate-glass*) composed
over the live clock as RS.md explains (the live digits are seen through the glass but not refracted;
that is accepted). Heights must fit the editorial layouts already on staging; the first set row in Gym
mode must stay above the fold at 390x844 (do not grow the workout head). App size: do not add files.
Tests: each screen renders its head with the right file for its state, the a11y label equals the
baked word, Reduce Motion shows the still, and no doubled display word. `cd mobile && npx jest && npx
tsc --noEmit` must pass; herolock untouched. Browser previews (BROWSER PREVIEW; the video may not play
in the preview: show the poster) before/after. Push after every screen; message the lead. Read
handoff/lanes/_common.md for the general rules.
