/* SWITCHING UNITS ON THE PHONE DOES WHAT THE WEB APP DOES (native lane L6).

   The web's switchUnitsConverting() and undoUnitSwitch() (index.html) run in the real app in
   Chromium; the phone's mobile/src/lib/unitswitch.ts (switchUnits, undoUnits) runs in plain
   Node on the same state, the real fixture after migrate(). The whole resulting state must
   be identical:
     1. lb -> kg, and the backup taken first holds the same state;
     2. kg -> lb, starting from that kilo state;
     3. undo, after two workouts were logged in kilos and a setting changed since the switch:
        the old state comes back, the two workouts are kept, converted back and stamped "lb";
     4. a backup older than 30 days is no backup, on both sides.
   The web's save() stamps savedAt = Date.now(); on the phone AppState.replaceState does the
   same with its clock, so the Node side adds savedAt = NOW where the web saved.
   It also checks the switch did real work, so equal cannot mean "both did nothing", and
   that the phone's functions never change the state they are given. */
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

process.env.TZ = "UTC";
const NOW = Date.parse("2026-11-18T19:30:00Z");
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));

/* Two workouts logged in kilos after the switch: the last pushB and pullA again, new ids,
   loads as they read in kilos then plus 2.5 kg, so they are not just converted copies. */
function since(kgState){
  return ["pushB", "pullA"].map((wid, i)=>{
    const last = kgState.sessions.filter((s)=> s.workoutId === wid).slice(-1)[0];
    const s = JSON.parse(JSON.stringify(last));
    Object.assign(s, {id: "unitswitch" + i, date: "2026-11-1" + (8 + i), startedAt: NOW + i * 864e5, finishedAt: NOW + i * 864e5 + 3600e3});
    delete s.unit;
    s.entries.forEach((e)=> (e.sets || []).forEach((st)=>{ const w = parseFloat(st.weight); if(!isNaN(w)) st.weight = String(Math.round((w + 2.5) * 100) / 100); }));
    return s;
  });
}

const browser = await chromium.launch();
let migrated, web = {};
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
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof switchUnitsConverting === "function");
  migrated = await page.evaluate(fx=>{
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
    S.active = null; migrate(); applySplit();
    return JSON.stringify(S);
  }, FX);
  const load = (st)=> page.evaluate(st=>{
    try{ localStorage.removeItem(UNIT_BACKUP_KEY + acctNS()); }catch(e){}
    Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(st));
  }, st);
  const switchTo = (to)=> page.evaluate(async to=>{
    const r = await switchUnitsConverting(to);
    const b = unitBackupInfo();
    const body = b ? await storageDecompress(b.body) : null;
    return {r, S: JSON.stringify(S), backup: b ? {at: b.at, from: b.from, to: b.to, body} : null};
  }, to);

  await load(migrated);
  web.toKg = await switchTo("kg");
  await load(web.toKg.S);
  web.toLb = await switchTo("lb");
  /* undo: switch to kg again, log two workouts, change a setting, then undo */
  await load(migrated);
  web.again = await switchTo("kg");
  web.undo = await page.evaluate(async sessions=>{
    sessions.forEach(s=> S.sessions.push(s));
    S.prefs.rpe = false;
    const ok = await undoUnitSwitch();
    return {ok, S: JSON.stringify(S), after: unitBackupInfo()};
  }, since(JSON.parse(web.again.S)));
  /* a backup older than 30 days */
  await load(migrated);
  await switchTo("kg");
  web.old = await page.evaluate(async now=>{
    const k = UNIT_BACKUP_KEY + acctNS(), b = JSON.parse(localStorage.getItem(k));
    b.at = now - 31 * 864e5; localStorage.setItem(k, JSON.stringify(b));
    const before = JSON.stringify(S);
    const ok = await undoUnitSwitch();
    return {info: unitBackupInfo(), ok, same: JSON.stringify(S) === before};
  }, NOW);
}finally{ await browser.close(); }

/* The phone's file, with its one import pointed at the shared engine's source (the app's
   bundler does that through tsconfig paths; Node strips the types). */
mkdirSync(SHOT_DIR, {recursive: true});
const tmp = path.join(SHOT_DIR, "unitswitch.node.ts");
writeFileSync(tmp, readFileSync(appFile("mobile/src/lib/unitswitch.ts"), "utf8")
  .replace(/from "@element26\/core"/g, "from " + JSON.stringify(pathToFileURL(appFile("packages/core/src/index.ts")).href)));
const U = await import(pathToFileURL(tmp).href);
const stamp = (st)=> ({...st, savedAt: NOW});       // what AppState.replaceState adds

function same(name, webS, phoneS){
  ck(name, JSON.stringify(webS) === JSON.stringify(phoneS), "\n    " + diffs(webS, phoneS).join("\n    "));
}

