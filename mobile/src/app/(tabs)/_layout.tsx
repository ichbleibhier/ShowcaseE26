import * as buzz from "../../lib/haptics";
import { Tabs } from "expo-router/tabs";
import { C, FONT } from "../../ui/theme";

import { FS } from "../../ui/tokens";
export default function TabsLayout() {
  return (
    <Tabs screenListeners={{ tabPress: () => buzz.select() }} screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: C.bg },
      tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.line },
      tabBarActiveTintColor: C.text, tabBarInactiveTintColor: C.faint,
      tabBarLabelStyle: { fontFamily: FONT, fontSize: FS.caption, fontWeight: "600" },
      /* labels follow Dynamic Type; the bar grows with them (no fixed height); each tab reads as
      "Today, tab, 1 of 5" from the navigator */
      tabBarAllowFontScaling: true,
      tabBarIcon: () => null, tabBarIconStyle: { display: "none" },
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
