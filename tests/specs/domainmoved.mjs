import { chromium, REPO } from './_e26.mjs';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { lint } from '../../tools/copy/tells.mjs';
/* THE "WE MOVED" PAGE CARRIES A DEVICE'S DATA TO getelement26.com, AND NOTHING IS LOST
   (owner decision 21, lane DM; the page is tools/domain-move/, not published).

   Both addresses are played by this spec through request routing, under their real names, so
   each has its own storage exactly as a browser keeps it:
     https://ichbleibhier.github.io/ShowcaseE26/  answers with tools/domain-move/ (the moved page)
     https://getelement26.com/                    answers with the app (index.html at the root)
   Nothing leaves the machine.

   1. the moved page reads the app's keys, and only those, into the file the app takes in;
   2. saving it changes nothing stored at the old address;
   3. a coach share link opened at the old address lands on the same link at the new one;
   4. on an empty new site the file goes straight in;
   5. on a new site that already has data, it asks first, "Not now" leaves that data exactly as
      it was, and only "yes" replaces it;
   6. the page's words pass the copy rules, and its code never writes storage. */
const OLD = "https://ichbleibhier.github.io/ShowcaseE26/";
const NEW = "https://getelement26.com/";
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.avif':'image/avif', '.png':'image/png', '.mp4':'video/mp4', '.webm':'video/webm',
  '.ttf':'font/ttf', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.mp3':'audio/mpeg',
  '.webmanifest':'application/manifest+json' };

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (ok || got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

async function file(rel){
  const f = join(REPO, normalize('/' + rel));
  if(!f.startsWith(REPO)) return null;
  try{ return {body: await readFile(f), type: TYPES[extname(f)] || 'application/octet-stream'}; }catch(e){ return null; }
}
async function answer(route){
  const u = new URL(route.request().url());
  let got = null;
  if(u.origin + "/" === NEW){
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
    got = await file(rel);
  }else if(u.href.startsWith(OLD)){
    const rel = u.pathname.slice('/ShowcaseE26/'.length) || 'index.html';
    /* The moved page and its worker replace the app's two files; the app's assets stay. */
    got = await file(rel === 'index.html' || rel === 'sw.js' ? 'tools/domain-move/' + rel : rel);
  }
  if(!got) return route.fulfill({status: u.origin + "/" === NEW || u.href.startsWith(OLD) ? 404 : 204, body: ''});
  return route.fulfill({status: 200, contentType: got.type, body: got.body});
}

const SESSIONS = {sessions: [{id: "s1", date: "2026-11-01"}, {id: "s2", date: "2026-11-03"}, {id: "s3", date: "2026-11-05"}]};
const SEED = {
  "ironlog.v1": JSON.stringify(SESSIONS),
  "ironlog.profiles": JSON.stringify({list: ["main"]}),
  "e26.account": JSON.stringify({id: "E26-TEST-ONLY", name: "Test"}),
  "someone.else": "not the app's",
};

const b = await chromium.launch();
try{
  const ctx = await b.newContext({serviceWorkers: 'block', acceptDownloads: true});
  await ctx.route('**/*', answer);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e=> errs.push(String(e)));

  console.log("1 - THE MOVED PAGE READS THE APP'S KEYS, AND ONLY THOSE");
  await p.goto(OLD);
  await p.evaluate(seed=>{ localStorage.clear(); for(const k in seed) localStorage.setItem(k, seed[k]); }, SEED);
  await p.reload();
  const before = await p.evaluate(()=> JSON.stringify(Object.assign({}, localStorage)));
  const made = JSON.parse(await p.evaluate(()=> window.e26MoveFile()));
  ck("the file is the kind the app takes in (e26-device-move)", made.kind === "e26-device-move", made.kind);
  ck("it says where it came from", made.from === OLD, made.from);
  ck("it carries every app key, byte for byte",
     ["ironlog.v1", "ironlog.profiles", "e26.account"].every(k=> made.items[k] === SEED[k]), Object.keys(made.items).join(","));
  ck("and nothing else", !("someone.else" in made.items) && Object.keys(made.items).length === 3, Object.keys(made.items).join(","));
  const count = await p.textContent('#count');
  ck("it says how many workouts are coming", /^3 workouts\b/.test(count), count);
  ck("the save button is offered", await p.isVisible('#save'));
  ck("there is exactly one cream button (the way to the new site), pointing at it",
     (await p.getAttribute('#go', 'href')) === NEW, await p.getAttribute('#go', 'href'));

  console.log("\n2 - SAVING CHANGES NOTHING AT THE OLD ADDRESS");
  const dl = await Promise.all([p.waitForEvent('download', {timeout: 8000}).catch(()=> null), p.click('#save')]).then(r=> r[0]);
  let saved = null;
  if(dl){ try{ saved = JSON.parse(readFileSync(await dl.path(), 'utf8')); }catch(e){} }
  ck("the button saves the file", !!saved && saved.kind === "e26-device-move" && saved.items["ironlog.v1"] === SEED["ironlog.v1"],
     dl ? "unreadable" : "no download");
  const after = await p.evaluate(()=> JSON.stringify(Object.assign({}, localStorage)));
  ck("storage at the old address is exactly as it was", after === before);
  ck("and the page says it is done", /Saved/.test(await p.textContent('#status')), await p.textContent('#status'));

  console.log("\n   with nothing stored:");
  await p.evaluate(()=> localStorage.clear());
  await p.reload();
  ck("there is nothing to save, so the save button is hidden and the step says to skip it",
     !(await p.isVisible('#save')) && /skip/.test(await p.textContent('#count')), await p.textContent('#count'));
  await p.evaluate(seed=>{ for(const k in seed) localStorage.setItem(k, seed[k]); }, SEED);

  console.log("\n3 - A SHARE LINK OPENED AT THE OLD ADDRESS GOES TO THE SAME LINK AT THE NEW ONE");
  const TOK = "0123456789abcdef0123456789abcdef";
  const sp = await ctx.newPage();
  await sp.goto(OLD + "#share=" + TOK);
  await sp.waitForURL(NEW + "#share=" + TOK, {timeout: 8000}).catch(()=>{});
  ck("it lands on " + NEW + "#share=<token>", sp.url() === NEW + "#share=" + TOK, sp.url());
  await sp.goto(OLD + "#share=nope");
  await sp.waitForTimeout(400);
  ck("CONTROL: a hash that is not a share token stays on the moved page", sp.url().startsWith(OLD), sp.url());
  await sp.close();

  /* The app's own import, wired the way Settings > Your data > Import a file wires it. */
  const PREV = '{"sessions":[{"id":"new-site-only","date":"2026-12-01"}]}';
  /* The app tidies its data when it loads (adds empty fields), so arrival is checked by content:
     the three workouts by id, and the account by its ID. */
  const arrived = g=>{
    try{ return JSON.parse(g.v1).sessions.map(x=> x.id).join(",") === "s1,s2,s3" && JSON.parse(g.acct).id === "E26-TEST-ONLY"; }
    catch(e){ return false; }
  };
  async function importAtNew(page, answerWith){
    for(let t = 0; t < 60; t++){
      const ok = await page.evaluate(()=>{
        if(typeof importJSON !== 'function' || document.readyState !== 'complete') return false;
        const i = document.createElement('input'); i.type = 'file'; i.id = 'specImport';
        i.onchange = importJSON; document.body.appendChild(i);
        window.__specBefore = true; return true;
      }).catch(()=> false);
      if(ok) break;
      await page.waitForTimeout(250);
    }
    await page.setInputFiles('#specImport', {name: "element26-move.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(saved || made))});
    const asked = await page.waitForSelector('#askYes', {timeout: 3000}).then(()=> true).catch(()=> false);
    if(asked) await page.click(answerWith === "yes" ? '#askYes' : '#askNo');
    /* A restore reloads the page; wait for the reloaded app (the mark is gone), or, after
       "Not now", give it time to do something it should not. */
    let got = null;
    for(let t = 0; t < 80; t++){
      got = await page.evaluate(()=> window.__specBefore ? null : (document.readyState === 'complete'
        ? {v1: localStorage.getItem("ironlog.v1"), acct: localStorage.getItem("e26.account"), other: localStorage.getItem("someone.else")} : null)).catch(()=> null);
      if(got || (asked && answerWith !== "yes" && t > 8)) break;
      await page.waitForTimeout(250);
    }
    if(!got) got = await page.evaluate(()=> ({v1: localStorage.getItem("ironlog.v1"), acct: localStorage.getItem("e26.account"), other: localStorage.getItem("someone.else")}));
    return {asked, got};
  }

  console.log("\n4 - ON AN EMPTY NEW SITE THE FILE GOES STRAIGHT IN");
  {
    const np = await ctx.newPage();
    np.on('pageerror', e=> errs.push("new site: " + String(e)));
    await np.goto(NEW);
    await np.evaluate(()=> localStorage.clear());
    await np.reload();
    await np.evaluate(()=>{ for(const k of Object.keys(localStorage)) if(k.indexOf("ironlog.") === 0 || k.indexOf("e26.") === 0) localStorage.removeItem(k); });
    const r = await importAtNew(np, "yes");
    ck("nothing to lose, so it does not ask", r.asked === false, String(r.asked));
    ck("the workouts and the account are there", arrived(r.got), JSON.stringify(r.got).slice(0, 120));
    ck("and a key that is not the app's was not carried", r.got.other === null, r.got.other);
    await np.close();
  }

  console.log("\n5 - A NEW SITE THAT ALREADY HAS DATA IS ASKED FIRST, AND \"NOT NOW\" KEEPS IT");
  {
    const np = await ctx.newPage();
    await np.goto(NEW);
    await np.evaluate(prev=>{ localStorage.clear(); localStorage.setItem("ironlog.v1", prev); }, PREV);
    await np.reload();
    /* The app may rewrite its own key on load (a newer shape); what must survive "Not now" is
       whatever it holds at the moment the question is asked. */
    await np.waitForTimeout(600);
    const held = await np.evaluate(()=> localStorage.getItem("ironlog.v1"));
    let r = await importAtNew(np, "no");
    ck("it asks before replacing anything", r.asked === true, String(r.asked));
    ck("after \"Not now\" the new site's data is exactly as it was", r.got.v1 === held && /new-site-only/.test(held || ""), (r.got.v1 || "").slice(0, 80));
    ck("and nothing from the file was written", r.got.acct === null, r.got.acct);
    await np.reload();
    await np.evaluate(()=> document.getElementById('specImport') && document.getElementById('specImport').remove());
    r = await importAtNew(np, "yes");
    ck("asked again and answered yes, the old address's data replaces it", r.asked && arrived(r.got), JSON.stringify(r.got).slice(0, 120));
    await np.close();
  }

  console.log("\n6 - THE PAGE'S WORDS AND CODE");
  {
    const src = readFileSync(join(REPO, 'tools/domain-move/index.html'), 'utf8');
    const words = await p.evaluate(()=> document.body.innerText);
    const hits = lint(words);
    ck("the visible words pass the copy rules (tools/copy/tells.mjs)", hits.length === 0, hits.map(h=> h.rule + ": " + h.match).join(" | "));
    const code = src.split(/<script>/).slice(1).join("\n");
    ck("its code never writes, removes or clears storage", !/localStorage\.(setItem|removeItem|clear)|indexedDB|caches\.delete/.test(code));
    const sw = readFileSync(join(REPO, 'tools/domain-move/sw.js'), 'utf8');
    ck("its service worker clears only the app's caches and never touches storage",
       /indexOf\("e26-"\) === 0/.test(sw) && !/localStorage|indexedDB/.test(sw.replace(/\/\*[\s\S]*?\*\//g, "")));
    ck("CONTROL: the storage check finds a write when there is one",
       /localStorage\.(setItem|removeItem|clear)/.test('localStorage.removeItem("x")'));
    ck("CONTROL: the copy rules catch a dash joint", lint("Move your data — it is easy").length > 0);
  }
  ck("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
}finally{ await b.close(); }
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
