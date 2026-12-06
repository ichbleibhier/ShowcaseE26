/* E0 families 4 and 5 through the typed engine, the calls a Body screen and a share
   screen make. The proof that they answer as the web app does is tests/specs/bodyparity.mjs
   and shareparity.mjs (they need a browser); this is the quick check that the typed calls
   work on the fixture with a fixed clock. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEngine, type BodyAnalysis } from "../src/index.ts";
import { FIXTURE } from "./web.ts";

const AT = Date.parse("2026-11-18T07:00:00Z");

test("the Body reading at a fixed time, and what the Body tab draws from it", () => {
  const e = createEngine({}, { nowMs: () => AT });
  e.setState(FIXTURE());
  const A: BodyAnalysis = e.computeBodyAnalysisAt(AT);
  assert.equal(A.now, AT);
  assert.ok(A.totals.setsWk > 0);
  const groups = Object.keys(A.lm);
  assert.ok(groups.length >= 10);
  assert.deepEqual(JSON.parse(JSON.stringify(e.computeBodyAnalysisAt(AT))), JSON.parse(JSON.stringify(A)));
  assert.ok(e.landmarkCalibration("chest").blocks > 0);
  assert.equal(e.landmarkCalibration("nobody").mev, 1);
  assert.ok(["population", "partial", "personal"].includes(e.landmarkConfidence("chest").k));
  assert.ok(e.bodyStatusNow(A).title);
  assert.equal(e.bodyTiles(A).length, 4);
  const rows = e.bodyFactRows(A);
  assert.equal(rows.length, 7);
  assert.ok(e.bodyKnowRows(rows, "").length <= 3);
  assert.ok(e.bodyLogList().length > 0);
  assert.equal(typeof e.bodyWeightNow(), "number");
  assert.ok(Array.isArray(e.checkinsOver(14)));
  assert.ok(e.unitWord() === "lb" || e.unitWord() === "kg");
});

test("the share snapshot: extras only when asked, the display name only without a setup name", () => {
  const e = createEngine({}, { nowMs: () => AT });
  const st = FIXTURE();
  e.setState(st);
  const off = e.buildShareSnapshot({ body: false, sleep: false, injuries: false, notes: false }, AT, "Sam");
  assert.equal(off.at, AT);
  assert.equal(off.body, undefined);
  assert.equal(off.sleep, undefined);
  assert.deepEqual(off.of, { body: false, sleep: false, injuries: false, notes: false });
  const on = e.buildShareSnapshot({ body: true, sleep: true, injuries: true, notes: true }, AT, "Sam");
  assert.ok(Array.isArray(on.body) && Array.isArray(on.sleep) && Array.isArray(on.injuries) && Array.isArray(on.notes));
  assert.equal(on.who.name, (st as any).setup.name);
  (st as any).setup.name = "";
  assert.equal(e.buildShareSnapshot(null, AT, "Sam").who.name, "Sam");
  assert.equal(e.shareOpts().days, 30);
  const saved: string[] = [];
  const e2 = createEngine({ save: () => saved.push("save"), queueSync: () => saved.push("sync") }, { nowMs: () => AT });
  e2.setState(st);
  e2.setShareOpt("body", true);
  assert.equal(e2.shareOpts().body, true);
  assert.deepEqual(saved, ["save", "sync"]);
});
