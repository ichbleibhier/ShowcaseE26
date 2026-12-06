# Publishing a compact copy (review R07)

Owner's answer to R07: **yes, add a publish step.**

`tools/build/build.mjs` writes `dist/`, a copy of the app with its scripts and styles minified
(comments, spacing and local names removed). Source files are never changed.

```
cd tools/build && npm install && npm run build
E26_APP_ROOT=dist node tests/run.js        # the suite, driving the built copy
```

Measured on 6 Dec 2026: `index.html` 4.37 MB (1.43 MB gzipped) → 2.16 MB (0.67 MB gzipped).

**Full suite against the built copy (6 Dec 2026): 349 of 352 passed.**
* `polish` and `runorder` fail on `dist` only, by construction: those checks read a function's
  own source text through the page (`quietFinish.toString()`, `String(downContext)`) and look
  for exact code, which minifying rewrites. Both pass against the source. They are source
  checks, not behaviour checks.
* `specui` failed on the source as well in the same check (a modal where the spec expects an
  inline page) and passed on `dist` in a re-run: an intermittent, existing failure, not caused
  by the build. Worth its own look.

## Not switched on yet

The live site is served straight from `main`. Serving `dist/` instead means changing how the
site is deployed (for example a GitHub Action that builds and publishes `dist/` to Pages, and
switching Pages' source to "GitHub Actions"). That is a production change and needs the owner's
go-ahead when the redesign is merged. Note the web copy is being retired on 14 Dec 2026 (the
move announcement); the same step is what the App Store / Google Play builds should package.
