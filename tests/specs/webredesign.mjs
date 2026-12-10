import { appFile } from './_e26.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
/* PHASE E (web redesign): THE HERO STAYS AS THE OWNER LIKES IT, AND THE PHONE'S TOKENS ARE THE WEB'S.

   1. The Today hero is locked (docs/native/REDESIGN.md section 0). On the web it is the
      dgHeroHTML() markup and the stylesheet rules for .dg-hero, the hero word, the cycle
      pills (.dg-cy / .dg-cycle), the header that rides on it (.dg-top) and the scrim. Their
      text is hashed here against the build before the web redesign (15e5bdb). A change to
      any of them fails this spec on purpose: only the owner unlocks the hero.
   2. The design system lives in ONE :root block of --ds-* tokens taken from
      mobile/src/ui/tokens.ts and theme.ts, and the values that carry meaning match the phone.
   3. Press feel respects Reduce Motion (the global kill switch is still in place). */
const SRC = readFileSync(appFile('index.html'), 'utf8');
let bad = 0;
const ck = (what, ok, got)=>{ console.log((ok ? "  ok   " : "  BROKEN ") + what + (got === undefined ? "" : "  [" + got + "]")); if(!ok) bad++; };
const sha = t=> createHash('sha256').update(t).digest('hex').slice(0, 16);

console.log("\n1. THE TODAY HERO IS UNTOUCHED");
const css = (SRC.match(/<style[^>]*>([\s\S]*?)<\/style>/) || [])[1] || "";
const HERO_SEL = /(^|[\s,>])\.(dg-hero|hero-word|dg-cy|dg-cycle|dg-top|dg-top-l|dg-top-r|dg-scrim|dg-tick)\b/;
const heroRules = [];
for(const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  const sel = m[1].trim();
  if(sel.startsWith("@")) continue;
  if(HERO_SEL.test(" " + sel)) heroRules.push(sel.replace(/\s+/g, " ") + "{" + m[2].replace(/\s+/g, " ").trim() + "}");
}
ck("CONTROL: the hero's rules were found", heroRules.length >= 20, heroRules.length + " rules");
ck("the hero's stylesheet rules are byte-for-byte the locked ones", sha(heroRules.join("\n")) === "9209b91e46aa79e2", sha(heroRules.join("\n")));
const fn = (SRC.match(/\nfunction dgHeroHTML\([\s\S]*?\n\}\n/) || [""])[0];
ck("CONTROL: dgHeroHTML() was found", fn.length > 200, fn.length + " chars");
ck("the hero's markup function is the locked one", sha(fn) === "9724620064f1ba64", sha(fn));

console.log("\n2. ONE TOKEN BLOCK, AND IT IS THE PHONE'S");
const blocks = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].filter(m=> /(^|[;{\s])--ds-[\w-]+\s*:/.test(m[1]));
ck("exactly one :root block defines the --ds-* tokens", blocks.length === 1, blocks.length);
const tok = {};
for(const m of (blocks[0] ? blocks[0][1] : "").matchAll(/(--ds-[\w-]+)\s*:\s*([^;]+);/g)) tok[m[1]] = m[2].trim();
const PHONE = { "--ds-base": "#0A0A0A", "--ds-ink": "#E9E6E1", "--ds-ink-2": "#A9A9A9", "--ds-ink-3": "#8E8E8E",
  "--ds-acc": "#A9BCFF", "--ds-acc-solid": "#7C93FF", "--ds-good": "#7BE8C0", "--ds-warn": "#FFD36B", "--ds-bad": "#FF8A7E",
  "--ds-r-inner": "16px", "--ds-r-glass": "24px", "--ds-r-sheet": "32px", "--ds-press": ".97",
  "--ds-ease-out": "cubic-bezier(.23,1,.32,1)", "--ds-ease-sheet": "cubic-bezier(.32,.72,0,1)", "--ds-hit": "44px", "--ds-btn-h": "48px" };
const off = Object.keys(PHONE).filter(k=> (tok[k] || "").toLowerCase() !== PHONE[k].toLowerCase());
ck("the phone's colours, radii, curves and touch sizes match tokens.ts / theme.ts", off.length === 0, off.map(k=> k + "=" + tok[k]).join(", ") || "all match");
const used = (css.match(/var\(--ds-[\w-]+\)/g) || []).map(v=> v.slice(4, -1));
const missing = [...new Set(used)].filter(v=> !(v in tok));
ck("every --ds-* token the stylesheet reads is defined", missing.length === 0, missing.join(", ") || "none");
ck("the cell sits on the phone's raised depth step (flat, as redesign6 holds it)", /--slab:linear-gradient\(var\(--ds-raised\), var\(--ds-raised\)\)/.test(css));

console.log("\n3. REDUCE MOTION STILL STOPS EVERYTHING");
ck("the global reduce-motion switch is still there",
   /@media \(prefers-reduced-motion: reduce\)\{\*\{transition:none!important;animation:none!important\}\}/.test(css));

console.log(bad ? "\nBROKEN: " + bad : "\nall good");
process.exit(bad ? 1 : 0);
