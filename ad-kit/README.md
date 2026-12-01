# Element 26 ad kit (in progress, paused)

Standalone, deterministic pages of the app's real screens for a launch ad. Paused while the
design audit is reviewed; nothing outside this folder is changed by it.

Done so far:
- `src/build-fixture.mjs` builds `fixture/lifter.json`: a sample lifter (not a real person),
  26 weeks of PPL from the app's own `buildPlan()`, every session graded by `scoreWorkout()`.
- `fixture/research-feed.json`: a snapshot of real papers from the live research feed.
- `fonts/`: IBM Plex Mono and Sans (SIL OFL 1.1) and Instrument Sans, as the app uses them.
- `src/runtime.js`: virtual clock, seeded random, pinned animations and video, `seek(t)`.
- `src/bundle.mjs`: inlines the real app into one page per screen, with discovered assets only.

Still to do: the 12 scenarios, recording, tokens, logo, notes, manifest, build script, checks.
Known fixture issue to fix: progression is not written back into the plan's weights.
