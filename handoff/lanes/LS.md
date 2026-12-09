# Lane LS: PAUSED (owner, 9 Dec). Where it stands and what's next

**Stands:** branch `claude/launch-site` holds a working launch site in `launch/` (v3): every section plays itself on scroll, touch is optional and labelled, the baked glass look is used throughout, no WebGL or 3D library, the real logo ends the page with the ball dropping in. `node tools/site/build.mjs` builds `site-dist/` (site at `/`, app at `/app/`); `docs/launch/DEPLOY.md` has the Cloudflare Pages steps. `tests/specs/launchsite.mjs` passed at 1c58740 (the last commit since then only changed notes, the record script and screenshots). Nothing is deployed.

**Next, when the owner is back:**
1. Run `node tools/site/perf.mjs` and `node tools/site/record.mjs 393` / `1440` (scroll-only) and commit the webm files. I never ran them (the owner stopped those runs).
2. Owner's call on the look and length of v3; the page should read in about 30 seconds of scrolling.
3. Fill the `[OWNER TO FILL]` marks in `launch/privacy.html`; refresh the stale `store/` docs.
4. Re-run the full suite (`node tests/run.js`, 30+ min) before any deploy; it last passed (387 specs) before v3.
5. Deploy only with the owner's yes: Pages project, production branch `site-live`, per DEPLOY.md.

---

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

## Update after the lead's fixes (supersedes the lines above where they differ)
* **Hero is the baked glass again** (the RS render, "26." with the atom). Drag or arrow keys scrub the loop; on a phone a tap on "Tilt the picture" asks for motion permission and tilts it. No live atom, so nothing renders at rest.
* **Log a set** uses the plate baked with the app's own renderer (`tools/site/render_plate.py`), as described in BRIEF.md.
* **Live 3D (why, features, the configurator, the bar, the belt)** is `tools/site/src/stage.js`, bundled by `cd tools/site && npm ci && node build-stage.mjs` into `launch/stage.min.js` (committed): 486 KB raw, 125 KB gzip, down from 675 KB raw and 171 KB gzip. Raw size did not reach the lead's 250 KB aim: the three.js shader chunks that a physical material needs are most of it. `launch/vendor/` now holds only the licence.
* **Look:** the transmission version could not match the baked glass (it read milky and costly), so I dropped the transmission pass. The plate is now glossy dark glass with a clear coat, thin-film colour at the rim, bright soft-box strips in it, a cream ring and the weight printed on the face. That is closer to the app's dark glass but is NOT the same quality as the baked plate; the A/B stills are only in my scratch space, not committed. A real HDRI was not used (not tried); the environment is a few procedural soft-box strips.
* **Cost:** the canvas is now only as big as the visible slot, draws only while something moves, and the configurator no longer spins by itself. Not re-measured: perf.mjs was not re-run (the owner stopped that run earlier, so I left it to the lead).
* **Carousel:** the images no longer use lazy loading; the spec now checks that the slide in view and the next one have `naturalWidth > 0` (it passes here; I could not reproduce the empty slide).
* **Spacing:** section padding and the log slot are smaller. Not re-checked against the lead's recording.
* **Still not done:** the recordings (`tools/site/record.mjs`) were not run by me, so no webm is committed.

## Update v3 (owner feedback via the lead: "too complicated, should be easy, automatic, show what to click") (supersedes the lines above where they differ)
* **Automatic first.** Each section plays its point itself when it scrolls into view: log a set (the rows tick one by one, the baked plate drops, the rest clock starts, the lifted total counts up), the bar (the plates load on: bar, 135, 225), why +5 (the three sessions fill in, then the answer), what's in it (the list moves through its rows), make it yours (cycles through a few plates, units and glass tints), and the logo (the ball drops in and stays).
* **Touch is optional and labelled** in a small line under each: "Your turn: tap a circle to tick a set...", "...drag the slider to change the weight", "...tap the arrows to change a session", "...tap a row", "...tap a unit, plate or glass". The first touch inside a section stops that section's auto-play. Reduce Motion or Save-Data (or `?static`): nothing plays, every section shows its finished state.
* **Cut:** scrambling headings, line-by-line reveals, the measuring rings and crosshairs, the flip buttons, "Drop the plate", "Drop the ball again", the shake, the hero lens, scrub and tilt, the belt, the "the app." carousel (its screens are in the feature list), and the live 3D layer altogether. **three.js and `stage.min.js` are gone** (no WebGL anywhere; `tools/site/src`, `build-stage.mjs` and its package files were deleted).
* **Kept:** one fade-up per section, the plate drop, the bar loading, numbers counting.
* **Baked with the app's renderer** (`pip install scipy` first): `tools/site/render_plate.py` (the log plate loop), `render_bar.py` (one 3/4 sprite per plate size, `launch/img/bar/`, composed in a 2D canvas so the slider takes any load), `render_cfg.py` (36 loops: lb 45/35/25/10/5/2.5 and kg 25/20/15/10/5/2.5, each in clear, amber and cool glass, `launch/video/cfg/`, 1.5 MB in total, only the chosen one loads). Plate sizes and thicknesses in the bar and the configurator are a stylised typical scale (real plates differ by maker, and the page says so). The ring-colour idea became glass tint, because tint is what the renderer can bake.
* Body font is now `launch/fonts/InstrumentSans-subset.woff2` (55 KB, was a 190 KB ttf).
* **Checks:** `node tests/specs/launchsite.mjs` printed "all good" at 1c58740. It now scrolls only, with no clicks, and checks that the rows tick, the rest clock starts, the bar reaches 45+45 and 225, the answer appears, the feature list moves, the configurator cycles and the logo ball lands; then it touches each section and checks that the auto-play stops and the chosen state sticks; and `?static` shows the finished states with no video playing. `node tools/site/lint.mjs`: no tells.
* **Not done:** `perf.mjs` and `record.mjs` were NOT run by me (the owner stopped those runs earlier). `record.mjs` is now scroll-only (no clicks) so the lead can record what a visitor sees. The committed shots in `docs/launch/shots/` are single frames taken mid-sequence by `shoot.mjs`. The live stage no longer exists, so the earlier perf numbers no longer apply; the bar and the plate loops are the only moving parts. The full web suite was last run before v3 (see above); I did not re-run it for the site-only changes since then.
