/* The generated engine is current. The full proof that it answers as the web app does is
   tests/specs/engineparity.mjs, which needs a browser; this is the quick check. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createEngine, ENGINE_ROOTS } from "../src/index.ts";
import { FIXTURE } from "./web.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
test("engine.generated.js matches index.html", () => {
  execFileSync(process.execPath, ["tools/native/extract-engine.mjs", "--check"], { cwd: ROOT, stdio: "pipe" });
});
test("the engine loads, takes a state and answers every root without a browser", () => {
  const e: any = createEngine();
  e.setState(FIXTURE());
  for (const r of ENGINE_ROOTS) assert.equal(typeof e[r], "function", r);
  assert.equal(e.buildRecordBook().length > 20, true);
  assert.equal(e.gradeFor(1), "A+");
});
