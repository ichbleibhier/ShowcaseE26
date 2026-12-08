/* THE PHONE'S BACKUP FILE, CSV AND RESTORE ARE THE WEB'S (lane DT, owner decision 10).

   The web app runs in Chromium on the real fixture (after migrate(), as it holds it); the
   phone's mobile/src/ui/data/model.ts runs in plain Node on that same state.
     1. Save a backup: the web's exportJSON() is captured as it downloads (file name and the
        bytes); the phone's backupFile() must give the same name and the same text, byte for
        byte. Neither carries the GitHub token, the account key or the workout in progress.
     2. Export CSV: the web's buildCSV() and the phone's csvFile() give the same text.
     3. Reading a file: what the web's importJSON() refuses (not JSON, not a backup) the phone
        refuses with the same words; a device-move file is refused on the phone with a pointer
        to the web.
     4. Restore: the web's adoptBackup(file, "replace" | "merge") and the phone's restoreFrom()
        on the same two states agree on the workouts, the plan and where the cycle is. The web
        also runs migrate() and its one-time seeds there, which the phone cannot copy (see
        model.ts), so the comparison is the fields a restore is for, listed below, and every
        field that differs is printed.
     5. An older file (no e26 stamp, no cycleStart, no session ids) is restored the same way.
   The clock is fixed on both sides. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { APP_URL, appFile, chromium, SHOT_DIR } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
function diffs(a, b, at = "", out = []){
  if(out.length >= 8) return out;
  if(JSON.stringify(a) === JSON.stringify(b)) return out;
  if(a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)){
    for(const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
    return out;
  }
  out.push(at + "  web=" + JSON.stringify(a)?.slice(0, 160) + "  phone=" + JSON.stringify(b)?.slice(0, 160));
  return out;
}
const firstDiff = (a, b)=>{ let i = 0; while(i < a.length && a[i] === b[i]) i++; return i >= Math.max(a.length, b.length) ? -1 : i; };

process.env.TZ = "UTC";
const NOW = Date.parse("2026-11-18T19:30:00Z");
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
/* Fields a restore is for: the log, the plan and where you are in it, your settings. */
const RESTORE_FIELDS = ["sessions", "program", "splitId", "customSplit", "splitLayout", "pointer", "cycleStart", "cycleDone",
  "cycleV2", "lastCycle", "restLog", "skipLog", "restDays", "checkins", "bodyLog", "prefs", "importMeta", "exAliases",
  "stalls", "deload", "blockStart", "planStart", "planLog", "deleted", "maxes", "setup", "gyms", "homeGym", "fresh", "sync"];

mkdirSync(SHOT_DIR, {recursive: true});
const tmp = path.join(SHOT_DIR, "backupparity.node.ts");
writeFileSync(tmp, readFileSync(appFile("mobile/src/ui/data/model.ts"), "utf8")
  .replace(/from "@element26\/core"/g, "from " + JSON.stringify(pathToFileURL(appFile("packages/core/src/index.ts")).href)));
const M = await import(pathToFileURL(tmp).href);

