/* The web nav's own icons (index.html <nav>): 24px grid, 2px round-joined outline, drawn with the
   exact same paths so the phone's tab bar reads as the web's. Colour comes from the tab (currentColor). */
import Svg, { Circle, Path } from "react-native-svg";

export type NavIconName = "index" | "history" | "body" | "plan" | "research";
export function NavIcon({ name, color, size = 20 }: { name: NavIconName; color: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" testID={`nav-icon-${name}`} accessible={false}>
      {name === "index" ? <Path {...p} d="M13 3 6.4 13h4.6L9.3 21l8.3-11h-4.6L13 3Z" /> : null}
      {name === "history" ? <><Circle {...p} cx={12} cy={12} r={8.2} /><Path {...p} d="M12 8v4l3.3 2.2" /></> : null}
      {name === "body" ? <Path {...p} d="M3 12h3.4l1.8-5.2 3 10.4 2-8.6 1.3 3.4H21" /> : null}
      {name === "plan" ? <Path {...p} d="M8 7h12M4 7h.01M8 12h12M4 12h.01M8 17h9M4 17h.01" /> : null}
      {name === "research" ? <><Path {...p} d="M9.5 3h5M10 3v5.2L5.2 17.4A2 2 0 0 0 7 20.4h10a2 2 0 0 0 1.8-3L14 8.2V3" /><Path {...p} d="M7.4 14h9.2" /></> : null}
    </Svg>
  );
}

/* The web's Settings cog (index.html gearGlyph): 1.7 stroke. */
export function GearIcon({ color, size = 20 }: { color: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Circle {...p} cx={12} cy={12} r={3} />
      <Path {...p} d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </Svg>
  );
}
/* The arrow in the Start pill's dark disc. */
export function ArrowIcon({ color, size = 20 }: { color: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}><Path {...p} d="M5 12h14M13 6l6 6-6 6" /></Svg>;
}
