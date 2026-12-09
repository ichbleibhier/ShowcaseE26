# Lane WR — web release preparation (owner said yes, 9 Dec 2026: "the web version live now")

You are lane WR of ELEMENT 26 (github.com/ichbleibhier/ShowcaseE26). Lead: session_01VNSYhtrTDt9zCL42VdryTo.
Branch: `claude/web-release`, cut from `claude/native-staging` (4a060eb or newer). Push after every step.

The live web app is GitHub Pages from `claude/element26-pdf-importer-timl9t` (= main = fe67790, release
2026.12.06.1). The LEAD publishes, not you: NEVER push to main, the live branch, or deploy anything.

## Do
1. Release commit like the last one (see fe67790 / 11142f7): bump APP_VERSION in index.html and VERSION in
   sw.js to "2026.12.09.1" (same string, the scheme note in index.html). Add ONE NEWS entry at the top
   (keep every earlier entry; the news and licence specs check this) in the app's plain voice: the new look,
   the rainbow highlight on the main button, the soreness reminder, the rest-day missed card, and the other
   user-visible changes since fe67790 (read `git log fe67790..HEAD -- index.html` subjects). Short.
2. Upgrade safety (no real user data): in Playwright, load the LIVE build (git show fe67790:index.html and
   sw.js served locally), create a sample user with workouts, body weights, plans, settings; then serve the
   new build at the same origin and reload, including the service-worker update path ("e26-updated"). Prove
   every item survives, nothing is renamed or dropped, and the app opens without errors. Write it as
   tests/specs/upgrade1209.mjs (new spec; never edit existing assertions).
3. Server compatibility, READ-ONLY: list every URL the new index.html calls (accounts, research, gemini,
   anything else). For each, say whether the live workers serve it. Check only with harmless requests
   (OPTIONS/GET of public endpoints); never create accounts, never send user data, never use tokens.
   Report any call the live servers don't support yet, and what the app does then.
4. Run `node tests/run.js` (full, background; needs an unshallowed clone and npm ci in mobile/ and
   packages/core/). Rerun redesign5/specui/altadd alone if they fail (load-sensitive).
5. Write handoff/lanes/WR.md: what changed, the spec, the URL table, the full-run final line.

## Rules
Existing test assertions are never edited. Never git add -A; never commit node_modules. No AI model
names in commits, code or docs. Commit trailer:
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Don't touch proxy/ (a push there can redeploy a live worker). Report to the lead with send_message
(session_01VNSYhtrTDt9zCL42VdryTo): the sha, the full-run line, the URL table, anything risky.
