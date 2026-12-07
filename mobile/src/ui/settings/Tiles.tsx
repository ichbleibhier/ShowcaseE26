/* The web's Settings landing (index.html setGroups, setTileHTML): two-across tiles, each a line icon,
   the name in bold and one dim line under it. The icons are the web's own paths (ICON.*, 1.7 stroke). */
import Svg, { Circle, Path } from "react-native-svg";
import { StyleSheet, Text, View } from "react-native";
import { ACCENT, C, TYPE } from "../theme";
import { GlassCard, PressableScale } from "../kit";
import { joinLabel } from "../a11y";
import { R, SP } from "../tokens";

export type SetIcon = "repeat" | "timer" | "barbell" | "life" | "book";
export function SetGlyph({ name, color = C.text, size = 20 }: { name: SetIcon; color?: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {name === "timer" ? <><Circle {...p} cx={12} cy={13} r={8} /><Path {...p} d="M12 9v4l2.5 2M9 2h6" /></> : null}
      {name === "barbell" ? <Path {...p} d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12" /> : null}
      {name === "book" ? <Path {...p} d="M6 4h12v16l-6-3.4L6 20Z" /> : null}
      {name === "life" ? <><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.4" /><Path {...p} d="M12 17h.01" /></> : null}
      {name === "repeat" ? <><Path {...p} d="M4 9V8a3 3 0 0 1 3-3h13M17 2l3 3-3 3" /><Path {...p} d="M20 15v1a3 3 0 0 1-3 3H4M7 22l-3-3 3-3" /></> : null}
    </Svg>
  );
}
export function Tile({ testID, icon, title, sub, hint, wide, onPress }: { testID: string; icon: SetIcon; title: string; sub: string; hint?: string; wide?: boolean; onPress: () => void }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={joinLabel([title, sub])} accessibilityHint={hint} onPress={onPress} feel="tap"
      style={{ flexGrow: 1, flexBasis: wide ? "100%" : "45%" }} contentStyle={{ flex: 1 }}>
      <GlassCard blur={false} bare pad={SP.lg} style={{ minHeight: 132, flex: 1 }}>
        <View accessible={false} style={s.disc}><SetGlyph name={icon} color={ACCENT.ink} /></View>
        <Text style={[TYPE.bodyStrong, { marginTop: SP.md }]}>{title}</Text>
        <Text style={[TYPE.caption, { marginTop: SP.xs }]} numberOfLines={2}>{sub}</Text>
      </GlassCard>
    </PressableScale>
  );
}
const s = StyleSheet.create({
  disc: { width: 40, height: 40, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: ACCENT.soft, borderWidth: StyleSheet.hairlineWidth, borderColor: ACCENT.line },
});
