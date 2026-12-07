# Lane RP2: History, Session detail, Body, Plan and its editors (branch claude/redesign-p2)

Status: done and pushed. Gate: `cd mobile && npx jest && npx tsc --noEmit` = 56 suites, 434 tests pass (430 before + 4 new), tsc clean. No existing test assertion was edited. herolock files untouched.
One note: `ds.test.tsx` "Sheet shows its title and closes from its backdrop" failed once in a full run while another heavy process (a web export) was running and passed on every rerun and alone. A timing flake; I did not touch Sheet.

## What changed (files)
* `(tabs)/history.tsx`: top line (history / "74 sessions", `hero-top-right` kept), the session count as the big number (`ScreenHead number`), a stat triplet (hours trained, sessions a week, records), "This week · 3 sessions · 2h 51m", the Sessions | Records switch (kit Segmented), sessions as hairline rows (name, date · minutes · feel, sets and volume line `history-figures`, grade big on the right `history-grade`, green only for a good grade). Week headers are a label and a right-hand total.
* `ui/history/Heat.tsx`: heat grid is flat cream cells (brightness = volume), hairline rest, dashed missed, no glow; RecordTeaser is a hairline band with the record in green (new best). `HistoryFilter.tsx`: editorial type, gutter.
* `ui/history/SessionDetail.tsx`: the day name is a 34-52 pt lowercase display word (the "." is a separate element so `session-title` text is unchanged), grade as a 56 pt number + thin bar, figures as numbers with captions, exercises as headings over hairline set lines, records/grade parts/how-to-read as hairline sections.
* `(tabs)/plan.tsx`: "plan / week 18" top line (`plan-meta`), the split as the big word (long names become initials, "Push / Pull / Legs A/B" -> "ppl"), "Today" + the day as a display line, one-line summary, ONE cream **Start workout** (`plan-start`; it runs the same `begin(wid)` + `router.push("/workout")` as Today's Start; "Carry on" when a session is open), the week as hairline rows (`plan-edit-<id>` now the whole row; label "Today · Push A", "6 lifts · 20 sets"), then "Change your schedule" (secondary) and "What changed your plan" (quiet), testIDs unchanged. Finisher is a row.
* `ui/plan/*` (parts, DayEditor, SplitEditor, PlanHistory): cards removed, hairline rows, outline Mini buttons (cream only when selected, coral outline for danger), the editor's name as the display word, split picker rows are outlines with a cream tick.
* `ui/body/BodyScreen.tsx`, `BodySheets.tsx`: big "body." word + "week 18", verdict as a display line (cream; green when good, coral when bad), flat sections (label, hairline rows), tiles as big numbers, recovery tiles with a thin bar, muscle bands via new `ebandInk/ebandZone` (no glow, one danger ink), no orb, no glow, no text shadows. Empty figures draw "–" (see below).
* `ui/scales.ts`: added `ebandInk`, `ebandZone` (old exports unchanged; rb2 tests still use them).
* New tests: `__tests__/rp2.test.tsx` (Body, Session detail, bands), `__tests__/rp2tabs.test.tsx` (History then Plan through the router, one session: several renderRouter calls in one file hang in this jest setup).
* `docs/native/redesign/phone/rp2/` (before/after PNGs, `rp2-shots.mjs`), SCORES.md (Phase P (RP2), appended).

## A real find
`plain()` in body/model.ts turns a lone em dash into ", ", so empty Body tiles showed a comma ("," lb, 7-day average). I draw "-" for those figures (display only; the accessibility labels are unchanged and the existing label tests pass).

## How I checked (real output)
* `npx tsc --noEmit` clean; `npx jest`: 56 suites / 434 tests pass.
* Browser previews, 393x852 @2x, fixture state, banner "BROWSER PREVIEW, not an iPhone screenshot": `WEB_DIR=<expo web export> node docs/native/redesign/phone/rp2/rp2-shots.mjs <out>`; before from a worktree at 5d0766c.
* Changed-pixel share (threshold 24/255 on the full frame): history 22%, plan 16%, body 14%, session 11%, scrolled/editor shots 9-14%. The pages are mostly near-black, so the full-frame share is low whatever changes; of the pixels actually drawn (either image, luminance > 40) 67-81% changed on every screen. Not 30% by the first measure; I report both.

## Spec changes old vs new (decision 17)
None needed.

## Not done / for the lead
* **Glass slots are empty**: marked `GLASS SLOT` comments in history.tsx (ScreenHead number, height 210), plan.tsx (split word, 190), body.tsx/BodyScreen (170), SessionDetail (name). They are ready for `glass=` once the shape files arrive. Until then the big word/number is just flat type.
* Body is still a long page of the same sections (verdict, things to know, tiles, recovery, weak points, load, muscles, niggles, weigh-ins); I restyled, not restructured.
* Not checked on a device: Inter Display on iOS, Dynamic Type, Reduce Motion look, motion. History rows count up only the head numbers; rows themselves just rise in.
* `ui/look2/parts` (DAY_COLORS, Face) is no longer imported by History or Plan (the coloured day dots are gone by design).
* `useTabInset` is still the old value (>= the new capsule).
