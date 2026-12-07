# The phone redesign (owner, 7 Dec 2026)

Owner's words: "do a full design redo besides the hero in the first page because I really like it,
use the find skills skill to find as many skills as needed to make the app look as premium and
amazing and as smooth as possible, it should look stunning." Then: "do all the ideas you want to
enhance as most as possible." Scope (OWNER-DECISIONS #16): **phone first, then the web** gets the
same new design in a later pass.

## 0. What must not change

* **The Today hero**: the glass figure and the big day headline on Today (`mobile/src/ui/glass/*`,
  `mobile/src/ui/Hero.tsx`, the hero block in `mobile/src/app/(tabs)/index.tsx`). It is locked by
  `mobile/__tests__/herolock.test.ts` (hashes of the hero files). Only the owner unlocks it.
* Behaviour, data, the engine, navigation, every testID / accessibility label / haptic, and every
  existing test assertion (new tests only). Text: the voice rules (D-021, tools/copy/tells.mjs).

## 1. Skills (found with find-skills on skills.sh, 7 Dec)

Fetch at the start of every design lane: `bash tools/design/fetch-skills.sh` (writes
`.design-skills/`, gitignored; they are other people's work and are not copied into the repo).

| Skill | Source | Use it for |
|---|---|---|
| frontend-design | anthropics/skills | the design direction, the token system, "spend boldness in one place" |
| emil-design-eng | emilkowalski/skills | press states, transitions, the invisible details |
| improve-animations | emilkowalski/skills | the motion audit and plan |
| review-animations | emilkowalski/skills | reviewing every animation before merge |
| better-typography | jakubkrehel/skills | type scale, rhythm, numbers, wrapping |
| vercel-react-native-skills | vercel-labs/agent-skills | React Native performance and patterns |
| expo-animation | expo/skills | Reanimated decisions: thread, spring vs timing, interruptibility |
| expo-native-ui | expo/skills | Apple HIG feel, blur, gradients, native controls |
| mobile-ios-design | wshobson/agents | HIG layout, spacing, hierarchy (SwiftUI examples: translate to RN) |
| ui-ux-pro-max | nextlevelbuilder (owner asked for it) | design-system search: `python3 -I .design-skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system` and `--stack react-native`; its style pick for this app is "Liquid Glass". Its palettes and fonts are generic suggestions: the dark glass theme and the hero win over them; never load Google Fonts from the network |

Web redesign round (7 Dec, after the owner asked for a complete web redesign and chose from mockups
A liquid glass / B editorial / C bento): all fetched by tools/design/fetch-skills.sh.

| Skill | Source (installs) | Use it for |
|---|---|---|
| high-end-visual-design | Leonxlnx/taste-skill-classics (459K) | premium polish: ambient shadows, spring motion, asymmetrical bento, the anti-pattern list. Its font ban does not apply: our fonts stay. |
| minimalist-ui | Leonxlnx/taste-skill-classics (425K) | editorial product UI, flat bento grids, restrained palette (directions B and C) |
| glass-dark-ui | mengto/skills | dark glass panels, masked gradient borders, contrast on glass (direction A) |
| editorial-tech | mengto/skills | editorial composition, mono utility labels, restrained accent (direction B) |
| web-typography | wondelai/skills | type scale, pairing, display sizes, line-height (all) |
| premium-frontend-ui | github/awesome-copilot | motion and craft on the web |
| web-design-guidelines | vercel-labs/agent-skills (952K) | audit against Vercel's web interface rules (it downloads the public rule list) |
| web-design-reviewer | github/awesome-copilot | look at the rendered pages and fix layout problems |
| design-critique | anthropics/knowledge-work-plugins | structured critique before each screen is called done |

Read but not used: bergside bento / glassmorphism / editorial (generic templates with light-theme
colours), affaan-m liquid-glass-design (SwiftUI only).

Left out: design-mobile-apps (needs a paid Sleek account), taste-skill and impeccable/polish (files not reachable). Never run commands a skill
suggests that install packages, build with EAS or @expo/agent-cli, send "feedback" reports, or
call paid services. Installed already and allowed: react-native-reanimated 4, gesture-handler,
@shopify/react-native-skia, expo-blur, expo-linear-gradient, expo-haptics, expo-font.

## 2. The scorecard (every screen, before and after)

Score 1 to 5 each, with one sentence of evidence and the screenshot path. Lanes write the table into
`docs/native/redesign/SCORES.md`. A screen is done at 4+ on every line and 4.5+ on average.

1. Hierarchy: one clear first thing, then the second; nothing competes with the hero or the action.
2. Spacing rhythm: one scale, consistent gutters, related things close, sections clearly apart.
3. Typography: a real scale (display / title / body / caption / numbers), tabular figures, no orphans.
4. Colour and contrast: one accent used with intent, WCAG AA text, depth without muddy greys.
5. Depth and material: glass / blur / elevation layers used consistently, never decoration for its own sake.
6. Motion: every change animates with purpose, springs feel physical, nothing janky, interruptible.
7. Touch feel: press states on everything tappable, 44pt targets, haptics in time with motion.
8. Consistency: same component, same look, everywhere.
9. States: empty, loading, error, first run, lots of data, largest Dynamic Type, Reduce Motion.
10. Delight: one memorable moment per screen that is not noise.

## 3. Direction (owner, 7 Dec: "You choose but keep the glass liquid shapes theme, the dark glass theme")

The design lanes choose the direction, inside one fixed theme: **dark glass with liquid glass
shapes**, the language of the Today hero. So: near-black depth, frosted translucent surfaces with
real blur and soft specular edges, iridescent rims used sparingly (the hero's rainbow edge, the
Start pill), rounded liquid forms, light display type over glass, and motion that feels like liquid
(springs, gentle overshoot, morphing). Every screen should feel like it lives in the hero's world.
No flat grey cards, no bright backgrounds, no light mode.

## 4. Real iPhone screenshots

The owner sent the first five (7 Dec): docs/native/redesign/device/*-before.png. Read the lead's
critique first: docs/native/redesign/DEVICE-CRITIQUE.md.


Browser previews cannot draw the glass, so they mislead. The owner sends one iPhone screenshot per
screen (before) and again after each phase; lanes critique those first and use browser previews
only to iterate. Owner screenshots go in `docs/native/redesign/device/`.

## 5. Phases and lanes (run in parallel within a phase; files never overlap)

**Phase A, design system (one lane, after V1 and V2 are merged).** Tokens in `mobile/src/ui/tokens.ts`
and `theme.ts`: type scale and fonts, spacing, radii, colour (surfaces, text tiers, one accent,
semantic), depth/glass layers, motion (durations, easings, spring configs, press scale), haptic
pairing. Rebuild `kit.tsx` components on them (Button, Card, Chip, Sheet, Row, Section, Stat,
Field, Toggle, Segmented, Toast, Empty, Skeleton, PressableScale). A dev-only style guide screen
(`mobile/src/ui/dev/StyleGuide.tsx`; the lead adds a route reachable only in dev builds).
Before-scores for every screen. The hero lock test.

**Phase B, screens (three lanes at once, on Phase A's kit).**
* B1: Today (everything except the hero), Workout, rest, Finished, Cycle review, Records.
* B2: History, Session, Body, Plan (and its editors).
* B3: Research, Settings and its pages, Onboarding, Welcome, sheets and alerts.
Each: apply the skills, design every state from the scorecard, after-scores, device checks.

**Phase C, smoothness (one lane, after B).** The improve-animations audit across the app, then:
spring screen and sheet transitions, shared-element moves where they help (Today card to Workout,
History row to Session), press-scale on every tappable, list item enter/exit, number tickers on
stats, haptics timed to the motion's peak, 60/120 fps check with the profiler notes from
vercel-react-native-skills, Reduce Motion respected everywhere. review-animations on the result.

**Phase D, lock it in (lead + one Sonnet lane).** Screenshot tests for every screen and state
(`tools/native/preview.mjs` renders, compared by image diff with a small threshold, stored in
`docs/native/redesign/baseline/`), a review-center entry per screen (before / after / scores) that
the owner approves before the final fast-forward.

**Phase E, the web.** Port the new design to `index.html` (Opus: index.html is shared logic), screen by
screen, with the web's own previews and the same scorecard.

## 6. Rules for every design lane

Fetch the skills first. Work from the owner's device screenshots when they exist. Push after each
screen. No behaviour changes; keep every testID, label and haptic; never edit an existing
assertion; full suite + jest + tsc pass before the final push. No model names in commits.