const browser = await chromium.launch();
const web = {}, phone = {}, opened = {};
let migrated;
try{
  const page = await browser.newPage({timezoneId: "UTC"});
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(()=>{
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-X");
    window.E26_NO_LIVE3D = true;
  });
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof exportJSON === "function" && typeof adoptBackup === "function");
  migrated = await page.evaluate(fx=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.active = null; migrate(); applySplit();
    /* a GitHub token in the state, to prove the file leaves it out */
    S.sync = Object.assign({}, S.sync || {}, {token: "ghp_SECRET_TOKEN_DO_NOT_SHIP", gistId: "g1"});
    return JSON.stringify(S);
  }, FX);
  const load = (st)=> page.evaluate(st=>{ Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(st)); applySplit(); }, st);

  /* 1 + 2: the download, captured where the browser hands it over */
  await load(migrated);
  web.file = await page.evaluate(async ()=>{
    let blob = null, name = null;
    const mk = URL.createObjectURL;
    URL.createObjectURL = b=>{ blob = b; return mk.call(URL, b); };
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function(){ name = this.download; };
    try{ exportJSON(); }finally{ URL.createObjectURL = mk; HTMLAnchorElement.prototype.click = click; }
    return {name, text: blob ? await blob.text() : null, slug: profSlug()};
  });
  web.csv = await page.evaluate(()=> buildCSV());

  /* 3: importJSON, driven the way the file input drives it; the toast it says is captured */
  web.reads = {};
  for(const [k, text] of Object.entries({json: "{not json", notBackup: JSON.stringify({hello: 1}), arr: "[1,2]"})){
    web.reads[k] = await page.evaluate(text=> new Promise(res=>{
      const was = window.toast;
      window.toast = (m)=>{ window.toast = was; res(String(m)); };
      importJSON({target: {files: [new File([text], "x.json", {type: "application/json"})], value: ""}});
      setTimeout(()=>{ window.toast = was; res(null); }, 1500);
    }), text);
  }

  /* 4: replace and merge. The "here" state is the fixture with its newest 30 workouts gone,
     a different unit preference and no cycle; the file is the full backup. */
  const fileText = web.file.text;
  const here = JSON.parse(migrated);
  here.sessions = here.sessions.slice(0, here.sessions.length - 30);
  here.prefs = Object.assign({}, here.prefs, {rpe: false});
  web.here = JSON.stringify(here);
  for(const mode of ["replace", "merge"]){
    await load(web.here);
    web[mode] = await page.evaluate(([text, mode])=>{
      const said = adoptBackup(JSON.parse(text), mode);
      return {said, S: JSON.stringify(S)};
    }, [fileText, mode]);
  }
  /* 5: an older file */
  const old = JSON.parse(fileText);
  delete old.e26; delete old.cycleStart; delete old.cycleV2;
  old.sessions.forEach(s=> delete s.id);
  web.oldText = JSON.stringify(old);
  await load(web.here);
  web.old = await page.evaluate(text=>{ const said = adoptBackup(JSON.parse(text), "replace"); return {said, S: JSON.stringify(S)}; }, web.oldText);

  /* THE WEB OPENING WHAT THE PHONE RESTORED. The phone's restore reaches the web through the
     account, and the web adopts an account copy as accountPull() does (S = data; migrate();
     applySplit()), then runs its one-time seeds on that state (render(); SEEDS_RUN is per
     loaded state). That is the web's adoptBackup() minus nothing, so it must land where the
     web's own restore landed. */
  const file = M.readBackup(fileText).data;
  phone.replace = M.restoreFrom(JSON.parse(web.here), file, "replace", NOW);
  phone.merge = M.restoreFrom(JSON.parse(web.here), file, "merge", NOW);
  phone.old = M.restoreFrom(JSON.parse(web.here), M.readBackup(web.oldText).data, "replace", NOW);
  for(const k of ["replace", "merge", "old"]){
    opened[k] = await page.evaluate(st=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(st));
      migrate(); applySplit();
      SEEDS_RUN = false;
      try{ appHeartbeat(); }catch(e){}
      try{ runOneTimeSeeds(); }catch(e){}
      return JSON.stringify(S);
    }, JSON.stringify(phone[k].state));
  }
}finally{ await browser.close(); }



console.log("1 - SAVE A BACKUP");
{
  const st = JSON.parse(migrated), copy = JSON.stringify(st);
  const f = M.backupFile(st, "T", NOW);
  ck("the phone left the state it was given alone", JSON.stringify(st) === copy);
  ck(`the web downloaded a file (${web.file.name}, ${web.file.text && web.file.text.length} bytes)`, !!web.file.name && !!web.file.text && web.file.text.length > 100000);
  ck(`the same file name (web ${web.file.name}, phone ${f.name})`, f.name === web.file.name);
  const at = firstDiff(web.file.text, f.text);
  ck("the same bytes", at === -1, "first difference at " + at + ": web=" + JSON.stringify(web.file.text.slice(at - 40, at + 60)) + " phone=" + JSON.stringify(f.text.slice(at - 40, at + 60)));
  const o = JSON.parse(f.text);
  ck(`it holds the workouts (${o.sessions.length}) and the plan`, o.sessions.length === st.sessions.length && !!o.program);
  ck("no GitHub token, no sync settings, no workout in progress", !/ghp_SECRET_TOKEN_DO_NOT_SHIP/.test(f.text) && !("sync" in o) && !("active" in o));
  ck("no account key: nothing 32 'k's long, no 'key' or 'credential' field", !/k{32}/.test(f.text) && !("key" in o) && !("credential" in o));
  ck("stamped with what made it", o.e26 && o.e26.app === "Element 26" && o.e26.exportedAt === NOW);
  ck("a name with no letters left is 'person', a missing name is 'me' (as the web's profSlug and 'Me')", M.slugOf("!!!") === "person" && M.slugOf(null) === "me");
}

console.log("\n2 - EXPORT CSV");
{
  const c = M.csvFile(JSON.parse(migrated), "T", NOW);
  const at = firstDiff(web.csv, c.text);
  ck(`the same CSV (${web.csv.split("\n").length} rows)`, at === -1 && web.csv.length > 1000,
     "first difference at " + at + ": web=" + JSON.stringify(web.csv.slice(at - 40, at + 60)) + " phone=" + JSON.stringify(c.text.slice(at - 40, at + 60)));
  ck("its header is the web's: Exercise, Set 1.., Gym, Gym assumed", /^Exercise,Set 1,.*,Gym,Gym assumed\n/.test(c.text));
  ck("named element26-<slug>-workout-log-<date>.csv", c.name === "element26-t-workout-log-2026-11-18.csv", c.name);
}

