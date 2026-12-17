#!/usr/bin/env node
/* THE ONE COMMAND. Runs every spec in tests/specs against the real index.html and exits
   non-zero if any of them reports a failure.

   This used to walk a directory inside the session that wrote the specs, and SKIP
   anything it could not find — so a suite with every spec missing passed silently, which
   is the worst possible behaviour for a test runner. The specs are in the repository now,
   and a missing one is a failure, not a skip.

   Each spec prints "all good" or "BROKEN: n" as its last line, and exits non-zero on
   failure. That is the contract. */
const { spawnSync } = require("node:child_process");
const { existsSync, readdirSync } = require("node:fs");
const path = require("node:path");

const DIR = process.env.E26_SPEC_DIR || path.join(__dirname, "specs");

/* THE MANIFEST. Every spec that must exist for this suite to mean anything. A file
   missing from disk fails the run; a file on disk but absent from here still runs (see
   below), so adding a spec is one file and forgetting to list it costs nothing. The
   names are listed so that deleting a spec is a deliberate act with a diff, rather than
   something that happens by accident and goes unnoticed. */
const REQUIRED = ['nativesession', 'firstrunadopt', 'bodysummary', 'unitconvert', 
  "selftest", "phase2", "phase3", "phase4", "phase5", "phase6", "phase7", "phase9",
  "streak", "share", "budget", "science", "news", "weekword", "progtidy", "volrows", "polish", "motion", "logger", "rest2", "bodymap", "history", "sheets", "navstick",
  "restdays", "daypick", "bwsay", "bwoffer", "planlook", "gradeup", "volfix", "volmodel", "volmig", "trendnoise", "volsource", "volgloss", "volclimb", "volstep", "navresearch", "research", "researchworker",
  "level", "caps", "eating", "volpairs", "movenotice", "live3d", "accountworker", "engineparity", "finishparity", "finish2parity", "unitswitchparity", "sessionparity", "restparity", "planparity", "bodyparity", "shareparity", "workout2parity", "engine3parity", "planlogparity", "notesparity", "onboardparity", "reminderparity", "nativecoach", "nativeglass", "glassoriginal", "copytells", "copystatic", "researchcopy",
  /* The static guards and the load rules. These are listed for the same reason as the rest:
     a spec that silently vanishes from a clone is worse than one that fails, and these
     three are the ones a future change is most likely to want out of the way. */
  "dupedecl", "cssdupe", "autoload",
  /* Return-from-break. Listed because the whole feature is an OFFER whose contract is
     what it does not do — no change to the programme, no change to the log, nothing at
     all before you accept it — and a guard for a negative is exactly the kind a later
     change removes without noticing. */
  "rampback",
  /* The measured floors: contrast on the surface the text actually sits on, fields big
     enough that iOS does not zoom the page, and History's rows being real controls.
     Listed because each one guards a fault that was invisible until every screen was
     measured at once, and so is exactly the kind a later change removes without
     noticing. */
  "a11yfloor",
  /* Fe. Listed because every way he goes wrong is invisible in the source and obvious on
     a phone: a plate behind him, a tap he swallows, or a peek that paints him over a card
     instead of behind it. It is also the only spec in the suite that must be served over
     HTTP, because a canvas that has drawn a file:// image is tainted and the player never
     finishes mounting, so a file:// run of it would quietly test nothing. */
  "fe",
  /* The identity. It exists in four places that nothing links together — the symbol,
     the favicon's data URI, the icon PNGs and the splash's clip silhouette — so the
     way it breaks is one of them being updated and the rest quietly not. The icon
     filenames are also a cache key on iOS, which makes a mismatch invisible rather
     than merely wrong. */
  "mark",
  /* The Worker origin allowlists. Listed because nothing else in the suite reads the
     proxy sources for this, and a rename quietly left three of them pointing at an
     origin the account no longer owned. */
  "origin",
  /* The dark glass redesign. Listed because its job is to catch features going missing
     from a screen that was rewritten, which is exactly the kind of spec somebody later
     deletes to make a change go green. */
  "dgtoday", "dgworkout", "dgprogram", "dgresearch", "dgbody", "dgsettings", "dgrest", "dgfirst", "spin",
  /* Phase W3, the editorial layer: its scope guard is what keeps a second stylesheet off
     the locked Today screen. */
  "web3",
  /* Owner decision #20: gym mode is the only workout screen, and nothing the long page
     offered is unreachable from it. */
  "gymonly",
  /* Lane PI, the plan reader on the phone (owner decision 8): the web and the engine turn
     the same model answer into the same programme, and the proxy lets the phone (no
     Origin) through while still refusing other sites. */
  "importparity", "planreaderworker",
  /* Lane DT, your data on the phone (owner decision 10): the backup file and the CSV are the
     web's byte for byte, and a restore lands where the web's own restore lands. */
  "backupparity",
  /* Lane DM, the own domain (decision 21): the app works at a domain root and under /ShowcaseE26/. */
  "domainroot", "domainmoved",
  /* Lane WB, the owner's workout screenshots of 8 Dec 2026 (decision 23: a belt is plates). */
  "beltplates", "variantest", "wblayout"
];

