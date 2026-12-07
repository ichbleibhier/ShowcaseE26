# Lane RK: phone design kit, Editorial + liquid shapes (branch claude/redesign-kit)

Status: done and pushed. Gate: `cd mobile && npx jest && npx tsc --noEmit` = 54 suites, 430 tests pass (420 before + 10 new), tsc clean.
herolock untouched (no file it hashes changed; `git diff` on glass/*, Hero.tsx, heroes.ts is empty).

## The one design decision you must know
Owner decision 17 says Today must not change. Today reads colours and type straight from `C`, `TYPE`, `T`, `GLASS`, `SEM`, `ACCENT`, `ELEV`
(theme.ts) and uses kit primitives. So:
* The OLD token blocks in theme.ts / tokens.ts are **kept exactly as they were** (Today's values; also what un-migrated screens still use).
* The NEW look is added beside them: `E` (colour), `ETYPE` (type), `EFONT` in theme.ts; `ED`, `EMOTION`, `TAB_LABELS`, `edTabBarHeight` in tokens.ts.
  **Screen lanes read `E` / `ETYPE` / `ED`, not `C` / `TYPE`.**
* Every kit primitive is now drawn editorial by default and keeps its old "lit glass" values inside `<LitLook>` (kit.tsx; context `LookCtx`).
  `(tabs)/_layout.tsx` wraps ONLY the Today screen in `LitLook` through the navigator's `screenLayout`. Names, props, testIDs, roles, labels and haptics unchanged.
* There were no ambient blooms/gradients in shared backgrounds (they live in screen files: ResearchScreen, Celebration, cycle-review; those lanes drop them). The dev StyleGuide's two bloom gradients were removed.

## What changed (files)
* `mobile/assets/fonts/InterDisplay-ExtraBold.otf`, `InterDisplay-Bold.otf`, `Inter-OFL-LICENSE.txt` (official Inter 4 OTFs from the fonts-inter package; licence from the official inter-ui release; no CDN, GitHub was not reachable from this session).
* `mobile/src/app/_layout.tsx`: the one `useFonts` line now also loads `InterDisplay-ExtraBold` and `InterDisplay-Bold`.
* `theme.ts`: `E`, `ETYPE`, `EFONT`. `tokens.ts`: `ED`, `EMOTION`, `TAB_LABELS`, `edTabBarHeight`.
* `anim.ts`: `usePress(scale, reduce, ed)` (editorial press 0.955 + bouncier release; Today keeps 0.97/snap), `useCount` (counting number, none under Reduce Motion/Jest), `eDelay` (stagger 55 ms, cap 7).
* `kit.tsx`: restyled GlassCard (flat hairline surface), Button (flat cream pill; secondary = outline; hero = cream pill + dark arrow disc, no prism), PillButton, Chip, Segmented (cream thumb, no prism), Toggle, Field, ProgressTrack, Skeleton, Empty, Row, Stat (Inter Display numbers), Label/SectionLabel/CardLabel (sentence case), Tick (green done), Cell, Toast/Sheet/Dock (glass tint warm, no sheen; sheet title in display type). New exports `LitLook`, `useLit`, `etone`.
* `ui/editorial/pieces.tsx` + `index.ts`: ScreenHead, DisplayWord, BigNumber, HairlineRow, StatTriplet, PrimaryButton, SecondaryButton, DoneCheck, SectionLabel, Page, `displayText()`.
* `(tabs)/_layout.tsx`: one glass capsule (66 tall, 18 above the home indicator, hairline edge), icon over a lowercase label, selected tab = cream pill with dark text that slides on the liquid spring (jump under Reduce Motion). No prism edge, no fade strip. Accessibility labels ("Today, tab, 1 of 5"), roles and the nav icons are unchanged.
* `ui/dev/KitSheet.tsx` (new) mounted at the top of `StyleGuide` (still only behind `__DEV__` via DevKitLink; no route file).
* `__tests__/kit-editorial.test.tsx`: 10 new tests (approved values, font files + licence + useFonts line, display-word rule, count/label, rows, triplet/head, primary/done, editorial vs LitLook fonts, no gradient sheen vs lit sheen, motion tokens).
* NavIcons.tsx, scales.ts, reveal.tsx, inset.ts: unchanged (the scales are history/body colours, the screen lanes own those).

## How the pieces are meant to be used
```tsx
import { ScreenHead, HairlineRow, StatTriplet, PrimaryButton, DoneCheck, SectionLabel, BigNumber, DisplayWord } from "../editorial";
<ScreenHead topInset={insets.top} title="History" meta="41 sessions" word="history" glass={<YourShape/>} height={190} />
```
`ScreenHead`'s `glass` slot is absolutely filled behind the word (or over it with `glassOver`); the shapes lane's render goes there.
Bottom inset for tab screens: the capsule is 66 + max(safe bottom, 18). `useTabInset()` still returns the OLD value (NAV 64 + top 10 + max(bottom, 22) + 20): it is >= the new height so nothing hides, but screens may use `edTabBarHeight(bottom)` from tokens.ts for the exact figure.
One cream primary button per screen: use `PrimaryButton` once, `SecondaryButton` / `Button kind="quiet"` for the rest. Green only via `tone="good"` / `DoneCheck` / `Tick` (done, new best).

## How I checked (real output)
* `cd mobile && npx jest` before any change: 53 suites / 420 tests pass. After: 54 / 430 pass. `npx tsc --noEmit`: no output.
* Browser previews (BROWSER PREVIEW, not an iPhone screenshot; the browser cannot draw the real blur): `tools/native/preview.mjs` for today/plan/history, plus `docs/native/redesign/kit/kit-shots.mjs` for the kit sheet (needs a temporary local patch that drops the `__DEV__` gates in settings.tsx and DevKitLink.tsx, reverted afterwards; a `--dev` web export does not load).
  * `docs/native/redesign/kit/before/` (today, plan at fdc1da7) and `.../after/` (today, plan, history, kit-top, kit-2..kit-5).
* **Today before vs after, pixel diff (786x1704 @2x):** 115,972 of 1,339,344 pixels differ (8.7%), ALL inside rows 1462-1663 (the tab bar zone, the new capsule); **0 pixels differ above row 1462.** So Today is unchanged apart from the tab bar.

## Spec changes old vs new (decision 17)
None. No existing test assertion was edited; all 420 old tests pass untouched.

## What is left / notes for the lead
* Screens still render their own structure (cards etc.): the screen lanes migrate them to ScreenHead/HairlineRow/StatTriplet and the `E`/`ETYPE` tokens. Until then un-migrated screens already show the new flat primitives but old `C`/`TYPE` text.
* `useTabInset` could be switched to `edTabBarHeight` once all screens moved (kept to avoid layout jumps in un-migrated screens).
* Fonts: Inter Display loads on device through expo-font like InstrumentSans; I could only see it in the browser preview (it renders correctly there). Not checked on an iPhone.
* The kit sheet's glass shape is a placeholder disc; real shapes come from the shapes lane.
