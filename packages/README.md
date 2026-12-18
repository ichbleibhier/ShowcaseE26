# packages/: the shared rules (@element26/core)

`core/` (`@element26/core`): the rules the phone app shares with the web app.

- `core/src/engine.generated.js` is **generated** from `index.html` by
  `node tools/native/extract-engine.mjs`. Never edit it; change `index.html` and regenerate.
  `splits.generated.ts` is generated the same way (`tools/native/extract-splits.mjs`).
- `core/src/*.ts`: typed wrappers the phone imports (`engine.ts`, `schedule.ts`, `units.ts`, ...).
- `core/test/`: parity tests proving the phone gets the same answers as the web app.
  Run: `cd packages/core && npm ci && npm test`.
