# Lane RW: the web app redesign into Editorial + liquid shapes (Opus)

Branch: `claude/redesign-web3` (start from `claude/native-staging`). Lane note: `handoff/lanes/RW.md`.

YOU OWN: `index.html` (styling and markup only), `tests/specs/*` (new specs; and the decision-17
visual specs that pin the old flat look: redesign6, dgresearch, dgfirst, redesign2, polish and
similar, listed old vs new), `tests/run.js` only to list new specs, `assets/fonts/*` (new font
files), `docs/native/redesign/web3/**`, append-only to `docs/native/redesign/SCORES.md` (a new
section "Phase W3 (web, editorial)"), `handoff/lanes/RW.md`. NOT: mobile/**, glass/**, tools/glass/**,
assets/heroes/** (a separate shapes lane makes the new renders; you wire them in later).

Background: branch `claude/redesign-e2` (6c6b998) holds a finished web restyle in the WRONG
direction (frosted "lit glass" cards with coloured blooms). Do NOT merge it. Take only its tooling:
`git checkout origin/claude/redesign-e2 -- docs/native/redesign/web2/shoot.mjs docs/native/redesign/web2/diff.py`,
copy them to `docs/native/redesign/web3/` and adapt paths; read its handoff/lanes/RE2.md (on that
branch) for how the web screens are built (dgScreenHTML(), the cssdupe guard that forbids a class
defined in two stylesheet sections, the Today lock via webredesign's hashes, the spec list it updated).

JOB: redesign every web screen EXCEPT Today (markup structure, hierarchy, type, spacing, motion, not
a reskin) into the approved look: History, Session, Records, Workout (+ rest dock), Finished, Cycle
review, Body, Plan (+ day editor), Research (+ paper), Settings (+ sub-pages), Welcome/first run,
empty states, sheets, toasts, the tab bar (a glass bar with a cream pill for the selected tab, as in
the mockup). Each screen opens with its big lowercase display word or number with the liquid-glass
head behind/over it; until the shapes lane delivers, use the existing renders (assets/heroes) or a
clearly marked placeholder, and keep the composition ready for the new files. Self-host Inter Display
(OFL, download from the official rsms/inter release; keep the licence in assets/fonts/) for the
display words and numbers; Instrument Sans stays for body.

Before/after screenshots at 390x844 into docs/native/redesign/web3/ (before from staging 6bf87a8,
after from your branch) for every screen and main state. Measure the changed-pixel share per screen
with diff.py: aim well over 30%; under 20% means not redesigned yet. Score each screen with the
REDESIGN.md section 2 scorecard (4+ every line, 4.5+ average) honestly, and run design-critique and
web-design-reviewer on each. The Today screenshot must be pixel-identical apart from live clock /
animation frame (check it).

Tests: `node tests/run.js` must pass (serial; it is slow; known load-sensitive specs redesign5 and
specui: rerun alone before calling a failure real). Commit and push after every screen.
