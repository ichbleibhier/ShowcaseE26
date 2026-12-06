/* A WORKOUT WITH A LEFT/RIGHT PAIR AND A SUPERSET, LOGGED ON THE PHONE, IS THE SAME WORKOUT
   LOGGED ON THE WEB (lane A).

   mobile/__tests__/workout2-session.json is the phone's session for Push A with its last
   movement, the second half of the lateral raise superset, planned as a pair (perSide), every
   set logged in running order a minute apart through the phone's own logSet / logSide /
   tickPair, so the rests it carries are the phone's (mobile/__tests__/workout2golden.test.tsx
   keeps it current).

   Here the REAL web app, in Chromium at the same moment, starts the same day with its own
   startWorkout(), the same numbers go into its rows (a pair's sides where the web keeps them),
   and its own finishWorkout() settles it. Then the phone's session is settled by the web app
   from the same state, as a sync would bring it. Required:
   1. the same rows with every frozen field, the pair fields included (perSide, startSide...),
      and the same set count on every row (the pair's weaker-side extra set included);
   2. the same sets, field for field, after settling: the pair's sides, ticks, times, rests;
   3. the web's own readers agree: sides read as pairs, the same set count and volume;
   4. the same grade, progression verdicts and records;
   5. CONTROL: the phone's session with one side of one pair taken away is read differently. */
import { readFileSync } from "node:fs";
import { APP_URL, appFile, chromium } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
process.env.TZ = "UTC";
const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));
const G = JSON.parse(readFileSync(appFile("mobile/__tests__/workout2-session.json"), "utf8"));
const NOW = G.now;

const browser = await chromium.launch();
let out;
try{
  const page = await browser.newPage({timezoneId: "UTC"});
  const errs = []; page.on("pageerror", e=> errs.push(e.message));
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(()=>{
    localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "T", createdAt: 1, cloud: false, ns: ""}));
    localStorage.setItem("e26.ns0", "E26-X");
    window.E26_NO_LIVE3D = true;
  });
  await page.goto(APP_URL);
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof startWorkout === "function");
  out = await page.evaluate(([fx, g])=>{
    document.getElementById("splash")?.remove(); try{ OB = null; PF = null; hideModal(); }catch(e){}
    const fresh = ()=>{
      Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
      S.tourDone = true; S.active = null;
      for(const p of g.patch) Object.assign(S.program[p.day][p.i], p.set);
      migrate(); applySplit();
    };
    const r = {};
    fresh();
    startWorkout("pushA");
    try{ hideModal(); }catch(e){}
    const a = S.active;
    r.webRows = JSON.parse(JSON.stringify(a.entries.map(e=>{ const o = Object.assign({}, e); delete o.sets; return o; })));
    r.webSetCounts = a.entries.map(e=> e.sets.length);
    r.webOneSide = a.entries.map(e=> e.sets.map(st=> st.oneSide || null));
    /* the phone's numbers, typed into the web's rows: a pair's into its sides */
    a.entries.forEach((e, ei)=>{
      const n = g.session.entries[ei];
      e.sets.forEach((st, si)=>{
        const x = n && n.sets[si];
        if(!x) return;
        for(const k of ["weight", "reps", "rpe", "done", "at", "rest"]) if(x[k] !== undefined) st[k] = x[k];
        if(x.sides) st.sides = JSON.parse(JSON.stringify(x.sides));
      });
    });
    a.startedAt = g.session.startedAt;
    finishWorkout();
    r.web = JSON.parse(JSON.stringify(S.sessions[S.sessions.length - 1]));
    const settleIt = (sess)=>{
      fresh();
      const s = JSON.parse(JSON.stringify(sess));
      S.sessions.push(s); S.sessions.sort((x, y)=> x.startedAt - y.startedAt);
      settleSession(s);
      return JSON.parse(JSON.stringify(s));
    };
    r.native = settleIt(g.session);
    const reads = (s)=> ({paired: s.entries.map(e=> entryPerSide(e)), sets: sessSets(s), vol: sessVolume(s),
      sides: s.entries.map(e=> sideSets(e).map(x=> (x.side || "-") + x.reps))});
    r.readsWeb = reads(r.web); r.readsNative = reads(r.native);
    const cut = JSON.parse(JSON.stringify(g.session));
    const pe = cut.entries.find(e=> e.perSide);
    delete pe.sets[0].sides.R;
    r.cut = settleIt(cut); r.readsCut = reads(r.cut);
    return r;
  }, [FX, G]);
  out.errs = errs;
}finally{ await browser.close(); }

