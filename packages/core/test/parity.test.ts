/* WEB PARITY. Each core function against the web function it ports, on the real
   74-session fixture and on hand-picked edge cases. Exact equality: the native app must
   produce the same numbers as the web app, not similar ones. */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as core from "../src/index.ts";
import { loadWeb, FIXTURE, SIDES_FIXTURE } from "./web.ts";

const W = loadWeb(
  ["est1RM", "repsToFailure", "setLoad", "e1rmOfSet", "sizeRtf", "sizeE1RM", "loadForRepsAt", "repsAtLoad",
   "entryPerSide", "sideForSet", "setSide", "sideSets", "entrySets", "isWorkingSet", "sessVolume", "sessSets",
   "convertLoadValue", "convertLoads", "mergeSessions", "mergePlanLog"],
  ["E1RM_RTF_CAP", "SIZE_RTF_CAP", "LB_KG"]);

const fx = FIXTURE();
const sides = SIDES_FIXTURE();
const allSessions = (st: any) => [...(st.sessions || []), ...(st.active ? [st.active] : [])];
const sessions = [...allSessions(fx), ...allSessions(sides)];
const allSets = sessions.flatMap((s: any) => (s.entries || []).flatMap((e: any) => (e.sets || []).filter(Boolean)));

test("CONTROL: the fixtures are the real ones", () => {
  assert.ok(fx.sessions.length >= 70, "74-session fixture");
  assert.ok(allSets.length > 1000, allSets.length + " sets");
  assert.ok(sessions.some((s: any) => (s.entries || []).some((e: any) => W.entryPerSide(e))), "includes paired one-limb sets");
});
test("constants match", () => {
  assert.equal(core.E1RM_RTF_CAP, W.E1RM_RTF_CAP);
  assert.equal(core.SIZE_RTF_CAP, W.SIZE_RTF_CAP);
  assert.equal(core.LB_KG, W.LB_KG);
});
test("e1RM, reps to failure and load of every logged set match", () => {
  let n = 0;
  for (const st of allSets) {
    const parts = st.sides ? Object.values(st.sides) : [st];
    for (const p of parts as any[]) {
      for (const add of [undefined, 0, 20, 45]) {
        assert.equal(core.e1rmOfSet(p, add), W.e1rmOfSet(p, add));
        assert.equal(core.setLoad(p, add), W.setLoad(p, add));
      }
      assert.equal(core.repsToFailure(p), W.repsToFailure(p)); n++;
    }
  }
  assert.ok(n > 1000);
});
test("edge cases: empty, zero, RPE out of range, strings", () => {
  const cases = [null, undefined, {}, { weight: "", reps: "" }, { weight: "0", reps: "5" }, { weight: "100", reps: "0" },
    { weight: "100", reps: "8", rpe: "11" }, { weight: "100", reps: "8", rpe: "0" }, { weight: "100", reps: "8", rpe: "4" },
    { weight: 102.5, reps: 30, rpe: 9.5 }, { weight: "abc", reps: "8" }];
  for (const c of cases) {
    assert.equal(core.e1rmOfSet(c as any), W.e1rmOfSet(c));
    assert.equal(core.repsToFailure(c as any), W.repsToFailure(c));
  }
  for (const [w, r, rpe] of [[100, 8, 7], [60, 17, 9], [0, 5, 8], [80, 25, NaN], [80, 5, 11]] as const) {
    assert.equal(core.sizeE1RM(w, r, rpe), W.sizeE1RM(w, r, rpe));
    assert.equal(core.loadForRepsAt(w * 1.3, r, rpe), W.loadForRepsAt(w * 1.3, r, rpe));
    assert.equal(core.repsAtLoad(w * 1.3, w, rpe), W.repsAtLoad(w * 1.3, w, rpe));
  }
});
test("session volume, set counts and the side adapter match on every session", () => {
  for (const s of sessions) {
    assert.equal(core.sessVolume(s), W.sessVolume(s), "volume " + s.id);
    assert.equal(core.sessSets(s), W.sessSets(s), "sets " + s.id);
    for (const e of s.entries || []) {
      const a = core.sideSets(e).map(({ ref, set, ...x }) => x), b = W.sideSets(e).map(({ ref, set, ...x }: any) => x);
      assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
      assert.equal(core.entrySets(e).length, W.entrySets(e).length);
    }
  }
});
test("unit conversion: every value of the 0.05 grid both ways, and the whole fixture", () => {
  for (let i = 0; i <= 6000; i++) {
    const v = Math.round(i * 5) / 100;
    for (const f of [core.LB_KG, 1 / core.LB_KG]) {
      assert.equal(core.convertLoadValue(v, f), W.convertLoadValue(v, f));
      assert.equal(core.convertLoadValue(String(v), f), W.convertLoadValue(String(v), f));
    }
  }
  const a = FIXTURE(), b = FIXTURE();
  const na = core.convertLoads(a, core.LB_KG), nb = W.convertLoads(b, W.LB_KG);
  assert.equal(na, nb);
  assert.ok(na > 1000, na + " loads converted");
  assert.equal(JSON.stringify(a), JSON.stringify(b), "the converted states are byte-identical");
});
test("merging two copies matches", () => {
  const local = fx.sessions.slice(0, 50), remote = JSON.parse(JSON.stringify(fx.sessions.slice(30)));
  remote[0].edited = Date.now(); remote[0].note = "edited elsewhere";
  const tomb = new Set<string>([fx.sessions[5].id, fx.sessions[60].id]);
  assert.equal(JSON.stringify(core.mergeSessions(local, remote, tomb)), JSON.stringify(W.mergeSessions(local, remote, new Set(tomb))));
  const pl = fx.planLog || [];
  assert.equal(JSON.stringify(core.mergePlanLog(pl.slice(0, 5), pl)), JSON.stringify(W.mergePlanLog(pl.slice(0, 5), pl)));
});
