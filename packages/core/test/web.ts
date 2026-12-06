/* LOADS THE WEB APP'S OWN FUNCTIONS, verbatim, out of index.html, so the parity tests
   compare the port against the real thing and not against a copy of it. A top-level
   function in index.html starts with "function name(" at column 0 and ends at the first
   "}" alone at column 0; that holds for every function used here and the eval below fails
   loudly if it ever stops holding. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const HTML = readFileSync(ROOT + "index.html", "utf8");
const LINES = HTML.split("\n");

export function webSource(name: string): string {
  const start = LINES.findIndex((l) => l.startsWith("function " + name + "(") || l.startsWith("async function " + name + "("));
  if (start < 0) throw new Error("index.html has no top-level function " + name);
  if (LINES[start].trimEnd().endsWith("}") && /\{.*\}\s*$/.test(LINES[start])) return LINES[start];
  const end = LINES.findIndex((l, i) => i > start && l === "}");
  return LINES.slice(start, end + 1).join("\n");
}
export function webConst(name: string): string {
  const l = LINES.find((x) => x.startsWith("const " + name + " "));
  if (!l) throw new Error("index.html has no top-level const " + name);
  return l;
}
/* A sandbox holding the named web functions and constants. `globals` supplies whatever
   they read from the page (for example trainPrefs). */
export function loadWeb(fns: string[], consts: string[] = [], globals: Record<string, unknown> = {}): Record<string, any> {
  const code = consts.map(webConst).join("\n") + "\n" + fns.map(webSource).join("\n") +
    "\n;({" + [...fns, ...consts].join(",") + "})";
  return vm.runInNewContext(code, { ...globals, Math, parseFloat, isFinite, String, Array, Object, Map, Set, JSON });
}
export const FIXTURE = (): any => JSON.parse(readFileSync(ROOT + "tests/fixtures/state-2026-11-17.json", "utf8"));
export const SIDES_FIXTURE = (): any => JSON.parse(readFileSync(ROOT + "tests/fixtures/sides-2026-11-15.json", "utf8"));
