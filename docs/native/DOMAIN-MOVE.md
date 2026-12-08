# Moving Element 26 to getelement26.com

Owner decision 21 (8 Dec 2026): the web app, coach share links (`#share=<token>`) and the app's
launch page move from `https://ichbleibhier.github.io/ShowcaseE26/` to **https://getelement26.com**,
hosted on Cloudflare Pages. This file is the owner's checklist. **Nothing in it has been done yet.**
Each numbered step needs the owner's yes, and step 1 costs money (the owner does it).

## What is already prepared in the code (lane DM, branch `claude/native-domain`)

| What | Where | State |
|---|---|---|
| The three Workers accept `https://getelement26.com` and `https://www.getelement26.com`, and still accept both github.io addresses | `proxy/accountworker.js`, `proxy/research-worker.js`, `proxy/gemini-worker.js` | in the code, **not deployed** |
| One site address on the web | `E26_SITE` in `index.html` (next to `E26_API`) | still the github.io address |
| One site address on the phone; share links use it | `SITE_URL` in `mobile/src/lib/config.ts` (`SHARE_PAGE` in `mobile/src/ui/shares/client.ts` is now `SITE_URL`) | still the github.io address |
| Web share links | `shareUrlFor()` in `index.html` | builds off the page's own address, so it is right on any host with no change |
| The app works at a domain root | `index.html`, `sw.js`, `manifest.webmanifest`, icons: all paths were already relative | proved by `tests/specs/domainroot.mjs` |
| The "we moved" page for the old address | `tools/domain-move/index.html` and `sw.js` | **not published**; proved by `tests/specs/domainmoved.mjs` |

## The switch-over, in order

The order matters: the Workers must accept the new address before anyone uses it, and the old
address only changes after the new one has been checked.

### 1. Buy the domain (owner, paid, about $10 a year)

Cloudflare dashboard → **Domain Registration → Register Domains** → search `getelement26.com` →
buy it on the same Cloudflare account that runs the Workers. Cloudflare Registrar charges cost
price and sets up DNS for the domain on its own; there is nothing to copy between companies.
Turn on auto-renew.

### 2. Deploy the three Workers with the new addresses (owner's yes)

Only the allowed-origins lists changed. From the branch that holds lane DM's change (after the
lead merges it):

```bash
wrangler deploy --config wrangler.accounts.toml   # account service: sync, share links
wrangler deploy --config wrangler.toml            # plan reader (gemini-worker.js)
wrangler deploy --config wrangler.research.toml   # research feed
```

Note: Cloudflare **Workers Builds** is connected to this repository and builds
`proxy/gemini-worker.js` from pushed branches. The only change in that file is two added lines in
`ALLOWED_ORIGINS`:

```js
  "https://getelement26.com",         // the owner's own domain (decision 21): the site's new home
  "https://www.getelement26.com",     // the same site under www, in case a link or bookmark uses it
```

So a build of it from a pushed branch lets those two addresses call the plan reader. Nobody can
serve a page from them but the owner, so that is harmless, and both github.io addresses keep
working. Never deploy `proxy/accountworker.js` from `main` while `main` still has the older copy
(see `handoff/HANDOFF.md`, "SERVER FIX DEPLOYED").

### 3. Create the Pages project (owner, free)

Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → pick
`ichbleibhier/ShowcaseE26`.

- **Production branch:** the branch GitHub Pages publishes today,
  `claude/element26-pdf-importer-timl9t`, so both addresses serve the same release during the
  move. Switch it to `main` later, if the owner moves releases there.
- **Framework preset:** None.
- **Build command:** `cd tools/build && npm ci && npm run build` (the publish step from review R07:
  a compact copy in `dist/` without tests, docs, design, review, handoff or tools).
- **Build output directory:** `dist`.
- **Preview deployments:** Settings → Builds → *Configure preview deployments* → **None**.
  Otherwise every pushed branch gets its own public `*.pages.dev` copy of the app.

Check the `*.pages.dev` address it gives you: the app opens and logs a workout. Sign-in, the plan
reader and research will not work there; that is expected, because `pages.dev` is not on the
Workers' lists and should not be.

Note: the build copies `mobile/`, `packages/` and `store/` into `dist/` as well, because
`tools/build/build.mjs` does not skip them. The repository is public, so nothing new is exposed,
but adding them to `SKIP` there would make the site smaller (lead's call; lane DM does not own
that file).

### 4. Add the domain to the Pages project

Pages project → **Custom domains → Set up a custom domain** → `getelement26.com` → Activate.
Do the same for `www.getelement26.com`. Because the domain is on the same Cloudflare account,
the DNS records and the HTTPS certificate are made for you (allow a few minutes).

Optional, recommended: send `www` to the bare address so there is one canonical site.
Domain → **Rules → Redirect Rules → Create rule**: *hostname equals* `www.getelement26.com` →
dynamic redirect to `concat("https://getelement26.com", http.request.uri.path)`, 301, keep the
query string. (The Workers accept `www` either way.)

Check on getelement26.com, on a phone:
1. the app opens; Add to Home Screen; open it from the icon; it opens offline a second time;
2. sign in with a test account; sync works;
3. make a coach share link; it reads `https://getelement26.com/#share=…`; open it in another
   browser;
