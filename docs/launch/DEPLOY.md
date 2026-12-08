# Deploying getelement26.com (Cloudflare Pages)

One Pages project serves the whole domain: the launch site at `/` and the web app at `/app/`.
Nothing here is live until the owner does these steps. The repo's lead pushes the reviewed site to the production branch only after the owner says yes.

## What the build does
`node tools/site/build.mjs` writes `site-dist/`: `launch/` at the root, the compact web app (from `tools/build`) under `app/`. It needs Node 20+ and runs `npm ci` in `tools/build` itself if needed.

## Steps (Cloudflare dashboard)
1. Workers & Pages, Create, Pages, Connect to Git. Pick the GitHub repo `ichbleibhier/ShowcaseE26` (install the Cloudflare Pages GitHub app on that repo only).
2. Project name: `element26`. **Production branch: `site-live`.**
3. Framework preset: None. **Build command:** `node tools/site/build.mjs`. **Build output directory:** `site-dist`. Root directory: leave empty. Environment variable: `NODE_VERSION` = `22`.
4. Save and deploy. The first build runs on `site-live` once the lead has pushed it.
5. Project, Settings, Builds: **turn off preview deployments** (Branch control: "None" for non-production branches) so only `site-live` ever publishes.
6. Custom domains: add `getelement26.com` (Cloudflare creates the DNS record since the domain is registered there). Add `www.getelement26.com` too.
7. www to root redirect: Rules, Redirect Rules, Create: if hostname equals `www.getelement26.com`, redirect (dynamic) to `concat("https://getelement26.com", http.request.uri.path)`, status 301, keep query string.
8. SSL/TLS: Full (strict) and Always Use HTTPS on.

## Check after the first deploy
- `https://getelement26.com/` shows the launch page; "Open the web app" goes to `/app/`.
- `https://getelement26.com/app/` loads the app. In the browser's devtools, Application, Service Workers: scope ends `/app/`.
- `https://www.getelement26.com/` redirects to the root.
- `/robots.txt`, `/sitemap.xml`, `/og.png` load.

## Roll back
Pages keeps every deploy. Project, Deployments, pick the last good one, "Rollback to this deployment". Or revert the bad commit on `site-live` and push; Pages rebuilds. Rolling back never touches users' data: the app stores it in the browser and in the account service, not on the site.

## Notes
- Existing github.io addresses keep working until the move page is switched on (decision 21). The app's own links still point at github.io; switching them is a separate step that needs the owner's OK for the `shares.test.tsx` pin.
- The app currently asks `fonts.googleapis.com` for a font stylesheet (in `index.html`). The launch page itself loads nothing third-party.
