/* PLAN EDITING ON THE PHONE IS THE WEB APP'S OWN (lane E0, family 3).

   buildPlan, adoptBuiltPlan, buildCustomSplit, currentSplit/splitName, switchSplit,
   setSplitLayout/clearSplitLayout and planRevert, through packages/core's generated
   engine. The same steps run in the real web app (Chromium, page clock fixed per step)
   and in the engine in Node (engine.setClock, wall clock poisoned), from the same migrated
   fixture. Required:
   1. every answer and the whole state identical after every step;
   2. real work: two plans built from different answers (different splits), custom splits,
      a layout accepted and two refused with the state untouched, a plan change put back
      and a second put-back refused, a split switch that keeps the shared days and
      restarts the cycle, a built plan adopted;
   3. CONTROL: the same engine with every step's clock 3 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["buildPlan", "adoptBuiltPlan", "buildCustomSplit", "currentSplit", "splitName",
  "switchSplit", "setSplitLayout", "clearSplitLayout", "planRevert"];
const T = (iso)=> Date.parse(iso);
const J = "const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));";
const STEPS = [
  {at: T("2026-11-18T08:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    out.split = [J(E.currentSplit()), E.splitName()];
    out.custom = [J(E.buildCustomSplit(4, 2, ["Upper", "Lower", "Arms", "Full"])), J(E.buildCustomSplit(3, 1, null)), J(E.buildCustomSplit(6, 0, null))];
    out.built = [
      J(E.buildPlan({goal: "muscle", days: 4, minutes: 60, gear: "full"})),
      J(E.buildPlan({goal: "strength", days: 3, minutes: 45, gear: "dumbbells", trainingWeeks: 10, priority: ["chest", "back"], sex: "f", bodyweight: 140})),
    ];
  }`},
  {at: T("2026-11-18T09:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    const ids = E.currentSplit().days.map((d)=> d.id);
    const before = JSON.stringify(S);
    out.bad = [E.setSplitLayout(ids.slice(1)), E.setSplitLayout(ids.concat(["rest","rest","rest","rest","rest","rest"]))];
    out.badUntouched = JSON.stringify(S) === before;
    const lay = [ids[1], "rest", ids[0], ids[2], "rest"].concat(ids.slice(3));
    out.good = [E.setSplitLayout(lay), J(S.splitLayout), J(E.currentSplit())];
    E.clearSplitLayout();
    out.cleared = [S.splitLayout === undefined, J(E.currentSplit())];
  }`},
  {at: T("2026-11-18T10:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    const c = S.planLog.slice().reverse().find((x)=> x && !x.reverted && (x.undo || []).length);
    out.revert = c ? [c.at, c.name, J(E.planRevert(c.at)), J(E.planRevert(c.at)), J(S.planLog.slice(-1)[0])] : null;
    out.revertMissing = J(E.planRevert(12345));
  }`},
  {at: T("2026-11-19T07:30:00Z"), src: `(E, S, out, at)=>{ ${J}
    const before = Object.keys(S.program);
    E.switchSplit("ppl6");
    out.switched = [before, Object.keys(S.program), E.splitName(), S.cycleStart, S.pointer, J(S.planLog.slice(-1)[0])];
    E.switchSplit("ul4");
    out.switched2 = [Object.keys(S.program), E.splitName(), (S.program.upperA || []).map((e)=> e.name)];
  }`},
  {at: T("2026-11-20T12:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    const built = E.buildPlan({goal: "muscle", days: 5, minutes: 75, gear: "full", level: "advanced", eat: "cut"});
    out.adopt = [E.adoptBuiltPlan(built), E.adoptBuiltPlan(null), E.splitName(), S.planStart, J(S.builtPlan), J(S.planLog.slice(-1)[0])];
  }`},
];
const LABELS = ["build", "layout", "revert", "switch split", "adopt a built plan"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const [a, b, c, d, e] = compareAll(web, eng, null, LABELS);

console.log("\n2 - IT DID REAL WORK");
const [p1, p2] = a.built;
ck(`two plans were built (${p1.report.splitId}, ${Object.keys(p1.program).length - 1} days; ${p2.report.splitId}, ${Object.keys(p2.program).length - 1} days), each with a meso starting at the clock`,
   p1.report.splitId !== p2.report.splitId && p1.meso.start === STEPS[0].at && Object.values(p1.program).some((l)=> l.length));
ck("custom splits have the days and rests asked for", a.custom[0].days.length === 4 && a.custom[0].days[0].name === "Upper" && a.custom[1].days.length === 3);
ck("a layout missing a day and one with six rests are refused, the state untouched", b.bad[0] === false && b.bad[1] === false && b.badUntouched === true);
ck(`a reordered layout is accepted and stamped (${b.good[1] && b.good[1].layout.join(" ")}), then cleared`, b.good[0] === true && b.good[1].at === STEPS[1].at && b.cleared[0] === true);
ck(`a plan change was put back (${c.revert && c.revert[1]}: ${JSON.stringify(c.revert && c.revert[2])}), a second time refused`,
   !!c.revert && c.revert[2].ok === true && c.revert[3].ok === false && c.revert[4].kind === "revert" && c.revertMissing.ok === false);
ck(`switching split keeps shared days and restarts the cycle (${d.switched[2]}, then ${d.switched2[1]})`,
   d.switched[3] === STEPS[3].at && d.switched[4] === 0 && d.switched2[0].includes("upperA") && d.switched2[2].length > 0);
ck("a built plan is adopted (planStart at the clock), nothing is not", e.adopt[0] === true && e.adopt[1] === false && e.adopt[3] === STEPS[4].at && e.adopt[5].kind === "built");

console.log("\n3 - CONTROL");
const later = runEngine(web.migrated, STEPS, 3 * 86400e3);
ck("the same engine with every clock 3 days later answers differently, so 1 can fail", !later.error && later.res.some((r, i)=> r !== eng.res[i]), later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[0]).out, JSON.parse(later.res[0]).out).slice(0, 3).join(" | ") + ")");
finish();
