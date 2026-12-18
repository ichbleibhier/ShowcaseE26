# Element 26

A strength-training app: plans, the workout itself, records, recovery, weekly volume, and the
research behind it. A web app (PWA) and an iPhone app sharing one set of rules. In beta.

- **Web app:** `index.html` (the whole app, one file) and `sw.js`, served by GitHub Pages from `main`.
- **iPhone app:** `mobile/` (Expo, React Native).
- **Shared rules:** `packages/core/`, generated from `index.html`.
- **Servers:** `proxy/` (Cloudflare Workers).

**AI agents and developers: read [`AGENTS.md`](AGENTS.md) first.** It has the map of this repo, the
rules and the checks. [`CONTEXT.md`](CONTEXT.md) holds the current numbers, generated from the code.

Every top-level folder (except `sound/`) has a `README.md` saying what it is, whether the live app loads it, and where to start.
