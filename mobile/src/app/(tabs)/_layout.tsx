import * as buzz from "../../lib/haptics";
import { Tabs } from "expo-router/tabs";
import type { BottomTabBarProps } from "expo-router/tabs";
import { LinearGradient } from "expo-linear-gradient";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { StyleSheet } from "react-native";
import { C, DEPTH, ELEV, FONT, GLASS } from "../../ui/theme";
import { PressableScale } from "../../ui/kit";
import { BLUR, NAV } from "../../ui/tokens";
import { NavIcon, type NavIconName } from "../../ui/NavIcons";

/* THE WEB'S TAB BAR (index.html nav) in dark glass (redesign Phase A): a floating pill, 16 in from the sides, 64 tall,
   fully round: thick blur, a faint tint, a soft specular top edge; each tab is an icon over a lower-case label; the selected
   tab is an ink-filled segment with the prism edge and dark ink. It OVERLAYS the screen (content scrolls under the glass);
   every tab screen pads its bottom with useTabInset() (ui/inset.ts). Looks only. */
const PRISM = ["#ff4f4f", "#ffb13b", "#ffe86b", "#5fe0ff", "#6f7dff", "#c86bff"] as const;
function PillBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const pad = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: NAV.inset, paddingTop: NAV.top, paddingBottom: Math.max(pad.bottom, NAV.lift) }}>
      {/* a soft fade so the last line of content never collides with the pill's edge */}
      <LinearGradient pointerEvents="none" colors={["rgba(10,10,10,0)", DEPTH.base] as any} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
      <View accessibilityRole="tablist" style={{ minHeight: NAV.height, borderRadius: NAV.radius, overflow: "hidden", borderCurve: "continuous",
        borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.thick.border, boxShadow: ELEV.float, flexDirection: "row", alignItems: "center", paddingHorizontal: NAV.padX, gap: NAV.gap }}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: GLASS.thick.tint }]} />
        <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"] as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ position: "absolute", top: 0, left: NAV.radius, right: NAV.radius, height: 1 }} />
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const o = descriptors[route.key].options;
          const label = typeof o.title === "string" ? o.title : route.name;
          const ink = focused ? C.bg : C.faint;
          const press = () => {
            const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          const inner = (
            <View style={{ alignItems: "center", justifyContent: "center", gap: NAV.gap, minHeight: focused ? NAV.seg - NAV.edge * 2 : NAV.seg, paddingHorizontal: NAV.gap, borderRadius: NAV.segRadius - NAV.edge,
              backgroundColor: focused ? C.text : "transparent" }}>
              <NavIcon name={route.name as NavIconName} color={ink} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} allowFontScaling
                style={{ fontFamily: FONT, fontSize: 10, fontWeight: "500", color: ink, textTransform: "lowercase", lineHeight: 12 }}>{label}</Text>
            </View>
          );
          return (
            <PressableScale key={route.key} testID={o.tabBarButtonTestID} accessibilityRole="tab"
              accessibilityLabel={Platform.OS === "ios" ? `${label}, tab, ${i + 1} of ${state.routes.length}` : label}
              accessibilityState={{ selected: focused }} onPress={press}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={{ flex: 1, minWidth: 0 }}>
              {focused
                ? <LinearGradient colors={PRISM as any} start={{ x: 0, y: 0.35 }} end={{ x: 1, y: 0.65 }} style={{ padding: NAV.edge, borderRadius: NAV.segRadius }}>{inner}</LinearGradient>
                : inner}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <PillBar {...p} />} screenListeners={{ tabPress: () => buzz.select() }} screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: "Today" }} />
      {/* The web's order (index.html nav): Today, History, Body, Plan, Research; Settings last.
          Owner decision 5, 6 Dec 2026. Body sits between History and Plan. */}
      <Tabs.Screen name="history" options={{ title: "History" }} />
      <Tabs.Screen name="body" options={{ title: "Body" }} />
      <Tabs.Screen name="plan" options={{ title: "Plan" }} />
      <Tabs.Screen name="research" options={{ title: "Research" }} />
    </Tabs>
  );
}
