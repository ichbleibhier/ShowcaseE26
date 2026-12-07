# Lane RA: redesign Phase A, the design system (branch claude/redesign-a)

Dark glass, liquid forms, from the Today hero. The hero is untouched (`herolock.test.ts` passes unmodified).
Read `docs/native/redesign/DIRECTION.md` first (the system in words and a token table).

## Files

| File | What |
|---|---|
| `docs/native/redesign/DIRECTION.md` | direction note and token table |
| `docs/native/redesign/SCORES.md` | before-scores, every screen (five from device screenshots, the rest marked provisional) |
| `docs/native/redesign/after-a/*.png` | browser previews after Phase A (style guide, Today, History, Plan, Body, Workout, Settings, Welcome). Browser previews cannot draw the real blur or hero: the owner's phone is the judge |
| `mobile/src/ui/tokens.ts`, `theme.ts` | tokens (old names kept) |
| `mobile/src/ui/anim.ts` | motion plumbing (Reanimated, guarded so Jest still runs) |
| `mobile/src/ui/kit.tsx` | the components |
| `mobile/src/ui/inset.ts` | `useTabInset()` |
| `mobile/src/ui/look2/parts.tsx` | now re-exports WebCard, PageLabel, CardLabel, PillButton, Seg, Chip from the kit; keeps W, gradeInk, DAY_COLORS, Face |
| `mobile/src/app/(tabs)/_layout.tsx` | glass tab bar, overlay |
| `mobile/src/ui/dev/StyleGuide.tsx` | dev style guide |
| `mobile/__tests__/ds.test.tsx`, `ds2.test.tsx` | 22 new tests |
| edited for the inset only | `(tabs)/index.tsx`, `history.tsx`, `plan.tsx`, `ui/body/BodyScreen.tsx`, `ui/research/ResearchScreen.tsx`: the ScrollView or FlatList bottom padding is now `useTabInset()`. Nothing else in them changed (the Today hero block is untouched) |

## Tokens summary

* `SP` 4..40, `GAP` tight 8 / group 16 / section 32 / block 40, `GUTTER` 16.
* `R`: old values kept (`control` 12, `card` 12, locked by an existing test) plus `inner` 16, `glass` 24, `panel` 28, `sheetTop` 32, `pill`.
* `DEPTH` (void, base, raised, lifted, top, bloomA/B), `INK` (one, two, three AA; four decoration only), `ACCENT` (ice-violet), `SEM.good/warn/bad` each {ink, fill, line, glow}, `toneOf(tone)`.
* `GLASS` thin / regular / thick (tint, border), `edgeTop`, `sheen`; `BLUR` 18 / 34 / 56; `ELEV` CSS box-shadows.
* `TYPE`: display, numeral, title, headline, body, bodyStrong, callout, caption, micro (tabular figures on all numbers). Old `T` kept.
* `MOTION`: durations, three easings, springs (settle, liquid, snap, sheet), press (0.97, 110 ms). `HAPTIC_FOR`: which buzz goes with which control.
* `tabBarHeight(safeBottom)`, `tabInset(safeBottom)`.

## Components (all in `ui/kit.tsx`; every old export and prop still works)

`GlassCard` (`Card`, `WebCard` are it), `Button` (primary, secondary, quiet, danger, `hero` Start pill), `PillButton`, `PressableScale`, `Chip`, `Segmented` (`Seg`), `Toggle`, `Field`, `Section`, `SectionLabel` (`PageLabel`), `CardLabel`, `Label`, `Row`, `Stat` (number ticker), `ProgressTrack`, `Skeleton`, `Empty`, `Toast`, `Sheet`.

## What Phase B lanes must use

1. Import only from `ui/kit`, `ui/theme`, `ui/tokens`, `ui/inset`. No one-off colours, radii, sizes or shadows.
2. Every tab screen's bottom padding: `useTabInset()`. The tab bar overlays the content now (content scrolls under the glass).
3. One `Button` primary per screen; everything else `secondary` or `quiet`. `quiet` is thin glass, not text-only.
4. Panels are `GlassCard`. In long lists pass `blur={false}` (same look, tint and sheen only, far cheaper); blur is for panels over the hero or bloom, sheets and the tab bar. Never animate blur.
5. Sections: `Section title=...` or `SectionLabel`; rhythm is `GAP.section` between sections, `GAP.group` inside.
6. Use `Stat` for any big figure, `ProgressTrack` for any bar (replace coral/olive bars), `SEM` tones for good/warn/bad (`Chip tone`, `GlassCard tone`, `Stat tone`), `Segmented` for switches between views, `Sheet` for all sheets (replace the three local Sheet files in today, workout and body), `Toast` for confirmations, `Empty` and `Skeleton` for states.
7. Put `PressableScale` under anything tappable that is not a kit component; full-width rows use `scale={false}`.
8. Buzz: use `HAPTIC_FOR` / the `feel` prop; one per action.
9. Muscle map colours (Body) and heatmap (History) need a luminous scale: build it from `SEM` and `ACCENT` (not in the kit yet: B2).
10. Re-score the "code only" rows in SCORES.md from a device screenshot before starting.

## Things the lead should know

* **Reanimated cannot load under Jest here** (worklets has no native module; its jest resolver alone is not enough). `anim.ts` requires it guarded and skips it when `JEST_WORKER_ID` is set, so in tests every component renders still, with no movement. In the app motion runs on the UI thread. This means **motion is untested by Jest**: please check on the phone: press scale and release spring, the Segmented thumb sliding, the Toggle thumb, ProgressTrack fill, Sheet spring up and flick-down close, Toast, Skeleton shimmer, Stat ticker, and Reduce Motion (no scale, no travel, short fades).
* The Sheet drag-to-dismiss uses gesture-handler inside the Modal (its own `GestureHandlerRootView`) and `scheduleOnRN` from react-native-worklets. Not run on a device.
* The tab bar is now `position: absolute` over the screens (before, from the screenshots, it covered content; the installed expo-router lays it in flow, so it was ambiguous). Either way the inset keeps content clear. Please check the last row of each tab on the phone.
* Cards across the app became glass without screen edits (they use `Card`, `WebCard`). Screens with their own slab styles still look flat until Phase B.
* `R.card` / `R.control` stay 12 because an existing test pins them; the liquid radii are `R.glass` etc.
* The disabled state of Button is dimmed through the Pressable wrapper (fixed after the browser preview showed an undimmed disabled button).
* The browser previews in `after-a/` were taken before the last two small fixes (disabled dim, style guide backdrop edges).

## How to mount the style guide (dev builds only)

No route file was added. Add `mobile/src/app/styleguide.tsx`:

```tsx
import { Redirect } from "expo-router";
import StyleGuide from "../ui/dev/StyleGuide";
export default function Page() { return __DEV__ ? <StyleGuide /> : <Redirect href="/" />; }
```

and reach it from a dev-only link (for example a `__DEV__` row at the bottom of Settings: `router.push("/styleguide")`). `ds2.test.tsx` asserts that no styleguide route exists, so when the lead adds it, update that one new test (it is mine, not an existing assertion) to allow the `__DEV__` guard.

## Test results (run before the last push)

* `cd mobile && npx tsc --noEmit`: clean.
* `cd mobile && npx jest`: 48 suites, 392 tests pass (370 before plus 22 new). `herolock.test.ts` untouched and passing.
* `node tests/run.js`: see the line at the bottom of this note.
