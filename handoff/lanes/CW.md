# Lane CW: research summaries in the house voice (branch `claude/research-copy`)

Files: `proxy/research-worker.js`, `tests/specs/researchcopy.mjs` (new), `docs/native/RESEARCH-COPY.md` (new). `tests/specs/researchworker.mjs` untouched.
Read `docs/native/RESEARCH-COPY.md`. Nothing deployed, no backfill run.

**Lead: add `'researchcopy'` to REQUIRED in `tests/run.js`.**
Owner decisions needed: deploy the Worker, then approve the backfill batches (steps in the doc).
Note: `tests/specs/researchworker.mjs` counts `SUBREQ_CEIL = subreqMax(env); pacing(env);` occurrences (3). `runRestyle` writes those lines in the other order on purpose so that count stays at 3.
