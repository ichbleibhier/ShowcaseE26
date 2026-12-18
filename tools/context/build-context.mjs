#!/usr/bin/env node
/* Writes CONTEXT.md at the repository root: the facts about Element 26 that change
   often (versions, switches, counts, screens, the latest owner decision, the docs),
   read straight out of the code so they can never drift from it.

   AGENTS.md (read by ChatGPT / Codex) and CLAUDE.md (read by Claude) point at it.

     node tools/context/build-context.mjs           rewrite CONTEXT.md
     node tools/context/build-context.mjs --check   exit 1 if CONTEXT.md is out of date

   The pre-commit hook in .githooks/ runs the first form on every commit, so the file
   stays current without anybody remembering to. Nothing here reads git history or the
   clock: the output depends only on the files, so --check is stable. */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "CONTEXT.md");
const rel = (...p) => path.join(ROOT, ...p);
const read = (p) => { try { return fs.readFileSync(rel(p), "utf8"); } catch { return ""; } };
const exists = (p) => fs.existsSync(rel(p));
const list = (p) => { try { return fs.readdirSync(rel(p)).sort(); } catch { return []; } };
const grab = (text, re, fallback = "(not found)") => { const m = text.match(re); return m ? m[1] : fallback; };
const json = (p) => { try { return JSON.parse(read(p)); } catch { return {}; } };

const html = read("index.html");
const sw = read("sw.js");
const appJson = json("mobile/app.json").expo || {};
const mobilePkg = json("mobile/package.json");
const corePkg = json("packages/core/package.json");
const config = read("mobile/src/lib/config.ts");

/* ---------- versions ---------- */
const appVersion = grab(html, /^const APP_VERSION = "([^"]+)"/m);
const appStage = grab(html, /^const APP_STAGE = "([^"]+)"/m, "");
const newsFor = grab(html, /^const NEWS_FOR = "([^"]+)"/m);
const swVersion = grab(sw, /VERSION\s*=\s*["']([^"']+)["']/);
const versionsAgree = appVersion === newsFor && newsFor === swVersion;

/* ---------- switches: top-level `const NAME = true|false;` in index.html ---------- */
const flags = [...html.matchAll(/^const ([A-Z][A-Z0-9_]+) = (true|false);/gm)].map((m) => [m[1], m[2]]);