console.log("\n3 - READING A FILE");
{
  const r = M.readBackup("{not json");
  ck(`not JSON: web "${web.reads.json}", phone "${r.why}"`, !r.ok && r.why === web.reads.json);
  const r2 = M.readBackup(JSON.stringify({hello: 1}));
  ck(`not a backup: web "${web.reads.notBackup}", phone "${r2.why}"`, !r2.ok && r2.why === web.reads.notBackup);
  const r3 = M.readBackup("[1,2]");
  ck(`a JSON list: web "${web.reads.arr}", phone "${r3.why}"`, !r3.ok && r3.why === web.reads.arr);
  const r4 = M.readBackup(JSON.stringify({kind: "e26-device-move", items: {}}));
  ck("a device-move file: refused on the phone, sent to the web", !r4.ok && r4.code === "move" && /web app/.test(r4.why));
  ck("the web's own file reads", M.readBackup(web.file.text).ok === true);
}

/* Strict: once the web has opened the phone's restore, every restore field is the web's.
   Printed, not failed: the fields that differ BEFORE the web opens it (what migrate() and the
   seeds change), so a reader sees exactly what the phone holds until then. */
function compare(label, webS, phoneS, openedS){
  const w = JSON.parse(webS), o = JSON.parse(openedS);
  let n = 0;
  for(const k of RESTORE_FIELDS){
    if(JSON.stringify(w[k]) !== JSON.stringify(o[k])){ n++; console.log("    differs after the web opens it: " + k + "\n      " + diffs(w[k], o[k], k).join("\n      ")); }
  }
  ck(label + ": once the web opens the phone's restore, " + RESTORE_FIELDS.length + " restore fields are identical to the web's own restore", n === 0, n + " differ");
  const before = RESTORE_FIELDS.filter((k)=> JSON.stringify(w[k]) !== JSON.stringify(phoneS[k]));
  console.log("    (on the phone until then, " + (before.length ? "these differ, from migrate() and the seeds: " + before.join(", ") : "nothing differs") + ")");
  const core = ["program", "pointer", "cycleStart", "cycleDone", "restLog", "skipLog", "checkins", "bodyLog", "prefs", "setup"]
    .filter((k)=> JSON.stringify(w[k]) !== JSON.stringify(phoneS[k]));
  ck(label + ": already on the phone, the plan, the cycle, rest days, check-ins, body log, settings are the web's", core.length === 0, core.join(", "));
  const ids = (st)=> (st.sessions || []).map((s)=> (s.id || "") + "@" + s.startedAt).join(",");
  ck(label + ": already on the phone, the same workouts (" + phoneS.sessions.length + ")", ids(w) === ids(phoneS));
}

console.log("\n4 - RESTORE");
{
  const here = JSON.parse(web.here), copy = JSON.stringify(here);
  const file = M.readBackup(web.file.text).data;
  const rep = M.restoreFrom(here, file, "replace", NOW);
  ck("the phone left the state it was given alone", JSON.stringify(here) === copy);
  ck(`replace says what the web says ("${web.replace.said}")`, rep.said === web.replace.said, rep.said);
  compare("replace", web.replace.S, rep.state, opened.replace);
  const mer = M.restoreFrom(here, file, "merge", NOW);
  ck(`merge says what the web says ("${web.merge.said}")`, mer.said === web.merge.said, mer.said);
  ck(`merge did real work (${mer.added} added)`, mer.added === 30);
  compare("merge", web.merge.S, mer.state, opened.merge);
  ck("replace keeps this phone's sync settings and nothing else of what was here",
     JSON.stringify(rep.state.sync) === JSON.stringify(here.sync) && rep.state.sessions.length === file.sessions.length);
  const p = M.previewOf(file, here, NOW);
  ck(`the preview: ${p.sessions} workouts, ${p.first} to ${p.last}, plan "${p.plan}", made by ${p.version}, ${p.have} here now`,
     p.sessions === file.sessions.length && p.first === "2026-07-12" && !!p.plan && p.version === file.e26.version && p.have === here.sessions.length);
}

console.log("\n5 - A FILE FROM AN OLDER VERSION");
{
  const r = M.readBackup(web.oldText);
  ck("it reads (no stamp is not a reason to refuse, as on the web)", r.ok === true);
  const out = M.restoreFrom(JSON.parse(web.here), r.data, "replace", NOW);
  ck(`it says what the web says ("${web.old.said}")`, out.said === web.old.said, out.said);
  compare("older file, replace", web.old.S, out.state, opened.old);
  ck("the preview says it predates the stamp", M.previewOf(r.data, {}, NOW).version === null);
}

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
