# Lanes RP1, RP2, RP3: the phone screens into Editorial + liquid shapes (Sonnet)

Read `handoff/lanes/_common.md` first (rules + the approved design), then `handoff/lanes/RK.md` (the
new kit you build on), then this file and your own section.

The kit lane RK has landed on staging:
* new tokens: `E` (colour), `ETYPE` (type), `EFONT` in `mobile/src/ui/theme.ts`; `ED`, `EMOTION`,
  `edTabBarHeight` in `mobile/src/ui/tokens.ts`. Screens move from `C` / `TYPE` to these.
* new pieces in `mobile/src/ui/editorial/` (ScreenHead, DisplayWord, BigNumber, HairlineRow,
  StatTriplet, PrimaryButton, SecondaryButton, DoneCheck, SectionLabel, Page). Use them. Do NOT edit
  ui/editorial, kit.tsx, theme.ts, tokens.ts, anim.ts (the lead owns them now): if a piece needs a
  change, build a local variant in your own folder and note it in your lane note.
* kit primitives are already editorial by default; Today is wrapped in `LitLook` and must not change.

JOB: restyle every screen in your group (markup structure, hierarchy, type, spacing, motion; not a
reskin) to match `docs/native/redesign/editorial/editorial-liquid.png`: a top line (small title left,
meta right), the big lowercase display word or number with a glass slot (ScreenHead's `glass` prop),
stats as big tabular numbers with small captions, hairline rows instead of a card per item, one cream
primary button per screen, green only for done / new best, real plain copy (keep existing strings
unless they break the voice rules in tools/copy/tells.mjs; copy specs must keep passing).
GLASS HEADS: a separate lane is rendering a new glass shape per screen. Until the lead sends you the
file names, put a clearly marked placeholder in the glass slot (e.g. the existing hero-history /
hero-program / hero-rest render where it fits, or nothing) and keep the composition ready for it.
Remove ambient blooms, gradient washes and glows from your screens. Motion: staggered entrances,
press-scale and counting numbers from anim.ts (`usePress`, `useCount`, `eDelay`); Reduce Motion =
fades only.

KEEP: behaviour, data, navigation, every testID, accessibilityLabel, role and buzz() haptic call,
every existing test assertion (all of `cd mobile && npx jest` must pass untouched; new tests welcome).
Never touch files herolock hashes (ui/Hero.tsx, ui/glass/*), ui/today/*, (tabs)/index.tsx, state/*,
lib/*, packages/*, ui/look2/*, ui/rb1/* (shared: stop importing them if you want, but do not edit).

PER SCREEN: browser-preview before/after (tools/native/preview.mjs; see docs/native/redesign/after-b/
and docs/native/redesign/kit/kit-shots.mjs) into `docs/native/redesign/phone/<lane>/` labelled
"BROWSER PREVIEW, not an iPhone screenshot"; measure the changed-pixel share honestly (aim > 30%);
score it with docs/native/REDESIGN.md section 2 (append to docs/native/redesign/SCORES.md under
"Phase P (<lane>)"; append-only); check the CAN'T LOOK AI list. Then `cd mobile && npx jest && npx
tsc --noEmit`, commit, push. Write `handoff/lanes/<lane>.md` as you go.
