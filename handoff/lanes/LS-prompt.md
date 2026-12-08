# Lane LS: the launch site for getelement26.com

Lead: session_01DDE6raLf5KYzUg2gFbYPyB. Branch `claude/launch-site` from `claude/native-staging`.
Read docs/native/OWNER-DECISIONS.md #24 and #21, handoff/TAKEOVER-COMMON.md ("The design"), and look
at docs/native/redesign/editorial/ (the approved look) and the glass assets (assets/heroes/,
mobile/assets/hero/, handoff/lanes/RS.md).

THE OWNER'S WORDS: "make the launch site for getelement26.com ... make it the same theme as the app
exactly and use liquid shapes and show features and stuff, also make it very interactive using the
uncommon skill on my GitHub, it's in a repo."

THE SKILL: clone https://github.com/ichbleibhier/uncommon- (read-only) and follow
src/skill/uncommon/SKILL.md and every reference it tells you to read, in order (art direction,
research and sourcing, interaction patterns, motion recipes, quality assurance). If your session
also lists a skill called `uncommon`, it is the same skill: you may invoke it. Also apply the
anti-AI-look checklist in handoff/lanes/_common.md.

WHAT TO BUILD, in `launch/` (its own small project; nothing in index.html or mobile/ changes):
- One page at getelement26.com, in the app's exact look: flat #0a0a0a, cream ink #ebe6dc / #bdb7ac /
  #8c877e, hairlines #262421, green #9fd8b8 only for done and new best, Inter Display 800 lowercase
  display words ending in a full stop, tabular numbers, Instrument Sans body, the app's real fonts
  (assets/fonts). Real refractive liquid-glass shapes (reuse RS's renders; you may add a live WebGL
  or CSS refraction layer if it stays fast), meaningful interaction (for example: a real set you can
  log with the app's own tap feel, the glass shape following the cursor/tilt, the belt and plate
  maths, the progression "why?"), each with a purpose, not decoration.
- Show the real features, in plain honest copy (the voice rules in tools/copy/tells.mjs): Gym mode
  logging, progression that explains itself, bodyweight lifts done right, plan import and builder,
  research, records, history, body, coach sharing, backup and CSV, reminders on the phone. Use real
  screenshots of the app (take them yourself with Playwright from the web app and the phone previews).
- Calls to action that are TRUE today: "Open the web app" -> https://getelement26.com/app/ ; the
  iPhone app is "coming to the App Store" (no store badge, no dates, no prices, no fake reviews,
  ratings, user counts or testimonials). Privacy: link a plain privacy page (launch/privacy.html)
  built from docs (store/ and docs/native/ privacy notes); if facts are missing, mark [OWNER TO FILL].
- Accessibility (keyboard, focus, contrast, alt text, Reduce Motion = fades only), mobile first,
  fast (state your page weight and Lighthouse-style numbers you measured), works without WebGL.
- SEO: title, description, Open Graph image, canonical https://getelement26.com/, sitemap, robots.

BUILD FOR CLOUDFLARE PAGES: one script `node tools/site/build.mjs` that writes `site-dist/` with the
launch site at the root and the web app (from tools/build/build.mjs output) under `/app/`. Add
mobile/, packages/ and store/ to the web build's SKIP if that is safe (check with the app's specs:
`E26_APP_ROOT=dist node tests/run.js` for the root/domain specs). Add a spec under tests/specs/ that
builds site-dist and checks: root page loads, /app/ loads the app with its service worker scoped to
/app/, no request leaves for a third-party host you did not list, no console errors.
Write docs/launch/DEPLOY.md: the owner's exact Cloudflare Pages steps (connect the GitHub repo,
production branch `site-live`, build command, output dir, custom domains getelement26.com and www
with www -> root redirect, previews off), and how to roll back.

Rules: handoff/lanes/_common.md (rules part). Never push to main, claude/element26-pdf-importer-timl9t
or site-live; never deploy; nothing paid; no model names in commits; never `git add -A`; do not edit
existing test assertions. Gate before every push: `node tests/run.js`,
`cd mobile && npx jest && npx tsc --noEmit`, `node tools/native/extract-engine.mjs --check`.
Save screenshots (393 and 1440 wide, deviceScaleFactor 2) in docs/launch/shots/. Push after every
step; report to the lead with send_message.
