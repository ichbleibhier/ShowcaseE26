/* ONE PLACE for the phone's layout values (design pass, lane L8). Colours and type live in
   theme.ts (the web's :root tokens); this file holds the rest, taken from the web's own scale
   (index.html --r-*, --fs-*, .btn, .card, glass/tokens.css) so the two apps match.
   Screens use these names instead of one-off numbers. Looks only: nothing here changes behaviour. */

/* Spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40. Off-scale values (5, 6, 10, 14) snap to a step. */
export const SP = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 40 } as const;
/* Screen gutter: cards, section labels, buttons and plain text all start on this edge. */
export const GUTTER = SP.lg;
/* Room under the last thing on a scrolling screen. */
export const PAGE_BOTTOM = SP.huge;

/* Corner radii. Cards and controls are the web's 12 (.card, .btn); chips and anything whose
   radius would exceed half its height are pills (a pill, not 22, so large text never turns it into a lozenge). */
export const R = { sm: 8, control: 12, card: 12, sheet: 22, pill: 999,
  /* the liquid forms (Phase A): glass panels, inner tiles and sheets are rounder than the web's 12 */
  inner: 16, glass: 24, panel: 28, sheetTop: 32 } as const;

/* Type sizes (web --fs-*): caption 12, small 13, meta 14, body 16, strong 17, title 22, big 26, display 44. */
export const FS = { caption: 12, small: 13, meta: 14, body: 16, strong: 17, title: 22, big: 26, display: 44 } as const;

/* Touch targets (Apple HIG 44 pt); buttons are the web's 48. Always minHeight, never height, so Dynamic Type can grow them. */
export const HIT = 44;
export const BTN_HEIGHT = 48;

/* Figures line up in columns: tabular numerals on every number. */
export const NUM = { fontVariant: ["tabular-nums"] as ("tabular-nums")[] };

/* Hairline frames on cards and rows. */
export const HAIR = 0.5;

/* Danger ink: the web's #FF7A6E (6.6:1 on the dark tints; the plain red is 4.2). */
export const DANGER_INK = "#FF7A6E";

/* The web's floating tab bar (index.html nav): 64 tall pill (radius 32), 16 in from the sides, 22 above the bottom,
   6 inside padding, 2 between tabs, 52 tall segments (radius 26), 1.5 prism edge on the selected one. */
export const NAV = { height: 64, radius: 32, inset: 16, lift: 22, padX: 6, gap: 2, seg: 52, segRadius: 26, edge: 1.5, top: 10 } as const;


/* ---------------------------------------------------------------------------------------------
   PHASE A (redesign): the dark glass system. Pure data, no React, so tests and the style guide read it.
   docs/native/redesign/DIRECTION.md says why each value is what it is. */

/* Vertical rhythm: related things close, sections clearly apart. Screens use these, not raw numbers. */
export const GAP = { tight: SP.sm, group: SP.lg, section: SP.xxxl, block: SP.huge } as const;

/* Glass layers (expo-blur BlurView intensity 0..100, tint "dark"). Blur is never animated: crossfade a static layer. */
export const BLUR = { thin: 18, regular: 34, thick: 56 } as const;

/* The bottom inset every tab screen uses: the floating tab bar (top padding + pill + lift or the home-indicator,
   whichever is taller) plus a breath. The bar overlays the screen, so content must stop above it. */
export const TAB_BREATH = SP.xl;
export const tabBarHeight = (safeBottom: number): number => NAV.top + NAV.height + Math.max(safeBottom, NAV.lift);
export const tabInset = (safeBottom: number): number => tabBarHeight(safeBottom) + TAB_BREATH;

/* Motion. Springs use Apple's two designer numbers (duration ms, dampingRatio), the form Reanimated 4 takes.
   Easings are cubic-bezier control points (never ease-in on UI). Durations: press 100-150, small 150-250,
   sheet ~400. See motion.ts for the Reanimated forms and the Reduce Motion rule. */
export const MOTION = {
  dur: { press: 120, fast: 160, base: 220, slow: 320, sheet: 400, shimmer: 1400 },
  ease: { out: [0.23, 1, 0.32, 1], inOut: [0.77, 0, 0.175, 1], sheet: [0.32, 0.72, 0, 1] },
  spring: {
    settle: { duration: 400, dampingRatio: 1 },      /* no overshoot: values, bars, fills */
    liquid: { duration: 480, dampingRatio: 0.78 },   /* a little overshoot: the segmented thumb, toggles, sheets landing */
    snap: { duration: 280, dampingRatio: 0.85 },     /* press release */
    sheet: { duration: 380, dampingRatio: 0.82 },
  },
  press: { scale: 0.97, rowScale: 1, dim: 0.88, inMs: 110, outMs: 200 },
  stagger: 40,
} as const;

/* Which buzz goes with which motion (lib/haptics names). The buzz fires on the same frame as the press-in or the
   commit it belongs to, once per action, and never alone: the visual stands by itself. */
export const HAPTIC_FOR = {
  button: "tap", primary: "press", danger: "warn", segment: "select", chip: "select", toggle: "select",
  tab: "select", sheetOpen: "none", sheetClose: "none", row: "none", success: "success",
} as const;
export type FeelKind = "tap" | "press" | "warn" | "select" | "success" | "none";

/* Icon sizes (one stroke weight per layer) */
export const ICON = { sm: 16, md: 20, lg: 24 } as const;


/* ---------------------------------------------------------------------------------------------
   EDITORIAL (owner decisions 16-18). New values for the restyled screens; the blocks above stay as they were for Today. */

/* Editorial layout: a wider page gutter, hairline rows, a big gap between a screen head and its first row. */
export const ED = { gutter: 22, rowPad: 15, headGap: 28, section: 44, hair: 1, capsule: 66, capsuleRadius: 33, capsulePad: 6, capsuleLift: 18 } as const;

/* Editorial motion: springs, a firm press-scale, a staggered entrance, counting numbers.
   Reduce Motion: fades only, no count (anim.ts reads these through useEditorialMotion). */
export const EMOTION = {
  spring: {
    press: { duration: 260, dampingRatio: 0.72 },   /* press release: a clear little bounce */
    enter: { duration: 520, dampingRatio: 0.86 },   /* a screen's pieces arriving */
    liquid: { duration: 560, dampingRatio: 0.74 },  /* the tab pill moving, a thumb */
  },
  press: { scale: 0.955, inMs: 90 },
  stagger: 55,
  staggerCap: 7,
  rise: 18,
  count: { ms: 900, ease: [0.16, 1, 0.3, 1] },
  fade: 180,
} as const;

/* The tab bar's tabs, in order: lowercase labels. Settings is not a tab (the gear on Today). */
export const TAB_LABELS = { index: "today", history: "history", body: "body", plan: "plan", research: "research" } as const;

/* The editorial bottom inset: the floating capsule plus a breath. */
export const edTabBarHeight = (safeBottom: number): number => ED.capsule + Math.max(safeBottom, ED.capsuleLift) + SP.md;
