/* THE PLAN EDITOR'S WRITES ON THE PHONE ARE THE WEB APP'S OWN (lane E0c, for lane C).

   Lane C wrote the plan log row (logPlanChange), the diff (planDiff), the photographs a
   revert puts back (planSnapOne/Add/Gone) and the exercise editor's save, remove and move
   by hand. They are now generated from index.html; the editor's Save and Delete were split
   into commitExEdit and removePlanEx (pure refactors) so the engine can root them.

   The same steps run in the real web app (Chromium, page clock fixed per step) and in the
   engine in Node (engine.setClock, wall clock poisoned), from the same migrated fixture.
   THE EDITOR STEP DRIVES THE WEB'S REAL FORM: openExEditor, the boxes filled in, the Save
   button pressed. The exercise the form built is caught on its way into commitExEdit and
   handed, as data, to the engine's commitExEdit; so what is compared is the web's whole
   Save path against the engine. Save then asks the host to save, sync and redraw
   (recorded on the web, listed by hand for the engine, which has no Save button).
   Required:
   1. every answer and the whole state identical after every step;
   2. real work: rows logged, a double tap and a no-op dropped, a setting's taps folded
      into one row and a run back to the start removed, the cap at 500, a diff that sees
      the alternating partner, an edit, an add and a rename through the form (the rename
      sweeps the log), a remove and a move, and a put-back of each from the log;
   3. CONTROL: the same engine with every step's clock 2 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["logPlanChange", "planDiff", "planSnapOne", "planSnapAdd", "planSnapGone",
  "commitExEdit", "removePlanEx", "moveEx", "planRevert"];
const T = (iso)=> Date.parse(iso);
const J = "const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));";
const tail = "const tail = (n)=> J(S.planLog.slice(-n));";

/* The editor step. On the web (a document exists) it fills the real form and presses
   Save, catching what the form built; in the engine it calls commitExEdit with that. */
const EDIT = (label, wid, idx, fill)=> `
    {
      const wid = ${JSON.stringify(wid)}, idx = ${idx};
      if(typeof document !== "undefined"){
        const orig = window.commitExEdit; let got = null;
        window.commitExEdit = (w, i, e, ne)=>{ got = J(ne); return orig(w, i, e, ne); };
        try{
          openExEditor(wid, idx);
          const set = (id, v)=>{ const el = document.getElementById(id); if(el.type === "checkbox") el.checked = !!v; else el.value = v; };
          const fill = ${JSON.stringify(fill)};
          Object.keys(fill).forEach((k)=> set(k, fill[k]));
          document.getElementById("saveEx").click();
        }finally{ window.commitExEdit = orig; }
        out[${JSON.stringify(label)}] = got;
        /* Save then asks the host to save, sync and redraw: taken off the recorded list
           here and listed as such, so the rest of the effects compare one for one */
        const fx = window.__fx, at = fx.lastIndexOf("save");
        out[${JSON.stringify(label + "Then")}] = fx.splice(at, 3);
      } else {
        const ne = NE[${JSON.stringify(label)}];
        E.commitExEdit(wid, idx, idx < 0 ? null : S.program[wid][idx], JSON.parse(JSON.stringify(ne)));
        out[${JSON.stringify(label)}] = ne;
        out[${JSON.stringify(label + "Then")}] = ["save", "queueSync", "render"];
      }
    }`;
