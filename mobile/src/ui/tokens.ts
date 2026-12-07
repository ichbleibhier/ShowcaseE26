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
export const R = { sm: 8, control: 12, card: 12, sheet: 22, pill: 999 } as const;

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
