/* WHAT EACH SCREEN SAYS, AS A PERSON SEES IT. Renders the app with the standard fixture,
   opens each screen and keeps the visible text (innerText) plus the labels a screen
   reader speaks (aria-label). Used by tests/specs/copytells.mjs and to make the
   before/after sheets.

   node tools/copy/harvest.mjs [out.json]   (default: tests/.out/copy-harvest.json) */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { APP_URL, appFile, chromium, shot } from "../../tests/specs/_e26.mjs";

const FX = JSON.parse(readFileSync(appFile("tests/fixtures/state-2026-11-17.json"), "utf8"));

export const SCREENS = ["today", "workout", "move", "onboarding:import", "onboarding:plan",
  "onboarding:where", "onboarding:weight", "onboarding:done", "history", "program", "body", "research", "settings"];

export async function harvest(only){
  const browser = await chromium.launch();
  const out = {};
  try{
    const page = await browser.newPage({viewport: {width: 393, height: 852}, reducedMotion: "reduce"});
    await page.route(/^https?:/, r=> r.abort());
    await page.addInitScript(()=>{
      localStorage.setItem("e26.account", JSON.stringify({id: "E26-X", key: "k".repeat(32), name: "Test", createdAt: 1, cloud: false, ns: ""}));
      localStorage.setItem("e26.ns0", "E26-X");
      window.E26_NO_LIVE3D = true;
    });
    await page.goto(APP_URL);
    await page.waitForFunction(()=> typeof S !== "undefined" && !!S);
    await page.evaluate(fx=>{
      window.__go = (screen)=>{
        document.getElementById("splash")?.remove(); OB = null; PF = null; hideModal();
        try{ if(MOVE_OPEN) closeMoveNotice(); }catch(e){}
        document.getElementById("preflight")?.remove();
        try{ closeAIImport(); }catch(e){} AI_IMP = null;     // #aiFull is static markup: hide it, never remove it
        document.body.classList.remove("ai-open", "onboarding", "pfl-open", "move-open");
        Object.keys(S).forEach(k=> delete S[k]); Object.assign(S, JSON.parse(JSON.stringify(fx)));
        S.tourDone = true; S.active = null; S.introSeen = INTRO_GEN; migrate(); try{ applySplit(); }catch(e){}
        const [tab, step] = screen.split(":");
        if(tab === "workout"){ startWorkout(todaysWorkoutId()); document.getElementById("preflight")?.remove(); PF = null;
          document.body.classList.remove("pfl-open", "onboarding", "ai-open"); hideModal(); }
        if(tab === "onboarding"){ S.setup = false; S.sessions = []; startOnboarding();
          if(step === "import") return;                  // the importer's opening screen is the welcome
          /* imported first: closing the importer re-renders, and onboarding with nothing
             imported reopens it (render(), "the only way through") */
          OB.imported = {name: "Push Pull Legs", days: S.program && S.program.days || []};
          try{ closeAIImport(); }catch(e){} AI_IMP = null;
          OB.step = OB_STEPS.indexOf(step); render(); return; }
        if(tab === "move"){ TAB = "today"; render(); openMoveNotice(); return; }
        TAB = tab; SET_PAGE = null; RECORDS_OPEN = false; render(); scrollTo(0, 0);
      };
    }, FX);
    for(const screen of (only || SCREENS)){
      try{
        await page.evaluate(s=> __go(s), screen);
        await page.waitForTimeout(screen === "onboarding:import" ? 1200 : 250);
        out[screen] = await page.evaluate(()=>{
          const imp = document.getElementById("aiFull");
          const root = imp && !imp.hidden ? imp : document.body;   // the importer covers the page
          const labels = [...root.querySelectorAll("[aria-label]")]
            .filter(el=> el.offsetParent !== null || el.getClientRects().length)
            .map(el=> el.getAttribute("aria-label")).filter(Boolean);
          return {text: root.innerText, labels: [...new Set(labels)]};
        });
      }catch(e){ out[screen] = {error: String(e.message || e)}; }
    }
  }finally{ await browser.close(); }
  return out;
}

if(import.meta.url === "file://" + process.argv[1]){
  const dest = process.argv[2] || shot("copy-harvest.json");
  const res = await harvest(process.env.ONLY ? process.env.ONLY.split(",") : null);
  mkdirSync(path.dirname(dest), {recursive: true});
  writeFileSync(dest, JSON.stringify(res, null, 1));
  console.log("wrote", dest);
}
