# Lane BD: Body tab redo (decision 28)

Built: a swipeable card deck (today, recovery, load, weak points, body weight) on the web (index.html: bodyDeckHTML, bodyDeckBind)
and the phone (mobile/src/ui/body/BodyDeck.tsx, glass/GlassShape.tsx). Live glass shape per card; a sheet per card; the old
sections stay behind "See all details". The engine now also exports bodyTrends and trendWord (ROOTS in tools/native/extract-engine.mjs).

## Assertion changes (owner-approved, the only one)
tests/specs/bodymap.mjs:87
- old: `ck("and it is in the first screen", r.fig < 844, String(r.fig));`
- new: `ck("and it is right below the cards", r.fig < 1100, String(r.fig));`
Why: the hero and the card deck now sit above the map. Owner: "Yes change it make it looks as good as possible."

## Muscle map restyle (web)
Colours only (mapInk, MAP_LO/MAP_HI/MAP_GOOD in index.html): dark warm grey to cream, brightest = the most of what the tab shows;
green only for ready (recovery) and growing (growth); soft glow on the brightest; hairline cream outlines; legend swatches use the
same ink, plus a low...high scale line. muscleMetric values, notes and tabs are unchanged; C_OK/C_WARN/C_BAD stay hex.
The phone has no drawn figure (a muscle list with band bars), and its bars were already cream/grey with coral for "past it".

## Shots
node tools/body-redo/shots.mjs docs/native/body-redo/web live
