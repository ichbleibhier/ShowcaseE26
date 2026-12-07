# Design direction: dark glass, liquid forms (Phase A)

Owner, 7 Dec: "keep the glass liquid shapes theme, the dark glass theme". The Today hero (the cream
headline, the glass capsule with its rainbow edge, the day pills) is the reference and is locked.
Everything else is built to feel like it lives in that world.

## The system in words

**Depth.** The screen is a near-black void (`DEPTH.base` #0A0A0A) with a faint blue-violet bloom, the
colour the hero's glass throws. Four steps lift from it (`raised`, `lifted`, `top`). Never a grey slab:
a surface is either the void, or glass over it.

**Glass.** A panel is four things in order: a real blur (expo-blur, three strengths), a faint white tint,
a soft specular edge along the top (bright) fading to a faint edge along the bottom, and a sheen over
the top third. A little cool inner glow keeps it from reading as grey. Blur strengths: thin 18 for
chips and tracks, regular 34 for cards, thick 56 for the tab bar and sheets. Blur is never animated; a
static layer crossfades.

**One rim.** The hero's rainbow edge (`C.prism`) is used sparingly: the selected tab, the Start pill, the
segmented thumb. Everything else gets the quiet white specular edge. If every control has a rainbow,
none does.

**Liquid forms.** Rounded generously: glass panels 24, inner tiles 16, sheets 32 on top, controls and
chips are full pills. Corners are continuous (`borderCurve: "continuous"`). Nothing has a sharp corner or a
hard 1px grey outline.

**Type.** One face (Instrument Sans), light on dark. Display and numerals are large with tight tracking
and tabular figures; labels are small lowercase (as on the web). Hierarchy comes from size and
brightness (three text tiers), not from many weights. Weight 400+ under 18pt.

**Colour.** Cream text on black, plus **one accent family**: the cool end of the rim (ice-violet
`ACCENT`). Semantic colours (good mint, warn amber, bad coral) are luminous: bright ink, a faint tinted
fill, a rim and a glow. No flat olive, mustard or brown slabs.

**Motion.** Liquid: springs with a little overshoot where something lands (thumb, toggle, sheet), no
overshoot for values and bars. Press-in scales to 0.97 in about 110 ms and springs back; the buzz fires
with the press-in. Reduce Motion drops movement and scale, keeps short opacity fades. Tab switches do not
slide. UI under 300 ms except sheets and toasts (~400 ms).

**Restraint.** The boldness is spent on the hero and on one moment per screen (the big History number, the
finish celebration). The rest is quiet.

## Token table (mobile/src/ui/tokens.ts, theme.ts)

| Group | Token | Value |
|---|---|---|
| Spacing | `SP` xs..huge | 4 8 12 16 20 24 32 40 |
| Rhythm | `GAP` tight / group / section / block | 8 / 16 / 32 / 40 |
| Gutter | `GUTTER` | 16 |
| Radii | `R` sm / control / card (legacy) | 8 / 12 / 12 |
| | `R` inner / glass / panel / sheetTop / pill | 16 / 24 / 28 / 32 / 999 |
| Depth | `DEPTH` void / base / raised / lifted / top | #050506 #0A0A0A #101013 #17171B #1F1F25 |
| Text | `INK` one / two / three | #E9E6E1 (13.5:1) / #A9A9A9 (7.1:1) / #8E8E8E (5.1:1) on glass; `four` #6A6A72 (3.1:1) decoration only |
| Accent | `ACCENT` ink / solid / soft / line | #A9BCFF / #7C93FF / 16% / 42% |
| Semantic | `SEM.good/warn/bad` ink | #7BE8C0 / #FFD36B / #FF8A7E, each with fill, line, glow |
| Glass | `GLASS` thin / regular / thick | blur 18 / 34 / 56; tint 4% / 6% / 55% dark; border 9% / 12% / 16% white |
| | specular | top edge 30% white, bottom 4%, inner glow 7% cool, sheen 10% to 0 |
| Elevation | `ELEV` card / sheet / float / glow(c) | CSS box-shadows; higher layers add a rim light |
| Type | `TYPE` display / numeral / title / headline | 44/46, 56/56, 28/32, 20/26; weight 600, tight tracking |
| | `TYPE` body / bodyStrong / callout / caption / micro | 16/22, 16/22 600, 15/20, 13/18 500, 11/14 |
| Motion durations | `MOTION.dur` press / fast / base / slow / sheet | 120 / 160 / 220 / 320 / 400 ms |
| Easing | `MOTION.ease` out / inOut / sheet | (.23,1,.32,1) / (.77,0,.175,1) / (.32,.72,0,1) |
| Springs | `MOTION.spring` settle / liquid / snap / sheet | 400 ms ratio 1 / 480 ms .78 / 280 ms .85 / 380 ms .82 |
| Press | `MOTION.press` | scale .97, rows 1 (background highlight), in 110 ms, out spring |
| Haptics | `HAPTIC_FOR` | button tap, primary press, danger warn, segment/chip/toggle/tab select, sheets none |
| Touch | `HIT`, `BTN_HEIGHT` | 44, 48 (minHeight, so Dynamic Type can grow them) |
| Tab bar | `tabInset(safeBottom)` | bar height + max(safe area, 22) + 20: the one bottom inset every tab screen uses |

## What the skills changed

* frontend-design: spend boldness in one place (hero and one moment per screen); no all-caps tracked
  labels (labels stay lowercase), no decorative eyebrows.
* emil-design-eng / expo-animation: press feedback 0.97 on a spring, nothing from scale(0), strong
  ease-out, springs where a finger or a landing is involved, transform and opacity only, never animate
  blur intensity, haptic on the same frame, Reduce Motion fewer-not-zero.
* better-typography: real scale with semantic names, unitless-feeling line heights per role, tabular
  figures on every number, weights 400+ under 18pt.
* expo-native-ui / mobile-ios-design: continuous corners, CSS boxShadow, safe area, Dynamic Type
  (minHeight, never height), 44pt targets.
* ui-ux-pro-max picked "Liquid Glass" for this app; its generic palette (stone and gold) and fonts
  (Cormorant, Montserrat, from the network) are not used: the hero and the dark glass theme win.
