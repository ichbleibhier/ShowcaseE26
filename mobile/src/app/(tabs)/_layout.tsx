import * as buzz from "../../lib/haptics";
import { Tabs } from "expo-router/tabs";
import type { BottomTabBarProps } from "expo-router/tabs";
import { LinearGradient } from "expo-linear-gradient";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, FONT } from "../../ui/theme";
import { NAV } from "../../ui/tokens";
import { NavIcon, type NavIconName } from "../../ui/NavIcons";

/* THE WEB'S TAB BAR (index.html nav): a floating pill, 16 in from the sides, 64 tall, fully round,
   a faint white fill and hairline; each tab is an icon over a lower-case 10pt label; the selected
   tab is an ink-filled segment with the prism edge and dark ink. Looks only. */
const PRISM = ["#ff4f4f", "#ffb13b", "#ffe86b", "#5fe0ff", "#6f7dff", "#c86bff"] as const;
function PillBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const pad = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.bg, paddingHorizontal: NAV.inset, paddingTop: NAV.top, paddingBottom: Math.max(pad.bottom, NAV.lift) }}>
      <View accessibilityRole="tablist" style={{ minHeight: NAV.height, borderRadius: NAV.radius, backgroundColor: "rgba(255,255,255,.07)",
        borderWidth: 1, borderColor: "rgba(255,255,255,.16)", flexDirection: "row", alignItems: "center", paddingHorizontal: NAV.padX, gap: NAV.gap }}>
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
            <Pressable key={route.key} testID={o.tabBarButtonTestID} accessibilityRole="tab"
              accessibilityLabel={Platform.OS === "ios" ? `${label}, tab, ${i + 1} of ${state.routes.length}` : label}
              accessibilityState={{ selected: focused }} onPress={press}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={({ pressed }) => ({ flex: 1, minWidth: 0, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
              {focused
                ? <LinearGradient colors={PRISM as any} start={{ x: 0, y: 0.35 }} end={{ x: 1, y: 0.65 }} style={{ padding: NAV.edge, borderRadius: NAV.segRadius }}>{inner}</LinearGradient>
                : inner}
            </Pressable>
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
