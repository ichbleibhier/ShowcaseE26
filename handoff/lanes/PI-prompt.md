# Lane PI: AI plan import on the phone (Opus)
Branch `claude/native-import` from `claude/native-staging`. Lane note `handoff/lanes/PI.md`.
Owner decision #8 (docs/native/OWNER-DECISIONS.md): "Yes and also make a manual one". This lane is the AI import half.

YOU OWN: `tools/native/extract-engine.mjs` and `packages/core/**` (add the web's import functions to the
generated engine: aiPlanToProgram, adoptImportedPlan and what they need; the engine is generated from
index.html, never hand-edit engine.generated.js), new `mobile/src/ui/plan/import/**`, new
`mobile/src/lib/planimport.ts` (proxy client: request building, response parsing, errors), new tests
`mobile/__tests__/planimport*.test.ts(x)`, a new parity spec `tests/specs/importparity.mjs` (+ list it in
tests/run.js), `mobile/package.json`/lockfile ONLY to add `expo-document-picker` (free, Expo SDK-matched
version via `npx expo install`), `proxy/gemini-worker.js` + its tests ONLY if the phone cannot call it
(see below), `handoff/lanes/PI.md`. NOT index.html (another lane owns it now; if a web function must be
split to be extractable, write the exact refactor in PI.md for the lead instead), NOT plan.tsx (the lead
wires your entry point), NOT state/AppState.tsx (use its existing replaceState / adopt paths; if you need
a new AppState API, describe it in PI.md).

BUILD: an `ImportPlanSheet` component (export it from ui/plan/import/index.ts) the lead will open from the
Plan tab: pick a file (PDF, text, image if the web supports it) or paste text -> a plain notice that the
plan's text is sent to an AI service to read it (owner-approved meaning; keep the web's wording style,
real plain copy) -> send through the SAME proxy and request shape the web uses (read index.html around
the importer: ~33872-34085, `PROXY` constants ~9002) -> the same screening the web does -> a review screen
showing the parsed days and lifts -> confirm -> adopt exactly as the web does (plan history entry so it can
be reverted). Errors: offline, too large, unreadable, rate-limited, proxy refusal; each with a plain
message. Editorial look: use `mobile/src/ui/editorial/*` and `E`/`ETYPE` tokens (handoff/lanes/RK.md).
ORIGIN CHECK: proxy/gemini-worker.js refuses origins not on its list. Find out (read the code, and
docs/native/SERVER-SECURITY.md, and how the phone already calls the account Worker under decision N-03)
whether a phone request is accepted. If not, prepare the smallest safe Worker change with tests, but DO
NOT deploy anything: write in PI.md exactly what the owner must approve. Never put a key in the app.
No real user data, no paid calls in tests (mock the network). Parity: the web and the engine must turn the
same model response into the same program (importparity spec). `cd mobile && npx jest && npx tsc --noEmit`,
`node tools/native/extract-engine.mjs --check`, and the specs you touch must pass. Push after every step.
Read handoff/lanes/_common.md for the general rules (no git add -A, no model names in commits, etc.).
