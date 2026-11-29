# The "Element 26 has moved" page

The GitHub account was renamed from `brother12334` to `ichbleibhier`. Testers who installed
the app from `https://brother12334.github.io/ShowcaseE26/` keep running a cached old copy,
and GitHub does not redirect Pages sites after a rename, so that copy never updates.

Publishing these two files at the old address fixes that. The next time a tester opens the
old app, its update check finds this `sw.js`, which clears the stale cache and reloads into
`index.html`: a popup that saves their workouts to a file and links to the new address. The
new app restores that file from **Already use Element 26? Restore a backup** on the first
screen, or **Settings → Your data → Import a file**.

## Publishing it

GitHub retired the name `brother12334/ShowcaseE26` after the rename, so it cannot be
created again. The same address is served instead from the account's own site repository,
which publishes its folders at the matching paths.

1. Sign in to a GitHub account with the username **brother12334** (a renamed username is
   released, so a new free account can take it).
2. Create a public repository named exactly **brother12334.github.io**, with a README so it
   is not empty.
3. **Add file → Create new file**, name it `ShowcaseE26/index.html`, paste this folder's
   `index.html`, commit. Do the same for `ShowcaseE26/sw.js`.
4. Repository **Settings → Pages**: deploy from branch `main`, folder `/ (root)`.
5. Open `https://brother12334.github.io/ShowcaseE26/` and check the popup shows.

The service worker has to be served from `/ShowcaseE26/sw.js`, the same path as the old
one, or phones will not pick it up as an update.

Testers then only need to open the old home-screen app once, or twice if the first launch
still shows the old copy.

## The servers

The account, plan-reader and research Workers allow both addresses, so the new site can sign
in and old copies can still sync until everyone has moved. Redeploy all three after changing
them:

```bash
wrangler deploy --config wrangler.accounts.toml
wrangler deploy --config wrangler.toml
wrangler deploy --config wrangler.research.toml
```
