/* LANE E0c: THE PHONE'S COPIES OF WEB RULES ARE NOW THE ENGINE'S.

   lib/workout.ts had hand copies of pairSidesWanted, pairFacts, sessionOrder, endsRound,
   setsRemainAfter, doneAfter, supersetMap's letters and rpeTracked; ui/plan/planops.ts had
   copies of logPlanChange, planDiff, the photographs and the exercise editor's writes.
   They now call the generated engine (index.html's own code, proven equal to the web by
   tests/specs/engine3parity.mjs and planlogparity.mjs). These tests prove:
   1. on every state a workout on the phone passes through (seeded random walks over all
      six days, pairs and supersets included) the engine answers exactly as lane A's copies
      did, so no screen sees a change. The copies are kept below as the reference;
   2. the plan editor now writes the web's row (the rule stamped, the alternating partner
      in the diff, a setting's taps folded), and a move still carries the phone's position
      photograph, which "Put back" undoes;
   3. a switch offers the library's shortlist, as the web's sheet does. */
import { readFileSync } from "fs";
import { createEngine } from "@element26/core";
import {
  doneAfter, endsRound, isPair, logSet, logSide, pairFacts, pairWanted, rpeTracked, sessionOrder, setsRemainAfter, startWorkout,
  supersetGroups, swapChoices, tickPair, type ActiveEntry, type ActiveSet, type ActiveWorkout, type Side, type SideSet,
} from "../src/lib/workout";
import {
  formFor, historyRows, logPlanChange, moveExercise, planChangeIsNoOp, planDiff, removeExercise, revertChange, saveExercise,
} from "../src/ui/plan/planops";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const T0 = Date.parse("2026-11-25T12:00:00Z");

/* ---------- lane A's copies, as they were (the reference) ---------- */
const ref = {
  pairWanted(e: ActiveEntry, si: number): Side[] {
    if (!isPair(e)) return [];
    const st = e.sets[si];
    if (st && st.oneSide) return [st.oneSide];
    const first: Side = (e.frozen && e.frozen.startSide) === "R" ? "R" : "L";
    return [first, first === "L" ? "R" : "L"];
  },
  pairFacts(e: ActiveEntry, si: number, rpeOn: boolean) {
    const sides = ref.pairWanted(e, si);
    const out = { per: [] as any[], ready: true, missing: [] as string[], sharedLoad: null as string | null, anyDone: false, allDone: true };
    if (!sides.length) return out;
    const loads: string[] = [];
    const st = e.sets[si] || ({} as ActiveSet);
    for (const sd of sides) {
      const v = (st.sides && st.sides[sd]) || ({} as SideSet);
      const reps = v.reps == null ? "" : String(v.reps).trim();
      const rpe = v.rpe == null ? "" : String(v.rpe).trim();
      const w = v.weight == null ? "" : String(v.weight).trim();
      loads.push(w);
      if (v.done) out.anyDone = true; else out.allDone = false;
      if (!reps) out.missing.push(sd + " reps");
      else if (rpeOn && !rpe) out.missing.push(sd + " effort");
      out.per.push({ sd, reps, rpe, weight: w, done: !!v.done });
    }
    out.ready = out.missing.length === 0;
    const given = loads.filter((x) => x !== "");
    out.sharedLoad = given.length && given.every((x) => x === given[0]) ? given[0] : null;
    return out;
  },
  pairDone(e: ActiveEntry, si: number): boolean {
    const st = e.sets[si];
    if (!st || !isPair(e) || !st.sides) return true;
    const have = (["L", "R"] as Side[]).filter((sd) => st.sides![sd]);
    if (!have.length) return true;
    return have.every((sd) => !!st.sides![sd]!.done);
  },
  sessionOrder(a: ActiveWorkout) {
    const out: { ei: number; si: number }[] = [];
    const L = a.entries;
    for (let i = 0; i < L.length; i++) {
      const en = L[i];
      if (!en || !en.sets.length) continue;
      const partner = en.frozen && en.frozen.superset && L[i + 1] && L[i + 1].sets.length ? L[i + 1] : null;
      if (partner) {
        const rounds = Math.max(en.sets.length, partner.sets.length);
        for (let r = 0; r < rounds; r++) {
          if (en.sets[r]) out.push({ ei: i, si: r });
          if (partner.sets[r]) out.push({ ei: i + 1, si: r });
        }
        i++;
      } else en.sets.forEach((_, si) => out.push({ ei: i, si }));
    }
    return out;
  },
  /* the superset part, as the copy asked the engine's supersetInfo */
  endsRound(a: ActiveWorkout, ei: number, si: number, info: any): boolean {
    const en = a.entries[ei];
    if (en && isPair(en) && !ref.pairDone(en, si)) return false;
    if (!info) return true;
    if (info.role === "second") return true;
    const partner = a.entries[ei + 1];
    return !(partner && partner.sets && partner.sets[si]);
  },
  setsRemainAfter(a: ActiveWorkout, ei: number, si: number) {
    const order = ref.sessionOrder(a), at = order.findIndex((x) => x.ei === ei && x.si === si);
    return at >= 0 && at < order.length - 1;
  },
  doneAfter(a: ActiveWorkout, ei: number, si: number) {
    const order = ref.sessionOrder(a), at = order.findIndex((x) => x.ei === ei && x.si === si);
    if (at < 0) return false;
    return order.slice(at + 1).some((o) => !!(a.entries[o.ei] && a.entries[o.ei].sets[o.si] && a.entries[o.ei].sets[o.si].done));
  },
};
/* supersetInfo is the engine's in both: the copy asked it too */
const E = createEngine({});
const webList = (a: ActiveWorkout): any[] => a.entries.map((e) => ({ ...(e.frozen || {}), name: e.name, sets: e.sets }));

