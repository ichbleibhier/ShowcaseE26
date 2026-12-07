/* Haptics that follow Settings' Buzz switch (prefs.haptics, lane H; the web's hapticsOn):
   "off" silences every buzz in the workout. The workout screen sets the flag from the
   state each render; the rest of the workout calls light()/success(). */
import * as Haptics from "expo-haptics";

let on = true;
export const hapticsAllowed = (prefs: any): boolean => !(prefs && prefs.haptics === "off");
export function setHaptics(prefs: any) { on = hapticsAllowed(prefs); }
export function light() { if (on) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }
export function success() { if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