const onDisk = existsSync(DIR)
  ? readdirSync(DIR).filter(f=> f.endsWith(".mjs") && !f.startsWith("_"))
      .map(f=> f.replace(/\.mjs$/, "")).sort()
  : [];

const only = process.argv.slice(2).filter(a=> !a.startsWith("-"));
const missing = REQUIRED.filter(n=> onDisk.indexOf(n) < 0);
if(missing.length){
  console.error("MISSING " + missing.length + " required spec"
    + (missing.length === 1 ? "" : "s") + " in " + DIR + ":");
  missing.forEach(n=> console.error("  " + n + ".mjs"));
  console.error("\nThese are listed in REQUIRED in this file. Either the specs were not "
    + "committed, or\nthe checkout is incomplete. Nothing was run.");
  process.exit(2);
}
if(!onDisk.length){
  console.error("No specs found in " + DIR + ". Nothing was run.");
  process.exit(2);
}

const list = only.length ? onDisk.filter(n=> only.indexOf(n) >= 0) : onDisk;
if(only.length){
  const unknown = only.filter(n=> onDisk.indexOf(n) < 0);
  if(unknown.length){ console.error("No such spec: " + unknown.join(", ")); process.exit(2); }
}

let bad = 0, ran = 0;
const failed = [];
for(const name of list){
  const file = path.join(DIR, name + ".mjs");
  const out = spawnSync("node", [file], {encoding: "utf8", timeout: 300000});
  const text = (out.stdout || "") + (out.stderr || "");
  const broke = out.status !== 0 || /BROKEN|^ERR |Error:/m.test(text);
  ran++;
  if(broke){
    bad++; failed.push(name);
    console.log("FAIL " + name);
    text.split("\n").filter(l=> /BROKEN|ERR |Error:/.test(l)).slice(0, 8)
        .forEach(l=> console.log("     " + l.trim()));
  } else {
    console.log("ok   " + name);
  }
}

/* The worker's own tests test a file in the repository and need no browser. Run last: a
   failure here is a failure of the share routes, not of the app. */
if(!only.length){
  const wf = path.join(__dirname, "share-worker.mjs");
  if(existsSync(wf)){
    const out = spawnSync("node", [wf], {encoding: "utf8", timeout: 120000});
    const text = (out.stdout || "") + (out.stderr || "");
    if(out.status !== 0 || /BROKEN|Error:/m.test(text)){
      bad++; failed.push("share-worker");
      console.log("FAIL share-worker");
      text.split("\n").filter(l=> /BROKEN|Error:/.test(l)).slice(0, 8)
          .forEach(l=> console.log("     " + l.trim()));
    } else { console.log("ok   share-worker"); ran++; }
  } else {
    console.error("MISSING tests/share-worker.mjs");
    bad++;
  }
}

console.log(bad ? "\n" + bad + " of " + ran + " failed: " + failed.join(", ")
                : "\n" + ran + " specs passed");
process.exit(bad ? 1 : 0);
