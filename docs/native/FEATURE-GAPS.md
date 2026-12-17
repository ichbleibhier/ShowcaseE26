# Web to native feature gaps (re-audit, 17 December 2026)

**Audited:** `claude/native-mobile` at the release-migration commits of 17 December. Method: every `open*` entry point in
`index.html` (69 of them), classified as portable or web-only plumbing, then each portable one checked against the phone's
source. Not a device test.

**This file replaces the 8-9 December audit entirely.** That one counted 68 features by name and had gone badly stale: it
listed add-exercise, travel alternatives, plate maths, the preflight gym pick and the body muscle map as MISSING, and all
five were built. Counting entry points instead of features is harder to be wrong about, because an entry point is a thing
you can grep for.

## The count

69 `open*` entry points. Five are web-only plumbing with no native meaning (`openDropdown`, `openPickModal`, `openTimeBox`,
`openingSideFor`, `openPlan`: a dropdown, a modal picker, a time box, a side helper and a tab jump). That leaves **64
portable screens**.

**Ported: 62. Remaining: 2, both blocked on an owner decision.**

## Remaining, with what each one needs

| Screen | index.html | Why it is not built |
|---|---|---|
| `openProfileEditor` / `openProfileManage` / `openProfilePicker` | 61503 and nearby | **Blocked on owner decision 9**: whether the phone has profiles at all. One person per phone is the current answer. |
| `openMoveNotice` | 73404 | **Blocked on owner decision 11**: the web's "this app moved address" notice has no phone equivalent until there is something to move to. |

The privacy-policy link (owner decision 2) is also still open and is not an `open*` screen.

## Ported since this file was written

- **`openCycleWrapped`** (78381), the end-of-cycle review slides. **This file was wrong to list it as
  missing.** It was already built when the line was written: `ui/finish/review.ts` carries
  `wrappedSlides` and `simpleReview` (the web's `buildWrappedSlides` and `openCycleReviewSimple`),
  `app/cycle-review.tsx` draws them, `app/_layout.tsx` routes to that screen when a review is held,
  and `__tests__/a11y2.test.tsx` already covered the slides with VoiceOver on. Checked by reading the
  screen, not by grepping for a name. The count above is corrected for it.

- **`openWhatsNew`** (73063), the release notes. `NEWS` and `NEWS_FOR` are now extracted as
  CONSTANTS, so the phone reads the web's own notes rather than carrying a retyped copy that would
  drift (`ui/news/`). It opens from Settings > Help, where the version already is, and closing it
  writes `seenNews` against `NEWS_FOR`, which is the same mark the web keeps, so notes read on one
  surface are not shown again on the other. Two deliberate differences, both in the file's header:
  the "Element 26 is moving" entry is dropped, because telling a reader who is holding the App Store
  app to download their data before the website closes is at best confusing, and the web's closing
  "Build me a plan" card is offered by the caller rather than reached for across the app. It is NOT
  shown automatically at launch: the web reopens its page when `NEWS_FOR` changes, and doing the same
  on a first native build would open release notes about the website over a new install. That one is
  a launch decision and is left to the owner.

- **`openSpecPage`** (27862), the priority-block flow: 38 `spec*` functions and 12 `SPEC_*` tables added to `ENGINE_ROOTS`,
  and the six steps built as a full-screen flow inside the Plan tab (`ui/spec/`). `specDraftSave` is deliberately NOT
  extracted: it reads the web's own `SPEC_UI`, a module-level variable nothing outside index.html can set, so extracted it
  would be a function that silently did nothing. The phone writes the same `S.specDraft` shape itself; reading a draft back
  and clearing it are the engine's.

- **`openReportSheet`** (31831): the phone's report sheet existed with its three kinds typed out by
  hand. It now reads `REPORT_KINDS`, sends the service's own name for a kind ("help" goes out as
  "other", which the phone was getting wrong), reads what goes with a report from `reportDiag` instead
  of describing it, and says why a report cannot go before anything is written (`reportBlocker` plus
  `REPORT_WHY`), which it never did. One thing the engine cannot answer: `reportBlocker` reads the
  web's own `ACCT`, and the phone keeps its credential in the keychain, so the app passes `signedIn`
  and that one blocker clears.
- **`badRecordsReport`** (41140): a row in Your data, shown only when something is set aside, that
  shares the small file. `badRecordsText` and `haveBadRecords` are a `JSON.stringify` and a length in
  the web, so they are written natively rather than extracted.

## Partly built, and what is missing from each

- **`openOwnFix`** (46516): the first page is built (the gap, the recommended spread, the projection, the deload-parked
  path). Its other routes (more sets on one movement, add a movement, swap, choose it all myself) need the web's
  `applyFixPlan`. The engine's `applyOwnFix` reads a module-level `FIX` that nothing outside the web can set, so the typed
  signature `applyOwnFix(fix)` in `packages/core/src/engine.ts` is misleading and should be corrected when that is extracted.
- **`openVoiceHelp`** (48364): the help sheet is built and deliberately not wired. Dictation needs a device, and a help
  sheet for something the phone cannot do is a dead end.
- **The volume sheet's "add a different exercise"**: the row appears only when the sheet is given an `onAddExercise`
  handler, because it has to reach the day editor, which is on another screen.

## Engine signatures that were wrong (fixed 17 Dec)

Eight declarations in `packages/core/src/engine.ts` described a function index.html does not have. Each was checked against
its definition in index.html and corrected, with the old declaration named in a comment beside it:

- `injuryAskDue()` was `boolean`; it returns `{sess, hit}` or null.
- `markInjuryAnswer(answer?)` takes `(session, marked)`.
- `markStreakWeek` / `streakMarks` were typed `weekStartMs: number`; the marks are kept against the week's date-string key,
  and `streakMarks` takes nothing at all.
- `bwFixCandidates()` and `bwFixApply(plan)` both take `(keys: string[])`.
- `bwFixWeightAt(atMs)` takes a date string, `YYYY-MM-DD`.
- `barModeConvertPlan(exerciseName, mode)` takes `(to)`; `barModeConvertApply(plan)` takes `(plan, to, from)`.
- `setSidesFor(exerciseName, mode)` takes `(entry, want)`.
- `applyOwnFix(fix)` takes a weak-point INDEX and reads its route from a module-level `FIX` only the web can set, so it
  cannot be called from outside index.html at all. The corrected declaration says so.

The generated engine was not touched: these are declarations only, and `tests/specs/engineparity.mjs` still passes with the
golden fingerprints unchanged.

## Not reachable without a device

Rest sound (needs `expo-audio` and a device to hear it) and voice entry (needs a device to speak at). Neither is a port
that can be finished here.
