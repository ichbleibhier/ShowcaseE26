import * as buzz from "../../lib/haptics";
import { Tabs } from "expo-router/tabs";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { StyleSheet } from "react-native";
import { C, E, FONT } from "../../ui/theme";
import { LitLook, PrismRim, PressableScale } from "../../ui/kit";
import { AView, useReduceMotion, useSlide } from "../../ui/anim";
import { BLUR, ED, NAV } from "../../ui/tokens";
import { NavIcon, type NavIconName } from "../../ui/NavIcons";

/* THE TAB BAR, editorial (redesign, owner decisions 16-18): ONE glass capsule floating at the bottom, 18 above the home indicator,
   lowercase labels over the web's icons; the selected tab is a cream pill with dark text and a spring that slides between tabs.
   No prism edge, no fade behind it. It OVERLAYS the screen (content scrolls under the glass); every tab screen pads its bottom
   with useTabInset() (ui/inset.ts). Settings is not a tab (the gear on Today). Looks only. */
function PillBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const pad = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const n = Math.max(1, state.routes.length);
  const inner = Math.max(0, w - ED.capsulePad * 2);
  const seg = inner / n;
  /* the cream pill slides under the selected tab on the liquid spring (a fade-free jump under Reduce Motion) */
  const slide = useSlide(state.index * seg, "liquid", reduce);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: NAV.inset, paddingBottom: Math.max(pad.bottom, ED.capsuleLift) }}>
      <View accessibilityRole="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ minHeight: ED.capsule, borderRadius: ED.capsuleRadius, overflow: "hidden", borderCurve: "continuous",
        borderWidth: StyleSheet.hairlineWidth, borderColor: E.glassEdge, boxShadow: "0 14px 40px rgba(0,0,0,.55)", flexDirection: "row", alignItems: "center", padding: ED.capsulePad }}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: E.glassTint }]} />
        {inner > 0 ? (
          <AView pointerEvents="none" style={[{ position: "absolute", left: ED.capsulePad, top: ED.capsulePad, bottom: ED.capsulePad, width: seg, borderRadius: ED.capsuleRadius - ED.capsulePad }, slide]}><PrismRim width={1.5} radius={ED.capsuleRadius - ED.capsulePad} /></AView>
        ) : null}
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const o = descriptors[route.key].options;
          const label = typeof o.title === "string" ? o.title : route.name;
          const ink = focused ? E.bg : E.ink2;
          const press = () => {
            const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <PressableScale key={route.key} testID={o.tabBarButtonTestID} accessibilityRole="tab"
              accessibilityLabel={Platform.OS === "ios" ? `${label}, tab, ${i + 1} of ${state.routes.length}` : label}
              accessibilityState={{ selected: focused }} onPress={press}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={{ flex: 1, minWidth: 0 }}>
              <View style={{ alignItems: "center", justifyContent: "center", gap: 3, minHeight: ED.capsule - ED.capsulePad * 2, paddingHorizontal: 2 }}>
                <NavIcon name={route.name as NavIconName} color={ink} size={19} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} allowFontScaling
                  style={{ fontFamily: FONT, fontSize: 11, fontWeight: focused ? "600" : "500", color: ink, textTransform: "lowercase", lineHeight: 13 }}>{label}</Text>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
/* The Today page keeps its own look (owner decision 17): inside it the kit draws the "lit" values it always had. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <PillBar {...p} />} screenLayout={({ route, children }) => route.name === "index" ? <LitLook>{children}</LitLook> : <>{children}</>} screenListeners={{ tabPress: () => buzz.select() }} screenOptions={{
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