/* ---------- What's New ---------- */
const newsStart = html.indexOf("\nconst NEWS = [");
const newsTitles = newsStart < 0 ? [] :
  [...html.slice(newsStart, newsStart + 60000).matchAll(/^\s*\{k:"([^"]+)"/gm)].slice(0, 5).map((m) => m[1]);

/* ---------- sizes and counts ---------- */
const lines = (t) => (t ? t.split("\n").length : 0);
const specs = list("tests/specs").filter((f) => f.endsWith(".mjs") && !f.startsWith("_"));
const runJs = read("tests/run.js");
const reqBlock = grab(runJs, /const REQUIRED = \[([\s\S]*?)\n\];/, "").replace(/\/\*[\s\S]*?\*\//g, "");
const requiredCount = (reqBlock.match(/["'][a-z0-9_-]+["']/gi) || []).length;
const jestFiles = list("mobile/__tests__").filter((f) => /\.test\.tsx?$/.test(f));
const coreTests = list("packages/core/test").filter((f) => /\.test\.ts$/.test(f));
const extract = read("tools/native/extract-engine.mjs");
const rootsBlock = grab(extract, /export const ROOTS = \[([\s\S]*?)\];/, "");
const rootsCount = (rootsBlock.match(/"[^"]+"/g) || []).length;

/* ---------- phone screens ---------- */
const tabs = list("mobile/src/app/(tabs)").filter((f) => f.endsWith(".tsx") && f !== "_layout.tsx").map((f) => f.replace(/\.tsx$/, ""));
const screens = list("mobile/src/app").filter((f) => f.endsWith(".tsx") && f !== "_layout.tsx").map((f) => f.replace(/\.tsx$/, ""));

/* ---------- owner decisions ---------- */
const decisions = read("docs/native/OWNER-DECISIONS.md");
const decisionNums = [...decisions.matchAll(/^#(\d+)/gm)].map((m) => +m[1]);
const lastDecision = decisionNums.length ? Math.max(...decisionNums) : null;
const decisionEntries = decisions.split(/\n(?=#\d)/).filter((e) => /^#\d/.test(e));
const latestEntries = decisionEntries.slice(-3).map((e) => {
  const one = e.replace(/\s+/g, " ").trim();
  return one.length > 400 ? one.slice(0, 397) + "..." : one;
});

/* ---------- docs index: every markdown file outside the lane notes, with its first heading ---------- */
function walk(dir, out = []) {
  for (const name of list(dir)) {
    const p = path.join(dir, name);
    if (["node_modules", ".git", "lanes", "shots", "dist"].includes(name)) continue;
    const st = fs.statSync(rel(p));
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith(".md")) out.push(p);
  }
  return out;
}
const SKIP_ROOT = new Set(["AGENTS.md", "CLAUDE.md", "CONTEXT.md"]);
const docs = ["docs", "handoff", "store", "tests", "proxy", "mobile", "packages", "ad-kit", "tools", "design", "review", "assets", "glass", "fe", "sound"]
  .flatMap((d) => walk(d))
  .filter((p) => !SKIP_ROOT.has(p));
const heading = (p) => {
  let fenced = false;
  const h = read(p).split("\n").find((l) => { if (/^\s*```/.test(l)) fenced = !fenced; return !fenced && /^#\s/.test(l); });
  return h ? h.replace(/^#\s+/, "").trim().slice(0, 110) : "";
};

/* ---------- write ---------- */
const yesNo = (b) => (b ? "yes" : "NO, fix before release (docs/versioning.md)");
const out = [];
out.push("# Element 26: current facts (generated)");
out.push("");
out.push("<!-- GENERATED by tools/context/build-context.mjs. Do not edit by hand: change the code, then run");
out.push("     `node tools/context/build-context.mjs` (the pre-commit hook does it for you). -->");
out.push("");
out.push("Read AGENTS.md first for what the app is and the rules. This file is the numbers, read out of the code.");
out.push("For what happened recently, run `git log --oneline -20`: commit messages here are written to be read.");
out.push("");
out.push("## Versions");
out.push("");
out.push("| What | Value | Where |");
out.push("|---|---|---|");
out.push(`| Web app version | \`${appVersion}\`${appStage ? ` (shown as "${appStage}")` : ""} | index.html \`APP_VERSION\`, \`APP_STAGE\` |`);
out.push(`| What's New version | \`${newsFor}\` | index.html \`NEWS_FOR\` |`);
out.push(`| Service worker version | \`${swVersion}\` | sw.js \`VERSION\` |`);
out.push(`| All three agree | ${yesNo(versionsAgree)} | |`);
out.push(`| Phone app version | \`${appJson.version || "?"}\` (iOS build ${appJson.ios?.buildNumber ?? "?"}, Android code ${appJson.android?.versionCode ?? "?"}) | mobile/app.json |`);
out.push(`| Expo SDK / React Native | \`${mobilePkg.dependencies?.expo || "?"}\` / \`${mobilePkg.dependencies?.["react-native"] || "?"}\` | mobile/package.json |`);
out.push(`| Bundle id | \`${appJson.ios?.bundleIdentifier || "?"}\` | mobile/app.json |`);
out.push(`| Shared engine package | \`${corePkg.name || "?"}\` ${corePkg.version || ""} | packages/core |`);
out.push("");
out.push("## Switches in index.html");
out.push("");
if (flags.length) for (const [k, v] of flags) out.push(`- \`${k}\` = **${v}**`);
else out.push("- (none found)");
out.push("");
out.push("## Addresses");
out.push("");
out.push(`- Web app links point at: ${grab(html, /^const E26_SITE = "([^"]+)"/m)} (index.html \`E26_SITE\`)`);
out.push(`- Phone links point at: ${grab(config, /export const SITE_URL = "([^"]+)"/)} (mobile/src/lib/config.ts \`SITE_URL\`)`);
const next = grab(config, /export const SITE_URL_NEXT = "([^"]+)"/, "");
if (next) out.push(`- Planned own domain: ${next} (\`SITE_URL_NEXT\`, not switched on)`);
const cobaltUrl = read("tools/cobalt/url.txt").trim();
out.push(`- Cobalt, the owner's Telegram messenger: ${cobaltUrl ? "connected at " + cobaltUrl : "not set up yet (docs/cobalt/SETUP.md)"}`);
out.push("");
out.push("## Latest What's New entries (newest first)");
out.push("");
for (const t of newsTitles) out.push(`- ${t}`);
out.push("");
out.push("## Size of things");
out.push("");
out.push(`- index.html: ${lines(html).toLocaleString("en-US")} lines (the whole web app in one file)`);
out.push(`- Web test specs: ${specs.length} in tests/specs/ (${requiredCount} listed in REQUIRED in tests/run.js)`);
out.push(`- Phone test files: ${jestFiles.length} in mobile/__tests__/`);
out.push(`- Shared engine test files: ${coreTests.length} in packages/core/test/`);
out.push(`- Engine functions the phone takes from the web app: ${rootsCount} (ROOTS in tools/native/extract-engine.mjs)`);
out.push(`- Cloudflare Workers: ${list("proxy").filter((f) => f.endsWith(".js")).join(", ")}`);
out.push("");
out.push("## Phone screens (mobile/src/app)");
out.push("");
out.push(`- Tabs: ${tabs.join(", ")}`);
out.push(`- Other screens: ${screens.join(", ")}`);
out.push("");
out.push("## Owner decisions");
out.push("");
out.push(`Latest number: **#${lastDecision ?? "?"}** in docs/native/OWNER-DECISIONS.md. The last entries, shortened:`);
out.push("");
for (const e of latestEntries) out.push(`- ${e}`);
out.push("");
out.push("## Every doc, with its title");
out.push("");
out.push("Grouped by kind. Lane notes (handoff/lanes/) and screenshot folders are left out.");
const isGuide = (p) => path.basename(p) === "README.md";
const isHistory = (p) => p.startsWith("docs/history/") || p.startsWith("handoff/");
const groups = [
  ["Folder guides (README.md in each folder)", docs.filter(isGuide)],
  ["Current docs", docs.filter((p) => !isGuide(p) && !isHistory(p))],
  ["History: finished and dated, never the current state", docs.filter((p) => !isGuide(p) && isHistory(p))],
];
for (const [title, items] of groups) {
  out.push("");
  out.push(`### ${title}`);
  out.push("");
  for (const p of items) out.push(`- \`${p}\`${heading(p) ? `: ${heading(p)}` : ""}`);
}
out.push("");

const text = out.join("\n");

if (process.argv.includes("--check")) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (current !== text) {
    console.error("CONTEXT.md is out of date. Run: node tools/context/build-context.mjs");
    process.exit(1);
  }
  console.log("CONTEXT.md is current.");
} else {
  const before = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (before !== text) fs.writeFileSync(OUT, text);
  if (!process.argv.includes("--quiet")) console.log(before === text ? "CONTEXT.md already current." : "CONTEXT.md updated.");
}
