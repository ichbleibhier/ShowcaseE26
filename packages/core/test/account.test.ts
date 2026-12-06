import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliseCredential, authHeader, shouldAdoptRemote } from "../src/index.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("credentials are normalised like the Worker does, and the header is the Worker's format", () => {
  const c = normaliseCredential(" e26-ab2c-xy9z ", "ABCDEF0123456789abcdef0123456789");
  assert.deepEqual(c, { id: "E26-AB2C-XY9Z", key: "abcdef0123456789abcdef0123456789" });
  assert.equal(authHeader(c!), "Bearer E26-AB2C-XY9Z.abcdef0123456789abcdef0123456789");
  assert.equal(normaliseCredential("E26-AB2C", "abc"), null);
  // The Worker's own auth() regex accepts exactly this header.
  const worker = readFileSync(fileURLToPath(new URL("../../../proxy/accountworker.js", import.meta.url)), "utf8");
  const re = new RegExp(/Bearer\\s\+\(E26-\[0-9A-Z\]\{4\}-\[0-9A-Z\]\{4\}\)\\\.\(\[a-f0-9\]\{32,64\}\)/.source);
  assert.ok(re.test(worker), "the Worker still uses the header format this client sends");
  assert.ok(/^Bearer\s+(E26-[0-9A-Z]{4}-[0-9A-Z]{4})\.([a-f0-9]{32,64})$/.test(authHeader(c!)));
});
test("pull decision: empty device adopts, otherwise newer wins", () => {
  assert.equal(shouldAdoptRemote(null, 1), true);
  assert.equal(shouldAdoptRemote({ savedAt: 9e12, sessions: [] }, 1), true);
  assert.equal(shouldAdoptRemote({ savedAt: 5, sessions: [1] }, 5), false);
  assert.equal(shouldAdoptRemote({ savedAt: 5, sessions: [1] }, 6), true);
});
