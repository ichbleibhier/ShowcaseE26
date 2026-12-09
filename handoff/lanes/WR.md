# Lane WR: web release preparation (release 2026.12.09.1)

Branch `claude/web-release`, cut from `claude/native-staging` (8ecf424). Nothing was published, pushed to main or the live branch, and `proxy/` was not touched.

## What changed
- `index.html`: `APP_VERSION` and `NEWS_FOR` are "2026.12.09.1". One new NEWS entry on top, "A new look" (new finish, the rainbow rim on each screen's main button, gym mode as the one workout screen, Your week with the missed card on rest days only, the soreness reminder, research picks first, complete exercise library, belts on the plate steps, variant estimates). Every earlier entry is kept.
- `sw.js`: `VERSION` is the same string.
- `packages/core/src/engine.generated.js`: regenerated with `tools/native/extract-engine.mjs` (it carries `APP_VERSION`).
- `tests/specs/upgrade1209.mjs`: new spec. No existing assertion was edited.

## The upgrade spec
It serves the live build (`git show fe67790:index.html` and `sw.js`) from a local http server, because a real service worker needs http. It makes a sample person through the live app's own code: 24 sessions, 20 body weights, a plan edit, units, rest time, niggle, alias, a custom field. Then it swaps the server to the new build at the same origin, runs `registration.update()`, and reloads. Every request that is not to the local server is refused, so nothing leaves the machine.

It checks that:
- the live worker is active and the new worker installs its own caches;
- the old page is sent `e26-updated` or `e26-shell-updated` and keeps its session;
- a launch after that runs 2026.12.09.1;
- no storage key was renamed or dropped (no key was added);
- every stored value is unchanged, by deep subset;
- every tab opens with no page error.

Two stored values change, and both are named in the spec:
- `viewMode` "regular" becomes "focus". This is OWNER-DECISIONS #20 (gym mode is the only workout screen) and is asserted.
- `storageAsked` is a timestamp that is restamped.

Result: ALL OK.

## URLs the new index.html calls
The set of calls is identical to the live build (fe67790). The `apiFetch` paths, the research paths and the `fetch(` calls were compared by script, and no new URL, path or query parameter was added.

| Host | Paths the app calls | In the live build | New in this build |
|---|---|---|---|
| element26-accounts.ferbyablon.workers.dev | /account, /data, /session, /report, /share, /share/, /shares, /push/status, /push/subscribe, /push/unsubscribe, /push/schedule | yes | none |
| element26-research.ferbyablon.workers.dev | /research/feed?since=... | yes | none |
| element26-gemini.ferbyablon.workers.dev | POST to the worker root (plan reader) | yes | none |
| api.github.com | sync (the user's own token) | yes | none |
| fonts.googleapis.com, fonts.gstatic.com | fonts | yes | none |

I could not probe the live workers. This session's proxy returns 403 for workers.dev, and I did not widen the network. So whether the live workers serve each path is not checked here. Since the new build asks for nothing the live build did not, a mismatch would already exist today.

The app's behaviour when a call fails is unchanged: account calls time out after 4 s and the app works locally. The upgrade spec runs with all of them refused and the app opens, on every tab, with no error.

Risk: `proxy/research-worker.js` and `proxy/gemini-worker.js` differ from fe67790 (new `/research/restyle` and others). Those are server-side and not called by the web app. Deploying them is a separate decision for the lead.

## Full run
FULL_RUN_LINE
