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

L0-L3 are DONE and merged. Wave 2: L4a, L6, L7, L9 DONE and merged (6 Dec ~18:48 UTC); L5 running.
Old note: L0-L3 are DONE and merged into `claude/native-mobile` (6 Dec, ~19:30 UTC).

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
| L10 feature-gap inventory (web vs native) | `codex/feature-gaps` | new `docs/native/FEATURE-GAPS.md` (+ its lane note) only | DONE, merged e179fd5 |

L10 DONE and merged (e179fd5): `docs/native/FEATURE-GAPS.md` groups the remaining web features
into lanes A-K. That is the master backlog. Our lane ids for them, in start order:

### Wave 3 plan (start each when running lanes drop to 3 or fewer; never two owners per file)
| Order | Lane (gaps doc) | Who | Branch | Owns | Can start when |
|---|---|---|---|---|---|
| 1 RUNNING `session_01XoKAnfnVoWnVXCsqyyADmd` | L11 = F Research: feed, topics, search, paper detail, saved/read, offline copy | Sonnet | `claude/native-research` | new `mobile/src/app/research*.tsx`, new `mobile/src/ui/research/**` (its Worker client lives here, NOT in lib/), new `mobile/__tests__/research*.test.tsx` | now-ish (new files only). Lead wires the tab after L4a frees `(tabs)/_layout.tsx` |
| 2 RUNNING `session_01XoKAndPd5X66VFbTZwkAAf` | L12 = D History: session detail, filter/search | Sonnet | `claude/native-history` | new `mobile/src/app/session*.tsx`, new `mobile/src/ui/history/**`, new tests | new files only; lead adds the link in history.tsx after L4a merges |
| 3 RUNNING `session_01XoKAndTrKw2f3ReKS8mBeH` (base staging) | L4b accessibility part 2 (see above; also owns cycle-review.tsx, ui/finish/*) | Sonnet | `claude/native-a11y-2` | workout.tsx, finished.tsx, settings.tsx, ui/settings/* | after L5 + L6 merge |
| 4 RUNNING `session_01XoKAneew72fmD6HpSw529N` (base staging, Opus session on the lead's behalf) | E0 shared engine extraction (gaps doc "E0"): rest/check-in, session edit/side pairs/swaps, plan edit, Body analysis, share snapshot, each with a web-vs-engine parity spec | Opus | `claude/native-engine` | index.html (pure refactors), extract-engine, packages/**, lib/* existing files, state/* | after L5 merges (it holds those files). Codex K1 writes the API spec first (below) |
| 3b RUNNING `session_01XoKAngX7rpE7YX92EGfG25` (base staging) | L13 review previews R21 of the new screens | Sonnet | `claude/native-previews2` | review/*, tools/native/preview.mjs | started |
| 5 | B Today: rest-day choice, check-ins, advice stack | Sonnet | `claude/native-today2` | `(tabs)/index.tsx`, `ui/today/**` | after E0 (rest rules) and L4a |
| 5 | C `session_014aeDUuPXeQ66y6Tr2NBcE7` Plan: split picker, exercise editor, plan quality/history | Sonnet | `claude/native-plan` | `(tabs)/plan.tsx`, new `ui/plan/**` | after E0 (plan edits) and L4a |
| 5 | E Body tab | Sonnet | `claude/native-body` | new `app/body*.tsx`, new `ui/body/**` | after E0 (Body analysis) |
| 6 | A Workout depth: side pairs, supersets, wave targets, swaps, notes, plates, rest alarm | Opus (session semantics) | `claude/native-workout2` | workout.tsx, new `ui/workout/**` (lib/workout.ts changes go through the lead) | after L5, L4b, E0 |
| 6 | H Settings: gyms/equipment, training prefs, haptics/text prefs | Sonnet | `claude/native-settings2` | settings.tsx, ui/settings/**, new `app/data*.tsx` | after L6, L4b, E0 |
| 7 | G first run: onboarding (Opus) | Opus | `claude/native-onboarding` | welcome.tsx, new `app/onboarding*.tsx`, new `ui/onboarding/**` | after E0 (buildPlan) and L4a |
| later | I coach sharing, J reminders/push, AI/PDF import, profiles, JSON/CSV/gist data tools, move notice | — | — | — | need owner decisions (privacy, Worker changes/deploy, legacy sync); ask one at a time |

### Codex queue (one at a time)
1. K1 E0 engine API spec — DONE, merged.
2. K2 iPhone check list — DONE, merged: `docs/native/DEVICE-CHECKS.md` (31 items; lead adds L5 items and ticks off item 16 "1 sets" / item 1 account bug once fixes are pushed).
3. K3 App Store listing draft — DONE, merged.
4. K4 owner decisions — DONE, merged: `docs/native/OWNER-DECISIONS.md` (15 decisions; the lead asks them one at a time and records answers there).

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

## K1 (Codex) brief, in full — engine API spec for E0
You are lane K1 of a parallel effort on the ELEMENT 26 native iPhone app. Work on branch
codex/engine-api, started from claude/native-mobile. 1. Read handoff/PARALLEL.md, handoff/HANDOFF.md
section 0 (the owner's rules bind you) and its N3 section (how packages/core is generated from
index.html by tools/native/extract-engine.mjs: roots, cuts, host callbacks), docs/native/FEATURE-GAPS.md
(section "E0") and mobile/AGENTS.md. 2. Task: write docs/native/ENGINE-API.md, a spec for extracting
the next web rules into the generated engine. For each feature family in FEATURE-GAPS "E0" and
lanes A-E (rest days and check-ins: takeRestDay, releaseRestDay, restOwedNow, scheduledRestToday,
sleepWindow, energyDue; session editing, side pairs, swaps, supersets: openSessionEditor,
applyPairsPlan, pairSidesOf, applySwap, supersetPair, supersetRounds, planEntry, setPrescription;
plan editing: buildPlan, buildCustomSplit, switchSplit, setSplitLayout, planOrderFix, planRevert;
Body: bodyAnalysis, computeBodyAnalysis, landmarkCalibration; share snapshot: shareSnapshot), list:
the pure core function(s) to root (file line in index.html), what each reads and writes in the
state S, every global, DOM, localStorage, Date.now, fetch or UI call it reaches (with line numbers),
which of those are already cut in extract-engine.mjs and which need a new cut or host callback
(propose its name, signature and safe default), whether a UI function must first be split into a
pure part (name the split, as settleSession was split out of finishWorkout), and the inputs and
outputs a parity spec should compare. Mark anything you are unsure of as UNSURE with the reason.
Order the families by how many native lanes they unblock. 3. Change no code, no tests, no existing
file. Only add docs/native/ENGINE-API.md and handoff/lanes/K1.md (what you read, limits). 4. No
deploys, no paid services, no real user data. Commit and push only to codex/engine-api.

### Wave 3, batch 1 (started 6 Dec ~20:20 UTC by lead `session_014aeDUxBkp3gsryYU5nhi82`; base `claude/native-staging` at the commit adding this table)
E0 families 1-3 are merged (handoff/lanes/E0.md); the old E0 and L13 sessions stopped.
Route rule for every lane: an undeclared file in `mobile/src/app` breaks the router tests. Put a
new screen's component in the lane's `ui/<area>/` folder and write in the lane note which route
file and `Stack.Screen`/`Tabs.Screen` the lead must add (as L12 did). State writes go through
`AppState.replaceState(fn)` with engine calls on a copy (as L6 did); lanes B, C, E, H do not edit
`mobile/src/state` or `mobile/src/lib`.

| Lane | Who | Branch | Owns these files (nothing else) |
|---|---|---|---|
| E0b `session_014aeDUvU4nENATM8Z3ug3ig` engine families 4-5: Body analysis (computeBodyAnalysisAt split, landmarkCalibration), share snapshot (buildShareSnapshot) | Opus session | `claude/native-engine2` | `index.html` (pure refactors), `tools/native/extract-engine.mjs`, `packages/**`, new `tests/specs/bodyparity.mjs`, `tests/specs/shareparity.mjs`, `tests/specs/_e0parity.mjs` |
| A `session_014aeDUxMEpTcaefUzbTQDTy` workout depth: side pairs, supersets, wave/percentage targets, swaps, notes, plate line, rest alarm | Opus session | `claude/native-workout2` | `mobile/src/app/workout.tsx`, new `mobile/src/ui/workout/**`, `mobile/src/lib/workout.ts`, `mobile/src/lib/coach.ts`, `mobile/src/state/AppState.tsx` (granted to this lane only), new `mobile/__tests__/workout2*.test.tsx` |
| B `session_014aeDUve43xhXfxvWRBWBiq` Today: rest day take/release, skip day, sleep/energy check-ins, advice stack | Sonnet session | `claude/native-today2` | `mobile/src/app/(tabs)/index.tsx`, `mobile/src/ui/today/**`, new `mobile/__tests__/today2*.test.tsx` |
| C Plan: split picker/custom split/layout, exercise editor, plan history + revert | Sonnet session | `claude/native-plan` | `mobile/src/app/(tabs)/plan.tsx`, new `mobile/src/ui/plan/**`, new `mobile/__tests__/plan2*.test.tsx` |

Next when one finishes: E Body (Sonnet, after E0b; new `ui/body/**`, lead adds the tab between
History and Plan), H Settings (Sonnet, after A frees nothing it needs: settings.tsx, ui/settings/**),
G onboarding (Opus, after A releases state/), L13b previews R21+R22 (Sonnet), L8 design last.

Batch 1 (E0b, A, B, C) DONE and merged into staging 1aea994 (6 Dec ~21:20 UTC).

### Wave 3, batch 2 (started 6 Dec ~21:25 UTC; base `claude/native-staging` at the commit adding this table)
| Lane | Who | Branch | Owns these files (nothing else) |
|---|---|---|---|
| E0c engine roots the lanes copied or lacked (A.md, C.md, B.md lists): side/superset helpers, plate maths, swap options, exercise notes, plan-change log, Today note builders; then switch the phone's copies to the engine | Opus session | `claude/native-engine3` | `index.html` (pure refactors), `tools/native/extract-engine.mjs`, `packages/**`, `mobile/src/lib/workout.ts`, `mobile/src/ui/plan/planops.ts`, new `tests/specs/*parity.mjs` it creates, new `mobile/__tests__/engine3*.test.ts` |
| E Body tab: verdict, muscle map/volume bands, facts and things to know, muscle detail, weigh-ins and measurements, injuries | Sonnet session | `claude/native-body` | new `mobile/src/ui/body/**`, new `mobile/__tests__/body2*.test.tsx`. The lead adds `(tabs)/body.tsx` between History and Plan |
| H Settings: gyms and equipment, training preferences, rest timer/sound, haptics, licence/help | Sonnet session | `claude/native-settings2` | `mobile/src/app/(tabs)/settings.tsx`, `mobile/src/ui/settings/**`, new `mobile/__tests__/settings2*.test.tsx` |
| G first run: guided onboarding (goal, split, equipment, units, plan start) | Opus session | `claude/native-onboarding` | `mobile/src/app/welcome.tsx`, new `mobile/src/ui/onboarding/**`, `mobile/src/state/AppState.tsx` (granted to this lane only), new `mobile/__tests__/onboarding*.test.tsx`. Route files: the lead adds them |

### Copy lanes (owner, 7 Dec: "humanize all written text and the AI-written paper summaries")
Web copy: already done (passes 1-3, R15-R17; copystatic/copytells guard every string). These two
lanes cover the rest. No other lane runs, so the copy lane may touch strings in any mobile file.
| Lane | Who | Branch | Owns these files (nothing else) |
|---|---|---|---|
| CP `session_014aeDUuF7PfEwVKRgiDQ7Ma` phone copy pass: every user-facing string in the app, humanizer checklist, review page | Sonnet session | `claude/native-copy` | string literals in `mobile/src/**` (words only, no logic), `store/app-store-listing.md`, new `review/copy-native.html`, a new R22 entry in `review/data/reviews.js`, expectations of exact words it changed in `mobile/__tests__/*` (listed in its note), new `mobile/__tests__/copy2*.test.tsx` |
| CW `session_014aeDUvj4SByMsRDdkiiajb` research summaries: the Worker's summary prompt gets the house voice + a tells check before a summary is stored; a re-summarise path for stored papers | Sonnet session | `claude/research-copy` | `proxy/research-worker.js`, new `tests/specs/researchcopy.mjs`, `tests/specs/researchworker.mjs` (add checks only), new `docs/native/RESEARCH-COPY.md` (sample before/after). NO deploy, NO backfill run: both wait for the owner's yes |

### Previews lane (started 7 Dec ~01:10 UTC)
| Lane | Who | Branch | Owns these files (nothing else) |
|---|---|---|---|
| L13b browser previews R21: every screen added since R20 (finish/celebration/ask sheet/cycle review, Research, units, History detail+filter, Today rest/check-ins, Plan editing, Workout pairs/supersets/swap/notes/rest, Body tab, Settings pages + gear, onboarding) | Sonnet session | `claude/native-previews3` | `tools/native/preview.mjs`, `review/shots/R21-*`, new `review/r21.html` if needed, the R21 entry in `review/data/reviews.js` (lane CP adds R22 there; the lead resolves the merge) |

### Web copy escapes lane (started 7 Dec ~01:30 UTC)
Lane CP found that tools/copy/extract.py (copystatic) does not decode \uXXXX escapes, so web
strings written with "—" (and other escaped dashes/quotes) were never checked or rewritten.
| Lane | Who | Branch | Owns these files (nothing else) |
|---|---|---|---|
| CE web copy, escaped strings: fix the extractor, rewrite every user-facing string it now finds, regenerate the engine and any golden whose words changed | Opus session | `claude/web-copy-escapes` | `index.html` (user-facing words only), `tools/copy/*`, `tests/specs/copystatic.mjs`, `tests/specs/copytells.mjs` (checks may only get stricter), `tools/native/extract-engine.mjs` (regenerate only), `packages/core/src/engine.generated.js` (regenerated), golden fixtures whose words change (with UPDATE_GOLDEN / E26_WRITE_GOLDEN, each listed), `mobile/src/ui/finish/review.ts` (keep the phone's copy of the cycle-review words equal to the web), new `review/copy-escapes.html`, the R23 entry in `review/data/reviews.js` |

### Lane L8 design pass (started 7 Dec ~01:22 UTC)
| Lane | Who | Branch | Owns |
|---|---|---|---|
| L8 `session_014aeDUwxmU6GdW5s8vVKTK9` phone design pass (looks only, tokens in one place, before/after previews) | Sonnet session | `claude/native-design` | `mobile/src/ui/**` and `mobile/src/app/**` styling only, new `mobile/src/ui/tokens.ts`, new `mobile/__tests__/design*.test.tsx`, new `docs/native/DESIGN-PASS.md` + `docs/native/design/`. Owner, 7 Dec: must first use find-skills to find design-critique and design-fix skills, use them before and after each screen, and list them in DESIGN-PASS.md. NOT index.html, packages, state, lib, review/, tests/ |

### Look-like-the-web + web fix (started 7 Dec ~02:06 UTC). Owner: "they don't really look like the web app, only some pages, and the nav doesn't have the icons"
| Lane | Who | Branch | Owns |
|---|---|---|---|
| V1 `session_014aeDUx8HTmyd57RtSQUDsA` tab bar icons (web's nav SVGs via react-native-svg), Today, Workout, Finished, cycle review, Settings, Welcome, shared kit | Sonnet | `claude/native-look1` | (tabs)/_layout.tsx, (tabs)/index.tsx, workout.tsx, finished.tsx, cycle-review.tsx, settings.tsx, welcome.tsx, ui/today, workout, finish, settings, glass/*, Hero.tsx, kit.tsx, tokens.ts, theme.ts, new ui/NavIcons.tsx, tools/native/web-shots.mjs, docs/native/look/*, LOOK-V1.md, look1 tests |
| V2 `session_014aeDUxRwbk6D2tJGjMBzUQ` History, Session, Body, Plan, Research, Records, Onboarding | Sonnet | `claude/native-look2` | those route files + ui/history, body, plan, research, records, onboarding/* (styles), tools/native/web-shots2.mjs, docs/native/look/*, LOOK-V2.md, look2 tests. NOT kit/tokens/theme |
| W1 `session_014aeDUw97XtzY237Q58jDmu` web first run: "Use this plan" reopens the importer (G finding 2) | Opus | `claude/web-firstrun-adopt` | index.html (that handler), new tests/specs/firstrunadopt.mjs, tests/run.js REQUIRED, regenerated engine. NOT mobile/ |

### Redesign Phase A (started 7 Dec ~05:50 UTC), owner #16, plan docs/native/REDESIGN.md
| Lane | Who | Branch | Owns |
|---|---|---|---|
| RA `session_014aeDUuHm8yVjvhZWsoGUqk` dark glass design system: DIRECTION.md, tokens, theme, kit rebuild (+ V2's look2/parts moved in), tab bar glass + shared bottom inset, dev StyleGuide, before-SCORES | Sonnet | `claude/redesign-a` | mobile/src/ui/tokens.ts, theme.ts, kit.tsx, look2/parts.tsx, NavIcons.tsx, (tabs)/_layout.tsx, new ui/dev/*, docs/native/redesign/*, ds* tests. NOT the hero (herolock) |
| W1 web first-run adopt bug: MERGED 8f5ddcc, archived | Opus | `claude/web-firstrun-adopt` | done |

### Redesign Phase B (started 7 Dec ~06:20 UTC). RA merged (6cbaf22): kit, tokens, theme, anim, inset, tab bar are FROZEN for B lanes
| Lane | Who | Branch | Owns |
|---|---|---|---|
| RB1 `session_014aeDUwqk3JqBuHL4pArovz` Today (not the hero), Workout, Finished, Cycle review, Records | Sonnet | `claude/redesign-b1` | (tabs)/index.tsx minus hero, ui/today, workout.tsx, ui/workout, finished.tsx, cycle-review.tsx, ui/finish, records.tsx, ui/records, rb1 tests |
| RB2 `session_014aeDUyPRKVnVZSWi31cnkS` History, Session, Body, Plan | Sonnet | `claude/redesign-b2` | (tabs)/history.tsx, ui/history, session.tsx, (tabs)/body.tsx, ui/body, (tabs)/plan.tsx, ui/plan, ui/look2/parts.tsx, new ui/scales.ts, rb2 tests |
| RB3 `session_014aeDUx6KtUTRRdWgQwXWHk` Research, Settings, Onboarding (styles), Welcome | Sonnet | `claude/redesign-b3` | (tabs)/research.tsx, ui/research, settings.tsx, ui/settings, onboarding.tsx, ui/onboarding (styles), welcome.tsx, rb3 tests |

### Redesign Phase C + E (started 7 Dec 08:04 UTC, from staging 3a531d9)
| Lane | Session | Model | Branch | Owns |
|---|---|---|---|---|
| RC smoothness | session_014aeDUwzhJW77zZFy3oHF4W | Sonnet | claude/redesign-c | mobile/ (not ui/glass, Hero.tsx; no new routes), docs/native/redesign/MOTION-AUDIT.md, handoff/lanes/RC.md |
| RE web port | session_014aeDUupdX13SWuW2KE81i1 | Opus | claude/redesign-e | index.html (not the hero), docs/native/redesign/web/, new tests/specs only, handoff/lanes/RE.md |

Both append to docs/native/redesign/SCORES.md (append-only conflicts: keep both sides).

## Wave R: Editorial + liquid redesign (lead `session_01DDE6raLf5KYzUg2gFbYPyB`, from 7 Dec ~14:40 UTC)
All lanes start from `claude/native-staging`. Prompts: `handoff/lanes/_common.md` + `<LANE>-prompt.md`.
The web lane starts from STAGING, not from `claude/redesign-e2` (that branch is the wrong direction;
only its screenshot/diff tooling is reused).

| Lane | Model | Branch | Owns | Status |
|---|---|---|---|---|
| RS glass shapes | Opus | `claude/redesign-shapes` | tools/glass/**, NEW files in mobile/assets/hero/ and assets/heroes/, docs/native/redesign/shapes/ | phase 1: contact sheet, then waits for the owner's pick |
| RW web | Opus | `claude/redesign-web3` | index.html, tests/specs (new + decision-17 visual specs), assets/fonts/, docs/native/redesign/web3/, SCORES.md (append) | started |
| RK phone kit | Sonnet | `claude/redesign-kit` | ui/tokens, theme, kit, anim, scales, reveal, inset, NavIcons, ui/dev, ui/editorial (new), (tabs)/_layout.tsx, the useFonts line, mobile/assets/fonts | started |
| RP1-RP3 phone screens | Sonnet | `claude/redesign-p1..3` | screen groups (see HANDOFF "The plan to run now" 3) | after RK merges |
| RA2 feature-gap re-audit | Sonnet | `claude/feature-gaps2` | docs/native/FEATURE-GAPS.md only | queued (Codex out of usage) |
