# Look, lane V1: what matches the web and what still differs

Pairs are in `docs/native/look/<screen>-web.png` (tools/native/web-shots.mjs, 390x844) and `<screen>-phone.png`
(tools/native/preview.mjs, react-native-web in Chromium, 393x852). The phone shots are browser renders, not iPhone
screenshots: video, blur, fonts and Skia glass differ there. Screens: welcome, today, workout, finished, settings.
Cycle review was not shot (no web counterpart driven by the script).

## Done
- Tab bar: the web's floating pill (64 tall, round, faint fill and hairline), the web's five SVG icons (exact paths),
  lower-case labels, selected tab ink-filled with the prism edge. Order, names, haptic and VoiceOver reading kept.
- Today: lower-case "today" and date header, the web's cog icon, the Start pill (prism rim, arrow disc).
- Shared: card surface is the web's slab (#101012, 1px rule), section labels are sentence-case like the web's
  (no uppercase), prism Start pill in kit Button (`hero`, `block`) used on Welcome too.
- Settings: plain "‹ Today" back link; "More settings" as two-across tiles.

## Still differs
- Today: the web has no exercise-list card (it shows a sentence and Start); the phone keeps the list and its rows.
  The web's plate strip ("day 1 of 6") is the phone's CycleStrip lower down. Hero video does not render in the browser
  preview, so the hero band is blank there (it plays on iOS).
- Workout: the web opens with a preflight flow (energy, time); the phone has none, so no side-by-side of the
  logging screen at the same moment. The web's chip row (sets done, lifts, aim RPE), Gym mode/Less time/Voice tiles,
  "01" numbering and the "..." menu are not on the phone. Not restyled in this pass.
- Finished and cycle review: not restyled. The web's page is a gentler hero with four stat tiles; the phone shows the
  grade card and a part-by-part list.
- Welcome: the web is an account-creation form on a glass hero; the phone offers three choices (behaviour, not looks).
- Settings: the web tiles carry glyph discs, the phone tiles have none; the web hero word differs ("you").
- Not restyled: the web's blurred glass behind the tab bar (the bar sits in flow on a solid ground, so blur has nothing
  to show), the 0.94 press scale is kept.
- Limits that are iOS/RN only: backdrop blur on the pill, exact tracking of the web's display type.
