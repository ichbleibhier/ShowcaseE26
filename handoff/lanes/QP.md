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
Checks: mobile jest 82 suites / 624 tests pass; tsc --noEmit clean; extract-engine --check current.

## 2. Accessibility — web: names guard + 22 tap targets fixed; phone: audit already closed

Phone: re-checked docs/native/A11Y-AUDIT.md against the current code. Headings (78 header roles),
Reduce Motion (useReduceMotion in kit/anim/Hero/GlassHead), CycleStrip without whole-plate opacity,
ReportProblem radios with selected state, Records "No matching movements" + announcement are all
already in. No phone change made; on-device items (focus moves, Dynamic Type) still need a device.
Web: new tests/specs/a11ynames.mjs walks 6 tabs + 14 settings pages at 393 and checks every visible
control for an accessible name. Before: 1 unnamed (input#domsTimeIn) -> after: 0 (added aria-label).
Tap targets (centre +-21.5px must hit the control): before 48 short, after 26. Fix: one scoped block
`<style id="qp-hit-css">`, same look, bigger hit box: gym-row icon buttons, rs-chip/nb-metric-b width,
rest-day move buttons, weigh-in line and every <summary> min-height 44.
Still short (listed by `A11Y_STRICT_TARGETS=1 node tests/specs/a11ynames.mjs`): Today's gear and
cycle plates (Today is locked), inline glossary terms, body goal chips (34px), kit plate chips.
Contrast: already guarded by a11yfloor (passes).
Checks: a11ynames, a11yfloor, web3, cssdupe, dgtoday, dgbody, dgsettings, dgworkout, dgprogram,
dgresearch, polish, history, sheets pass; extract-engine --check current.

## 3. Offline

Web: new tests/specs/offlinelaunch.mjs uses a real service worker: load online, cut the network,
reload, save, reload again. Before: the app started and saved offline, but the heroes/shapes the
first visit had drawn failed to load offline (the first load is not controlled by the worker, so
that art was never cached) -> 5 failed files, screens came back without their art. After: the
page lists the stills it already loaded and posts `e26-warm-art`; sw.js stores them (same-origin
assets/ images only, max 60). 0 failed files offline. The shell, glass files, sounds and fonts were
already precached. Note for release: sw.js VERSION is unchanged (the lead owns version bumps; a
bump reaches existing installs sooner).
Phone: reviewed. Research, plan import and shares already check NetInfo and say "You're offline" /
"No connection ... Nothing has left your phone" in one sentence; logging a workout needs no network.
Checks: offlinelaunch, appload, autoload, storage, swap2, dupedecl, cssdupe, version pass; engine current.

## 4. Empty and error states

Web: new tests/specs/newuser.mjs boots a new user (no data, no plan) on 6 tabs + 14 settings pages at
393: each draws content, shows no raw text (undefined/NaN/[object/Error:) and throws no page error.
Result: all clean already, so no change there. The raw errors were in failed server calls: sync,
gist, repo backup and the push test toasted the browser's own words ("Sync failed: Failed to fetch",
"Load failed"). Before: "Sync failed: Failed to fetch" -> after: "Sync failed: No connection. Your log is
safe on this device; try again when you are online." (new plainFail() beside toast; the service's own
sentences pass through). The plan reader and Gemini paths already had one plain sentence per failure.
Phone: welcome (sign in / create), delete account and the research "couldn't reach" note showed
"Network request failed". Before: "Network request failed" -> after: "No connection. Your log is safe on
this phone; try again when you are online." (mobile/src/lib/plainfail.ts, test plainfail.test.ts); research
keeps its own wording for HTTP errors.
Checks: mobile jest + tsc pass; newuser, sheets, polish, dupedecl, cssdupe, selftest pass; engine current.

## 5. Performance — measured, no change (nothing was a clear win)

tools/qp/perf-web.mjs (393, CPU 4x, median of 3, no service worker): first screen drawn 1.55 s,
DOMContentLoaded 1.57 s, first contentful paint 0.44 s; tab switches (history, body, program,
research, today) draw in 27-34 ms (two frames). First load fetches ~1.9 MB / 38 requests, the biggest
being the six Today hero stills (~630 KB) and two screen overlays, all fetched on purpose by
glass/scene.js so a hero never appears blank on a tab switch; trimming them would trade a small
first-load saving for visible pop-in, so left alone. The 4.7 MB index.html parses within the numbers above.
Phone list screens: History, Records and Research rows are already memoised (RC2); not re-profiled
without a device.

## 6. Store docs — refreshed, nothing submitted

Stale before: policy, terms, listing, privacy answers, manifest notes and README all said the phone had
no plan import, research, share links or push, and the listing said "no plan builder yet"; the code now
has a plan builder, plan import (picked file/text -> plan-reader Worker -> Gemini, no account needed),
the Research tab (public feed down, nothing user-specific up), coach share links (signed-in) and local
reminders / rest alarm (scheduled on the phone, no push registration). After: each doc states that, with
source paths; the privacy-answers file lists the three flows that now count; README says what changed
and what remains the owner's (all placeholders, final App Store Connect answers, Gemini import to be
looked at twice, release-build check). Also noted: the web app no longer calls Google for fonts.
Checks: mobile privacy.test.ts passes (the manifest/answers table is untouched).
