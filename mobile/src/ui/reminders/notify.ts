/* THE NOTIFICATIONS THEMSELVES (lane RM). Local notifications on this phone, nothing sent anywhere.

   expo-notifications is loaded only when it is needed and every call is guarded, as in
   ui/workout/restAlarm.ts: a phone without the module, or one that says no, costs a reminder,
   never the screen.

   OURS AND NOBODY ELSE'S. Every reminder is scheduled under an identifier starting "e26-rem-" and
   carries data {e26: "reminder"}; cancelling looks for exactly those. The rest alarm's notification
   (restAlarm.ts) and anything else the app schedules are never touched: nothing here calls
   cancelAllScheduledNotificationsAsync.

   iOS keeps at most 64 pending local notifications per app and drops the rest without a word, so
   the set is capped (capToLimit) after counting what else is already pending. */
import { capToLimit, type Reminder } from "./schedule";

export const ID_PREFIX = "e26-rem-";
export type Permission = "granted" | "denied" | "undetermined" | "unavailable";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const load = (): any => { try { return require("expo-notifications"); } catch { return null; } };

const asPermission = (p: any): Permission => {
  if (!p) return "unavailable";
  if (p.granted || p.status === "granted") return "granted";
  /* iOS "provisional" and "ephemeral" both deliver quietly; they count as yes */
  const ios = p.ios && p.ios.status;
  if (ios === 3 || ios === 4) return "granted";
  if (p.status === "denied" || p.canAskAgain === false) return "denied";
  return "undetermined";
};

/* What iOS says now. Never asks. */
export async function permission(): Promise<Permission> {
  const N = load();
  if (!N) return "unavailable";
  try { return asPermission(await N.getPermissionsAsync()); } catch { return "unavailable"; }
}
/* Asks, once, and only from the switch that turns reminders on. iOS shows its own question the
   first time and answers by itself after that; "denied" then means Settings is the only way. */
export async function askPermission(): Promise<Permission> {
  const N = load();
  if (!N) return "unavailable";
  try {
    const now = asPermission(await N.getPermissionsAsync());
    if (now === "granted" || now === "denied") return now;
    return asPermission(await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
  } catch { return "unavailable"; }
}

const isOurs = (n: any): boolean => {
  const id = String((n && n.identifier) || "");
  const data = n && n.content && n.content.data;
  return id.startsWith(ID_PREFIX) || !!(data && data.e26 === "reminder");
};
async function pending(N: any): Promise<any[]> {
  try { const l = await N.getAllScheduledNotificationsAsync(); return Array.isArray(l) ? l : []; } catch { return []; }
}

/* Cancels every reminder this lane scheduled, and only those. */
export async function cancelReminders(): Promise<number> {
  const N = load();
  if (!N) return 0;
  const mine = (await pending(N)).filter(isOurs);
  for (const n of mine) { try { await N.cancelScheduledNotificationAsync(n.identifier); } catch { /* already gone */ } }
  return mine.length;
}

let lastSig = "";
/* Replaces our pending reminders with `items` (those still in the future). Returns how many are
   now scheduled. An identical set is left as it is, so re-checking costs nothing. */
export async function scheduleReminders(items: Reminder[], now: number): Promise<number> {
  const N = load();
  if (!N) return 0;
  const all = await pending(N);
  const mine = all.filter(isOurs);
  const others = all.length - mine.length;
  const want = capToLimit(items.filter((r) => r.at > now), others);
  const sig = JSON.stringify(want);
  if (sig === lastSig && mine.length === want.length) return want.length;
  for (const n of mine) { try { await N.cancelScheduledNotificationAsync(n.identifier); } catch { /* already gone */ } }
  let ok = 0;
  const DATE = N.SchedulableTriggerInputTypes ? N.SchedulableTriggerInputTypes.DATE : "date";
  for (const r of want) {
    try {
      await N.scheduleNotificationAsync({
        identifier: ID_PREFIX + r.kind,
        content: { title: r.title, body: r.body, data: { e26: "reminder", kind: r.kind } },
        trigger: { type: DATE, date: new Date(r.at) },
      });
      ok++;
    } catch { /* one refused reminder does not stop the others */ }
  }
  lastSig = ok === want.length ? sig : "";
  return ok;
}
/* for tests: forget the last set */
export const resetNotifyMemo = () => { lastSig = ""; };
