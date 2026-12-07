/* The web's data for the lists screens (W, gradeInk, DAY_COLORS, Face). The surfaces (WebCard, PageLabel, CardLabel,
   PillButton, Seg, Chip) moved onto the dark glass kit in redesign Phase A (ui/kit.tsx) and are re-exported below, so
   every import from here keeps working. Looks only: no logic here. */

export const W = {
  slab: "#101012", frame: "rgba(233,230,225,.13)", line: "rgba(255,255,255,.10)", ink2: "#A9A9A9", ink3: "#8E8E8E",
  chip: "rgba(255,255,255,.04)", ok: "#4a9358", okSoft: "rgba(74,147,88,.09)", okLine: "rgba(74,147,88,.4)",
} as const;

/* ONE SOURCE (redesign Phase A): the surfaces below now live in ui/kit.tsx as dark glass. These names stay exported
   so every screen that imports them keeps working; the data (W, gradeInk, DAY_COLORS, Face) stays here. */
export { WebCard, PageLabel, CardLabel, PillButton, Segmented as Seg, Chip } from "../kit";

/* the web's gradeColor ramp (index.html 59909): red under 60%, gold at 75%, sage from 90% */
const RAMP: [number, [number, number, number]][] = [[0, [0xc9, 0x67, 0x5f]], [.6, [0xc9, 0x67, 0x5f]], [.75, [0xd9, 0xb9, 0x4a]], [.9, [0x6e, 0x8f, 0x84]], [1, [0x6e, 0x8f, 0x84]]];
export function gradeInk(pct: number): string {
  const p = Math.max(0, Math.min(1, pct || 0));
  for (let i = 1; i < RAMP.length; i++) {
    if (p <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], t = b === a ? 0 : (p - a) / (b - a);
      return "#" + ca.map((v, k) => Math.round(v + (cb[k] - v) * t).toString(16).padStart(2, "0")).join("");
    }
  }
  return "#6e8f84";
}
/* the rotation colours, in the order the split's days take them. Luminous (redesign RB2): built from the tokens (the
   prism's cool and warm stops, ACCENT, SEM) so a day dot glows on glass instead of the web's flat coral and olive. Eight
   slots; neighbours are far apart in hue so two days in a row never look alike. */
import { ACCENT, C, SEM } from "../theme";
export const DAY_COLORS = [C.prism[3], SEM.warn.ink, ACCENT.ink, SEM.good.ink, C.prism[5], SEM.bad.ink, C.prism[1], C.prism[4]];

/* index.html faceIcon: a round face whose mouth deepens with the feel (1-5) */
import Svg, { Circle, Path } from "react-native-svg";
export function Face({ n, size = 16, color = W.ink2 }: { n: number; size?: number; color?: string }) {
  const i = Math.max(1, Math.min(5, Math.round(n) || 3)) - 1;
  const mouth = ["M8.2 16.2Q12 13.2 15.8 16.2", "M8.4 15.6Q12 14.2 15.6 15.6", "M8.4 14.8H15.6", "M8.4 14Q12 16.6 15.6 14", "M8 13.6Q12 18 16 13.6"][i];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx="12" cy="12" r="9.2" />
      {i >= 4 ? <><Path d="M7.7 10.4Q9.1 8.9 10.5 10.4" /><Path d="M13.5 10.4Q14.9 8.9 16.3 10.4" /></>
        : <><Circle cx="9.1" cy="10" r="1.15" fill={color} stroke="none" /><Circle cx="14.9" cy="10" r="1.15" fill={color} stroke="none" /></>}
      <Path d={mouth} />
    </Svg>);
}
