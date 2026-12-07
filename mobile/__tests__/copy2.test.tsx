/* A SECOND, STRICTER READ OF EVERY STRING IN THE NATIVE SOURCE (lane CP, 7 Dec 2026).
   copy.test.tsx scans with regular expressions, which can pair the wrong quotes and let a
   line through (two em dashes in the cycle review got past it). This one parses each file
   with the TypeScript compiler, so a string is a string: plain literals, template literals
   (with the ${} holes blanked), JSX text, and "a" + b + "c" chains read as one sentence.
   Comments are not in the syntax tree, so they never count. The same rules as the web:
   tools/copy/tells.mjs. words.json is read as data. */
import { readFileSync, readdirSync, statSync } from "fs";
import * as ts from "typescript";

const rules = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint, around } = new Function(rules + "; return { lint, around };")();

const SRC = __dirname + "/../src";
const files: string[] = [];
const walk = (d: string) => readdirSync(d).forEach((f: string) => {
  const p = d + "/" + f;
  statSync(p).isDirectory() ? walk(p) : /\.(tsx?|json)$/.test(f) && !/\.generated\./.test(f) && files.push(p);
});
walk(SRC);

/* One entry per sentence-like piece of text: [text, line]. */
function pieces(file: string): Array<[string, number]> {
  const text = readFileSync(file, "utf8");
  const out: Array<[string, number]> = [];
  if (file.endsWith(".json")) {
    const dig = (v: any) => { if (typeof v === "string") out.push([v, 0]); else if (v && typeof v === "object") Object.values(v).forEach(dig); };
    dig(JSON.parse(text));
    return out;
  }
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const line = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const flat = (n: ts.Node): string | null => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
    if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => "x" + s.literal.text).join("");
    if (ts.isParenthesizedExpression(n)) return flat(n.expression);
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const a = flat(n.left), b = flat(n.right);
      if (a !== null && b !== null) return a + b;
      if (a !== null) return a + "x";
      if (b !== null) return "x" + b;
    }
    return null;
  };
  const visit = (n: ts.Node) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if (ts.isJsxText(n)) { const t = n.text.replace(/\s+/g, " ").trim(); if (t) out.push([t, line(n)]); return; }
    const f = ts.isBinaryExpression(n) || ts.isTemplateExpression(n) || ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? flat(n) : null;
    if (f !== null) { out.push([f, line(n)]); if (!ts.isBinaryExpression(n)) return; if (!(ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken)) return; return; }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

test("the parser-based scan reads strings, templates and joined strings", () => {
  const probe = __dirname + "/../src/lib/richtext.ts";
  expect(files.length).toBeGreaterThan(40);
  expect(pieces(probe).length).toBeGreaterThan(3);
  // The rule engine is the shared one, and a dash across a "+" join is read as one sentence.
  expect(lint("It was a week" + " — the scale").length).toBe(1);
});

test("no string in the native source carries a tell (parser-based, all files, words.json too)", () => {
  const found: string[] = [];
  let strings = 0;
  for (const f of files) {
    for (const [t, ln] of pieces(f)) {
      strings++;
      lint(t).forEach((x: any) => found.push(`${f.split("/src/")[1]}:${ln} [${x.rule}] ${around(t, x.at, 40)}`));
    }
  }
  expect(strings).toBeGreaterThan(1500);
  expect(found).toEqual([]);
});