const STEPS = [
  /* 1. the log row's own rules */
  {at: T("2026-11-18T08:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${tail}
    const n0 = S.planLog.length;
    E.logPlanChange("weight", "pushA", "Smith Flat Bench Press", ["185 → 190 lb"], {why: "test"});
    E.logPlanChange("weight", "pushA", "Smith Flat Bench Press", ["185 → 190 lb"], {why: "test"});   // a double tap
    E.logPlanChange("weight", "pushA", "Smith Flat Bench Press", ["190 → 190.0 lb"]);              // nothing changed
    E.logPlanChange("edit", "pullA", "Lat Pulldown", [{field: "sets", key: "sets", from: "3", to: "4"}], {undo: []});
    E.logPlanChange("setting", null, "Mid Back floor", ["4 → 4.5"], {setting: "floor:back"});
    E.logPlanChange("setting", null, "Mid Back floor", ["4.5 → 5"], {setting: "floor:back"});
    E.logPlanChange("setting", null, "Mid Back floor", ["5 → 5.5"], {setting: "floor:back"});
    out.rows = [S.planLog.length - n0, tail(4)];
    E.logPlanChange("setting", null, "Chest floor", ["6 → 6.5"], {setting: "floor:chest"});
    E.logPlanChange("setting", null, "Chest floor", ["6.5 → 6"], {setting: "floor:chest"});      // back where it started
    out.backToStart = [S.planLog.length - n0, tail(2)];
    const ex = S.program.pushA[1], alt = JSON.parse(JSON.stringify(ex));
    alt.sets = (alt.sets || 3) + 1; alt.weight = 75; alt.note = "slow down"; alt.alt = {name: "Machine Fly", sets: 3, reps: "12-15", rpe: "8"};
    out.diff = [J(E.planDiff(ex, alt)), J(E.planDiff(alt, Object.assign({}, alt, {alt: Object.assign({}, alt.alt, {reps: "10-12"})}))), J(E.planDiff(ex, ex)), J(E.planDiff({name: "X", pct: 0.75, pctOf: "tm"}, {name: "X", weight: 100}))];
    out.snaps = [J(E.planSnapOne("pushA", ex, "Renamed")), J(E.planSnapOne("pushA", {name: "Y"})), J(E.planSnapAdd("pushA", "Z")), J(E.planSnapGone("pushA", ex, 1))];
  }`},
  /* 2. the cap */
  {at: T("2026-11-18T09:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    for(let i = 0; i < 320; i++) E.logPlanChange("weight", "legsA", "Leg Extension", [i + " → " + (i + 5) + " lb"]);
    out.cap = [S.planLog.length, S.planLog[0].at, S.planLog[0].name];
  }`},
  /* 3-6. the editor: an edit, an add, a rename, a Save with nothing changed, each through
     the web's own form, each a minute apart (planRevert finds a row by its time) */
  ...[["edit", "pushA", 1, {f_sets: "4", f_reps: "6-8", f_weight: "75%", f_note: "elbows in", f_rest_lo: "120", f_rest_hi: "180"}],
      ["add", "pullA", -1, {f_name: "Cable Pullover", f_sets: "3", f_reps: "12-15", f_rpe: "8", f_weight: "40", f_ss: true}],
      ["rename", "pullB", 0, {f_name: "Wide Grip Lat Pulldown"}],
      ["same", "legsA", 1, {}]].map(([label, wid, idx, fill], i)=> ({at: T("2026-11-18T10:00:00Z") + i * 60e3, edit: label, src: `(E, S, out, at)=>{ ${J} ${tail}
    const NE = /*NE*/null;
    ${EDIT(label, wid, idx, fill)}
    out.program = J(S.program[${JSON.stringify(wid)}]);
    out.log = tail(1);
    out.swept = S.sessions.filter((s)=> (s.entries || []).some((en)=> en.name === "Wide Grip Lat Pulldown")).length;
    out.alias = J(S.exAliases);
  }`})),
  /* 7. remove, then (8) move */
  {at: T("2026-11-18T11:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${tail}
    const gone = S.program.legsB[2].name;
    E.removePlanEx("legsB", 2);
    out.after = [gone, S.program.legsB.map((e)=> e.name), tail(1)];
  }`},
  {at: T("2026-11-18T11:05:00Z"), src: `(E, S, out, at)=>{ ${J} ${tail}
    E.moveEx("pushB", 1, 1);
    E.moveEx("pushB", 0, -1);                       // already first: nothing
    out.after = [S.program.pushB.map((e)=> e.name), tail(2)];
  }`},
  /* 9. each change of this morning put back from the log, newest first */
  {at: T("2026-11-18T12:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${tail}
    const seen = new Set();
    out.back = S.planLog.filter((c)=> c && !c.reverted && (c.undo || []).length && c.at >= ${T("2026-11-18T10:00:00Z")})
      .reverse().filter((c)=> !seen.has(c.at) && seen.add(c.at))
      .map((c)=> [c.kind, c.name, J(E.planRevert(c.at))]);
    out.restored = [S.program.legsB.map((e)=> e.name), J(S.program.pushA[1]), S.program.pullA.map((e)=> e.name), S.program.pullB[0].name];
  }`},
];
const LABELS = ["the log row", "the cap", "Save: an edit", "Save: an add", "Save: a rename", "Save: nothing changed", "remove", "move", "put back"];

