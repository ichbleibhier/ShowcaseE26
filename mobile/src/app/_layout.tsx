import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider, useApp } from "../state/AppState";
import { C } from "../ui/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Gate() {
  const { mode } = useApp();
  const [fonts, fontErr] = useFonts({ InstrumentSans: require("../../assets/fonts/InstrumentSans.ttf") });
  /* The navigator is always mounted (Expo Router needs it); the splash screen covers it
     until the stored data and the font are in. While loading, the welcome route is the
     one on the stack, under the splash; it is swapped out before anybody sees it. */
  const ready = mode !== "loading" && (fonts || !!fontErr);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={mode !== "ready"}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={mode === "ready"}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
        <Stack.Screen name="finished" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="records" />
      </Stack.Protected>
    </Stack>
  );
}
export default function Root() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <AppProvider>
        <StatusBar style="light" />
        <Gate />
      </AppProvider>
    </GestureHandlerRootView>
  );
}
