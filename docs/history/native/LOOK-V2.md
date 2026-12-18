# LOOK-V2: History, Body, Plan, Research, Records, Onboarding against the web

Pairs are in `docs/native/look/<screen>-web.png` and `<screen>-phone.png` (`-2` = scrolled 760 pt).
Web: `node tools/native/web-shots2.mjs`. Phone (react-native-web preview, NOT iOS): `node tools/native/phone-shots2.mjs`
after `cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web`. 390x844 @2x, fixture day.

## What was brought across
- Shared surfaces (`mobile/src/ui/look2/parts.tsx`): the web's cell card (#101012, 1px frame, radius 12), lowercase 13 pt labels,
  outline pill buttons, the Sessions|Records pill switch with the prism edge, small outlined chips, grade ramp, feel face.
- History: Sessions|Records switch, "new record" teaser, 18-week heat grid, week headers with totals, session cards
  (rotation dot, grade pill, date, chevron, volume, feel face, note), pill-style search.
- Records: Sessions|Records switch, "in reach" rows with number boxes, cream dots, one-line names, lowercase section label.
- Research: the count hero with glass, lowercase labels, one-row topic scroller, cell paper cards, uppercase meta line, pill search.
- Body: glass hero, verdict set on the page (not in a card) at the web's size, cell cards, lowercase labels.
- Plan: hero top row ("plan", "6 days · week N"), cell cards, outline pill buttons.
- Onboarding: "element 26 / getting started" row, importer layout without the card, pill "Build me a plan".

## Still different, and why
- Plan hero is black in the preview: it is a video clip, which the browser preview does not play. On the iPhone it plays.
- Body and Research hero figures are smaller than the web's: the figure sizes live in `ui/glass/figure.ts` (lane V1's).
- Body map (front/back figure with tired/sets/ready chips) is not on the phone: the web draws it from hand-made SVG paths; porting it is a feature, not a look change.
- History rows lack the web's chips ("1 PR", "biggest Push B yet", "-9% on your last...") and "at <gym>": the web computes them in `sessNotables`, which the engine does not export. Needs an engine change.
- History keeps its workout filter chips (the web has none on this screen) because tests and the phone's behaviour rely on them.
- Session detail is its own page on the phone; the web expands the card in place. Cards and labels use the same surfaces.
- Plan's "Full plan", "Import a plan", plan-check card and "Schedule settings" fold, Research's "relevant to your training", Onboarding's upload button: features the phone does not have (no text added).
- Tab bar is V1's (glass pill on web, plain bar in the preview).
- Fonts render through the browser in the preview; on iOS the bundled Instrument Sans is used.
