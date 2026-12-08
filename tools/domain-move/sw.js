/* Element 26: the service worker for the GitHub address once the site has moved to
   getelement26.com (owner decision 21). Not published yet; see docs/native/DOMAIN-MOVE.md.

   Copied from tools/moved-site/sw.js, which did the same job after the account rename.
   Phones that installed the app from ichbleibhier.github.io/ShowcaseE26/ run the app's
   sw.js, which serves its cached copy first. Each launch the browser also checks whether
   sw.js has changed. Once this file is published at the same path, that check finds it,
   it installs, deletes the stale app cache and reloads open windows, so they land on the
   "moved" page.

   It never touches localStorage. The workouts stay where they are, so the moved page can
   read them and hand them over, as many times as needed. */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.indexOf("e26-") === 0).map((n) => caches.delete(n)));
    await self.clients.claim();
    const wins = await self.clients.matchAll({ type: "window" });
    wins.forEach((c) => { try { c.navigate(c.url); } catch (e) {} });
  })());
});

// Always go to the network, so the moved page is never served from a stale cache.
self.addEventListener("fetch", () => {});
