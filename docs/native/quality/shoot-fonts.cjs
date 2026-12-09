// Before/after at 393 @2x for the font change.
// Usage: git show <base>:index.html > /some/before.html
//        node docs/native/quality/shoot-fonts.cjs /some/before.html
// Writes fonts-before-393.png and fonts-after-393.png beside this file and prints every
// non-local host the page requested (the "after" list must be empty).
const { chromium } = require("playwright"), fs = require("fs"), http = require("http"), path = require("path");
const root = path.resolve(__dirname, "../../.."), before = process.argv[2];
if (!before) { console.error("pass the path of the before index.html"); process.exit(2); }
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, d) => e ? (r.statusCode = 404, r.end()) : r.end(d));
}).listen(8123, async () => {
  const b = await chromium.launch();
  for (const n of ["before", "after"]) {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, serviceWorkers: "block" });
    const pg = await c.newPage(), hosts = new Set();
    pg.on("request", r => { const u = new URL(r.url()); if (u.hostname !== "localhost") hosts.add(u.hostname); });
    if (n === "before") await pg.route("**/index.html", rt => rt.fulfill({ body: fs.readFileSync(before), contentType: "text/html" }));
    await pg.goto("http://localhost:8123/index.html").catch(() => {});
    await pg.waitForTimeout(4000);
    await pg.screenshot({ path: path.join(__dirname, `fonts-${n}-393.png`) });
    console.log(n, "external hosts:", [...hosts]);
    await c.close();
  }
  await b.close(); srv.close();
});
