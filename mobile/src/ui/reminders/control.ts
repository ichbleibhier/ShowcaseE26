/* TURNING REMINDERS ON AND OFF, AND KEEPING THEM CURRENT (lane RM).

   WHERE THE SETTINGS LIVE.
   * The three switches and the hour are the web's own fields in the training state: S.remindAt
     ("18:00", or null for off), S.remindBed, S.remindWake. They are written with
     AppState.replaceState, so they sync like everything else and mean the same on both apps.
   * Whether THIS PHONE shows reminders is kept on the phone only (key "e26.native.reminders" in the
     app's own key-value store). It is not the web's S.pushOn: that one says a browser holds a push
     subscription, and copying it across would make the phone ring for a browser's choice, or the
     web post a schedule for a phone that never asked. Signing out clears it with everything else.

   Turning on asks iOS for permission first and stores nothing until iOS says yes; the defaults it
   then fills in are the web's (pushEnable: 18:00, bedtime on, morning on). */
import { SQLiteStorage } from "expo-sqlite/kv-store";
import type { State } from "@element26/core";
import { reminderFacts } from "./facts";
import { askPermission, cancelReminders, permission, scheduleReminders, type Permission } from "./notify";
import { plannedReminders, predictedWake, type Reminder, type ReminderPrefs } from "./schedule";

const KEY = "e26.native.reminders";
const db = new SQLiteStorage("element26");

export async function isOn(): Promise<boolean> {
  try { const raw = await db.getItemAsync(KEY); return !!(raw && JSON.parse(raw).on); } catch { return false; }
}
async function setOn(on: boolean): Promise<void> {
  try { await db.setItemAsync(KEY, JSON.stringify({ on, at: Date.now() })); } catch { /* the switch reads off next time */ }
}

export const prefsOf = (st: State | null | undefined): ReminderPrefs => {
  const s: any = st || {};
  return { remindAt: s.remindAt ?? null, remindBed: s.remindBed ?? null, remindWake: s.remindWake ?? null };
};
export const sleepOff = (st: State | null | undefined) => !!((st as any)?.prefs && (st as any).prefs.sleepPrompt === false);

/* The list the phone schedules, at `now`. */
export function remindersFor(st: State, now: number): Reminder[] {
  return plannedReminders(st, prefsOf(st), reminderFacts(st, now), now);
}

/* ---- the edits, as the web's handlers make them (index.html, pushEnable and the Reminders card) ---- */
const copy = (s: State): any => ({ ...(s as any) });
export const withDefaults = (s: State): State => {
  const n = copy(s);
  if (!n.remindAt) n.remindAt = "18:00";
  if (n.remindBed == null) n.remindBed = true;
  if (n.remindWake == null) n.remindWake = true;
  return n;
};
export const setTrain = (on: boolean) => (s: State): State => { const n = copy(s); n.remindAt = on ? (n.remindAt || "18:00") : null; return n; };
export const setHour = (hm: string) => (s: State): State => { const n = copy(s); n.remindAt = /^\d{1,2}:\d{2}$/.test(hm) ? hm : null; return n; };
export const setBed = (on: boolean) => (s: State): State => { const n = copy(s); n.remindBed = on; return n; };
export const setWake = (on: boolean) => (s: State): State => { const n = copy(s); n.remindWake = on; return n; };
/* The refusals the web gives before flipping a sleep switch on; null when it may. */
export function sleepSwitchRefusal(st: State, which: "bed" | "wake"): string | null {
  if (sleepOff(st)) return "Sleep tracking is off. Turn it on in Settings first.";
  if (which === "wake" && !predictedWake(st)) return "Not enough logged mornings yet. It won't guess a time.";
  return null;
}
/* "18:00" moved by `delta` minutes, wrapping round midnight */
export function shiftHour(hm: string | null | undefined, delta: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || "18:00"));
  const min = m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : 18 * 60;
  const t = (((min + delta) % 1440) + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}

export type Status = "off" | Permission;
/* Bring this phone's notifications in line with the state: scheduled when on and allowed, all of
   ours cancelled otherwise. Safe to call at any time and as often as wanted. */
export async function applyReminders(st: State, now: number): Promise<{ status: Status; count: number }> {
  if (!(await isOn())) { await cancelReminders(); return { status: "off", count: 0 }; }
  const perm = await permission();
  if (perm !== "granted") { await cancelReminders(); return { status: perm, count: 0 }; }
  let list: Reminder[] = [];
  try { list = remindersFor(st, now); } catch { list = []; }
  return { status: "granted", count: await scheduleReminders(list, now) };
}

/* The switch. Asks iOS (the only place that ever asks), then stores and schedules. */
export async function turnOn(replaceState: (fn: (s: State) => State) => Promise<void>, st: State, now: number): Promise<{ status: Status; count: number }> {
  const perm = await askPermission();
  if (perm !== "granted") return { status: perm, count: 0 };
  await setOn(true);
  await replaceState(withDefaults);
  return applyReminders(withDefaults(st), now);
}
export async function turnOff(): Promise<void> {
  await setOn(false);
  await cancelReminders();
}
