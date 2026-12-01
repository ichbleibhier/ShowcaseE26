import { chromium, APP_URL } from './_e26.mjs';
/* SIGNING IN ON A NEW PHONE BRINGS THE ACCOUNT'S DATA WITH IT.

   It did not. Signing in runs migrate() before accountPull(), and migrate() stamps
   savedAt with the current time even on an empty, brand-new state. accountPull() took the
   server's copy only when it was newer, so a real account saved yesterday lost to an
   empty phone stamped a second ago, and the person was sent to "bring in your plan".

   The CONTROL is the case the newer-wins rule exists for: a phone that already holds
   its own, newer workouts must keep them rather than be overwritten. */
const b = await chromium.launch();
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };

const run = async (localHasNewerWork)=>{
  const p = await b.newPage({viewport:{width:390, height:844}});
  await p.addInitScript(()=>{ if(!sessionStorage.getItem('s')){ localStorage.clear(); sessionStorage.setItem('s','1'); } });
  await p.goto(APP_URL);
  await p.waitForFunction(()=> typeof S !== 'undefined' && !!S && typeof accountPull === 'function', null, {timeout:20000});
  const r = await p.evaluate(async (localHasNewerWork)=>{
    const serverAt = Date.now() - 86400e3;
    const remote = JSON.parse(JSON.stringify(S));
    remote.sessions = [{id: 101, date: '2026-11-20', exercises: []}, {id: 102, date: '2026-11-22', exercises: []}];
    remote.setup = true; remote.savedAt = serverAt;
    window.fetch = async (url)=>{
      const u = String(url);
      if(u.endsWith('/session')) return new Response(JSON.stringify({name: 'Fer'}), {status: 200});
      if(u.endsWith('/data')) return new Response(JSON.stringify({savedAt: serverAt, data: remote}), {status: 200});
      return new Response('{}', {status: 200});
    };
    /* The same steps, in the same order, as the Sign in button (bindAccount). */
    await signInAccount('E26-AB12-CD34', 'a'.repeat(32));
    bootProfiles(); S = load(); migrate(); applySplit();
    if(localHasNewerWork){
      S.sessions = [{id: 900, date: '2026-11-28', exercises: []}];
      S.setup = true; S.savedAt = Date.now();
    }
    const stampedBeforePull = S.savedAt > serverAt;
    const pulled = await accountPull();
    return {stampedBeforePull, pulled, ids: (S.sessions || []).map(s=> s.id).join(","), needsOb: needsOnboarding()};
  }, localHasNewerWork);
  await p.close();
  return r;
};

console.log("\n1. A NEW, EMPTY PHONE TAKES THE ACCOUNT'S COPY");
let r = await run(false);
ck("CONTROL: the empty phone really was stamped newer than the server before the pull", r.stampedBeforePull === true);
ck("the account's workouts came down", r.pulled === true && r.ids === "101,102", r.ids);
ck("and setup is not asked for again", r.needsOb === false);

console.log("\n2. A PHONE WITH ITS OWN NEWER WORK KEEPS IT");
r = await run(true);
ck("CONTROL: its newer workouts are not overwritten by an older server copy", r.pulled === false && r.ids === "900", r.ids);

await b.close();
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
