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

Not yet assigned (needs the lanes above done first, because it touches every screen):
accessibility pass (VoiceOver labels, larger text, contrast), design pass (N5).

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