console.log("1 - POUNDS TO KILOS");
const input = JSON.parse(migrated), inputCopy = JSON.stringify(input);
const toKg = U.switchUnits(input, "kg", NOW);
ck("the phone left the state it was given alone", JSON.stringify(input) === inputCopy);
{
  const w = JSON.parse(web.toKg.S);
  ck(`it did real work (${web.toKg.r.n} loads converted on the web, ${toKg.n} on the phone; units now ${w.prefs.units}; ${w.sessions.filter((s)=> s.unit === "lb").length} sessions stamped lb)`,
     web.toKg.r.ok && web.toKg.r.n > 500 && w.prefs.units === "kg" && w.sessions.every((s)=> s.unit === "lb"));
  ck("the same number of loads converted", web.toKg.r.n === toKg.n, web.toKg.r.n + " vs " + toKg.n);
  const a = input.sessions.find((s)=> (s.entries || []).some((e)=> (e.sets || []).some((x)=> parseFloat(x.weight) > 0)));
  const e0 = a.entries.findIndex((e)=> (e.sets || []).some((x)=> parseFloat(x.weight) > 0));
  const s0 = a.entries[e0].sets.findIndex((x)=> parseFloat(x.weight) > 0);
  const wasW = a.entries[e0].sets[s0].weight, nowW = w.sessions.find((s)=> s.id === a.id).entries[e0].sets[s0].weight;
  ck(`a logged set changed: ${wasW} lb -> ${nowW} kg`, String(wasW) !== String(nowW));
  same("the whole state after the switch is identical", w, stamp(toKg.state));
  ck("the backup says the same thing (from, to, when)", web.toKg.backup && web.toKg.backup.from === toKg.backup.from
     && web.toKg.backup.to === toKg.backup.to && web.toKg.backup.at === toKg.backup.at, JSON.stringify([web.toKg.backup && {...web.toKg.backup, body: 0}, {...toKg.backup, body: 0}]));
  same("the backup holds the same state (the one before the switch)", JSON.parse(web.toKg.backup.body), JSON.parse(toKg.backup.body));
}

console.log("\n2 - KILOS TO POUNDS");
{
  const start = JSON.parse(web.toKg.S), copy = JSON.stringify(start);
  const toLb = U.switchUnits(start, "lb", NOW);
  ck("the phone left the state it was given alone", JSON.stringify(start) === copy);
  ck(`it did real work (${web.toLb.r.n} loads)`, web.toLb.r.ok && web.toLb.r.n > 500 && JSON.parse(web.toLb.S).prefs.units === "lb");
  ck("the same number of loads converted", web.toLb.r.n === toLb.n, web.toLb.r.n + " vs " + toLb.n);
  same("the whole state after the switch is identical", JSON.parse(web.toLb.S), stamp(toLb.state));
  same("the backup holds the same state", JSON.parse(web.toLb.backup.body), JSON.parse(toLb.backup.body));
  const already = U.switchUnits(start, "kg", NOW);
  ck("switching to the unit already in use changes nothing and keeps no backup (web: {ok, n:0})",
     already.state === start && already.backup === null && already.n === 0);
}

console.log("\n3 - UNDO, WITH WORKOUTS LOGGED SINCE THE SWITCH");
{
  const sw = U.switchUnits(JSON.parse(migrated), "kg", NOW);
  same("the phone's kilo state is the web's (the starting point for undo)", JSON.parse(web.again.S), stamp(sw.state));
  const cur = stamp(sw.state);
  since(JSON.parse(web.again.S)).forEach((s)=> cur.sessions.push(s));
  cur.prefs.rpe = false;
  const copy = JSON.stringify(cur);
  const was = U.undoUnits(cur, sw.backup);
  ck("the phone left the state it was given alone", JSON.stringify(cur) === copy);
  ck("the web undid it, and its backup is gone after", web.undo.ok === true && web.undo.after === null);
  const w = JSON.parse(web.undo.S);
  const kept = w.sessions.filter((s)=> /^unitswitch/.test(s.id));
  ck(`the two workouts logged since are kept, stamped lb (${kept.map((s)=> s.unit).join(", ")}), units back to ${w.prefs.units}, rpe back to ${w.prefs.rpe}`,
     kept.length === 2 && kept.every((s)=> s.unit === "lb") && w.prefs.units === "lb" && w.prefs.rpe === true);
  same("the whole state after undo is identical", w, stamp(was));
  ck("an unreadable backup gives null (nothing changed)", U.undoUnits(cur, {...sw.backup, body: "{not json"}) === null);
}

console.log("\n4 - THE 30-DAY WINDOW");
{
  ck("web: a 31-day-old backup is no backup; undo does nothing", web.old.info === null && web.old.ok === false && web.old.same);
  const b = {at: NOW - 31 * 864e5, from: "lb", to: "kg", body: "{}"};
  ck("phone: the same", U.usableBackup(b, NOW) === null && U.usableBackup({...b, at: NOW - 29 * 864e5}, NOW) !== null);
}

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
