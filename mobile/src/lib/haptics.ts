/* THE APP'S HAPTICS, in one place, so they feel like one instrument and obey one switch:
   Settings > Buzz (prefs.haptics, lane H; the web's hapticsOn). "off" silences all of them.
   The root layout sets the flag from the state on every change (setHaptics).

   The vocabulary, lightest to heaviest:
     select()   a selection moves: tab, chip, radio, switch. iOS's own selection tick.
     tap()      any button. A soft, short tap.
     press()    a button that starts something: Start workout, Finish, Use this plan.
     success()  a set is done: two quick taps, light then medium (a "click-clack").
     warn()     before something that cannot be undone (delete, sign out, erase).
     restUp()   the rest is over: the success note, then two heavy knocks, felt in a pocket.
     record()   a personal record: a rising roll, light-medium-heavy, then the success note.
     finish()   the workout is finished: a long rising roll ending in success.
   Each pattern is a few calls spaced by timers; nothing blocks the UI thread. Failures
   (simulator, no Taptic Engine) are swallowed. */
import * as Haptics from "expo-haptics";

const S = Haptics.ImpactFeedbackStyle;
let on = true;
export const hapticsAllowed = (prefs: any): boolean => !(prefs && prefs.haptics === "off");
export function setHaptics(prefs: any) { on = hapticsAllowed(prefs); }

const safe = (p: Promise<unknown> | void) => { if (p && (p as any).catch) (p as Promise<unknown>).catch(() => {}); };
const impact = (st: Haptics.ImpactFeedbackStyle) => safe(Haptics.impactAsync(st));
const note = (t: Haptics.NotificationFeedbackType) => safe(Haptics.notificationAsync(t));
/* a pattern: [delay ms from start, action] */
function play(steps: [number, () => void][]) {
  if (!on) return;
  for (const [at, fn] of steps) { if (at <= 0) fn(); else setTimeout(() => { if (on) fn(); }, at); }
}

export function select() { if (on && typeof Haptics.selectionAsync === "function") safe(Haptics.selectionAsync()); }
export function tap() { if (on) impact(S.Soft ?? S.Light); }
export function light() { if (on) impact(S.Light); }
export function press() { play([[0, () => impact(S.Medium)], [70, () => impact(S.Light)]]); }
export function success() { play([[0, () => impact(S.Light)], [80, () => impact(S.Medium)]]); }
export function warn() { if (on) note(Haptics.NotificationFeedbackType.Warning); }
export function restUp() { play([[0, () => note(Haptics.NotificationFeedbackType.Success)], [220, () => impact(S.Heavy)], [400, () => impact(S.Heavy)]]); }
export function record() {
  play([[0, () => impact(S.Light)], [60, () => impact(S.Medium)], [120, () => impact(S.Heavy)],
    [260, () => note(Haptics.NotificationFeedbackType.Success)]]);
}
export function finish() {
  play([[0, () => impact(S.Light)], [70, () => impact(S.Light)], [140, () => impact(S.Medium)],
    [210, () => impact(S.Medium)], [280, () => impact(S.Heavy)], [450, () => note(Haptics.NotificationFeedbackType.Success)]]);
}
/* wrap a handler so it ticks first (radios, checkboxes, chips, switches) */
export const withSelect = <A extends unknown[], R>(fn?: ((...a: A) => R) | null) =>
  (...a: A): R | undefined => { select(); return fn ? fn(...a) : undefined; };
