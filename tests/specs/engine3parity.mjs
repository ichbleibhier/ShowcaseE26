/* THE WORKOUT SCREEN'S HELPERS ON THE PHONE ARE THE WEB APP'S OWN (lane E0c).

   Lane A copied a handful of small rules the web keeps beside its session screen
   (pairSidesWanted, pairFacts, sessionOrder, endsRound, setsRemainAfter, doneAfter,
   supersetMap, rpeTracked) and lacked others (the plate line, the swap shortlist, the
   sides' words, the rule a set is held to, exercise notes, a gym that lacks a movement).
   They are now generated from index.html. The same steps run in the real web app
   (Chromium, page clock fixed per step) and in the engine in Node (engine.setClock, wall
   clock poisoned), from the same migrated fixture. Required:
   1. every answer and the whole state identical after every step;
   2. real work: pairs and supersets in the rows, a pair that refuses its tick and then
      allows it, rests that start and do not, the superset letters, governors other than
      null, plate counts (exact, short, plates-only, kg, a gym's own plates) and the gap
      sentence, a shortlist with free weights first, notes added and removed, a gym swap;
   3. CONTROL: the same engine with every step's clock 2 days later answers differently. */
import { ck, finish, diffs, runWeb, runEngine, compareAll } from "./_e0parity.mjs";

const NAMES = ["planSlotList", "startSideFor", "activeEntriesFor", "pairSidesWanted", "pairFacts",
  "pairDone", "setPairHasAnything", "sessionOrder", "endsRound", "setsRemainAfter", "doneAfter",
  "supersetMap", "rpeTracked", "sideRestFor", "sideFull", "limbWord", "setGovernor",
  "plateBreakdown", "plateLine", "plateGapFor", "plateGapSay", "swapOptionsFor", "libraryCueFor",
  "libraryGearFor", "allExerciseNames", "rememberGymSwap", "exNotePickable", "addExNote",
  "removeExNote", "notesForSession"];
const T = (iso)=> Date.parse(iso);
const J = "const J = (x)=> JSON.parse(JSON.stringify(x === undefined ? null : x));";
/* Everything the helpers say about one list of rows. */
const READ = `const read = (rows)=>{
    const C = (x)=> JSON.parse(JSON.stringify(x));
    return {
      order: E.sessionOrder(rows), map: J(E.supersetMap(rows)),
      rows: rows.map((en, ei)=> ({
        name: en.name, rest: E.sideRestFor(en), limb: E.limbWord(en.name),
        words: [E.sideFull(en.altStyle || null, "L", en.name), E.sideFull(en.altStyle || null, "R", en.name), E.sideFull("cross", "L", en.name)],
        sets: (en.sets || []).map((_, si)=> ({
          want: E.pairSidesWanted(en, si), facts: J(E.pairFacts(C(en), si)), done: E.pairDone(en, si),
          any: E.setPairHasAnything(en, si), gov: E.setGovernor(en, si),
          ends: E.endsRound(rows, ei, si), remain: E.setsRemainAfter(rows, ei, si), after: E.doneAfter(rows, ei, si),
        })),
      })),
    };
  };`;
