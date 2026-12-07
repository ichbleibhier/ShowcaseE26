/* The app's colour and type. The first block is the web's own :root tokens (index.html), kept under their old
   names so every screen still renders; the blocks after it are the dark glass system (Phase A, docs/native/redesign/DIRECTION.md):
   depth layers, glass tints, text tiers, one accent family, and semantic colours that glow. */
export const C = {
  bg: "#0A0A0A", card: "#141416", slab: "#101012", card2: "#1C1C1F", line: "#2A2A2F", rule: "rgba(233,230,225,.13)",
  text: "#E9E6E1", dim: "#A9A9A9", faint: "#8E8E8E", ok: "#4a9358", warn: "#E8C547", bad: "#db6259",
  prism: ["#ff4f4f", "#ffb13b", "#ffe86b", "#5fe0ff", "#6f7dff", "#c86bff"] as const,
};

/* DEPTH: the screen is a near-black void with a faint blue-violet bloom (the hero's world); things sit on it in layers. */
export const DEPTH = {
  void: "#050506", base: "#0A0A0A", raised: "#101013", lifted: "#17171B", top: "#1F1F25",
  bloomA: "rgba(70,90,220,.16)", bloomB: "rgba(170,80,210,.10)",
} as const;

/* TEXT TIERS, measured on DEPTH.base and on a glass panel (about #1D1D21): ink1 13.5:1, ink2 7.1:1, ink3 5.1:1 on glass. All pass AA.
   ink4 is decoration and disabled text only (3.1:1): never a label someone must read. */
export const INK = { one: C.text, two: C.dim, three: C.faint, four: "#6A6A72", onLight: "#0A0A0A" } as const;

/* ACCENT: one family, the iridescent edge's cool end. Used for focus, selection tints, progress light. The prism itself is for rims only. */
export const ACCENT = {
  ink: "#A9BCFF", solid: "#7C93FF", soft: "rgba(124,147,255,.16)", line: "rgba(169,188,255,.42)", glow: "rgba(124,147,255,.5)",
} as const;

/* SEMANTIC: good / warn / bad. Each is a luminous ink with a faint fill, a rim and a glow, never a flat coral or olive slab. */
export const SEM = {
  good: { ink: "#7BE8C0", fill: "rgba(123,232,192,.12)", line: "rgba(123,232,192,.38)", glow: "rgba(123,232,192,.45)" },
  warn: { ink: "#FFD36B", fill: "rgba(255,211,107,.12)", line: "rgba(255,211,107,.38)", glow: "rgba(255,211,107,.42)" },
  bad: { ink: "#FF8A7E", fill: "rgba(255,138,126,.12)", line: "rgba(255,138,126,.40)", glow: "rgba(255,138,126,.45)" },
} as const;
export type Tone = "neutral" | "accent" | "good" | "warn" | "bad";
export const toneOf = (t: Tone) => t === "good" ? SEM.good : t === "warn" ? SEM.warn : t === "bad" ? SEM.bad
  : t === "accent" ? { ink: ACCENT.ink, fill: ACCENT.soft, line: ACCENT.line, glow: ACCENT.glow }
    : { ink: C.text, fill: "rgba(255,255,255,.06)", line: "rgba(255,255,255,.14)", glow: "rgba(255,255,255,.2)" };

/* GLASS: a frosted layer is blur + tint + a soft specular top edge + a faint lower edge + a little inner glow.
   `blur` names an intensity in tokens.BLUR; `tint` is laid over the blur. */
export const GLASS = {
  thin: { blur: "thin", tint: "rgba(255,255,255,.04)", border: "rgba(255,255,255,.09)" },
  regular: { blur: "regular", tint: "rgba(255,255,255,.06)", border: "rgba(255,255,255,.12)" },
  thick: { blur: "thick", tint: "rgba(24,24,30,.55)", border: "rgba(255,255,255,.16)" },
  pressed: "rgba(255,255,255,.11)",
  edgeTop: "rgba(255,255,255,.30)", edgeBottom: "rgba(255,255,255,.04)", innerGlow: "rgba(150,170,255,.07)",
  trackFill: "rgba(255,255,255,.07)", trackLine: "rgba(255,255,255,.10)",
  /* the highlight sweep laid over every panel's top third */
  sheen: ["rgba(255,255,255,.10)", "rgba(255,255,255,0)"] as const,
} as const;
export type GlassLevel = "thin" | "regular" | "thick";

/* ELEVATION: boxShadow strings (RN 0.88 takes CSS shadows). On black a shadow barely shows, so higher layers also carry a rim light. */
export const ELEV = {
  none: "0 0 0 rgba(0,0,0,0)",
  card: "0 10px 28px rgba(0,0,0,.45)",
  sheet: "0 -12px 40px rgba(0,0,0,.6)",
  float: "0 18px 44px rgba(0,0,0,.6), 0 0 0 0.5px rgba(255,255,255,.08)",
  glow: (c: string) => `0 0 18px ${c}`,
} as const;

import { FS, NUM } from "./tokens";
export const FONT = "InstrumentSans";

/* THE TYPE SCALE. Eight roles, each a size, a line-height (px, since RN wants px), a weight and a tracking:
   display 44 (the big number or the one headline), title 28, headline 20, body 16, callout 15, caption 13 (labels, lowercase as on the web),
   micro 11 (tab labels). `numeral` is the stat figure. Every number is tabular. Weights stay 400 or heavier under 18pt. */
export const TYPE = {
  display: { ...NUM, fontFamily: FONT, fontSize: FS.display, lineHeight: 46, fontWeight: "600" as const, letterSpacing: -1.8, color: C.text },
  numeral: { ...NUM, fontFamily: FONT, fontSize: 56, lineHeight: 56, fontWeight: "600" as const, letterSpacing: -2.4, color: C.text },
  title: { fontFamily: FONT, fontSize: 28, lineHeight: 32, fontWeight: "600" as const, letterSpacing: -0.8, color: C.text },
  headline: { fontFamily: FONT, fontSize: 20, lineHeight: 26, fontWeight: "600" as const, letterSpacing: -0.3, color: C.text },
  body: { ...NUM, fontFamily: FONT, fontSize: FS.body, lineHeight: 22, fontWeight: "400" as const, color: C.text },
  bodyStrong: { ...NUM, fontFamily: FONT, fontSize: FS.body, lineHeight: 22, fontWeight: "600" as const, color: C.text },
  callout: { ...NUM, fontFamily: FONT, fontSize: 15, lineHeight: 20, fontWeight: "400" as const, color: C.dim },
  caption: { ...NUM, fontFamily: FONT, fontSize: FS.small, lineHeight: 18, fontWeight: "500" as const, color: C.dim },
  micro: { fontFamily: FONT, fontSize: 11, lineHeight: 14, fontWeight: "500" as const, color: C.faint },
} as const;

/* The older names, kept so every screen still renders; they now point at the scale where they match. */
export const T = {
  hero: { ...NUM, fontFamily: FONT, fontSize: 64, fontWeight: "700" as const, letterSpacing: -4, color: C.text, lineHeight: 62 },
  h2: { ...NUM, fontFamily: FONT, fontSize: FS.title, fontWeight: "700" as const, letterSpacing: -0.6, color: C.text },
  body: { ...NUM, fontFamily: FONT, fontSize: FS.body, color: C.text, lineHeight: 22 },
  small: { ...NUM, fontFamily: FONT, fontSize: FS.small, color: C.dim, lineHeight: 18 },
  label: { fontFamily: FONT, fontSize: FS.meta, fontWeight: "600" as const, color: C.dim, letterSpacing: 0 },
};
