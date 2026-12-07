# Lane RK: the phone design kit into Editorial + liquid shapes (Sonnet)

Branch: `claude/redesign-kit` (start from `claude/native-staging`). Lane note: `handoff/lanes/RK.md`.

YOU OWN: `mobile/src/ui/tokens.ts`, `theme.ts`, `kit.tsx`, `anim.ts`, `scales.ts`, `reveal.tsx`,
`inset.ts`, `NavIcons.tsx`, `mobile/src/ui/dev/**`, `mobile/src/app/(tabs)/_layout.tsx` (the tab bar
only), the ONE `useFonts` line in `mobile/src/app/_layout.tsx` (to add Inter Display), new files in
`mobile/assets/fonts/` (Inter Display, OFL, from the official rsms/inter release, with its licence),
new `mobile/src/ui/editorial/**` (new shared pieces), new tests `mobile/__tests__/kit-editorial*.test.tsx`,
new folder `docs/native/redesign/kit/`, `handoff/lanes/RK.md`. NOT any screen file, NOT
mobile/src/ui/glass/*, Hero.tsx or anything herolock hashes, NOT mobile/src/state or lib.

JOB: change the phone's central look from the current "lit glass" kit to the approved editorial
look, so the screen lanes that follow can restyle screens quickly:
* tokens/theme: background #0a0a0a flat (remove ambient blooms/gradients from shared backgrounds,
  but leave the Today hero untouched), ink #ebe6dc / #bdb7ac / #8c877e, hairline #262421, green
  #9fd8b8 for done/new best only, the cream primary.
* type scale: display (Inter Display 800, lowercase, tight tracking -0.065em, line-height ~0.82),
  numbers (Inter Display 700, tabular), body Instrument Sans, sentence-case labels.
* new shared editorial pieces in ui/editorial/: ScreenHead (top line: small title left, meta right,
  as in the mockup; then the big display word/number with a slot for the glass render behind/over
  it), HairlineRow (label, value, optional right figure), StatTriplet (three big numbers with small
  captions), DisplayWord, BigNumber (counting animation, Reduce Motion = no count), PrimaryButton
  (cream pill, one per screen), SecondaryButton (outline), DoneCheck (green circle), SectionLabel.
* THE TODAY PAGE MUST NOT CHANGE (owner decision 17) apart from the new tab bar. If Today uses a
  token or primitive you restyle, give Today's use its old value (a new variant or a kept token)
  and prove it with a before/after browser preview of Today in docs/native/redesign/kit/.
* kit.tsx primitives restyled to the same language (keep every exported name, prop, testID and
  accessibility label; existing tests must pass untouched).
* the tab bar as in the mockup: one glass capsule floating at the bottom, lowercase labels, the
  selected tab a cream pill with dark text. Settings is NOT a tab (gear on Today).
* motion tokens in anim.ts: springs, press-scale, stagger; Reduce Motion = fades only.
* a __DEV__-only kit sheet (ui/dev; do NOT add a route file under mobile/src/app: new routes change
  which screen the router tests open first) showing every piece.
Browser-preview screenshots (tools/native/preview.mjs; see docs/native/redesign/after-b/ for how
earlier lanes did it) into docs/native/redesign/kit/, labelled "BROWSER PREVIEW, not an iPhone
screenshot" (previews cannot draw the real blur). Gate: `cd mobile && npx jest && npx tsc --noEmit`
must pass, herolock untouched. Push after every step.