/* one seeded random walk of a workout: type, tick, untick, on plain sets and both sides of pairs */
function walk(st: any, wid: string, seed: number, steps: number): ActiveWorkout[] {
  let x = seed;
  const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
  let a = startWorkout(st, wid, T0, { sides: true });
  const seen = [a];
  for (let k = 0; k < steps; k++) {
    const ei = Math.floor(rnd() * a.entries.length), e = a.entries[ei];
    if (!e || !e.sets.length) continue;
    const si = Math.floor(rnd() * e.sets.length), now = T0 + k * 30e3, r = rnd();
    if (isPair(e)) {
      const sd = ref.pairWanted(e, si)[rnd() < 0.5 ? 0 : 1] || "L";
      if (r < 0.35) a = logSide(a, ei, si, sd, { reps: String(6 + Math.floor(rnd() * 6)) });
      else if (r < 0.55) a = logSide(a, ei, si, sd, { rpe: rnd() < 0.2 ? "" : String(7 + Math.floor(rnd() * 3)) });
      else if (r < 0.65) a = logSide(a, ei, si, sd, { weight: rnd() < 0.5 ? "" : String(20 + Math.floor(rnd() * 4) * 5) });
      else a = tickPair(a, ei, si, now, rnd() < 0.7).active;
    } else if (r < 0.4) a = logSet(a, ei, si, { reps: String(5 + Math.floor(rnd() * 8)), rpe: String(7 + Math.floor(rnd() * 3)) }, now);
    else if (r < 0.85) a = logSet(a, ei, si, { done: true }, now);
    else a = logSet(a, ei, si, { done: false }, now);
    seen.push(a);
  }
  return seen;
}
function paired(): any {
  const st = clone(FX);
  /* a few more one-limb rows, one starting on the right, one with the weaker side's extra set */
  st.program.pushA[5].perSide = true;
  st.program.legsB[5].perSide = true; st.program.legsB[5].startSide = "R";
  return st;
}

