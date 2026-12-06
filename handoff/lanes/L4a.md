# L4a: accessibility, shared UI + screens no other lane owns (branch `claude/native-a11y`)

Task list: `docs/native/A11Y-AUDIT.md` (line numbers there are at e2ff3e1; re-found in current code).
Checked: `cd mobile && npx jest` 159/159 pass (was 140 + new 19); `npx tsc --noEmit` clean. No existing
assertion was edited. Nothing here was run on an iPhone or with VoiceOver.
Full suite `node tests/run.js` (run from the root while the mobile work was in progress; it exercises the web specs, not mobile code): 363 specs passed, 0 failed (redesign5 did not flake).

## New shared code for L4b: `mobile/src/ui/a11y.ts`
`announce(msg, {queue, priority})`, `focusElement(ref)`, `useFocusOnChange(key, say?)` (ref to put on a heading;
focus moves there when `key` changes, skips first render), `useFocusNow()`, `joinLabel([...])`,
`repsSpoken("6-8")` -> "6 to 8 reps", `useLargeText()` (fontScale >= 1.3), `contrast(fg, bg)`.
Checked against the RN 0.88.1 source in node_modules: `setAccessibilityFocus` is deprecated, the
replacement is `AccessibilityInfo.sendAccessibilityEvent(ref, "focus")` (takes the ref, no findNodeHandle);
`announceForAccessibilityWithOptions` (queue/priority, iOS) exists and falls back to the plain call.

## Each finding in my scope
| Finding | Status | Where / test |
|---|---|---|
| kit `Label` not a heading | Fixed | `kit.tsx` Label has `accessibilityRole="header"` by default; `header={false}` opts out. a11y.test "a Label is a heading" |
| kit `Row` fragmented | Fixed | `kit.tsx` Row is one element, label "left, right. sub", or a given `label`. a11y.test Row tests |
| Hero clip exposes video twice | Fixed in code, **check on device** | `Hero.tsx`: video/poster wrapped in a hidden-from-accessibility view; only the parent header is reachable |
| Hero fixed heights at large text | Partly | plain hero is now `minHeight` and grows (tested). The clip heroes keep their fixed height: the word is baked into the video art, so it cannot scale; header label is spoken. Check on device |
| GlassHero/GlassCanvas Dynamic Type | Partly, **check on device** | `GlassHero.tsx`: at fontScale >= 1.3 the screen-name row (real text) moves into the flow and wraps, band grows. The Skia figure itself stays a picture (fixed px, one labelled header). `GlassCanvas.tsx` not changed. Jest cannot show this visually |
| Welcome panel focus | Fixed, **check on device** | `welcome.tsx`: heading ref + `useFocusOnChange(step)`; Start panel focuses its first sentence. a11y.test "each panel has a heading" |
| Welcome error announcement | Fixed, **check on device** | error is `role=alert`, announced with high priority and focused. a11y.test "a failed sign-in is announced" |
| CycleStrip 4.32:1 / 2.24:1 | Fixed | whole-plate opacity removed; past plates are transparent with `C.dim` text (7.83:1 on the card); tick + `plateLabel` kept. a11y.test computes every plate's text colour against its ground from `theme.ts`, asserts >= 4.5 and no `opacity` |
| Today state change announcement | Fixed, **check on device** | `index.tsx`: on returning to the tab, announces "Done today, <day>" once only when the status changed; list not read. Today rows are one element with "N sets, M reps" |
| Plan day titles / row reading | Fixed | day name is a heading ("Push, today"); exercise reads "Bench. 3 sets of 5 reps. 135 pounds. note", no "×". a11y.test Plan |
| Plan row wrapping at large text | Fixed, **check on device** | Row stacks value under the name at fontScale >= 1.3 (tested at 2.4) |
| History card = 3-4 stops | Fixed | one element: date, workout, "graded X", N sets, volume. a11y.test History |
| Records: focus on page change | Fixed, **check on device** | `RecordBook.tsx`: focus to the heading + announce "Back Squat, record page". a11y-records.test |
| Records: empty search | Fixed | "No matching movements" row (testID `records-no-match`) and a count announcement 700 ms after typing stops. a11y-records.test |
| Records BLOCKER: band/value/date + header at large text | Fixed in code, **check on device** | band column stacks at large text, fixed `width:56` replaced by minWidth; header row wraps. Tested for the style switch only |
| Tab layout | Done minimally | `tabBarAllowFontScaling: true`; labels/targets need an iPhone look |

Skipped (L4b): workout.tsx, finished.tsx, settings.tsx, ui/settings/* findings.

## On-device checklist (iPhone, VoiceOver and Settings > Display > Larger Text up to AX5)
1. Welcome: Create / Sign in / Back: focus lands on the new panel heading; a wrong key is spoken.
2. Today after finishing a workout: one announcement, not the list. Hero reads once.
3. Plan/Today/History rows read as one swipe; Plan "today" heading.
4. Cycle strip past plates readable (contrast), plates still swipe one by one.
5. History with the glass hero at AX sizes: top row wraps, nothing overlaps the first card. Same for Settings.
6. Record Book: open a lift, go back (focus + announcement), search with nothing matching, lift page at AX5.
7. Clip heroes: Today/Plan: heading read once (no double video element). Does the glass pan intercept scrolling?
8. Tab bar at large sizes.

## Notes for L4b
* `Label` is now a heading by default. In `workout.tsx` (line ~119, reps/RPE caption) and any caption-on-a-value,
  pass `header={false}`. `Row` is now one accessible element: pass `label` where a clearer reading helps.
* jest-expo's window mock has `fontScale: 2`, so every existing test already runs in "large text" mode (Row stacked,
  GlassHero top row in the flow). New tests mock `useWindowDimensions` to compare 1 and 2.4.
* Use `useFocusOnChange` / `announce` from `ui/a11y.ts` (don't announce each timer tick; threshold events only).

## Notes for the lead
* Possible real bug, not mine (AppState/_layout, L5's files): `createAccount` -> `adoptCredential` calls
  `setMode("ready")`, and `_layout` guards `welcome` with `mode !== "ready"`, so the "Write these down now" panel
  (ID and key) probably unmounts at once and the user lands on Today without seeing it. Jest cannot reach that panel;
  please check on a phone. (The a11y focus/announcement for that panel is in place for when it is fixed.)
* Lint: my files (index.tsx, a11y.ts, kit, Hero, GlassHero, welcome, plan, history, RecordBook) report no errors; the repo has older errors elsewhere (e.g. ReportProblem.tsx:40).
* Review-center previews are not in my lane.
