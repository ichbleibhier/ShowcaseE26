/* Build-time settings. Nothing secret lives here: the account service is public by design
   (proxy/accountworker.js), and the user's key is never compiled in. */
export const E26_API = "https://element26-accounts.ferbyablon.workers.dev";
/* THE ACCOUNT WORKER ANSWERS ONLY REQUESTS THAT CARRY AN ALLOWED Origin (it was written
   for browsers). A native app sends no Origin of its own, so it states the web app's.
   This is not a security boundary either way: the Worker's real protections are the
   credential on every private route and the per-address rate limit on sign-up. The
   cleaner fix is a Worker change that accepts the native client explicitly; that needs a
   deploy, so it waits for the owner (docs/native/ASSESSMENT.md, decision N-03). */
export const E26_ORIGIN = "https://ichbleibhier.github.io";
export const API_TIMEOUT_MS = 8000;
