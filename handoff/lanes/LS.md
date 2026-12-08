# Lane LS: the launch site for getelement26.com

Branch `claude/launch-site` (merged with staging 9b00d36 at 9d16816). Nothing deployed, nothing pushed to protected branches.

## What exists
* `launch/`: the site. `index.html`, `site.css`, `site.js` (demos), `stage.js` (live 3D), `privacy.html`, `robots.txt`, `sitemap.xml`, `og.png`, `img/` (glass renders, app screens, the logo), `vendor/three.module.min.js` (three.js r170, MIT, licence beside it; no CDN).
* Page: hero (the "26." with a live glass atom you can drag, keys and phone tilt on a tap), log a set (real set row, rest clock, a glass plate that drops on each tick), the bar (plate maths in lb and kg, live 3D plates slide onto the sleeve), bodyweight plus belt (loadable steps only, plates hang from the belt), why +5? (the rule, a measuring ring drawn on scroll with true numbers), what's in it (feature index, every row tagged web + iPhone with the proving file in BRIEF.md), the app (real screens), a plate configurator (units, weight, ring colour), and the LAST THING: the real logo (the app's own mark and `mark-sphere.webp`, placed the way the app's opening places it) with the ball dropping in and staying.
* Without WebGL, with Reduce Motion, Save-Data or `?static`: the earlier still page (RS renders, fades only), and the logo with the ball already in place. The logo needs no WebGL.
* Build: `node tools/site/build.mjs` -> `site-dist/` (site at `/`, app at `/app/`). `tools/build/build.mjs` SKIP gained `mobile`, `packages`, `store`, `launch`, `site-dist`. `docs/launch/DEPLOY.md` has the Cloudflare Pages steps and rollback. `docs/launch/BRIEF.md` has the brief, motion score, sources and the feature proof table.
* The logo as the owner sent it is in the repo: `launch/img/logo.png` (880 px), `docs/launch/logo.png`, `launch/img/logo-512.png` (the app icon). The social image `og.png` uses it. I did not touch the GitHub repo settings (the social preview image is a settings page change for the owner).
* Tools: `tools/site/{build,appshots,shoot,probe,lint,record,perf}.mjs`.

## Checks, with what I saw
* `node tests/run.js` on the merged head (9d16816 plus the refreshed app screens): **387 specs passed, SUITE PASS**. The launch spec changed after that run (see next line).
* `node tests/specs/launchsite.mjs` on the final head: **all good**. It builds site-dist, checks the root page, CTA links, iPhone wording, no third-party request, no console errors, the demos, one cream primary, Reduce Motion, the live stage (one canvas, hidden from assistive tech), the logo as the last section with the ball landing and dropping again, `?static`, and `/app/` with its service worker scoped to `/app/`.
* `cd mobile && npx jest`: 67 suites, 538 tests passed. `npx tsc --noEmit`: exit 0. `node tools/native/extract-engine.mjs --check`: engine.generated.js is current. (Run on the merged head; nothing under mobile/ or packages/ changed afterwards.)
* axe-core on the home and privacy pages at 393 and 1440 (before the 3D layer was added): no violations. Not re-run since.
* `node tools/site/lint.mjs` (the voice rules in tools/copy/tells.mjs): no tells.
* `node tools/site/probe.mjs`: the baked renders sit on exactly #0a0a0a (0 to 3 levels off at the edge). With the stage live the renders are hidden.
* Weights (gzip, from file sizes): index.html 5.0 KB, site.css 5.5 KB, site.js 8.5 KB, stage.js 8.5 KB, three.js 171 KB (loaded only after first paint and only with WebGL), fonts 428 KB, glass renders 560 KB, app screens 136 KB, hero loop 624 KB (starts after load). Earlier measured, before the 3D layer: 1.2 MB at first view, LCP 148 ms local, CLS 0.

## NOT done, said plainly
* **Frame time and the 4x CPU throttle measurement were not run.** `tools/site/perf.mjs` is written but unrun: the run was stopped by the owner and a retry was refused. So there is no 60 fps claim. The stage renders only while something is visible or moving, uses one renderer and caps pixel ratio at 2, but it has not been timed.
* **No screen recording.** `tools/site/record.mjs` is written but unrun for the same reason.
* Software WebGL (SwiftShader) is all I could test; real iPhone GPU behaviour, gyro tilt and haptics were not tested. The glass in the live stage is clearly less rich than the RS renders (flat reflections on the plate face); it is a three.js approximation.
* Not checked in Safari or Firefox. axe was not re-run on the final page.
* privacy.html still has `[OWNER TO FILL]` marks. Stale `store/` docs (they say the phone lacks features it now has) were left to the lead.
* The app's `index.html` requests `fonts.googleapis.com` at runtime (noted; allowed in the spec; lead said they will handle it).
