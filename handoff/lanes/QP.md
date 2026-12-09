# Lane QP — quality pass log

## 1. Self-host the fonts — code done, screenshot diff NOT captured

Before: index.html asked fonts.googleapis.com / fonts.gstatic.com on every load for IBM Plex
Mono + Sans, and the plan/report Word exports linked Instrument Sans from Google. Nothing in
the CSS used IBM Plex any more (every font variable is already Instrument Sans or Inter Display,
served from assets/fonts/ and precached by sw.js).
After: all Google font links removed from index.html (head and both export builders); the
head carries a comment saying why. sw.js keeps FONT_HOSTS only to serve stale older pages from
cache. engine.generated.js regenerated with extract-engine. No visible change expected: the
removed stylesheet defined families nothing referenced.
Not done: before/after screenshots at 393 — the sandbox permission classifier denied the
Playwright script twice, so docs/native/quality/ has no images yet.
Checks: mobile jest 82 suites / 624 tests pass; tsc --noEmit exit 2 (see report); extract-engine --check current.
