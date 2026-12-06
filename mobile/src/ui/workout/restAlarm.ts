/* THE REST ALARM (index.html scheduleRestAlert / fireRestAlert).

   The web reads prefs.restAlert: "off" (the default), "buzz" (a buzz and a word on screen when
   the rest is up) or "notify" (also a notification, for a phone that has been put down). On
   the phone "buzz" is a haptic and an on-screen line, said aloud to VoiceOver; "notify" also
   schedules a local notification for the moment the rest is up, cancelled when the rest is
   stopped or changed. expo-notifications is loaded only when it is needed and every call is
   guarded: a phone that refuses notifications still gets the buzz. */
import type { State } from "@element26/core";

export type RestAlertMode = "off" | "buzz" | "notify";
export function restAlertMode(state: State | null): RestAlertMode {
  const v = state && state.prefs ? (state.prefs as any).restAlert : undefined;
  return v === "buzz" || v === "notify" ? v : "off";
}
/* the web's restTargetSec(): this rest's own override, else the bottom of the window, else 90 */
export function restTargetSec(target: number | undefined, lo: number | null | undefined): number {
  if (target && target > 0) return Math.round(target);
  return lo && lo > 0 ? Math.round(lo) : 90;
}
/* the web's words when the rest is up (its toast, without the dash) */
export const restUpWords = (name: string) => "Rest is up: " + (name || "your next set");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const notifications = (): any => { try { return require("expo-notifications"); } catch { return null; } };

/* Schedule the notification; the id to cancel it with, or null (refused or unavailable). */
export async function scheduleRestNotice(seconds: number, name: string): Promise<string | null> {
  const N = notifications();
  if (!N || !(seconds > 0)) return null;
  try {
    let perm = await N.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain !== false) perm = await N.requestPermissionsAsync();
    if (!perm.granted) return null;
    return await N.scheduleNotificationAsync({
      content: { title: "Rest is up", body: name || "Your next set" },
      trigger: { type: N.SchedulableTriggerInputTypes ? N.SchedulableTriggerInputTypes.TIME_INTERVAL : "timeInterval", seconds: Math.max(1, Math.round(seconds)) },
    });
  } catch { return null; }
}
export async function cancelRestNotice(id: string | null): Promise<void> {
  const N = notifications();
  if (!N || !id) return;
  try { await N.cancelScheduledNotificationAsync(id); } catch { /* already gone */ }
}
