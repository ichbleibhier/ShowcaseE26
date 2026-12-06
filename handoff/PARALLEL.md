# Parallel work on the native app (from 6 Dec 2026)

Several agents work at once: the lead Claude session, extra Claude sessions and Codex.
Each has ONE lane, its own branch, and its own files. Read `handoff/HANDOFF.md` first
(the owner's rules are in section 0 and bind every agent, Codex included), then
`mobile/AGENTS.md`.

## Rules for every lane
* Start from `claude/native-mobile`. Work on your lane's branch only. Never push to
  `claude/native-mobile`, `claude/magical-clarke-exdk0l`, `main` or
  `claude/element26-pdf-importer-timl9t` (that one is the LIVE site).
* Touch only your lane's files. If you need a change outside them, write it down in
  your branch's `handoff/lanes/<lane>.md` instead of making it.
* No real user data, no deploys, no paid services, no secrets in git, no invented
  company name, address or support email (leave `[OWNER TO FILL: ...]`).
* Before you say done: `cd mobile && npx jest` passes, and `node tests/run.js` passes
  from the repo root. Report the real output. Do not weaken a test to make it pass.
* Previews from the browser are labelled "BROWSER PREVIEW, not an iPhone screenshot".
* When finished, write `handoff/lanes/<lane>.md`: what you did, files changed, how you
  checked it, what is left. The lead session reviews and merges.

## Lanes

| Lane | Who | Branch | Owns these files |
|---|---|---|---|
| L0 finish + grade, glass | lead Claude session | `claude/native-mobile` | `mobile/src/app/workout.tsx`, `mobile/src/state/*`, `mobile/src/lib/*`, `glass/*`, `index.html`, `packages/*` (the shared engine) |
| L1 Record Book | Claude session | `claude/native-records` | new `mobile/src/app/records.tsx` (or under `(tabs)` if the lead agrees), new `mobile/src/ui/records/*`, new `mobile/__tests__/records*.test.tsx`. Expo Router picks the new screen up by its file; a link to it from another screen is a note for L0 |
| L2 Today cycle strip, Settings units line, report a problem | Claude session | `claude/native-today-settings` | `mobile/src/app/(tabs)/index.tsx`, `mobile/src/app/(tabs)/settings.tsx`, new `mobile/src/ui/today/*`, new `mobile/src/ui/settings/*`, new tests. Reads `mobile/src/state/AppState.tsx`, does not change it |
| L3 Store documents | Codex | `codex/store-docs` | new `store/` folder only: `store/privacy-policy.md`, `store/terms.md`, `store/account-deletion.md`, `store/app-privacy-answers.md` (Apple's App Privacy questions), `store/privacy-manifest-notes.md`, `store/README.md` |

L0-L3 are DONE and merged into `claude/native-mobile` (6 Dec, ~19:30 UTC).

### Wave 2 (started 6 Dec 2026, evening, by the second lead session)
While wave 2 runs, the lead (L0) owns only: `handoff/*`, `tests/run.js`, `START_HERE.bat`,
`docs/native/*`, and merging. Everything else below belongs to exactly one lane.

| Lane | Who | Branch | Owns these files |
|---|---|---|---|
| L5 rest of finish: celebration, end-of-cycle review, askConfirm sheet, plan fields copied at Start | Claude session (Opus: touches the engine and index.html) | `claude/native-finish2` | `mobile/src/app/workout.tsx`, `mobile/src/app/finished.tsx`, `mobile/src/app/_layout.tsx`, `mobile/src/state/AppState.tsx`, `mobile/src/lib/workout.ts`, `mobile/src/lib/coach.ts`, new `mobile/src/app/cycle-review.tsx`, new `mobile/src/ui/finish/*`, `tools/native/extract-engine.mjs`, `packages/*`, `index.html` (pure refactors only, like settleSession), new `tests/specs/*.mjs` it creates, new `mobile/__tests__/finish2*.test.tsx` |
| L6 switching units on the phone, with backup and undo | Claude session (Opus: rewrites the whole stored state) | `claude/native-units` | `mobile/src/app/(tabs)/settings.tsx`, `mobile/src/ui/settings/*`, new `mobile/src/lib/unitswitch.ts`, new `mobile/src/lib/unitbackup.ts` (its own SQLite key, not `lib/storage.ts`), new `tests/specs/unitswitchparity.mjs`, new `mobile/__tests__/units*.test.tsx`. Uses `AppState.replaceState(fn)` (added by the lead for this); does not edit AppState |
| L7 Apple privacy manifest | Claude session (Sonnet) | `claude/native-privacy` | `mobile/app.json` (the `ios.privacyManifests` block and nothing else), `store/privacy-manifest-notes.md`, `store/app-privacy-answers.md`, `store/README.md`, new `mobile/__tests__/privacy*.test.ts` |
| L9 browser previews for the review center (finished, records, cycle strip, report a problem) | Claude session (Sonnet) | `claude/native-previews` | `review/*` (new entry R20 in `review/data/reviews.js` and its images), `tools/native/preview.mjs` |

### L4 accessibility: the task list is `docs/native/A11Y-AUDIT.md` (Codex audit, 25 findings,
merged 6 Dec). Split in two so part of it runs now without touching L5/L6 files:

| Lane | Who | Branch | Owns these files |
|---|---|---|---|
| L4a accessibility: shared UI + screens no other lane owns | Claude session (Sonnet) | `claude/native-a11y` | `mobile/src/ui/kit.tsx`, `mobile/src/ui/Hero.tsx`, `mobile/src/ui/glass/GlassHero.tsx`, `mobile/src/ui/glass/GlassCanvas.tsx`, `mobile/src/app/welcome.tsx`, `mobile/src/app/(tabs)/index.tsx`, `mobile/src/app/(tabs)/plan.tsx`, `mobile/src/app/(tabs)/history.tsx`, `mobile/src/app/(tabs)/_layout.tsx`, `mobile/src/ui/today/*`, `mobile/src/ui/records/*`, new `mobile/src/ui/a11y.ts`, new `mobile/__tests__/a11y*.test.tsx` |
| L4b accessibility: Workout (incl. the set-row BLOCKER), Finished, Settings, Report a problem | Claude session (Sonnet) | `claude/native-a11y-2` | starts only after L5 and L6 are merged; owns `workout.tsx`, `finished.tsx`, `(tabs)/settings.tsx`, `ui/settings/*` then, uses `ui/a11y.ts` from L4a |

Then L8 design pass (N5), Sonnet, `claude/native-design`, after L4a and L4b.

### Codex (owner pastes the lead's prompt; one job at a time)
| Lane | Branch | Owns | Status |
|---|---|---|---|
| L10 feature-gap inventory (web vs native) | `codex/feature-gaps` | new `docs/native/FEATURE-GAPS.md` (+ its lane note) only | running (owner), not on GitHub at 18:45 UTC |

### Shared files (owner's rule, 6 Dec evening)
index.html, packages/core, the generator, mobile/src/state, mobile/src/lib and
mobile/src/app/_layout.tsx belong to the lead. Exception already granted before the rule: L5 holds
AppState.tsx, lib/workout.ts, lib/coach.ts, _layout.tsx, packages/*, extract-engine and index.html
(refactor only) until it is merged; L6 creates two NEW files in lib/. New lanes get none of these.

## Shared code
Records, cycle and units maths already exist in the generated engine (see HANDOFF,
"N3 Shared source of truth"). Lanes L1 and L2 USE it; they do not copy or change it.
If it lacks something, note it for L0.

## L3 (Codex) brief, in full
Write the store documents for ELEMENT 26's iPhone app as Markdown in `store/`.
Base every statement on what the code actually does: read `index.html`, `mobile/`,
the server code (`proxy/`, `wrangler*.toml`) and `handoff/HANDOFF.md` (sections on sync, auth and the
research worker) to list what data is collected, where it is stored, who it is
shared with, and how a user deletes it. Where a fact is a business decision or
unknown (company name, address, contact email, governing law, data retention
period not set in code), write `[OWNER TO FILL: ...]`; never invent it. Include
`store/app-privacy-answers.md` mapping the app's data to Apple's App Privacy
categories with the code location that justifies each answer. No code changes.
Done when the five documents exist, each claim cites a file, and the README lists
every `[OWNER TO FILL]` item.
