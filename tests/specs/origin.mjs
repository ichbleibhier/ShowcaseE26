/* THE ORIGIN ALLOWLISTS, CHECKED AS SOURCE.

   Every Worker decides who may call it by comparing the request's Origin against a
   literal list. Those lists are the whole of the browser-side access control, and they
   are four separate copies of one fact, in four files nothing links together. When the
   account was renamed, three of them silently kept pointing at an origin the account no
   longer owned, and nothing in the suite noticed — the Workers are not the page, so no
   Playwright spec goes near them.

   This spec is the thing that notices. It reads the Worker sources off disk, with no
   network, no key and no KV.

   WHY A STALE ENTRY IS NOT MERELY UNTIDY. Renaming a GitHub account frees the old name
   for anyone to register, and with it the Pages origin that name serves. Leaving the old
   origin on the list — "just in case", or to keep a redirect working — hands a trusted
   origin to whoever claims the name next. For accountworker.js, which holds account
   data, that is the whole wall. So the rule asserted here is replacement, never
   addition: an abandoned origin must appear in none of these files. */
import { readFileSync } from 'node:fs';

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c?"  ok  ":"  BROKEN  ")+n+(c?"":" :: "+(extra||""))); if(!c) bad++; };

const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

/* The origin the app is actually served from. One literal, in one place, so that the
   next rename is one edit here and a red suite everywhere it was missed. */
const ORIGIN = "https://ichbleibhier.github.io";

/* Origins this project has used and no longer owns. Anything on this list is claimable
   by a stranger and must not survive anywhere in the Workers. */
const ABANDONED = ["https://brother12334.github.io"];

/* Every file that carries a copy of the allowlist, including the README, because a
   README that teaches the wrong origin is how the wrong origin gets redeployed. */
const FILES = [
  "proxy/gemini-worker.js",
  "proxy/accountworker.js",
  "proxy/research-worker.js",
  "proxy/README.md",
];

console.log("1 - EVERY WORKER ALLOWS THE ORIGIN THE APP IS SERVED FROM");
for(const f of FILES){
  const src = read(f);
  ck(f + " names the live origin", src.includes(ORIGIN), "not found in " + f);
}

console.log("2 - AND NONE OF THEM STILL NAMES ONE THE ACCOUNT NO LONGER OWNS");
for(const f of FILES){
  const src = read(f);
  for(const old of ABANDONED){
    ck(f + " has dropped " + old, !src.includes(old),
       f + " would trust an origin a stranger can register");
  }
}

console.log("3 - THE LISTS ARE LITERALS, NOT PATTERNS");
{
  /* A regex or a wildcard in an origin check is the usual way one of these stops being a
     wall: ".github.io" matches every account on the host, which is every clone of this
     app. The comparison must stay an exact-match against fixed strings. */
  for(const f of FILES.filter(f=> f.endsWith(".js"))){
    const src = read(f);
    const list = src.match(/(?:ALLOWED_)?ORIGINS\s*=\s*\[([\s\S]*?)\]/);
    ck(f + " has a findable allowlist", !!list, "no ORIGINS array matched");
    if(!list) continue;
    const body = list[1];
    ck(f + " lists only quoted literals",
       !/[*]|new RegExp|\/\^|endsWith|includes\(/.test(body), body.trim());
    const entries = body.match(/"[^"]+"/g) || [];
    ck(f + " every entry is an absolute http(s) origin with no path",
       entries.length > 0 && entries.every(e=> /^"https?:\/\/[^/"]+"$/.test(e)),
       entries.join(" "));
  }
}

console.log("4 - LOCALHOST IS ALLOWED ONLY WHERE NOTHING SECRET IS HANDED OUT");
{
  /* research-worker.js serves public reading and holds no key worth stealing, so a
     developer origin on its list costs nothing. The other two hand out a model key and
     account data respectively; a localhost entry there is reachable by any page on the
     developer's own machine, so it must not be there. */
  ck("research-worker.js may keep its localhost entries",
     /localhost:8080/.test(read("proxy/research-worker.js")), "");
  for(const f of ["proxy/gemini-worker.js", "proxy/accountworker.js"]){
    ck(f + " has no localhost origin", !/localhost|127\.0\.0\.1/.test(
       (read(f).match(/ALLOWED_ORIGINS\s*=\s*\[([\s\S]*?)\]/) || ["",""])[1]), f);
  }
}

console.log("5 - THE CONTROL: this spec can actually tell a bad list from a good one");
{
  /* Rules 1 and 2 above are string searches, and a string search that is silently
     looking at the wrong text passes everything. These run the same checks against
     fabricated sources whose answers are known, so a pass here means the checks
     discriminate rather than merely return true. */
  const stale  = 'const ALLOWED_ORIGINS = [\n  "https://brother12334.github.io",\n];';
  const wild   = 'const ALLOWED_ORIGINS = [\n  "https://*.github.io",\n];';
  const good   = 'const ALLOWED_ORIGINS = [\n  "' + ORIGIN + '",\n];';

  ck("a list still naming the abandoned origin is caught",
     ABANDONED.some(o=> stale.includes(o)) === true, "the staleness check did not fire");
  ck("a list missing the live origin is caught",
     stale.includes(ORIGIN) === false, "the presence check did not fire");
  ck("a wildcard entry is caught",
     /[*]/.test(wild) === true, "the literal check did not fire");
  ck("and a correct list passes all three",
     good.includes(ORIGIN) && !ABANDONED.some(o=> good.includes(o)) && !/[*]/.test(good),
     "a known-good list was rejected");
}

console.log(bad ? "BROKEN: " + bad : "all good");
process.exit(bad ? 1 : 0);
