# Lane DM: move to the owner's own domain (Opus, shared logic)

Lead: session_01DDE6raLf5KYzUg2gFbYPyB. Branch: `claude/native-domain` from `claude/native-staging`.
Read `docs/native/OWNER-DECISIONS.md` #21 first, then `handoff/HANDOFF.md` section "LIVE SITE".

Goal: the web app, coach share links (#share=token) and the app's launch page will live at
**https://getelement26.com** (owner is buying it; hosting = Cloudflare Pages). Prepare the code so the
switch is a small, reviewable step. Nothing goes live from this lane.

Do:
1. ONE source of truth for the public site address: a constant in index.html (web) and one in
   mobile (replace `SHARE_PAGE` in mobile/src/ui/shares/client.ts; share links on the phone use it).
   Web share links keep building off location (works on any host) — check that is still right.
2. Allowed origins: add `https://getelement26.com` and `https://www.getelement26.com` to
   proxy/accountworker.js, proxy/research-worker.js and proxy/gemini-worker.js, KEEPING both
   github.io addresses. Update their specs (tests/specs/origin.mjs, accountworker.mjs,
   planreaderworker.mjs) by ADDING cases; do not edit existing assertions.
   WARNING: Cloudflare Workers Builds deploys proxy/gemini-worker.js from pushed branches. An
   added origin is harmless, but say in your report exactly what changes in that file.
3. Check index.html, sw.js, manifest, icons and the service-worker scope work at a domain ROOT
   (today they assume the /ShowcaseE26/ sub-path). Relative paths must work in both places. Add a
   spec that loads the app served from "/" as well as from "/ShowcaseE26/".
4. The move for existing web users: data lives per origin (localStorage). Prepare, do NOT
   publish, a "we moved" version of the GitHub page that carries a user's data to the new
   address safely (read tools/moved-site/ from the earlier account rename; reuse that approach;
   never lose or overwrite data on the new site without a confirm). Spec it.
5. Write docs/native/DOMAIN-MOVE.md: the owner's exact steps (buy at Cloudflare Registrar,
   create a Pages project from this repo with the production branch, add the custom domain),
   the switch-over order, how to roll back, and what we tell users.

Rules: handoff/lanes/_common.md (rules part) applies. Never push to main or
claude/element26-pdf-importer-timl9t; never deploy; no paid steps; no model names in commits;
never `git add -A`. Gate before every push: `node tests/run.js`,
`cd mobile && npx jest && npx tsc --noEmit`, `node tools/native/extract-engine.mjs --check`.
Push after every step. Report to the lead with send_message when done.
