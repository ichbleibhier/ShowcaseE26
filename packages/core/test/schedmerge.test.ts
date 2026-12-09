/* Lane AS: the schedule log merges as a union by id, the same on the phone (merge.ts) and the web
   (index.html mergeSchedLog), and nothing is ever dropped. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSchedLog } from "../src/index.ts";
import { loadWeb } from "./web.ts";

const a = [{ id: "a1", at: 1, kind: "makeup" }, { id: "a2", at: 5, kind: "undo", undoes: "a1" }];
const b = [{ id: "b1", at: 3, kind: "letgo" }, { id: "a1", at: 1, kind: "makeup" }];
test("union by id, in time order, both devices' rows kept", () => {
  const m = mergeSchedLog(a, b);
  assert.deepEqual(m.map((r) => r.id), ["a1", "b1", "a2"]);
  assert.deepEqual(mergeSchedLog(null, null), []);
});
test("the web's own function agrees", () => {
  const W = loadWeb(["mergeSchedLog"]);
  assert.deepEqual(JSON.parse(JSON.stringify(W.mergeSchedLog(a, b))), mergeSchedLog(a, b));
  assert.deepEqual(JSON.parse(JSON.stringify(W.mergeSchedLog(b, a))), mergeSchedLog(b, a));
});
