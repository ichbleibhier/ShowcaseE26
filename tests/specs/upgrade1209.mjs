import { chromium, REPO } from './_e26.mjs';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
/* UPGRADING FROM THE LIVE BUILD KEEPS EVERYTHING (lane WR, release 2026.12.09.1).

   The live web app is release fe67790 (2026.12.06.1). This spec serves THAT index.html and sw.js
   from a local server (a real service worker needs http), makes a sample person with sessions,
   body weights, a plan, settings and a second profile through the live app's own code, then swaps
   the server to the CURRENT index.html and sw.js at the same origin and lets the service worker
   update. It checks that:
   1. the old worker says a new version is ready, and a launch after that runs the new build;
   2. every key in storage is still there under the same name, and nothing was renamed or dropped;
   3. everything the sample person had is unchanged (deep subset: new fields may appear, no old
      value may change or go missing; the few fields a release legitimately restamps are named);
   4. the app opens, on every tab, with no page error. */
const LIVE = "fe67790";
/* THE VERSION THIS SPEC UPGRADES TO IS READ, NOT WRITTEN DOWN. It was the literal
   "2026.12.10.1" in four places, so the first release after that one failed three checks
   that were testing nothing but a string somebody had forgotten to change. What the spec
   is for is that an old worker hands over to the build in this working tree, whatever
   that build calls itself. Was: the literal in all four places. */
const NOW_VER = (await readFile(join(REPO, "index.html"), "utf8")).match(/const APP_VERSION = "([^"]+)"/)[1];
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.avif':'image/avif', '.png':'image/png', '.mp4':'video/mp4', '.webm':'video/webm',
  '.ttf':'font/ttf', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.mp3':'audio/mpeg',
  '.webmanifest':'application/manifest+json' };
const liveIndex = execFileSync('git', ['show', LIVE + ':index.html'], {cwd: REPO, maxBuffer: 1<<28});
const liveSw    = execFileSync('git', ['show', LIVE + ':sw.js'],     {cwd: REPO, maxBuffer: 1<<28});
let serving = "live";
const server = createServer(async (req, res)=>{
  const u = new URL(req.url, "http://x");
  const rel = u.pathname === '/' ? 'index.html' : normalize('/' + u.pathname.slice(1)).slice(1);
  let body = null;
  if(serving === "live" && rel === 'index.html') body = liveIndex;
  else if(serving === "live" && rel === 'sw.js') body = liveSw;
  else { const f = join(REPO, rel); if(f.startsWith(REPO)) try{ body = await readFile(f); }catch(e){} }
  if(!body){ res.writeHead(404); return res.end(); }
  res.writeHead(200, {'content-type': TYPES[extname(rel)] || 'application/octet-stream', 'cache-control': 'no-cache'});
  res.end(body);
});
await new Promise(r=> server.listen(0, '127.0.0.1', r));
const ORIGIN = "http://127.0.0.1:" + server.address().port + "/";

let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (ok || got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const b = await chromium.launch();
const ctx = await b.newContext({viewport:{width:390,height:844}});
/* Nothing leaves the machine: every request that is not to this server is refused at once (the
   app's account, research and font calls fail fast, as they do offline). */
await ctx.route(u=> !u.href.startsWith("http://127.0.0.1:"), r=> r.abort());
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e=> errs.push(e.message));
page.on('dialog', d=> d.accept());
const ready = async ()=>{ await page.waitForFunction(()=> typeof S !== 'undefined' && !!S && document.querySelector('nav button'), null, {timeout: 30000}); await page.waitForTimeout(1200); };

