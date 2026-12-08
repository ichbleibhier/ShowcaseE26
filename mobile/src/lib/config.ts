/* Build-time settings. Nothing secret lives here: the account service is public by design
   (proxy/accountworker.js), and the user's key is never compiled in. */
export const E26_API = "https://element26-accounts.ferbyablon.workers.dev";
/* No Origin header. A browser always sends one and the account service refuses any site
   but the web app's; a native app sends none, and the service accepts it on the credential
   alone (proxy/accountworker.js, docs/native/SERVER-SECURITY.md). Stating the website's
   Origin from the app would be pretending to be the website, so the app does not. */
export const API_TIMEOUT_MS = 8000;

/* THE PUBLIC SITE ADDRESS, the one place the phone names it (owner decision 21). Coach share links
   open this page in a browser; anything else that links to the website should build off it too.
   Until the owner's domain is bought and live this stays the GitHub address. The switch-over is
   this one line, to "https://getelement26.com/" (docs/native/DOMAIN-MOVE.md, step 5), plus the
   test that pins it (mobile/__tests__/shares.test.tsx). Keep the trailing slash. */
export const SITE_URL = "https://ichbleibhier.github.io/ShowcaseE26/";
/* Where the site is moving to. Not used for links yet; named so the switch-over is a review of one value. */
export const SITE_URL_NEXT = "https://getelement26.com/";