describe("lane A's helpers: the engine answers as the copies did, on every state a workout passes through", () => {
  const DAYS = ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"];
  test.each(DAYS)("%s, three seeded walks of 60 steps", (wid) => {
    let checked = 0, pairs = 0, ssets = 0;
    for (const seed of [7, 4242, 99991]) {
      for (const a of walk(paired(), wid, seed, 60)) {
        expect(sessionOrder(a)).toEqual(ref.sessionOrder(a));
        const list = webList(a);
        a.entries.forEach((e, ei) => {
          if (isPair(e)) pairs++;
          if (e.frozen && e.frozen.superset) ssets++;
          e.sets.forEach((_, si) => {
            expect(pairWanted(e, si)).toEqual(ref.pairWanted(e, si));
            expect(pairFacts(e, si, true)).toEqual(ref.pairFacts(e, si, true));
            expect(pairFacts(e, si, false)).toEqual(ref.pairFacts(e, si, false));
            expect(endsRound(a, ei, si)).toBe(ref.endsRound(a, ei, si, E.supersetInfo(list, ei)));
            expect(setsRemainAfter(a, ei, si)).toBe(ref.setsRemainAfter(a, ei, si));
            expect(doneAfter(a, ei, si)).toBe(ref.doneAfter(a, ei, si));
            checked++;
          });
        });
      }
    }
    expect(checked).toBeGreaterThan(1000);
    if (wid === "pushA" || wid === "legsB") expect(pairs).toBeGreaterThan(0);
    if (wid !== "pushB") expect(ssets).toBeGreaterThan(0);
  });
  test("pairFacts does not write into the phone's entry (the web's read creates empty sides)", () => {
    const a = startWorkout(paired(), "pushA", T0, { sides: true });
    const e = a.entries[5];
    e.sets[0].sides = { L: e.sets[0].sides!.L };
    const before = JSON.stringify(e);
    pairFacts(e, 0, true);
    expect(JSON.stringify(e)).toBe(before);
  });
  test("the superset letters are the web's (supersetMap), and rpeTracked reads prefs.rpe", () => {
    const st = paired();
    for (const wid of ["pushA", "pullA", "legsA", "pullB", "legsB"]) {
      const a = startWorkout(st, wid, T0, { sides: true });
      const g = supersetGroups(a);
      expect(g.length).toBe(1);
      expect(g[0]).toMatchObject({ letter: "A", b: g[0].a + 1 });
      expect(E.supersetMap(webList(a))[g[0].a]).toMatchObject({ letter: "A", pos: 1, partner: a.entries[g[0].b].name });
    }
    expect(rpeTracked(st)).toBe(true);
    expect(rpeTracked({ ...st, prefs: { ...st.prefs, rpe: false } })).toBe(false);
    expect(rpeTracked(null)).toBe(true);
    expect(rpeTracked({} as any)).toBe(true);
  });
});

describe("a switch offers the library's shortlist (the engine's swapOptionsFor)", () => {
  test("a station movement: free weights first, never the one you are on; the way back and your own names as before", () => {
    const a = startWorkout(clone(FX), "pullB", T0, { sides: true });
    const e = a.entries.find((x) => x.name === "Lat Pulldown")!;
    const ch = swapChoices(FX, e);
    expect(ch.back).toBeNull();
    expect(ch.mine.length).toBeGreaterThan(10);
    expect(ch.library.length).toBeGreaterThan(2);
    expect(ch.library.some((o) => /lat pulldown/i.test(o.name) && o.name.toLowerCase() === "lat pulldown")).toBe(false);
    expect(ch.library[0]).toMatchObject({ name: expect.any(String), gear: expect.any(String), cue: expect.any(String) });
    expect(ch.library.map((o) => o.name)).toEqual(E.swapOptionsFor("Lat Pulldown").map((o: any) => o.name).filter((n: string) => n !== "Lat Pulldown"));
    /* a free-weight movement has no shortlist, as on the web */
    const db = a.entries.find((x) => /dumbbell/i.test(x.name))!;
    expect(swapChoices(FX, db).library).toEqual([]);
  });
});

