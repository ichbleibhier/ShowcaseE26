/* THE ENGINE AS THIS APP'S TOOLCHAIN BUILDS IT ANSWERS AS THE WEB APP DOES.

   packages/core's engine is the web app's own code. tests/specs/engineparity.mjs proves it
   gives the web's answers in plain Node and records a fingerprint of every answer to every
   question (tools/native/engine-probe.mjs) at two fixed moments. Here the same engine is
   compiled by babel-preset-expo, as Metro compiles it for the phone, run on the same
   fixture at the same moments, and must reproduce those fingerprints exactly. */
import { readFileSync } from "fs";
import { createHash } from "crypto";
import { createEngine } from "@element26/core";

process.env.TZ = "UTC";
const ROOT = __dirname + "/../../";
const FX = readFileSync(ROOT + "tests/fixtures/state-2026-11-17.json", "utf8");
const GOLD = JSON.parse(readFileSync(ROOT + "packages/core/test/engine-answers.json", "utf8"));
/* The probe is an ES module; take its PROBE text without importing it. */
const probeSrc = readFileSync(ROOT + "tools/native/engine-probe.mjs", "utf8");
const PROBE = probeSrc.slice(probeSrc.indexOf("`") + 1, probeSrc.indexOf("`;"));

afterEach(() => jest.useRealTimers());

test("the fingerprints exist for two moments", () => {
  expect(GOLD.prints.length).toBe(2);
  expect(PROBE).toContain("E.overloadTarget(");
});
test.each(GOLD.prints.map((p: any) => [p.at, p]) as [string, any][])("at %s every answer matches the web-proven engine", (_at: string, p: any) => {
  jest.useFakeTimers({ now: Date.parse(p.at) });
  const saved: string[] = [];
  const engine = createEngine({ saveQuiet: () => saved.push("saveQuiet"), persist: () => saved.push("persist") });
  engine.setState(JSON.parse(FX));
  const answers: string = new Function("E", PROBE)(engine);
  const j = JSON.parse(answers);
  expect(j.sessions.length).toBe(p.sessions);
  expect(j.book.length).toBe(p.records);
  expect(createHash("sha256").update(answers).digest("hex")).toBe(p.sha256);
  expect(saved).toEqual([]);
});