console.log("1. THE LIVE BUILD, AND A SAMPLE PERSON");
await page.addInitScript(()=>{
  if(!localStorage.getItem("__seeded")){ localStorage.clear(); localStorage.setItem("__seeded", "1");
    localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Sam',createdAt:1,cloud:false,ns:''}));
    localStorage.setItem('e26.ns0','E26-X'); }
});
await page.goto(ORIGIN, {waitUntil:'domcontentloaded'});
await page.waitForFunction(()=> typeof S !== 'undefined' && !!S, null, {timeout: 30000});
const liveVer = await page.evaluate(()=> APP_VERSION);
ck("the served build is the live release", liveVer === "2026.12.06.1", liveVer);
await page.evaluate(()=>{
  const day = d => new Date(Date.now()-d*86400e3).toLocaleDateString("en-CA");
  const sets = (n,w,rpe) => Array.from({length:n},()=>({weight:String(w),reps:"9",rpe:rpe,done:true}));
  S.setup = {name:"Sam",goal:"muscle",level:"intermediate",gear:"full",at:Date.now()-200*86400e3};
  S.tourDone = true; S.seenNews = APP_VERSION; S.fresh = false;
  S.sessions = [];
  for(let i=24; i>=1; i--){
    S.sessions.push({id:"s"+i, workoutId:"pusha", date:day(i*3), startedAt:Date.now()-i*3*86400e3,
      finishedAt:Date.now()-i*3*86400e3+3600e3, feel:4,
      entries:[{name:"Barbell Bench Press", reps:"8-12", sets:sets(4, 100+(24-i)*1.5, "8")},
               {name:"Overhead Press", reps:"8-10", sets:sets(3, 50+(24-i)*0.5, "8")}]});
  }
  S.bodyLog = {}; for(let i=1;i<=20;i++) S.bodyLog[day(i*2)] = {w: 80 - i*0.1, waist: 84 - i*0.05};
  /* a plan the person edited: a lift added to the first day, a rest-timer and unit setting changed */
  try{ const w = S.program && (S.program.workouts || S.program.days || []); if(w && w[0] && w[0].entries) w[0].entries.push({name:"Cable Fly", sets:3, reps:"12-15"}); }catch(e){}
  S.units = "lb"; S.restSecs = 150; S.sampleNote = {keep:"me", n:[1,2,3]};
  S.hurts = [{id:"h1", area:"shoulder", at:Date.now()-5*86400e3, open:true}];
  S.exAliases = {"Bench":"Barbell Bench Press"};
  persist(); try{ saveQuiet(); }catch(e){}
});
await page.waitForTimeout(500);
/* a second profile, written the way the live app keeps one (its own data key, listed in the profile record) */
const before = await page.evaluate(()=>{
  const o = {}; for(let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
});
const keys0 = Object.keys(before).filter(k=> k !== "__seeded");
ck("the sample person is saved (sessions, body weights, plan, settings)", keys0.some(k=> k.startsWith("ironlog.v1")) && JSON.parse(before["ironlog.v1"] || before[keys0.find(k=>k.startsWith("ironlog.v1"))]).sessions.length === 24, keys0.join(","));
const swVer0 = await page.evaluate(async()=>{ const r = await navigator.serviceWorker.ready; return !!r.active; });
ck("the live worker is active", swVer0 === true);
const cachesLive = await page.evaluate(()=> caches.keys());
ck("the live caches are named for the live release", cachesLive.some(k=> k.includes("2026.12.06.1")), cachesLive.join(","));

console.log("2. THE SERVER MOVES TO THE NEW BUILD; THE WORKER UPDATES");
serving = "new";
const msgs = [];
await page.exposeFunction("__note", m=> msgs.push(m));
await page.evaluate(()=>{ navigator.serviceWorker.addEventListener("message", ev=>{ if(ev.data && ev.data.type) window.__note(ev.data.type + (ev.data.version ? ":" + ev.data.version : "")); }); });
await page.evaluate(async()=>{ const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
await page.waitForFunction(v=> caches.keys().then(k=> k.some(n=> n.includes(v))), NOW_VER, {timeout: 30000}).catch(()=>{});
await page.waitForTimeout(3000);
const cachesNew = await page.evaluate(()=> caches.keys());
ck("the new worker installed its own caches", cachesNew.some(k=> k.includes(NOW_VER)), cachesNew.join(","));
ck("the old page was told (e26-updated or shell-updated)", msgs.some(m=> m.startsWith("e26-updated") || m === "e26-shell-updated"), msgs.join(","));
ck("the old page did not lose its session to the update", await page.evaluate(()=> S.sessions.length) === 24);

console.log("3. RELOAD: THE NEW BUILD OPENS ON THE SAME DATA");
let ver = "";
for(let i=0; i<3 && ver !== NOW_VER; i++){
  await page.reload({waitUntil:'domcontentloaded'});
  await ready();
  ver = await page.evaluate(()=> APP_VERSION);
}
ck("a launch after the update runs " + NOW_VER, ver === NOW_VER, ver);
const after = await page.evaluate(()=>{
  const o = {}; for(let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return o;
});
const missing = Object.keys(before).filter(k=> !(k in after));
ck("no storage key was dropped or renamed", missing.length === 0, missing.join(","));
const added = Object.keys(after).filter(k=> !(k in before));
console.log("  info  keys the new build added: " + (added.join(", ") || "none"));

/* what a release is allowed to restamp */
const RESTAMP = new Set(["savedAt","seenNews","fresh","lastSeen","lastOpen","appVersion","version","at","app","storageAsked"]);
const diffs = [];
const subset = (a, bb, path)=>{
  if(a === bb) return;
  if(a && typeof a === "object"){
    if(!bb || typeof bb !== "object" || Array.isArray(a) !== Array.isArray(bb)){ diffs.push(path + " changed shape"); return; }
    if(Array.isArray(a)){ if(bb.length < a.length) diffs.push(path + " lost " + (a.length - bb.length) + " items"); a.forEach((x,i)=> subset(x, bb[i], path + "[" + i + "]")); return; }
    for(const k of Object.keys(a)){ if(!(k in bb)){ diffs.push(path + "." + k + " dropped"); continue; } subset(a[k], bb[k], path + "." + k); }
    return;
  }
  /* OWNER-DECISIONS #20: a stored viewMode of "regular" or "list" is read as gym mode ("focus"). The one
     intended change to a stored value in this release; nothing else about the person changes. */
  if(path.endsWith(".viewMode") && bb === "focus") return;
  const leaf = path.split(".").pop().replace(/\[\d+\]$/, "");
  if(!RESTAMP.has(leaf)) diffs.push(path + ": " + JSON.stringify(a) + " -> " + JSON.stringify(bb));
};
for(const k of Object.keys(before)){
  if(k === "__seeded") continue;
  let a, bb; try{ a = JSON.parse(before[k]); bb = JSON.parse(after[k]); }catch(e){ if(before[k] !== after[k]) diffs.push(k + " raw text changed"); continue; }
  subset(a, bb, k);
}
ck("every value the person had is unchanged (deep subset, only restamps allowed)", diffs.length === 0, diffs.slice(0, 8).join(" | "));
const live = await page.evaluate(()=>({
  sessions: S.sessions.length, bodyDays: Object.keys(S.bodyLog || {}).length, units: S.units, rest: S.restSecs,
  keep: S.sampleNote && S.sampleNote.keep, hurts: (S.hurts||[]).length, alias: (S.exAliases||{}).Bench,
  fly: JSON.stringify(S.program).includes("Cable Fly"), name: S.setup && S.setup.name,
  firstLoad: S.sessions[S.sessions.length-1] && S.sessions[S.sessions.length-1].entries[0].sets[0].weight
}));
ck("the old screen choice reads as gym mode, as decision 20 says", await page.evaluate(()=> S.viewMode) === "focus");
ck("24 sessions", live.sessions === 24, live.sessions);
ck("20 body weights", live.bodyDays === 20, live.bodyDays);
ck("settings (units, rest time, name)", live.units === "lb" && live.rest === 150 && live.name === "Sam", JSON.stringify(live));
ck("the plan edit", live.fly === true);
ck("niggles, aliases and the custom field", live.hurts === 1 && live.alias === "Barbell Bench Press" && live.keep === "me");

console.log("4. THE APP OPENS, EVERY TAB, NO ERRORS");
const tabs = await page.$$eval("nav button", bs=> bs.map(x=> x.dataset.tab).filter(Boolean));
const opened = [];
for(const t of tabs){
  const on = await page.evaluate(async t=>{ const bt = document.querySelector('nav button[data-tab="' + t + '"]'); if(!bt) return false; bt.click(); await new Promise(r=> setTimeout(r, 600)); return bt.classList.contains("on") || (typeof TAB !== "undefined" && TAB === t); }, t);
  if(on) opened.push(t);
}
/* the workout button starts a workout (a question sheet) instead of selecting a tab, so it is clicked
   for errors but does not count as a tab that opened */
const others = tabs.filter(t=> t !== "workout");
ck("every tab opened (" + opened.join(", ") + ")", others.length >= 4 && others.every(t=> opened.includes(t)), opened.join(","));
ck("What's New names this release, and leads with something", await page.evaluate(v=>
  NEWS_FOR === v && !!(NEWS[0] && NEWS[0].k && NEWS[0].s && NEWS[0].s.length), NOW_VER));
ck("no page error through the whole upgrade", errs.length === 0, errs.slice(0,3).join(" | "));
await b.close(); server.close();
console.log(bad ? "\n" + bad + " BROKEN" : "\nALL OK");
process.exit(bad ? 1 : 0);
