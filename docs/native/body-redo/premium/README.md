# Premium Body tab: P1, P2 and P3 (N3 and N4 combined)
Labels are burned into every PNG. P1.png is the full page, P1-top.png the first screen (852 pt, the dock floating), P2.png and P3.png the alternates, and compare.png shows all three. The sources are pN/index.html. Run `node build.js && node shoot.js` to regenerate them (393 pt at 2x, dark theme).

**Kept from earlier rounds:** the body title, the 9c tick ring (38 of 60 ticks = 63%) with G06-vibrant centred at 180 pt (obj/g06-vibrant.png, from claude/glass-shapes 03e1f0f), 63%, the line under it, the one button with the rainbow rim, and the real dock (from mobile/src/app/(tabs)/_layout.tsx: a 66 pt glass capsule with the web icons, 11 pt labels and a cream selected pill).
**From N3:** the three arc gauges and the sets-per-muscle bars beside the map. **From N4:** front and back maps in tall capsules, the muscle pills, and the weight and tiredness charts running edge to edge.

## The system
- **Tokens:** the phone's editorial tokens (mobile/src/ui/theme.ts E). Inks are #EBE6DC, #BDB7AC and #8C877E, hairlines are #262421, and the one accent is E.green #9FD8B8.
- **Map scale:** one hue family with three steps: ready #9FD8B8, recovering #62786C and needs rest #4A4641.
- **Type:** 56 / 34 / 22 / 17 / 15 / 13 / 11 with tabular numbers. Inter Display is used for numbers and headings, Instrument Sans for text.
- **Grid:** 8 pt, with 24 pt gutters and 56 pt between sections.
- **Charts:** no glow or gradient fills. A hairline grid is labelled on the left, there are only the end date labels, and one highlighted last point carries a direct label.
- **Story down the page:** how recovered am I → which muscles → what to train → trends.

## The three versions
- **P1, answer-led:** the gauges, then a zig-zag. The front capsule sits beside 5 rows (name, recovered % with a state dot, and a sets bar with a direct label), and the back capsule mirrors it. Then a big "your back and biceps are ready" statement with pills, then the trends.
- **P2, map-first:** the two capsules side by side and large, with the pills grouped under them ("needs rest" and "ready"). Then N3's half-bleed back map, where only the train-next muscles are lit, with the sets bars beside it. Then train next and the trends.
- **P3, question-led chapters:** numbered plain questions (01 to 04). It uses N4's three-column row (capsule, pill column, capsule), then the train-next pills and the sets bars, then the trends.

## Numbers
All numbers come from data.json (tools/body-redo/data.mjs on the 2026-11-17 fixture) and its bodyLog.
- **Recovery:** 8 of 19 muscles ready (85% or more). Five need rest: chest 20%, front shoulders 15%, triceps 12%, quads 31% and side shoulders 42%.
- **Tiredness:** 15 of 100. Over 7 days it ran 9, 12, 8, 6, 11, 15, 15.
- **Sets, last 7 days:** 70 in total. By muscle: chest 19, triceps 15, front shoulders 11, side shoulders 10, lats 9, traps 9, quads 8, biceps 8 (7.5), upper back 6, rear shoulders 4.
- **Weight:** 139.8 lb latest (oct 17), up 1.8 lb since sep 17 (four weigh-ins).
- **Workouts:** 2 this week (Sun legs a, Mon push b) of the 6-day split.
- **Next workout:** pull b is next, because the last session was push b. Its muscles (upper back, rear shoulders, biceps) are at 100%.
