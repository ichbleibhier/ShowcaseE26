# Lane DM: the move to getelement26.com (owner decision 21)

Branch `claude/native-domain`, from `claude/native-staging`. Nothing deployed, nothing published,
no DNS or Pages setting touched. The owner's checklist is `docs/native/DOMAIN-MOVE.md`.

## What was done

1. **One site address.**
   - Web: `E26_SITE` in `index.html`, next to `E26_API`. Still `https://ichbleibhier.github.io/ShowcaseE26/`.
     Web share links deliberately do NOT use it: `shareUrlFor()` builds off `location`, which is right
     at github.io, at a domain root and on localhost (checked by `domainroot.mjs`, both ways).
   - Phone: `SITE_URL` (and `SITE_URL_NEXT = "https://getelement26.com/"`, unused) in
     `mobile/src/lib/config.ts`; `SHARE_PAGE` in `mobile/src/ui/shares/client.ts` is now `SITE_URL`.
     The value is unchanged, because `mobile/__tests__/shares.test.tsx` pins it and existing assertions
     stay. The switch is one line plus that assertion (owner's approval), DOMAIN-MOVE.md step 5.
2. **Allowed origins.** `https://getelement26.com` and `https://www.getelement26.com` added to
   `proxy/accountworker.js`, `proxy/research-worker.js`, `proxy/gemini-worker.js` (and the example in
   `proxy/README.md`), after the existing entries; both github.io addresses kept, order unchanged
   (so the fallback CORS value, entry 0, is unchanged).
   **Exactly what changes in `proxy/gemini-worker.js`** (Workers Builds builds it from pushed branches):
   two added lines in `ALLOWED_ORIGINS`, nothing else:
   `"https://getelement26.com",` and `"https://www.getelement26.com",`.
   Specs, cases ADDED only: `origin.mjs` section 6 (new entries are exact literals in every Worker,
   github.io kept, no http:// or look-alike); `accountworker.mjs` section 9 (both new origins read
   data with the right CORS header, a share link made from the new site is read from www, look-alikes
   `getelement26.com.evil.example`, `evilgetelement26.com`, `http://getelement26.com` refused);
   `planreaderworker.mjs` section 2b (both answered 200 with CORS; three look-alikes 403).
3. **Domain root.** No code change was needed: `index.html`, `sw.js`, `manifest.webmanifest` and the
   icons were already relative. New REQUIRED spec `tests/specs/domainroot.mjs` serves the repository
   at `/` and at `/ShowcaseE26/` over HTTP and checks for each: no failed same-origin request, no
   request outside the app's folder, service worker scope and script, control of the page, shell cache
   entries all inside the folder, manifest start_url/scope/icons, apple-touch-icon, the share link.
   Control: the sub-path server 404s the root, and a root-absolute fetch is caught.
4. **"We moved" page, not published.** `tools/domain-move/index.html` and `sw.js`, the
   `tools/moved-site/` approach: the worker clears only `e26-*` caches and reloads into the page; the
   page saves the app's `ironlog.*`/`e26.*` keys as an `e26-device-move` file, which the app already
   restores through `adoptDeviceMove()` (asks first if the new site has data). New: it forwards
   `#share=<token>` to the same link on getelement26.com before drawing, shows the workout count, uses
   the editorial look (flat #0a0a0a, cream ink, one cream button, "moved." in Inter Display 800, hairline
   rows, green only for "Saved"), and its steps tell iPhone users to restore inside the new home-screen
   icon (separate storage from Safari). It never writes storage. New REQUIRED spec
   `tests/specs/domainmoved.mjs` plays both addresses by request routing under their real names.
5. **`docs/native/DOMAIN-MOVE.md`**: buy at Cloudflare Registrar, deploy Workers, Pages project
   (production branch, build command `cd tools/build && npm ci && npm run build`, output `dist`,
   previews off), custom domains + www redirect, the code switch, the moved page via a separate
   `site-moved` branch and the Pages setting (so rollback is one setting), rollback table, user message.

## Files

`index.html` (one constant + comment), `mobile/src/lib/config.ts`, `mobile/src/ui/shares/client.ts`,
`proxy/accountworker.js`, `proxy/research-worker.js`, `proxy/gemini-worker.js`, `proxy/README.md`,
`tests/specs/origin.mjs`, `tests/specs/accountworker.mjs`, `tests/specs/planreaderworker.mjs`,
`tests/specs/domainroot.mjs` (new), `tests/specs/domainmoved.mjs` (new), `tests/run.js` (two names
added to REQUIRED), `tools/domain-move/index.html` (new), `tools/domain-move/sw.js` (new),
`docs/native/DOMAIN-MOVE.md` (new), this note.

No existing assertion was edited.

## Checks run

`node tests/run.js`: the full run hit this container's 30-minute background limit after 130 of 386
specs (127 ok; actionpref and daypref failed only because the clone was shallow and lacked the old
commits they compare against; altadd failed once under load and passes alone). After `git fetch
--unshallow`, the other 254 specs plus those three were run with `node tests/run.js <names>`:
"254 specs passed". So every spec has passed on this branch, in two runs.
 `cd mobile && npx jest` (63 suites, 496 tests passed) and
`npx tsc --noEmit` (clean), `node tools/native/extract-engine.mjs --check` ("engine.generated.js is
current"). Individually: origin, accountworker, planreaderworker, researchworker, domainroot,
domainmoved all "all good".

## Left for the lead / owner

- `tools/build/build.mjs` copies `mobile/`, `packages/`, `store/` into `dist/`; adding them to `SKIP`
  would shrink the Pages site (not this lane's file).
- Every step in DOMAIN-MOVE.md needs the owner's yes; step 1 is paid.
- Not checked on a real iPhone: the moved page's share-sheet save, and the restore inside a new
  home-screen icon.
