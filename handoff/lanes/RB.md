# Lane RB: the rainbow rim comes back (branch claude/rainbow)

Owner decision 26. First asked for "the rainbow highlight back"; then narrowed: "Don't add too much rainbow just as a highlight I'd dint like it before where every button had the rainbow outline". Built to the narrowed rule: **at most ONE thin prism rim per screen, on that screen's single cream main button.** Not on segments, tabs, ghost/secondary/small buttons, sheets or rows. A screen with no main button has no rainbow. Today untouched.

## What changed
| File | Change |
|---|---|
| `index.html` | `--ed-rim` (the six prism stops) in `.ed3`; the cream `.btn` (not ghost, danger, small, `.dgf-go`, `.dg-start`) gets a 1.5px prism border; first-launch main action `.btn.dgf-go` gets the same 1.5px rim (also with `#app` prefix, as `#app .ed3 .btn` outranks it). Segment and tab rim rules from my first pass were removed. |
| `mobile/src/ui/kit.tsx` | new `PrismRim` (native `backgroundImage` gradient, 1.5 wide, so no gradient view is added); used only by the editorial `Button` primary and `PillButton` primary. Segmented and tab bar are as before. |
| `mobile/__tests__/rainbow.test.tsx` (new), `tests/specs/rainbow.mjs` (new) | rim on the main button and thin; ghost/segment/tab flat; exactly one prism-painted element on a screen with a main button, a secondary button and a segment. |
| `docs/native/redesign/rainbow/` | `shoot-web.mjs`, web before/after (393 @2x: history, settings, workout), phone-after previews (browser, not native). |

## The two checks the owner let me change (quote: "Yes do what's recommended", answering "May I update the two tests that currently say 'no rainbow anywhere' so they check for that single rim instead?")
1. `tests/specs/dgfirst.mjs` main action. Old: solid cream fill, NO prism stop anywhere in the paint, 1px border. New: cream gradient first, all six prism stops, border 1 to 1.5px (computes as 1px at scale 1), arrow disc 40px, and exactly one prism-painted element in the visible column.
2. `mobile/__tests__/rp1-editorial.test.tsx`. Old: one regex banning `bloomA|bloomB|C.prism|ELEV.glow|textShadowRadius` in the six screen files. New: bloom/glow/text-shadow still banned; a second per-file test keeps `C.prism` out of those screens; a third test pins `PrismRim` to exactly two uses in `kit.tsx`, both on `primary`.
No other existing assertion was edited.

## Checks run (real output)
- `cd mobile && npx jest`: 69 suites, 559 tests passed. `npx tsc --noEmit`: clean.
- `node tools/native/extract-engine.mjs --check`: engine.generated.js is current.
- `node tests/specs/rainbow.mjs`, `node tests/specs/dgfirst.mjs`: 0 BROKEN.
- Today lock (`docs/native/redesign/web3/todaylock.mjs`): 0 pixels differ above the tab bar, both screens.
- Full web suite `node tests/run.js`: see the lead note / final line below.

## Left / notes
- Phone "before" shots not taken (needs a second export); only after. Web before/after done.
- Workout web shot shows the pre-workout check-in flow then the live workout; neither has a cream `.btn`, so no rim shows there by design.
- Phone previews are react-native-web, not native: the rim is a `backgroundImage` gradient style (RN 0.88) and needs a look on a real iPhone.
