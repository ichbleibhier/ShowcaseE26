/* Owner, 18 Dec 2026: "make the privacy policy, make the logging sets by voice ... more
   advanced ... do the plan builder, do the fixing and finding bad records ... and add the
   whats new but make it in the new theme. Also anything that you add or make better do the
   same for the web app."

   The web half of each: the privacy policy in Settings and as privacy.html, What's New in
   the editorial finish, Check your records (finds, fixes, keeps, undoes), and the second
   version of voice (commands, plates, units, belt, the digits bug). */
import { chromium, APP_URL } from './_e26.mjs';
import { execFileSync } from 'node:child_process';
const b = await chromium.launch();
const p = await (await b.newContext({viewport:{width:390,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
let bad=0;
const ck=(n,c,extra)=>{ console.log((c?"  ok  ":"  BROKEN  ")+n+(c?"":" :: "+(extra||""))); if(!c) bad++; };
await p.route(/^https?:/, r=> r.abort());
await p.addInitScript(()=>{ localStorage.clear();
  localStorage.setItem('e26.account', JSON.stringify({id:'E26-X',key:'k'.repeat(32),name:'Fer',createdAt:1,cloud:false,ns:''}));
  localStorage.setItem('e26.ns0','E26-X'); });
await p.goto(APP_URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=> typeof S!=='undefined' && !!S, null, {timeout:20000});
await p.evaluate(()=>{
  const sp=document.getElementById('splash'); if(sp) sp.remove();
  try{OB=null}catch(e){} hideModal();
  document.body.classList.remove('ai-open','onboarding','pfl-open','spec-open','build-open','news-open');
  const el=document.getElementById('preflight'); if(el) el.remove();
  try{PF=null}catch(e){}
  S.setup={name:"Fer",goal:"muscle",level:"intermediate",gear:"full",at:Date.now()};
  S.tourDone=true; S.geo='off'; S.seenNews = NEWS_FOR;
  S.splitId=DEFAULT_SPLIT; applySplit();
  save();
});
const ev = (fn, arg) => p.evaluate(fn, arg);

console.log("1 - THE PRIVACY POLICY");
{
  const r = await ev(async ()=>{
    TAB = "sync"; SET_PAGE = null; render();
    await new Promise(r=> setTimeout(r, 50));
    const row = [...document.querySelectorAll("#app [data-setpage], #app [data-sp], #app button, #app a")].find(x=> /^Privacy policy/.test((x.textContent||"").trim()));
    TAB = "sync"; SET_PAGE = "privacy"; render();
    await new Promise(r=> setTimeout(r, 50));
    const m = document.getElementById("app");
    const out = {btn: !!row, secs: m ? m.querySelectorAll(".pp-sec").length : 0,
      n: PRIVACY_POLICY.sections.length, text: m ? m.textContent : "",
      blank: privacyPolicyText().some(s=> s.p.some(x=> /CONTACT|OWNER TO FILL/.test(x)))};
    SET_PAGE = null;
    return out;
  });
  ck("Settings lists the privacy policy as its own row", r.btn);
  ck("it opens every section", r.secs === r.n && r.n >= 8, r.secs + " of " + r.n);
  ck("no placeholder reaches the reader", !r.blank);
  ck("it says there is no tracking", /no tracking/i.test(r.text));
  ck("and how to delete everything", /Delete account/.test(r.text));
  let fresh = true;
  try{ execFileSync(process.execPath, ["tools/privacy/build-privacy.mjs", "--check"], {stdio: "pipe"}); }catch(e){ fresh = false; }
  ck("privacy.html is written from the same text and is current", fresh);
}

console.log("2 - WHAT CHANGED, IN THE EDITORIAL FINISH");
{
  const r = await ev(()=>{
    openWhatsNew();
    const w = document.getElementById("newsFull");
    const h2 = w.querySelector("h2");
    const cs = getComputedStyle(h2), after = getComputedStyle(h2, "::after").content;
    const big = w.querySelector(".news-ver");
    const bg = getComputedStyle(w).backgroundColor;
    const safe = getComputedStyle(w.querySelector(".news-safe"));
    const out = {ed: w.classList.contains("ed-news"), lower: cs.textTransform, after, weight: cs.fontWeight,
      big: big ? parseInt(big.textContent, 10) : -1, n: +NEWS_FOR.split(".")[2], bg, safeBg: safe.backgroundColor,
      green: [...w.querySelectorAll("*")].some(x=> /159, 216, 184/.test(getComputedStyle(x).color + getComputedStyle(x).backgroundColor))};
    closeWhatsNew();
    return out;
  });
  ck("the page wears the editorial finish", r.ed);
  ck("on the flat near-black page", /10, 10, 10/.test(r.bg), r.bg);
  ck("its heading is the heavy lowercase display word with a full stop", r.lower === "lowercase" && /"\."/.test(r.after) && Number(r.weight) >= 800, JSON.stringify(r));
  ck("the big number is the day of this release", r.big === r.n, r.big + " vs " + r.n);
  ck("the promise is a hairline line, not a coloured box", /rgba\(0, 0, 0, 0\)|transparent/.test(r.safeBg), r.safeBg);
  ck("nothing on it is green (green is for done and new best)", !r.green);
}

console.log("3 - CHECK YOUR RECORDS");
await ev(()=>{
  const mk = (id, day, w, reps, rpe)=> ({id, workoutId: ROTATION[0], date: dayStr(Date.now() - day * DAY_MS),
    startedAt: Date.now() - day * DAY_MS, finishedAt: Date.now() - day * DAY_MS + 3600e3,
    entries:[{name:"Barbell Bench Press", sets:[{weight:String(w), reps:String(reps), rpe: rpe == null ? "" : String(rpe), done:true}]}]});
  S.sessions = [mk("a", 30, 135, 8, 8), mk("b", 25, 140, 8, 8), mk("c", 20, 135, 9, 8), mk("d", 15, 1350, 8, 8),
                mk("e", 10, 140, 88, 8), mk("f", 5, 140, 8, 85)];
  const dup = JSON.parse(JSON.stringify(S.sessions[2])); dup.id = "c2"; S.sessions.splice(3, 0, dup);
  const fut = mk("g", -20, 135, 8, 8); fut.startedAt = Date.now() - 2 * DAY_MS; S.sessions.push(fut);
  S.recordOk = {}; S.recordFixLog = [];
  save();
});
{
  const r = await ev(()=>{
    const list = recordIssues();
    const by = k=> list.filter(x=> x.kind === k);
    return {kinds: list.map(x=> x.kind).sort().join(","),
      w: by("weight")[0], reps: by("reps")[0], rpe: by("rpe")[0], dupe: by("dupe")[0], fut: by("future")[0]};
  });
  ck("the typo weight is found, and 135 is offered", r.w && r.w.value === 1350 && r.w.suggest === 135, JSON.stringify(r.w));
  ck("88 reps on a lift done for 8 is found, and 8 is offered", r.reps && r.reps.value === 88 && r.reps.suggest === 8, JSON.stringify(r.reps));
  ck("an effort of 85 is found, and 8.5 is offered", r.rpe && r.rpe.suggest === 8.5, JSON.stringify(r.rpe));
  ck("the workout saved twice is found", !!r.dupe);
  ck("the workout dated next month is found, with the day it was started", r.fut && !!r.fut.suggest, JSON.stringify(r.fut));
  ck("CONTROL: the ordinary sets are not raised", r.kinds.split(",").filter(k=> k === "weight").length === 1, r.kinds);
}
{
  const r = await ev(()=>{
    const w = recordIssues().find(x=> x.kind === "weight");
    const said = recordFix(w.key, "suggest");
    const now = S.sessions.find(s=> s.id === "d").entries[0].sets[0].weight;
    const gone = !recordIssues().some(x=> x.kind === "weight");
    const undo = recordUndo();
    const back = S.sessions.find(s=> s.id === "d").entries[0].sets[0].weight;
    const n0 = S.sessions.length;
    const d = recordIssues().find(x=> x.kind === "dupe");
    recordFix(d.key, "remove");
    const n1 = S.sessions.length, tomb = (S.deleted || []).includes(d.sk);
    recordUndo();
    const n2 = S.sessions.length;
    const rp = recordIssues().find(x=> x.kind === "reps");
    recordFix(rp.key, "keep");
    const kept = !recordIssues().some(x=> x.key === rp.key) && S.sessions.find(s=> s.id === "e").entries[0].sets[0].reps === "88";
    return {said, now, gone, undo, back, n0, n1, n2, tomb, kept};
  });
  ck("Make it 135 writes 135", r.now === "135" && /135/.test(r.said || ""), JSON.stringify(r));
  ck("and the finding goes away", r.gone);
  ck("Undo puts 1350 back exactly", r.back === "1350" && !!r.undo, r.back);
  ck("Remove the copy takes the duplicate out, with a sync tombstone", r.n1 === r.n0 - 1 && r.tomb, JSON.stringify(r));
  ck("and Undo brings it back", r.n2 === r.n0);
  ck("It's right leaves the set alone and never raises it again", r.kept);
}
{
  const r = await ev(async ()=>{
    TAB = "sync"; SET_PAGE = null; render();
    await new Promise(r=> setTimeout(r, 50));
    const row = document.querySelector('#app [data-setopen="check"]');
    row && row.click();
    await new Promise(r=> setTimeout(r, 50));
    const rows = document.querySelectorAll("#app .rc-row[data-rckey]").length;
    const fix = document.querySelector('#app .rc-row [data-rcfix="suggest"]');
    const before = recordIssues().length;
    fix && fix.click();
    await new Promise(r=> setTimeout(r, 50));
    return {row: !!row, rows, before, after: recordIssues().length, undo: !!document.getElementById("rcUndo")};
  });
  ck("Settings has a Check your records page", r.row);
  ck("with one row per finding", r.rows === r.before && r.rows >= 3, JSON.stringify(r));
  ck("a tap on a fix fixes one and offers Undo", r.after === r.before - 1 && r.undo, JSON.stringify(r));
}

{
  /* A set logged one side at a time: the check reads it through the side adapter, finds
     the typo on the side it is on, and the fix lands on that side only. */
  const r = await ev(()=>{
    const mk = (id, day, l, rr)=> ({id, workoutId: ROTATION[0], date: dayStr(Date.now() - day * DAY_MS),
      startedAt: Date.now() - day * DAY_MS, finishedAt: Date.now() - day * DAY_MS + 3600e3,
      entries:[{name:"Dumbbell Row", perSide:true, startSide:"L", sets:[{sides:{
        L:{weight:String(l), reps:"10", rpe:"8", done:true}, R:{weight:String(rr), reps:"10", rpe:"8", done:true}}}]}]});
    S.sessions = [mk("p", 30, 50, 50), mk("q", 25, 55, 55), mk("r", 20, 50, 50), mk("s", 15, 55, 550)];
    S.recordOk = {}; S.recordFixLog = [];
    const list = recordIssues();
    const hit = list.find(x=> x.kind === "weight");
    const out = {n: list.length, side: hit && hit.side, sugg: hit && hit.suggest};
    if(hit) recordFix(hit.key, "suggest");
    const st = S.sessions.find(x=> x.id === "s").entries[0].sets[0];
    out.L = st.sides.L.weight; out.R = st.sides.R.weight; out.left = recordIssues().length;
    return out;
  });
  ck("a one-side typo is found on its side", r.n === 1 && r.side === "R" && r.sugg === 55, JSON.stringify(r));
  ck("and the fix changes that side only", r.R === "55" && r.L === "55" && r.left === 0, JSON.stringify(r));
}

console.log("4 - VOICE, THE SECOND VERSION");
{
  const r = await ev(()=>{
    const bb = {unit:"lb", bar:45, barbell:true};
    const g = (t, c)=> { const x = parseVoiceCommand(t, c || bb); return {cmd: x.cmd, w: x.set && x.set.weight, r: x.set && x.set.reps, e: x.set && x.set.rpe, plus: x.plus}; };
    return {
      digits: g("135 for 5"), plates: g("two plates and a ten for five"), plate: g("a plate for ten"),
      tens: g("two plates and two tens for 4"), kilos: g("a hundred kilos for five", {unit:"lb"}),
      belt: g("bodyweight plus twenty for eight", {unit:"lb"}), fail: g("135 for 5 to failure"),
      undo: g("scratch that"), skip: g("skip"), fix: g("no, nine reps"), fixw: g("actually one thirty five"),
      stop: g("stop listening"), old: g("one twenty for eight at eight"),
      best: voiceBest(["one twenty for a", "one twenty for eight"], bb).set.reps
    };
  });
  ck("a number heard as digits is that number (it was 0)", r.digits.w === 135 && r.digits.r === 5, JSON.stringify(r.digits));
  ck("two plates and a ten is 245 on a 45 bar", r.plates.w === 245 && r.plates.r === 5, JSON.stringify(r.plates));
  ck("a plate is 135", r.plate.w === 135 && r.plate.r === 10, JSON.stringify(r.plate));
  ck("two plates and two tens is 265", r.tens.w === 265 && r.tens.r === 4, JSON.stringify(r.tens));
  ck("a hundred kilos is converted to pounds", r.kilos.w === 220.5, JSON.stringify(r.kilos));
  ck("plus twenty is the belt, and the reps survive", r.belt.plus === 20 && r.belt.r === 8, JSON.stringify(r.belt));
  ck("to failure is an effort of 10", r.fail.e === 10, JSON.stringify(r.fail));
  ck("commands: undo, skip, stop", r.undo.cmd === "undo" && r.skip.cmd === "skip" && r.stop.cmd === "stop");
  ck("corrections: reps, or a weight when the number is big", r.fix.cmd === "fix" && r.fix.r === 9 && r.fixw.w === 135, JSON.stringify([r.fix, r.fixw]));
  ck("CONTROL: the old grammar still reads the same", r.old.w === 120 && r.old.r === 8 && r.old.e === 8, JSON.stringify(r.old));
  ck("of several guesses, the one that makes a set wins", r.best === 8, String(r.best));
}
{
  const r = await ev(async ()=>{
    S.sessions = []; save();
    startWorkout(ROTATION[0]); render();
    await new Promise(r=> setTimeout(r, 80));
    VOICE_ON = false;
    const at = nextOpenSet();
    const en = S.active.entries[at.ei];
    const st = ()=> S.active.entries[at.ei].sets[at.si];
    voiceApply("100 for 7");
    await new Promise(r=> setTimeout(r, 50));
    const one = {w: st().weight, r: st().reps, done: st().done};
    voiceApply("no, nine reps");
    await new Promise(r=> setTimeout(r, 50));
    const fixed = st().reps;
    voiceApply("undo");
    await new Promise(r=> setTimeout(r, 50));
    const undone = {done: st().done, r: st().reps};
    const before = nextOpenSet();
    voiceApply("skip");
    const after = nextOpenSet();
    voiceStop();
    return {name: en.name, one, fixed, undone, moved: !!after && (after.ei !== before.ei || after.si !== before.si)};
  });
  ck("a spoken set fills the next set and ticks it", r.one.w === "100" && r.one.r === "7" && r.one.done, JSON.stringify(r));
  ck("\u201cno, nine reps\u201d corrects that set", r.fixed === "9", String(r.fixed));
  ck("\u201cundo\u201d takes it back", r.undone.done === false && r.undone.r !== "9", JSON.stringify(r.undone));
  ck("\u201cskip\u201d moves on without logging", r.moved);
}

ck("no page errors", errs.length === 0, errs.join(" | "));
await b.close();
console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