describe("the plan editor writes the web's rows (the engine's commitExEdit, removePlanEx, moveEx)", () => {
  const now = Date.parse("2026-11-25T09:00:00Z");
  test("an edit: the web's diff and photograph, the rule stamped; put back restores it", () => {
    const old = FX.program.pushA[1];
    const f = { ...formFor(old), sets: "5", reps: "6-8", weight: "75%" };
    const r = saveExercise(FX, "pushA", 1, f, now);
    if (!r.ok) throw new Error("save refused");
    const ne = (r.state as any).program.pushA[1];
    expect(ne).toMatchObject({ name: old.name, sets: 5, reps: "6-8", pct: 0.75, pctOf: "1rm", weight: null });
    const row = (r.state as any).planLog.slice(-1)[0];
    expect(row).toMatchObject({ at: now, date: "2026-11-25", day: "pushA", kind: "edit", name: old.name, rule: expect.any(String) });
    expect(row.changes.map((c: any) => c.field)).toEqual(expect.arrayContaining(["sets", "rep range", "starting weight"]));
    expect(row.undo[0]).toMatchObject({ wid: "pushA", key: old.name, f: { sets: old.sets, reps: old.reps } });
    const back = revertChange(r.state, now, now + 60e3);
    expect(back.res.ok).toBe(true);
    expect((back.state as any).program.pushA[1]).toMatchObject({ sets: old.sets, reps: old.reps, weight: old.weight });
    /* the input was not touched */
    expect(FX.program.pushA[1]).toEqual(old);
  });
  test("an add and a remove, each put back from the history", () => {
    const r = saveExercise(FX, "pullA", -1, { ...formFor(null), name: "Cable Pullover", sets: "3", reps: "12-15", rpe: "8" }, now);
    if (!r.ok) throw new Error("add refused");
    const add = (r.state as any).planLog.slice(-1)[0];
    expect(add).toMatchObject({ kind: "add", name: "Cable Pullover", spec: "3 × 12-15 at RPE 8", undo: [{ wid: "pullA", key: "Cable Pullover", added: true }], rule: expect.any(String) });
    expect(saveExercise(r.state, "pullA", -1, { ...formFor(null), name: "cable  pullover" }, now + 1)).toEqual({ ok: false, why: "dupe" });
    const gone = FX.program.legsB[2];
    const rm = removeExercise(r.state, "legsB", 2, now + 60e3);
    if (!rm.ok) throw new Error("remove refused");
    expect((rm.state as any).planLog.slice(-1)[0]).toMatchObject({ kind: "remove", name: gone.name, undo: [{ wid: "legsB", at: 2, gone }] });
    const b1 = revertChange(rm.state, now + 60e3, now + 120e3);
    expect((b1.state as any).program.legsB[2]).toEqual(gone);
    const b2 = revertChange(b1.state, now, now + 180e3);
    expect((b2.state as any).program.pullA.map((e: any) => e.name)).not.toContain("Cable Pullover");
    expect(removeExercise(FX, "legsB", 99, now)).toEqual({ ok: false, why: "gone" });
  });
  test("a move: the web's row, plus the phone's photograph of where it sat, which put back undoes", () => {
    const names = FX.program.pushB.map((e: any) => e.name);
    const r = moveExercise(FX, "pushB", 1, 1, now);
    if (!r.ok) throw new Error("move refused");
    const row = (r.state as any).planLog.slice(-1)[0];
    expect(row).toMatchObject({ kind: "move", day: "pushB", name: names[1], dir: 1, pos: 3, of: names.length, undo: [{ wid: "pushB", key: names[1], pos: 1 }] });
    expect((r.state as any).program.pushB.map((e: any) => e.name).slice(1, 3)).toEqual([names[2], names[1]]);
    const back = revertChange(r.state, now, now + 60e3);
    expect(back.res.ok).toBe(true);
    expect((back.state as any).program.pushB.map((e: any) => e.name)).toEqual(names);
    expect(moveExercise(FX, "pushB", 0, -1, now)).toEqual({ ok: false, why: "gone" });
    expect(historyRows(r.state, true)[0]).toBe(row);
    expect(historyRows(r.state, false).includes(row)).toBe(false);
  });
  test("the log row's own rules: no-ops, double taps, a setting's taps folded, and the diff sees the alternating partner", () => {
    const st: any = clone(FX);
    const n0 = st.planLog.length;
    logPlanChange(st, now, "weight", "pushA", "Smith Flat Bench Press", ["185 → 190 lb"]);
    logPlanChange(st, now + 1000, "weight", "pushA", "Smith Flat Bench Press", ["185 → 190 lb"]);
    logPlanChange(st, now, "weight", "pushA", "Smith Flat Bench Press", ["190 → 190.0 lb"]);
    logPlanChange(st, now, "setting", null, "Chest floor", ["6 → 6.5"], { setting: "floor:chest" });
    logPlanChange(st, now + 5000, "setting", null, "Chest floor", ["6.5 → 7"], { setting: "floor:chest" });
    expect(st.planLog.length - n0).toBe(2);
    expect(st.planLog.slice(-1)[0]).toMatchObject({ changes: ["6 → 7"], setFrom: "6" });
    expect(planChangeIsNoOp(["5 → 5.0"])).toBe(true);
    expect(planChangeIsNoOp(["5 → 6"])).toBe(false);
    const a = { name: "Fly", sets: 3, reps: "10-12", weight: 20 };
    const b = { ...a, alt: { name: "Machine Fly", sets: 3, reps: "12-15" } };
    expect(planDiff(a, b, "lb")).toEqual([{ field: "alternating partner", key: "name", from: "none", to: "Machine Fly" }]);
    expect(planDiff(a, { ...a, weight: 25 }, "kg")).toEqual([{ field: "starting weight", key: "weight", from: "20 kg", to: "25 kg" }]);
  });
});