const web = await runWeb(NAMES, STEPS);
/* what the web's form built goes to the engine as data */
const NE = {};
STEPS.forEach((s, i)=>{ if(s.edit) NE[s.edit] = JSON.parse(web.res[i]).out[s.edit]; });
const ESTEPS = STEPS.map((s)=> s.edit ? {...s, src: s.src.replace("/*NE*/null", JSON.stringify(NE))} : s);
const eng = runEngine(web.migrated, ESTEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const [a, b, c1, c2, c3, c4, d1, d2, d3] = compareAll(web, eng, null, LABELS);

console.log("\n2 - IT DID REAL WORK");
ck(`two rows logged of seven calls: a double tap and a no-op dropped, three taps on one setting folded (${a.rows[1].slice(-1)[0].changes[0]})`,
   a.rows[0] === 3 && /^4 → 5\.5/.test(a.rows[1].slice(-1)[0].changes[0]) && a.rows[1].slice(1).every((r)=> !!r.rule));
ck("a setting run back to where it started leaves no row", a.backToStart[0] === 3);
ck(`the diff sees the alternating partner (${a.diff[0].map((x)=> x.field).join(", ")}; ${a.diff[1].map((x)=> x.field).join(", ")})`,
   a.diff[0].some((x)=> x.field === "alternating partner") && a.diff[1].some((x)=> /Machine Fly rep range/.test(x.field)) && a.diff[2].length === 0);
ck("photographs: absent fields kept as null, an add, a removal whole", a.snaps[1].f.weight === null && a.snaps[2].added === true && a.snaps[3].gone.name === a.snaps[0].f.name);
ck(`the log keeps 500 (${b.cap[0]})`, b.cap[0] === 500);
ck(`the form built a percentage load (${JSON.stringify(c1.edit && {pct: c1.edit.pct, pctOf: c1.edit.pctOf, rest: c1.edit.rest})}) and the edit was logged`, c1.edit && c1.edit.pct === 0.75 && c1.log[0].kind === "edit");
ck(`an add through the form (${c2.add.name}, superset ${c2.add.superset})`, c2.program.slice(-1)[0].name === "Cable Pullover" && c2.log[0].kind === "add");
ck(`a rename swept ${c3.swept} logged sessions, was logged with the old name and registered an alias`, c3.swept > 0 && c3.log[0].prevName === "Lat Pulldown" && Object.values(c3.alias).includes("Wide Grip Lat Pulldown"));
ck("a Save with nothing changed logs nothing", c4.log[0].at !== STEPS[5].at);
ck("Save asked the host to save, sync and redraw, every time", [[c1, "edit"], [c2, "add"], [c3, "rename"], [c4, "same"]].every(([o, k])=> JSON.stringify(o[k + "Then"]) === JSON.stringify(["save", "queueSync", "render"])));
ck(`remove and move logged (${d1.after[2][0].kind}, ${d2.after[1].map((r)=> r.kind).join(", ")}); a move past the top did nothing`, d1.after[2][0].kind === "remove" && d2.after[1][1].kind === "move" && d2.after[1][0].kind !== "move");
ck(`${d3.back.length} changes put back (${d3.back.map((x)=> x[0] + " " + (x[2].ok ? "ok" : x[2].why)).join(", ")}): the removed one is back, the added one gone, the rename undone`,
   d3.back.filter((x)=> x[2].ok).length >= 4 && d3.restored[0].includes(d1.after[0]) && !d3.restored[2].includes("Cable Pullover") && d3.restored[3] === "Lat Pulldown");

console.log("\n3 - CONTROL");
const later = runEngine(web.migrated, ESTEPS, 2 * 86400e3);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && later.res.some((r, i)=> r !== eng.res[i]), later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[2]).out, JSON.parse(later.res[2]).out).slice(0, 3).join(" | ") + ")");
finish();