const ROWS = `const rowsOf = (wid)=> E.activeEntriesFor(E.planSlotList(wid), E.startSideFor(wid));`;
const STEPS = [
  /* 1. every day's rows as the web builds them at Start, read untouched */
  {at: T("2026-11-18T18:00:00Z"), src: `(E, S, out, at)=>{ ${J} ${READ} ${ROWS}
    out.days = {};
    for(const wid of ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"]) out.days[wid] = read(rowsOf(wid));
    out.rpe = [E.rpeTracked()];
    S.prefs.rpe = false; out.rpe.push(E.rpeTracked()); S.prefs.rpe = true;
    out.limbs = ["Cable Ab Crunch", "Dumbbell Bulgarian Split Squat", "Single-Arm Cable Hammer Curl", "Pallof Press", "Hip Abduction", "Mystery Move"].map((n)=> [E.limbWord(n), E.sideFull(null, "R", n)]);
  }`},
  /* 2. a live pullB: a pair logged side by side, the superset round by round */
  {at: T("2026-11-18T18:30:00Z"), src: `(E, S, out, at)=>{ ${J} ${READ} ${ROWS}
    const rows = rowsOf("pullB");
    out.before = read(rows);
    const pi = rows.findIndex((en)=> E.pairSidesWanted(en, 0).length === 2);
    const en = rows[pi], [a, b] = E.pairSidesWanted(en, 0);
    en.sets[0].sides = {}; en.sets[0].sides[a] = {weight: "50", reps: "10", rpe: "", done: false};
    en.sets[0].sides[b] = {weight: "50", reps: "", rpe: "", done: false};
    out.half = [pi, J(E.pairFacts(JSON.parse(JSON.stringify(en)), 0)), E.setPairHasAnything(en, 0), E.pairDone(en, 0), E.endsRound(rows, pi, 0)];
    en.sets[0].sides[a].rpe = "8"; en.sets[0].sides[a].done = true;
    out.oneSide = [J(E.pairFacts(JSON.parse(JSON.stringify(en)), 0)), E.pairDone(en, 0), E.endsRound(rows, pi, 0)];
    Object.assign(en.sets[0].sides[b], {weight: "45", reps: "10", rpe: "8.5", done: true});
    out.both = [J(E.pairFacts(JSON.parse(JSON.stringify(en)), 0)), E.pairDone(en, 0), E.endsRound(rows, pi, 0)];
    const si = rows.findIndex((en)=> en.superset);
    rows[si].sets[0].done = true; rows[si].sets[0].reps = "12";
    rows[si + 1].sets[1].done = true;
    out.after = read(rows);
    S.prefs.rpe = false;
    out.noRpe = J(E.pairFacts(JSON.parse(JSON.stringify(en)), 0));
    en.sets[0].sides[b].rpe = "";
    out.noRpe2 = J(E.pairFacts(JSON.parse(JSON.stringify(en)), 0));
    S.prefs.rpe = true;
  }`},
  /* 3. the plate line under every convention */
  {at: T("2026-11-18T19:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    const names = ["Smith Machine Squat", "Barbell Bench Press", "Barbell Back Squat", "Dumbbell Curl", "Lat Pulldown", "Smith Machine Hip Thrust"];
    const loads = [0, 20, 25, 45, 95, 135, "137.5", 140, "225", 316, -5];
    const all = ()=> names.map((n)=> loads.map((w)=>{
      const gap = E.plateGapFor(n, w);
      return [n, w, J(E.plateBreakdown(w, n)), E.plateLine(w, n), J(gap), E.plateGapSay(gap, w, n)];
    }));
    out.total = all();                                       // the fixture: bar + plates, no bar weight, Smith 25
    S.prefs.barWeight = 45; out.withBar = all();
    S.prefs.barMode = "plates"; out.platesOnly = all();
    S.prefs.plates = []; S.prefs.plateStep = null; out.noPlates = all();
    S.prefs.plates = [20, 10, 5, 2.5, 1.25]; S.prefs.units = "kg"; S.prefs.barMode = "total"; S.prefs.barWeight = 20;
    out.kg = all();
    S.prefs.units = "lb"; S.prefs.plates = [45, 35, 25, 10, 5, 2.5]; S.prefs.barWeight = null; S.prefs.plateStep = null;
    const g = (S.gyms || [])[0];
    out.gym = g ? names.map((n)=> [n, J(E.plateBreakdown(135, n, {gymId: g.id})), J(E.plateBreakdown(135, n, {gymId: "nowhere"}))]) : null;
  }`},
  /* 4. switching: the shortlist, the cue, every name, a gym that lacks one */
  {at: T("2026-11-18T19:30:00Z"), src: `(E, S, out, at)=>{ ${J}
    const names = E.allExerciseNames();
    out.names = names;
    out.swaps = names.concat(["Leg Press", "Pec Deck", "Cable Row", "Barbell Curl", "Not A Real Movement"]).map((n)=>
      [n, E.swapOptionsFor(n).map((x)=> x.name + "/" + x.gear), E.libraryCueFor(n), E.libraryGearFor(n)]);
    const g = (S.gyms || [])[0];
    E.rememberGymSwap(g && g.id, "Lat Pulldown", "Assisted Pull-up");
    E.rememberGymSwap("nowhere", "Leg Extension", "Sissy Squat");
    E.rememberGymSwap(g && g.id, "", "x");
    out.gym = J(g);
  }`},
  /* 5. notes on an exercise: added on a session, on one set, then taken off */
  {at: T("2026-11-18T20:00:00Z"), src: `(E, S, out, at)=>{ ${J}
    out.kinds = J(E.exNotePickable()).map((k)=> [k.code, k.weight, k.label, k.grade, !!k.toPlan, typeof k.icon]);
    const s = S.sessions[S.sessions.length - 1], ex = s.entries[0].name;
    const n0 = S.exNotes.length;
    E.addExNote({ex, code: "pain", text: "left elbow", sessionId: s.id, workoutId: s.workoutId});
    E.addExNote({ex, code: null, text: "set two felt fast", sessionId: s.id, workoutId: s.workoutId, set: 1});
    E.addExNote({ex: null, code: "tired", text: "", sessionId: s.id, workoutId: s.workoutId});
    out.added = [S.exNotes.length - n0, J(S.exNotes.slice(-3)), J(E.notesForSession(s.id))];
    E.removeExNote(s.id, ex, 1);
    out.afterSet = J(E.notesForSession(s.id));
    E.removeExNote(s.id, ex.toUpperCase(), null);
    out.afterEx = J(E.notesForSession(s.id));
  }`},
];
const LABELS = ["rows at Start", "a live pair and superset", "plate line", "switching", "notes"];

const web = await runWeb(NAMES, STEPS);
const eng = runEngine(web.migrated, STEPS);
console.log("1 - THE SAME STEPS: THE ENGINE IN NODE AGAINST THE WEB APP");
const [a, b, c, d, e] = compareAll(web, eng, null, LABELS);

console.log("\n2 - IT DID REAL WORK");
const allSets = Object.values(a.days).flatMap((day)=> day.rows.flatMap((r)=> r.sets));
const pairs = allSets.filter((s)=> s.want.length === 2).length, singles = allSets.filter((s)=> s.want.length === 1).length;
ck(`rows hold pairs (${pairs} paired sets, ${singles} one-side sets) and plain sets`, pairs > 0 && singles > 0 && allSets.some((s)=> !s.want.length));
const letters = Object.values(a.days).flatMap((day)=> day.map.filter(Boolean).map((m)=> m.letter + m.pos));
ck(`superset letters (${[...new Set(letters)].join(" ")})`, letters.includes("A1") && letters.includes("A2"));
ck("inside a superset round the first movement starts no rest", Object.values(a.days).some((day)=> day.rows.some((r)=> r.sets.some((s)=> !s.ends))));
const govs = [...new Set(allSets.map((s)=> s.gov))];
ck(`governors read (${govs.join(", ")})`, govs.some((g)=> g));
ck(`effort asked for, then not (${a.rpe})`, a.rpe[0] === true && a.rpe[1] === false);
ck(`limb words (${a.limbs.map((x)=> x[0]).join(", ")})`, new Set(a.limbs.map((x)=> x[0])).size === 3);
ck(`a half-logged pair refuses its tick (${b.half[1].missing.join(", ")}) and starts no rest`, !b.half[1].ready && b.half[4] === false && b.half[2] === true);
ck("one side ticked: still not over; both: over and the rest starts", b.oneSide[1] === false && b.both[1] === true && b.both[0].ready && b.both[2] === true);
ck(`effort off: an empty effort is not missing (${b.noRpe2.missing.join(", ") || "nothing missing"})`, b.noRpe2.ready === true);
ck("a later set ticked makes an earlier one history", b.after.rows.some((r)=> r.sets.some((s)=> s.after)));
const flat = (k)=> c[k].flatMap((x)=> x);
ck("plate counts: some exact, some short", flat("withBar").some((x)=> x[2] && x[2].exact && x[2].plates.length) && flat("withBar").some((x)=> x[2] && !x[2].exact));
ck(`the gap is said (${(flat("total").find((x)=> x[5]) || [])[5]})`, flat("total").some((x)=> /still needs what your bar weighs/.test(x[5])) && flat("withBar").every((x)=> !/bar weighs/.test(x[5])));
ck(`plates only and kg read differently (${(flat("kg").find((x)=> x[3]) || [])[3]})`, flat("platesOnly").some((x)=> x[2] && x[2].platesOnly) && flat("kg").some((x)=> /kg/.test(x[3])));
ck("a gym's own plates are used", !!c.gym);
const sw = d.swaps.filter((x)=> x[1].length);
ck(`a shortlist for ${sw.length} movements, e.g. ${sw[0] && sw[0][0]}: ${sw[0] && sw[0][1].slice(0, 3).join(", ")}`, sw.length > 0 && d.swaps.some((x)=> x[2]));
ck("the gym remembers what it lacks", !!d.gym && Object.keys(d.gym.absent || {}).length >= 2 && Object.values(d.gym.swaps || {}).includes("Assisted Pull-up"));
ck(`notes: ${e.kinds.length} kinds offered, 3 added, the set's then the exercise's removed`, e.kinds.length >= 5 && e.added[0] === 3 && e.afterSet.length < e.added[2].length && e.afterEx.length < e.afterSet.length);

console.log("\n3 - CONTROL");
const later = runEngine(web.migrated, STEPS, 2 * 86400e3);
ck("the same engine with every clock 2 days later answers differently, so 1 can fail", !later.error && later.res.some((r, i)=> r !== eng.res[i]), later.error || "no difference");
console.log("  (where: " + diffs(JSON.parse(eng.res[4]).out, JSON.parse(later.res[4]).out).slice(0, 3).join(" | ") + ")");
finish();
