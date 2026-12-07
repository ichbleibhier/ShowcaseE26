# Lane RB2: redesign Phase B, History, Session, Body, Plan (branch claude/redesign-b2)

Dark glass, liquid forms, on the Phase A kit. The hero files and `herolock.test.ts` are untouched.

## Read this first: the device screenshots show things this native code does not have

The owner's `plan-before.png` and `body-before.png` show a "Full plan" button, "Build a new plan", "Import a plan", a "What changed 366" badge, an "under target this week" card, and a body-map figure with a muscle map. None of those exist in `mobile/src` on claude/native-staging (Plan has two pills, Body has a muscle LIST with MEV/MAV/MRV bars and no figure; "under target" exists only in index.html). So the phone that took them runs a different build or the web view. I redesigned what the code renders and did not invent features (looks only). What I did instead:
* Plan: one primary action (`Change your schedule`), `What changed your plan` quiet, so the "four equal pills" problem is solved for the two that exist. No badge exists to restyle.
* Body: the olive/mustard/sage colours live in the muscle band bars and the status dot and recovery tiles; all now come from the luminous scale, with a legend. If the lead wants the body-map figure or the under-target card on the phone, that is a feature lane; `scales.ts` (`bandInk`, `BAND_ZONE`, `toneOfColor`) is ready for it.
* History's "sessions logged" caption and the blob covering it are drawn inside `ui/glass/*` (locked). I fixed the overlap I could: the "history / 74 sessions" row now sits in the flow above the glass instead of over the figure.

## Files

| File | What |
|---|---|
| `mobile/src/ui/scales.ts` (new) | luminous scales from tokens only: `heatLit`, `HEAT`, `HEAT_STEPS`, `bandInk`, `BAND_TONE`, `BAND_ZONE`, `BAND_LEGEND`, `toneOfColor` (engine hex to tone), `gradeTone` |
| `mobile/src/ui/reveal.tsx` (new) | `Reveal` (one-time fade and rise, optional stagger), `stagger()` |
| `(tabs)/history.tsx`, `ui/history/Heat.tsx`, `HistoryFilter.tsx`, `SessionDetail.tsx` | History, heat grid, record teaser, filter, session detail |
| `ui/body/BodyScreen.tsx`, `BodySheets.tsx`, `model.ts` | Body (model.ts only: `BAND_COLOR` now reads `scales`) |
| `(tabs)/plan.tsx`, `ui/plan/{parts,DayEditor,SplitEditor,PlanHistory}.tsx` | Plan and editors |
| `ui/look2/parts.tsx` | `DAY_COLORS` now luminous (from prism, ACCENT, SEM). `gradeInk` unchanged: an existing test pins its values; History uses `gradeTone` instead |
| `mobile/__tests__/rb2.test.tsx` (new) | 6 tests |
| `docs/native/redesign/after-b/*.png`, `SCORES.md` | previews and my rows |

## Per screen

* **History** 2.6 before, 4.4 after. Moment: the heat grid lights up column by column (Reveal), after the big count. Heat: trained = ice-violet light that grows with volume and carries a halo, rest = dim glass, missed = dashed, ahead = outline, today = ring, grid sized to the card, legend "less to more, rest, missed". Record teaser is an accent-rimmed glass card with the value as a glowing numeral. Filter: kit `Field` search plus one horizontal row of kit `Chip`s (testIDs kept). Rows: `GlassCard blur={false}`, luminous grade chip (mint, amber, coral by percent), first six rows stagger in. Empty: kit `Empty`.
* **Session** 2.6 before, 4.2 after. Grade panel (tone by grade, bar), `Stat`s (VoiceOver still reads "1,234 lb moved"), exercise panels with set rows, records panel (warn tone), grade sections with `ProgressTrack`.
* **Body** 2.6 before, 4.3 after. Verdict: lit orb in the verdict's tone plus the title at display size (the engine's hex is mapped with `toneOfColor`). Tiles are `Stat`s on glass, recovery tiles use `ProgressTrack`, weak-point severity is a `Chip` tone, muscle bars are zone washes plus a glowing fill and end dot with a four-word legend, expanders are accent text rows, weigh-in headline number. Sheets are the kit `Sheet` (spring up, flick down), keep their last content while closing, forms scroll inside with `automaticallyAdjustKeyboardInsets`, inputs are kit `Field`.
* **Plan** 2.1 before, 4.3 after. Plan editors 2.7 before, 4.1 after: every editor now pads with `useTabInset()` (they sit under the tab bar), `Mini` is a glass pill on `PressableScale`, the split picker rows are accent-selected tiles, plan history uses `Segmented`.

## States covered

Empty: History (`Empty`), Body (first run card, weigh-in empty), Plan (no days, day with no exercises), plan history empty texts, day editor empty. Loading: not designed, because these screens read state that is already in memory when the tab mounts (no loading state exists to hang a Skeleton on; the kit `Skeleton` is available if the lead adds one). Error: unchanged (the screens have none). Lots of data: History uses FlatList and `blur={false}`; Body capped lists keep their "show more". Largest Dynamic Type: title rows switch to a column (`useLargeText`), recovery tiles go one per row, `maxFontSizeMultiplier` on the big numerals, `minHeight` not `height`. Reduce Motion: `Reveal` and the kit hooks drop travel and keep short fades.

## Motion added

`Reveal` (opacity and translateY, spring `settle`, once): History heat columns (22 ms stagger), first six session rows, Body verdict and recovery tiles, Plan split card and day cards, Session panels. Everything else is the kit's (press scale, Segmented thumb, ProgressTrack fill, Sheet). No blur is animated, no layout property is animated.

## To promote into the kit

`Reveal` and `stagger` (reveal.tsx), `scales.ts` (heat and band scales, `toneOfColor`, `gradeTone`), the `Disclose` text-row expander (BodyScreen.tsx) and `Mini` (plan/parts.tsx) as a kit "small glass pill".

## iPhone checks for the owner

1. History: the heat columns light up left to right once; the halo on busy days; today's ring; the title row no longer overlaps the "7".
2. Body: scroll the muscle list; zone washes and the glowing fill read on the real blur; open a muscle and a weigh-in sheet (spring up, flick down, keyboard does not hide the field).
3. Plan: the day cards under the tab bar (inset), `Edit` buttons, split picker, plan history filter.
4. Reduce Motion on: no rise, short fades. Largest Dynamic Type on all four screens.
5. Whether the device build has the body map / under-target card (see the top of this note).

## Tests

Seen in the last run, on the final code:
* `cd mobile && npx tsc --noEmit`: clean.
* `cd mobile && npx jest`: 49 suites, 398 tests pass (392 before plus 6 new in rb2.test.tsx). `herolock.test.ts` untouched and passing. One failure on the way (design.test.tsx, off-scale `gap: 5` in Heat.tsx) was fixed.
* `node tests/run.js`: 377 specs passed.
* Not run: anything on a device. Motion, blur and haptics are unverified on an iPhone.
