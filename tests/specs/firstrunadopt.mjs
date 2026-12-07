/* THE FIRST RUN ENDS ON TODAY WHEN THE PLAN WAS BUILT (lane W1).

   In the web's first run, "Bring in your plan" -> "Build me a plan" -> the eight questions
   -> "Use this plan" used to drop the person straight back on "Bring in your plan": the
   adopt handler closed the builder and rendered, and with the onboarding wizard (OB)
   still open and nothing imported, render reopens the importer. The plan was saved; only
   a reload reached Today.

   Driven in Chromium through the app's own screens, as onboardparity does. Required:
   1. after "Use this plan": the wizard is closed, the importer and the builder are shut,
      the Today tab is on screen with the tab bar;
   2. the built plan is the one in force: the built split (not a stock split laid over it),
      the build record, the profile from the answers, the cycle at day one;
   3. the tour starts, as the end of onboarding normally does, and nothing reopens later;
   4. a reload still lands on Today with the same plan.
   CONTROL: the same first run with an imported plan still goes through the wizard's own
   "plan" step (the change must not short-circuit the import path). */
import { APP_URL, chromium } from "./_e26.mjs";

process.env.TZ = "UTC";
let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
const T0 = Date.parse("2026-12-07T09:30:00Z");

const browser = await chromium.launch();
try{
  const page = await browser.newPage({timezoneId: "UTC", viewport: {width: 390, height: 844}});
  page.on("pageerror", e=> ck("no page error", false, String(e)));
  await page.route(/^https?:/, r=> r.abort());
  await page.clock.setFixedTime(T0);
  await page.addInitScript(()=>{ window.E26_NO_LIVE3D = true; });
  await page.goto(APP_URL);
  await page.evaluate(()=> localStorage.clear());
  await page.reload();
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof render === "function", null, {timeout: 20000});
  await page.evaluate(()=>{
    document.getElementById("splash")?.remove();
    ACCT = {id: "E26-X", key: "k".repeat(32), name: "Sam", cloud: false};
    ACCT_UI = {step: "units", name: "", err: "", busy: false, id: "E26-X", key: "", saved: true, inId: "", inKey: ""};
    render();
  });
  await page.click(`[data-unitpick="kg"]`);
  await page.click("#acctUnitsGo");
  ck("the first run is open at 'Bring in your plan'", await page.evaluate(()=> !!OB && !!AI_IMP && !$("#aiFull").hidden));
  await page.click("#aiBuildBtn");
  const B = "#buildFullIn ";
  await page.click(`${B}[data-buildset="goal"][data-buildval="strength"]`);
  await page.click(B + "[data-buildnext]");
  for(let i = 1; i < 8; i++) await page.click(B + "[data-buildnext]");
  const built = await page.evaluate(()=> JSON.stringify(BUILD_UI && BUILD_UI.built && BUILD_UI.built.split));
  ck("the preview has a built plan", !!built && built !== "null");
  await page.click(B + "[data-buildadopt]");
  await page.waitForTimeout(100);

  console.log("1 - AFTER 'USE THIS PLAN'");
  const now = await page.evaluate(()=> ({
    OB: OB, AI: !!AI_IMP, aiShown: !($("#aiFull") || {hidden: true}).hidden,
    build: !!BUILD_UI, buildShown: !(document.getElementById("buildFull") || {hidden: true}).hidden,
    onboarding: document.body.classList.contains("onboarding"), aiOpen: document.body.classList.contains("ai-open"),
    TAB, today: !!document.querySelector("#todaySettings")}));
  ck("the wizard is closed", now.OB === null, JSON.stringify(now.OB));
  ck("the importer is not reopened", !now.AI && !now.aiShown && !now.aiOpen, JSON.stringify(now));
  ck("the builder is shut", !now.build && !now.buildShown);
  ck("the Today tab is on screen", now.TAB === "today" && now.today && !now.onboarding, JSON.stringify(now));

  console.log("\n2 - THE BUILT PLAN IS THE ONE IN FORCE");
  const st = await page.evaluate(()=> ({split: JSON.stringify(S.customSplit), splitId: S.splitId, built: !!S.builtPlan,
    goal: S.setup && S.setup.goal, pointer: S.pointer, needs: needsOnboarding(), log: (S.planLog || []).map(r=> r.kind || r.type)}));
  ck("the built split is in force, not a stock split", st.split === built && st.splitId === null, st.splitId);
  ck("the build record is kept", st.built);
  ck("the profile is from the answers (goal strength)", st.goal === "strength", st.goal);
  ck("the cycle is at day one", st.pointer === 0);
  ck("onboarding is not needed any more", st.needs === false);

  console.log("\n3 - THE TOUR, AND NOTHING REOPENS");
  await page.waitForTimeout(700);
  const later = await page.evaluate(()=> ({tour: !!TOUR, OB, AI: !!AI_IMP}));
  ck("the tour starts, as finishing onboarding does", later.tour);
  ck("nothing reopened meanwhile", later.OB === null && !later.AI);
  await page.evaluate(()=>{ if(TOUR) endTour(false); });

  console.log("\n4 - A RELOAD");
  await page.reload();
  await page.waitForFunction(()=> typeof S !== "undefined" && !!S && typeof render === "function", null, {timeout: 20000});
  const re = await page.evaluate(()=> ({OB, AI: !!AI_IMP, split: JSON.stringify(S.customSplit), needs: needsOnboarding()}));
  ck("a reload lands on the app, not the first run", re.OB === null && !re.AI && !re.needs, JSON.stringify(re).slice(0, 200));
  ck("with the same plan", re.split === built);

  console.log("\nCONTROL - AN IMPORTED PLAN STILL GOES THROUGH THE WIZARD");
  const ctl = await page.evaluate(()=>{
    localStorage.clear();
    S = JSON.parse(JSON.stringify(S)); S.setup = null; S.sessions = [];
    startOnboarding();
    const ok0 = !!OB && !!AI_IMP;
    AI_IMP.result = {program: JSON.parse(JSON.stringify(S.program)), splitId: DEFAULT_SPLIT};
    return aiUsePlan().then(()=> ({ok0, OB: !!OB, step: OB && OB_STEPS[OB.step], onboarding: document.body.classList.contains("onboarding")}));
  });
  ck("an import in the first run lands on the wizard's plan step", ctl.ok0 && ctl.OB && ctl.step === "plan" && ctl.onboarding, JSON.stringify(ctl));
}finally{ await browser.close(); }

console.log(bad ? `\n${bad} BROKEN` : "\nall ok");
process.exit(bad ? 1 : 0);