function sortDeep(x){ if(Array.isArray(x)) return x.map(sortDeep); if(x && typeof x === "object"){ const o = {}; Object.keys(x).sort().forEach(k=> o[k] = sortDeep(x[k])); return o; } return x; }
const same = (a, b)=> JSON.stringify(sortDeep(a)) === JSON.stringify(sortDeep(b));
const show = (x)=> JSON.stringify(sortDeep(x)).slice(0, 400);
const n = G.session.entries;

console.log("1 - THE ROWS, PAIR FIELDS INCLUDED");
ck(`the web's Start made ${out.webRows.length} rows, the phone ${n.length}`, out.webRows.length === n.length);
const pi = out.webRows.findIndex(w=> w.perSide);
ck("the web's row for the planned pair is a pair, and so is the phone's", pi >= 0 && n[pi] && n[pi].perSide === true, "web " + pi);
ck("the superset is the same two rows", out.webRows.findIndex(w=> w.superset) === n.findIndex(e=> e.superset) && n.findIndex(e=> e.superset) >= 0);
out.webRows.forEach((w, i)=>{
  const b = Object.assign({}, n[i]); delete b.sets;
  ck(`row ${i} (${w.name}): ${Object.keys(w).length} fields the same`, same(w, b), "\n    web=" + show(w) + "\n    phone=" + show(b));
});
ck("every row has the same number of sets (the pair's weaker-side set too)",
   out.webSetCounts.every((c, i)=> c === n[i].sets.length), JSON.stringify(out.webSetCounts) + " vs " + JSON.stringify(n.map(e=> e.sets.length)));
ck("the web's one-side sets are the phone's", same(out.webOneSide, n.map(e=> e.sets.map(st=> st.oneSide || null))));

console.log("\n2 - THE SETS, AFTER SETTLING");
out.web.entries.forEach((e, i)=>{
  const p = out.native.entries[i];
  ck(`row ${i} (${e.name}): ${e.sets.length} sets the same, field for field`, !!p && same(e.sets, p.sets),
     "\n    web=" + show(e.sets) + "\n    phone=" + show(p && p.sets));
});

console.log("\n3 - THE WEB'S READERS");
ck("the web reads the phone's pair as a pair", same(out.readsWeb.paired, out.readsNative.paired) && out.readsNative.paired.some(Boolean));
ck(`the same set count (${out.readsNative.sets}) and volume (${out.readsNative.vol})`,
   out.readsWeb.sets === out.readsNative.sets && out.readsWeb.vol === out.readsNative.vol,
   out.readsWeb.sets + "/" + out.readsWeb.vol + " vs " + out.readsNative.sets + "/" + out.readsNative.vol);
ck("the same sides, side by side", same(out.readsWeb.sides, out.readsNative.sides), show(out.readsNative.sides));

console.log("\n4 - THE GRADE");
const pick = (s)=> ({quality: s.quality, progression: s.progression, prs: s.entries.map(e=> e.sets.map(x=> x.pr || null))});
const w = pick(out.web), p = pick(out.native);
ck(`it did real work (web grade ${w.quality && w.quality.grade}, ${w.quality && w.quality.total} of ${w.quality && w.quality.max})`, !!w.quality && w.quality.total > 0);
ck(`the phone's session gets the same grade (${p.quality && p.quality.grade}, ${p.quality && p.quality.total})`, same(w.quality, p.quality),
   show(w.quality) + "\n    vs " + show(p.quality));
ck("the same progression verdicts", same(w.progression, p.progression), show(w.progression) + "\n    vs " + show(p.progression));
ck("the same records", same(w.prs, p.prs));

console.log("\n5 - CONTROL");
ck(`one side fewer is read differently (volume ${out.readsCut.vol} vs ${out.readsNative.vol}), so 2 and 3 can fail`,
   out.readsCut.vol !== out.readsNative.vol && !same(out.readsCut.sides, out.readsNative.sides));
ck("no page errors", out.errs.length === 0, out.errs.join(" | "));

console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
