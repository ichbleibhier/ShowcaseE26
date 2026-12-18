# review/: the local Review Center (not in the app)

The Review Center: a local web page where the owner reviewed screens, copy and decisions side by
side with the real app. **Local only, never deployed, not part of the app.**

- Run: `node review/serve.mjs` (or `Start-Review.bat` on Windows), then open http://localhost:2626.
- `index.html`: the review center. `data/`: its review items, decisions and tracker.
- `copy-*.html`: copy review passes. `shots/`: screenshots it shows.
- `tests/specs/review.mjs` checks it.
