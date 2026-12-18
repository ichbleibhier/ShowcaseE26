import * as buzz from "../lib/haptics";
import { useEffect } from "react";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider, useApp } from "../state/AppState";
import { ReminderKeeper } from "../ui/reminders";
import { C } from "../ui/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Gate() {
  const { mode, reviewDue, clearReviewDue, news, onboarding, state } = useApp();
  /* every haptic in the app follows Settings > Buzz (lib/haptics) */
  useEffect(() => { buzz.setHaptics((state as any)?.prefs); }, [state]);
  const [fonts, fontErr] = useFonts({ InstrumentSans: require("../../assets/fonts/InstrumentSans.ttf"), "InterDisplay-ExtraBold": require("../../assets/fonts/InterDisplay-ExtraBold.otf"), "InterDisplay-Bold": require("../../assets/fonts/InterDisplay-Bold.otf") });
  /* The navigator is always mounted (Expo Router needs it); the splash screen covers it
     until the stored data and the font are in. While loading, the welcome route is the
     one on the stack, under the splash; it is swapped out before anybody sees it. */
  const ready = mode !== "loading" && (fonts || !!fontErr);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  /* A review held for the cycle's last rest day, released on open (AppState): shown as the
     web shows it when it opens. One that comes from a Finish waits for the grade card. */
  useEffect(() => {
    if (!ready || mode !== "ready" || onboarding || reviewDue !== "held" || news) return;
    clearReviewDue();
    router.push({ pathname: "/cycle-review", params: { held: "1" } });
  }, [ready, mode, onboarding, reviewDue, news, clearReviewDue]);
  /* Screen motion (Phase C): pushes and full-screen modals keep the platform's own spring (native iOS push and sheet; the back swipe works from anywhere
            on Records, Session and Settings), and the first-run screens cross-fade, since they replace each other rather than stack. Reduce Motion:
            iOS swaps the slides for a cross-fade by itself. */
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={mode !== "ready"}>
        <Stack.Screen name="welcome" options={{ animation: "fade" }} />
      </Stack.Protected>
      {/* a brand-new user (no profile, nothing logged) goes through the first run (lane G) */}
      <Stack.Protected guard={mode === "ready" && onboarding}>
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack.Protected>
      <Stack.Protected guard={mode === "ready" && !onboarding}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
        <Stack.Screen name="finished" options={{ presentation: "fullScreenModal", animation: "fade" }} />
        <Stack.Screen name="records" options={{ fullScreenGestureEnabled: true }} />
        <Stack.Screen name="session" options={{ fullScreenGestureEnabled: true }} />
        {/* Settings: opened from the gear on Today, as on the web; not a tab (owner, 7 Dec) */}
        <Stack.Screen name="settings" options={{ fullScreenGestureEnabled: true }} />
        <Stack.Screen name="cycle-review" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="priority" options={{ presentation: "fullScreenModal" }} />
      </Stack.Protected>
    </Stack>
  );
}
export default function Root() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <AppProvider>
        <StatusBar style="light" />
        <ReminderKeeper />
        <Gate />
      </AppProvider>
    </GestureHandlerRootView>
  );
}
