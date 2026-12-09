# Today tab: tab-bar overflow and flat day pills (web, index.html)
These are the owner's two reports, from an iPhone screenshot of the live web app.

## 1. Tab bar: the "today" pill hangs off the left of the bar
**Cause:** in `body nav.ed3`, the tabs grow from their content (`flex: 1 1 auto`). The Today slot is a wrapper, `.nav-pair`, which grows from zero (`flex: 1 1 0`). So the wrapper got only the leftover width.

**Measured on the live branch at 393 pt:**
- `.nav-pair`: 20 pt
- history: 83 pt
- body: 72 pt
- plan: 68 pt
- research: 93 pt

Today's 56 pt cream pill is centred on that 20 pt sliver, so it spills past the bar's left edge.

**Fix:** give all five slots `flex: 1 1 0`. That makes 67 pt each, with the pill inside the bar. Keep the existing `flex: 0 0 auto` for the pair while a workout tab is showing.

## 2. Day pills at the top of Today look cheap and reflective
**Cause:** `.dg-cy i` uses a raster glass texture (`assets/ui/pill-glass.webp`), which carries a reflection.

**Fix:** flat editorial pills, matching the app's editorial tokens:
- **Every day:** a dark fill (#1C1B19) with a hairline edge, and no image.
- **Done days:** keep the tick, in the secondary ink.
- **Today:** a plain cream pill, with no halo.
- **The chosen day:** keeps its cream ring.

## Files
- `fix.css`: the CSS to fold into index.html's W3 tab-bar block and the `.dg-cy` block.
- `before.png` / `after.png`: the live branch (claude/element26-pdf-importer-timl9t) on the 2026-11-17 fixture, without and with the fix.

## Not checked
- **Phone app:** the native app (mobile/src/ui/today/CycleStrip.tsx, `(tabs)/_layout.tsx`) has its own strip and tab bar. The screenshot is the web app, so I did not check the phone here.
- **Tests:** I have not run the web tests against this change. A spec that pins the glass pill image or the tab widths would need updating.
