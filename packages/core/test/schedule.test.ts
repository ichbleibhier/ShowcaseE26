/* SCHEDULE PARITY. The web's own currentSplit/todaysWorkoutId, run in a sandbox with a fake
   S, a fake clock and ROTATION/CYCLE_LAYOUT derived by the web's own applySplit-equivalent,
   against the core port; every built-in split, every pointer, every weekday, an override,
   an edited layout and the real fixture. Also: the generated SPLITS table is current. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import * as core from "../src/index.ts";
import { webSource, FIXTURE } from "./web.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const lines = readFileSync(ROOT + "index.html", "utf8").split("\n");
const a = lines.findIndex((l) => l.startsWith("const SPLITS = {")), b = lines.findIndex((l, i) => i > a && l.startsWith("};"));
const splitsSrc = lines.slice(a, b + 1).join("\n");
const defSrc = lines.find((l) => l.startsWith("const DEFAULT_SPLIT ="))!;

function web(S: any, now: Date) {
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a: any[]) { super(...(a.length ? a : [now.getTime()]) as []); }
    static now() { return now.getTime(); }
  }
  const code = splitsSrc + "\n" + defSrc + "\n" +
    ["currentSplit", "splitKeyOf", "weekPinnedDow", "weekPinnedSlotToday", "weekPinnedToday", "todaysWorkoutId", "todayStr"].map(webSource).join("\n") +
    "\nconst sp = currentSplit(); var ROTATION = sp.days.map(d=>d.id); var CYCLE_LAYOUT = (sp.layout && sp.layout.length ? sp.layout : ROTATION).slice();" +
    "\n;({today: todaysWorkoutId(), split: currentSplit(), str: todayStr()})";
  return vm.runInNewContext(code, { S, Date: FakeDate, Object, Array, Set, String });
}

test("the generated SPLITS table matches index.html", () => {
  const before = readFileSync(ROOT + "packages/core/src/splits.generated.ts", "utf8");
  execFileSync(process.execPath, [ROOT + "tools/native/extract-splits.mjs"]);
  assert.equal(readFileSync(ROOT + "packages/core/src/splits.generated.ts", "utf8"), before, "run tools/native/extract-splits.mjs");
});
test("every built-in split, pointer and weekday picks the same workout", () => {
  let n = 0;
  for (const splitId of [...Object.keys(core.SPLITS), null, "nonsense"]) {
    for (let pointer = -1; pointer < 8; pointer++) {
      for (let d = 0; d < 7; d++) {
        const now = new Date(2026, 11, 6 + d, 9, 30);
        const S = { splitId, pointer, sessions: [] };
        const w = web(JSON.parse(JSON.stringify(S)), now);
        assert.equal(core.todaysWorkoutId(S as any, now), w.today, `${splitId} p${pointer} d${d}`);
        assert.equal(core.todayStr(now), w.str);
        n++;
      }
    }
  }
  assert.ok(n > 500);
});
test("a pinned week, an override and an edited layout", () => {
  const custom = { custom: true, startDow: 1, days: [{ id: "a", name: "A", short: "A" }, { id: "b", name: "B", short: "B" }],
    layout: ["a", "rest", "b", "rest", "a", "rest", "rest"] };
  for (let d = 0; d < 14; d++) {
    const now = new Date(2026, 11, 1 + d, 23, 59);
    for (const S of [
      { customSplit: custom, pointer: 1 },
      { customSplit: { ...custom, startDow: undefined }, pointer: 1 },
      { splitId: "ul4", pointer: 2, override: { date: core.todayStr(now), workoutId: "lowerB" } },
      { splitId: "ul4", pointer: 2, override: { date: "2020-01-01", workoutId: "lowerB" } },
      { splitId: "ul4", pointer: 0, splitLayout: { key: "split:ul4", layout: ["lowerA", "upperA", "rest", "lowerB", "upperB", "rest", "rest"] } },
      { splitId: "ul4", pointer: 0, splitLayout: { key: "split:ul4", layout: ["lowerA", "rest"] } }]) {
      const w = web(JSON.parse(JSON.stringify(S)), now);
      assert.equal(core.todaysWorkoutId(S as any, now), w.today, JSON.stringify(S) + " day " + d);
      /* the scheduling fields; the generated table leaves out the blurb text on purpose */
      const pick = (x: any) => JSON.parse(JSON.stringify({ days: x.days, layout: x.layout, startDow: x.startDow }));
      assert.deepEqual(pick(core.currentSplit(S as any)), pick(w.split));
    }
  }
});
test("the real fixture, after the pointer repair migrate() does", () => {
  const S = FIXTURE();
  core.repairPointer(S);
  assert.equal(S.pointer, 0);
  for (let d = 0; d < 7; d++) {
    const now = new Date(2026, 10, 17 + d, 8);
    assert.equal(core.todaysWorkoutId(S, now), web(JSON.parse(JSON.stringify(S)), now).today);
  }
  assert.equal(core.dayName(S, "pushA"), "Push A");
});
