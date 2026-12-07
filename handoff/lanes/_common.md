## Common rules for every redesign lane (lead: session_01DDE6raLf5KYzUg2gFbYPyB, 7 Dec 2026)

Project: ELEMENT 26 in github.com/ichbleibhier/ShowcaseE26. Web app = `index.html` (single-file
workout PWA). Native iPhone app = Expo in `mobile/`. You are ONE lane of several running in
parallel; a lead session reviews, merges and gates your work. You start from
`claude/native-staging`.

FIRST read `handoff/HANDOFF.md`, section "MASTER PROMPT FOR THE NEXT CLAUDE LEAD", subsection
"The design (the target, binding)" in full, and look at
`docs/native/redesign/editorial/editorial-liquid.png` (THE APPROVED LOOK; its HTML source is
`docs/native/redesign/editorial/ed.html`). The owner chose "Editorial + liquid shapes" (OWNER-DECISIONS
#16-#18). In short:
* flat near-black `#0a0a0a` background, NO gradient blobs, coloured washes or glows;
* cream ink `#ebe6dc`, secondary `#bdb7ac`, muted `#8c877e`, hairlines `#262421`; green `#9fd8b8`
  ONLY for done and new best; at most ONE cream primary button per screen;
* heavy lowercase display words ending in a full stop ("history.", "pull a.", "a.") in Inter
  Display 800, tracking about -0.065em; big tabular numbers (Inter Display 700); body Instrument
  Sans; sentence-case labels, never tiny uppercase tracked labels;
* hairline rows and generous space instead of a card per item; glass only for the tab bar, sheets
  and a few deliberate surfaces;
* real refractive liquid-glass shapes overlapping each screen's big display word or number (a
  separate shapes lane renders them);
* motion: springs, press-scale, staggered entrances, counting numbers; Reduce Motion = fades only;
* real, plain copy (the voice rules in tools/copy/tells.mjs, D-021). Never generic filler.
* "CAN'T LOOK AI" checklist (fix every hit before calling a screen done): purple/teal gradient
  blobs; glow/neon; every item in its own rounded card; tiny uppercase tracked labels; emoji or
  icon-font icons; symmetric template grids; generic copy; rainbow accents; identical card stacks;
  default system shadows.

The Today PAGE stays exactly as it is on both apps (the phone's Today hero is hash-locked by
`mobile/__tests__/herolock.test.ts`; never edit the files it hashes).

Design skills: run `bash tools/design/fetch-skills.sh` (lands in gitignored `.design-skills/`; the
table is in docs/native/REDESIGN.md section 1). Most useful: high-end-visual-design (ignore its
font ban), minimalist-ui, editorial-tech, web-typography, better-typography, frontend-design,
emil-design-eng, improve-animations, review-animations, design-critique, web-design-reviewer; for
the phone also vercel-react-native-skills, expo-animation, expo-native-ui, mobile-ios-design. Never
run a skill's install, EAS, "feedback" or paid-service commands.

BINDING:
* Push to YOUR branch only, after EVERY screen or step (`git push -u origin <your branch>`); the
  account has a 5-hour usage limit and unpushed work gets stuck. Never push to main,
  claude/native-mobile, claude/native-staging or claude/element26-pdf-importer-timl9t (the LIVE site).
* Touch ONLY the files your lane owns (listed below). Need something else? Write it in your lane
  note instead.
* Behaviour, data, sync, the engine and metric meanings do not change. Every testID,
  accessibilityLabel, role, aria label, id, data attribute, scripted class name and haptic (buzz)
  call stays.
* Never edit an existing test assertion. Only exception: the owner-approved visual specs under
  decision 17 that pin the OLD look may be updated to check the NEW values, keeping a real check;
  list each such change old vs new in your lane note. New tests are welcome.
* No deploys, no paid services, no secrets, no real user data. Never `git add -A`; add explicit
  files after `git status`. Never commit node_modules or .design-skills. No AI model names in
  commit messages.
* Never claim something is tested unless you ran it and saw it pass; report real output.
* Free open-source fonts/tools are fine (keep their licence file next to them); never load fonts
  from Google Fonts or any CDN at runtime.
* When finished (or when you stop), write `handoff/lanes/<LANE>.md`: what you did, files changed,
  how you checked it (commands + results), changed-pixel numbers, spec changes old vs new, what is
  left. Push it.
