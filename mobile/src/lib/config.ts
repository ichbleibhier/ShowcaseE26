/* Build-time settings. Nothing secret lives here: the account service is public by design
   (proxy/accountworker.js), and the user's key is never compiled in. */
export const E26_API = "https://element26-accounts.ferbyablon.workers.dev";
/* No Origin header. A browser always sends one and the account service refuses any site
   but the web app's; a native app sends none, and the service accepts it on the credential
   alone (proxy/accountworker.js, docs/native/SERVER-SECURITY.md). Stating the website's
   Origin from the app would be pretending to be the website, so the app does not. */
export const API_TIMEOUT_MS = 8000;
