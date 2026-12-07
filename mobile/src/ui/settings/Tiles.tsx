/* The web's Settings landing (index.html setGroups, setTileHTML): two-across tiles, each a line icon,
   the name in bold and one dim line under it. The icons are the web's own paths (ICON.*, 1.7 stroke). */
import Svg, { Circle, Path } from "react-native-svg";
import { StyleSheet, Text, View } from "react-native";
import { E, ETYPE } from "../theme";
import { PressableScale } from "../kit";
import { joinLabel } from "../a11y";
import { ED, SP } from "../tokens";

export type SetIcon = "repeat" | "timer" | "barbell" | "life" | "book";
export function SetGlyph({ name, color = E.ink, size = 20 }: { name: SetIcon; color?: string; size?: number }) {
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
/* A settings row (was a tile): the name on the left, what it is set to NOW on the right, a hairline under it. No icon disc, no card.
   One button read "name, value". The icon prop is kept so callers do not change; it is not drawn. */
export function Tile({ testID, title, sub, hint, onPress, last }: { testID: string; icon?: SetIcon; title: string; sub: string; hint?: string; wide?: boolean; onPress: () => void; last?: boolean }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={joinLabel([title, sub])} accessibilityHint={hint} onPress={onPress} feel="tap"
      scale={false}>
      <View style={[s.row, last && { borderBottomWidth: 0 }]}>
        <Text style={[ETYPE.bodyStrong, { flexShrink: 1 }]}>{title}</Text>
        <Text style={[ETYPE.callout, s.val]} numberOfLines={2}>{sub}</Text>
        <Text accessible={false} style={s.chev}>›</Text>
      </View>
    </PressableScale>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: ED.rowPad, marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  val: { flex: 1, textAlign: "right", marginLeft: SP.md },
  chev: { ...ETYPE.body, color: E.ink3, marginLeft: SP.sm },
});
