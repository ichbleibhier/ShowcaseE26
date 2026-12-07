# Design pass (lane L8)

Looks only. No behaviour, navigation, data, text, testID, accessibilityLabel/Role or haptic changed.
Reference: the web app's tokens (index.html `:root`, `.btn`, `.card`, `--r-*`, `--fs-*`, glass/tokens.css).

## Where the shared values live
`mobile/src/ui/tokens.ts` (new): `SP` (4/8/12/16/20/24/32/40 spacing), `GUTTER` (16), `PAGE_BOTTOM`,
`R` (radii: control 12, card 12, sm 8, sheet 22, pill 999), `FS` (type sizes), `HIT`/`BTN_HEIGHT`,
`NUM` (tabular figures), `DANGER_INK`. Colours stay in `theme.ts` (already the web's tokens).
`kit.tsx` (Card, Button, Row, Label) and `theme.ts` (`T`) now read them, and a sweep moved 39 screen/component files from one-off
numbers to the tokens (off-scale 5/6/10/14 snapped to the nearest step). `__tests__/design.test.tsx` guards it.

## What changed, app-wide
* **Buttons**: radius 12 (was a 25 pill), min height 48, label 16/600 (was 17/700): the web's `.btn`. Danger is red-inked
  (`#FF7A6E`) with a tinted border (was cream text). Two hand-copied buttons (Settings key toggle, Report a problem) now match the kit.
* **Cards**: radius 12 (was 18), same padding; Research paper cards and Body/Onboarding tiles (16/18) share the card radius.
* **Chips and circles** (filters, options, set tick, gear): true pills (999) instead of 22, so large text never makes a lozenge.
* **Gutter**: page-level text (Records, Session detail, Finished, Rest day, Body title) sat at 20 while cards sat at 16; all start on 16 now.
* **Numbers**: tabular figures on all body/small/title/hero text and the set inputs, so weights, reps and times line up in columns.
* **Error text**: `DANGER_INK` (6.6:1 on the dark card) instead of the plain red (4.2:1).
* **Reduced motion / Dynamic Type**: nothing animated added; only minHeight is used, no fixed heights added.

## Per screen (before → after in docs/native/design/)
| Screen | Change |
|---|---|
| Today | card radius 12, row spacing on the 12 step, tabular set/rep column, button 12-radius |
| History | filter chips pills, search/Records buttons 48 high, gutter 16 |
| Body | title aligned to the 16 gutter, tile radius = card, tabular figures |
| Plan | buttons and rows on the new radius and spacing |
| Research | chips pills, paper cards 12, error card spacing |
| Settings | key-toggle and Report-problem buttons match the kit, card radius |
| Workout | set inputs radius, tabular figures, spacing on the scale |
| Finished | gutter 16, grade rows spaced on 12 |
| Records | gutter 16 on headings/notes, search field radius |
| Session | gutter and back-button radius |
| Onboarding / Welcome | buttons 12-radius, error ink |
| Cycle review | pills/buttons on tokens (the preview route lands on Today: see below) |

Images: `before-*.png` / `after-*.png` for today, history, body, plan, research, settings, workout, finished, records,
onboarding, welcome. `*-cycle-review.png` shows Today because the screen is only reachable at the end of a cycle.
They are browser previews (react-native-web), not iPhone screenshots. Reproduce:
`cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir .expo-export/web`, then
`PREFIX=after node tools/native/design-shots.mjs`.

## Skills used
The lead asked for design-critique skills. `SearchSkills` ("design review", "UI critique", "typography", "mobile design", "react native styling",
"spacing") returned nothing, and `ListSkills` found no design-review skill enabled; nothing was installed. The one design skill
available in this session, `artifact-design` (written for web pages, not React Native), was loaded after the first styling pass and used as a checklist
against the before/after previews. What it changed or confirmed: tabular figures wherever digits line up in columns (already added);
repeated elements share edges and padding (one gutter, one card and control radius); neutrals chosen deliberately (kept the web's graphite tokens);
errors and danger text lifted to a contrast that reads on the dark cards. The critique was made by looking at the browser previews, not by a
separate review tool. Not fixed because it is copy or data, not looks: the Body tiles that show a bare "," when a value is empty.
