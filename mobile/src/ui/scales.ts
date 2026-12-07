/* THE LUMINOUS SCALES (lane RB2). The History heat grid and the Body muscle bands used the web's olive, mustard and
   grey. On black those read as mud. These scales are built only from the tokens (ACCENT, SEM, GLASS, INK): a lit cell is
   ACCENT light that brightens with effort and carries a soft glow; a good / warn / bad band is the SEM ink with its
   own fill, rim and glow. Nothing here is a one-off hex: every colour is read from theme.ts and mixed.
   Pure functions, no React: the screens pick the colour, the kit draws it. */
import { ACCENT, E, GLASS, INK, SEM, type Tone } from "./theme";

type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r},${g},${b},${Math.round(a * 1000) / 1000})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
const clamp01 = (n: number) => Math.max(0, Math.min(1, isFinite(n) ? n : 0));

const ACC_LO = hex(ACCENT.solid), ACC_HI = hex(ACCENT.ink), CREAM = hex(INK.one);

/* ---------------------------------------------------------------------------------------- HEAT GRID (History) */
/* A trained day, `a` = its volume against the busiest day (0..1). Light grows with effort: a dim ice-violet glass at the
   low end, a bright ice cell with a halo at the top. `glow` is a CSS box-shadow ("" when the cell is too quiet to glow). */
export function heatLit(a: number): { bg: string; edge: string; glow: string } {
  const t = clamp01(a);
  const body = mix(ACC_LO, t > 0.7 ? mix(ACC_HI, CREAM, (t - 0.7) / 0.3 * 0.55) : ACC_HI, t);
  return {
    bg: rgba(body, 0.34 + 0.66 * t),
    edge: rgba(ACC_HI, 0.25 + 0.5 * t),
    glow: t > 0.35 ? `0 0 ${Math.round(5 + 9 * t)}px ${rgba(ACC_LO, 0.25 + 0.5 * t)}` : "",
  };
}
/* the quiet cells of the grid */
export const HEAT = {
  rest: { bg: "rgba(255,255,255,.13)", edge: GLASS.trackLine },        // a logged rest day: dim glass, filled
  none: { bg: "rgba(255,255,255,.045)", edge: "rgba(255,255,255,0)" }, // nothing logged: the faintest tile
  ahead: { bg: "rgba(255,255,255,0)", edge: "rgba(255,255,255,.07)" }, // still to come
  missed: { bg: "rgba(255,255,255,0)", edge: "rgba(255,255,255,.34)" }, // a skipped session: dashed outline
} as const;
/* the four steps the legend shows between "less" and "more" */
export const HEAT_STEPS = [0.2, 0.45, 0.72, 1] as const;

/* ---------------------------------------------------------------------------------------- MUSCLE BANDS (Body) */
/* The four zones of a muscle's weekly volume: under MEV, in range (MEV to MAV), high (MAV to MRV), past MRV. `queued`
   is volume still to come this cycle (ACCENT: it is a plan, not a result). */
export type Band = "under" | "optimal" | "high" | "over" | "queued" | "none";
const NEUTRAL = { ink: INK.two, fill: "rgba(255,255,255,.06)", line: "rgba(255,255,255,.14)", glow: "rgba(255,255,255,.12)" };
export const BAND_TONE: Record<Band, Tone> = { under: "neutral", optimal: "good", high: "warn", over: "bad", queued: "accent", none: "neutral" };
export const bandInk = (b: Band | string): string => {
  const t = BAND_TONE[b as Band] || "neutral";
  return t === "good" ? SEM.good.ink : t === "warn" ? SEM.warn.ink : t === "bad" ? SEM.bad.ink : t === "accent" ? ACCENT.ink : INK.two;
};
/* the track under a muscle's bar, one soft wash per zone (zone fills are the SEM fills, brighter than before so they read on glass) */
export const BAND_ZONE = {
  under: "rgba(255,255,255,.07)",
  optimal: "rgba(123,232,192,.20)",
  high: "rgba(255,211,107,.20)",
  over: "rgba(255,138,126,.24)",
} as const;
export const BAND_ZONE_TONE = { optimal: SEM.good, high: SEM.warn, over: SEM.bad } as const;
/* what each band means, in the legend's own words (the same four everywhere the map is drawn) */
export const BAND_LEGEND: { band: Band; label: string }[] = [
  { band: "under", label: "below range" }, { band: "optimal", label: "in range" },
  { band: "high", label: "high" }, { band: "over", label: "past it" },
];
export const toneStyle = (t: Tone) => t === "good" ? SEM.good : t === "warn" ? SEM.warn : t === "bad" ? SEM.bad
  : t === "accent" ? { ink: ACCENT.ink, fill: ACCENT.soft, line: ACCENT.line, glow: ACCENT.glow } : NEUTRAL;

/* ---------------------------------------------------------------------------------------- ENGINE HEX TO TONE */
/* The engine hands back the web's colours as hex (the status dot, the recovery tiles' ramp). Name the colour's family and
   draw it in the matching luminous tone, so no olive or brown ever reaches the screen. */
export function toneOfColor(c: string | undefined): Tone {
  if (!c || !/^#[0-9a-f]{6}$/i.test(c)) return "neutral";
  const [r, g, b] = hex(c);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx - mn < 28) return "neutral";
  if (r >= g && r >= b) return g > r * 0.62 ? "warn" : "bad";  // red-to-orange family is bad, yellow-gold is warn
  if (g >= r && g >= b) return r > g * 0.8 ? "warn" : "good";
  return "accent";
}
/* the web's grade colour ramp, as a tone: under 60% bad, to 90% warn, from there good */
export const gradeTone = (pct: number): Tone => { const p = clamp01(pct); return p < 0.6 ? "bad" : p < 0.9 ? "warn" : "good"; };

/* ---------------------------------------------------------------------------------------- EDITORIAL BANDS (Body, lane RP2) */
/* The muscle bands in the editorial look: no glow, no hue except the one danger ink. In range reads brightest cream, below range
   is muted, high is the secondary ink, past the range is the coral. Zones under the bar are flat steps of the surface. */
export const ebandInk = (b: Band | string): string =>
  b === "optimal" ? E.ink : b === "high" ? E.ink2 : b === "over" ? E.danger : b === "queued" ? E.ink2 : E.ink3;
export const ebandZone = { under: "#161513", optimal: "#262421", high: "#1d1c1a", over: "rgba(255,122,110,.18)" } as const;