4. the plan reader reads a plan; Research loads.

### 5. Point the code at the new address (one small commit, lead + owner's yes)

- `index.html`: `E26_SITE = "https://getelement26.com/"`.
- `mobile/src/lib/config.ts`: `SITE_URL = "https://getelement26.com/"` (share links from the phone
  follow it).
- `mobile/__tests__/shares.test.tsx` pins the old link
  (`expect(shareUrlFor("abc")).toBe("https://ichbleibhier.github.io/ShowcaseE26/#share=abc")`).
  That assertion has to change to the new address in the same commit; it is an existing assertion,
  so it needs the owner's approval, listed old vs new in the lane note.
- Store pages and any support or privacy links: use the new address.
- Release as usual (version bump, gate, owner's yes to fast-forward the published branch).

### 6. Tell users, then put up the "we moved" page at the old address (owner's yes)

1. Optional, a release or two earlier: a short in-app notice on the old address, the way release
   2026.12.06.1 announced the account rename.
2. Make a branch for the old address, for example `site-moved`, from the published branch; in it,
   replace `index.html` and `sw.js` with the two files from `tools/domain-move/` and keep
   everything else (the page loads its fonts from `assets/fonts/`). Commit those two files only.
3. GitHub → repository **Settings → Pages → Branch** → `site-moved`, folder `/ (root)`.
   Publishing this way leaves the release branch untouched, and rolling back is one setting.
4. Open `https://ichbleibhier.github.io/ShowcaseE26/`: it shows "moved.", the workout count and
   the two buttons. Open an old share link there: it lands on the same link at getelement26.com.

What the moved page does: the next time someone opens the old app, its update check finds the new
`sw.js`, which deletes the old app's cached copy and reloads into the moved page. The page reads
the app's own saved keys (only `ironlog.*` and `e26.*`) and saves them as one file of the kind the
app already restores (`e26-device-move`). On the new site, "Already use Element 26? Restore a
backup" or Settings → Your data → Import a file takes it in. If the new site already has data,
it asks "Bring everything over from your old copy?" first; "Not now" leaves it exactly as it was.
The moved page never deletes or changes anything stored at the old address, so a person can go
back to it as many times as they need.

Signed-in users only need to sign in on the new site with their account ID and key; sync
brings their workouts. The move file also carries the account (`e26.account`, key included), so
the file is private: the page offers it only to the person's own share sheet or downloads.

On iPhone, a home-screen app keeps its own storage apart from Safari. So the restore has to be
done inside the new home-screen app: add it to the home screen first, open it from the icon, then
restore. The moved page's steps say this in that order.

### 7. Later

- Once the old address has had no real use for a while: drop both github.io entries from the three
  Workers' lists and redeploy (the `brother12334` one is already overdue; `tests/specs/origin.mjs`
  will need its section 1 updated with the owner's approval).
- Making the repository private is a separate decision. Once the site is on Cloudflare Pages, the
  free GitHub plan no longer matters for hosting, but the moved page lives on GitHub Pages, which
  stops on a private repository under the free plan. Keep the repository public until the moved
  page is no longer needed, or host the moved page from a small separate public repository.

## Rolling back

| If it goes wrong at | Do this | What users notice |
|---|---|---|
| Steps 1–4 | Nothing to undo for users: the old address still runs the app. Remove the custom domain from the Pages project if wanted. | nothing |
| Step 2 (Workers) | The added origins are harmless. To go back anyway: `wrangler rollback` for that Worker, or redeploy the previous commit. | nothing |
| Step 5 (code) | Revert the one commit; the phone's share links go back to github.io. Links already made on getelement26.com keep working as long as that site is up. | new share links point at the old address again |
| Step 6 (moved page) | GitHub → Settings → Pages → Branch back to `claude/element26-pdf-importer-timl9t`. The app comes back at the old address. People's data there was never touched; the app's `sw.js` takes over again on the next update check and caches the app once more. | the old icon opens the app again (it may show the moved page once more before the update lands) |

## What we tell users

Short message for testers (email, chat):

> Element 26 has its own address now: **getelement26.com**. The old link stops getting updates.
> Open the old app once: it shows a page that saves your workouts to a file. Then open
> getelement26.com in Safari, tap Share, Add to Home Screen, open the new icon, tap "Already use
> Element 26? Restore a backup" and pick that file. Signed in to an account? Just sign in on the
> new site. Coach links you already sent keep working.

The moved page itself says the same in four steps (`tools/domain-move/index.html`).

## Checks

- `node tests/specs/domainroot.mjs`: the app served at `/` and at `/ShowcaseE26/`; every request
  stays in the app's folder, the service worker's scope, the cached shell, the manifest and the
  share link are right in both; a control shows a root-absolute request would be caught.
- `node tests/specs/domainmoved.mjs`: the moved page's file, that saving changes nothing at the old
  address, share links forwarded, the restore on an empty new site, and on a new site with data:
  asked first, "Not now" keeps it, "yes" replaces it.
- `node tests/specs/origin.mjs` (section 6), `accountworker.mjs` (section 9) and
  `planreaderworker.mjs` (section 2b): the new origins are allowed exactly, look-alikes and
  `http://` are refused, and the github.io addresses are still allowed.
