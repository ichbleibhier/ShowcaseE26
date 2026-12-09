# Today fix (web): tab bar slots and flat day pills
Applied to index.html (not an override block):
- Tab bar: `body nav.ed3` slots are now `flex:1 1 0` (the `.nav-pair` wrapper included), with a `min-width:min-content` floor so "research" (73pt) is never clipped. While `body.has-workout-tab` is set the old rules apply unchanged (pair 138-152pt, other tabs `flex:1 1 auto`).
- Day pills: `.dg-cy i` no longer uses assets/ui/pill-glass.webp. Dark fill #1C1B19 with a hairline edge; tick in #8C877E; today is the plain cream pill with no halo; the chosen day keeps its ring.

393pt wide at 393 pt, 2x: web-today-before-after.png, web-workout-before-after.png (single AFTER shots alongside).
Measured at 393pt, no workout tab: pair 20pt -> 64pt; history/body/plan 66pt, research 75pt.
Workout-tab state is unchanged (identical measurements before and after).
