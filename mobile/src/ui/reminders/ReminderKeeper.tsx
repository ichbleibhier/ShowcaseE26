/* KEEPS THE PHONE'S REMINDERS CURRENT (lane RM). Draws nothing.

   The schedule is a function of the training state and the clock, so it is redone whenever either
   moves: when the app opens, when it comes back to the front (a day may have turned over while it
   was away), and a moment after any change to the state (a session finished, a rest taken, the plan
   or the reminder settings changed, a sync pulled something in). The work is cheap and an identical
   set is not rescheduled (notify.ts). Signed out, every reminder this lane scheduled is cancelled.

   Mount it once inside AppProvider (the lead adds it to app/_layout.tsx; see handoff/lanes/RM.md). */
import { useEffect, useRef } from "react";
import { AppState as RNAppState } from "react-native";
import { useApp } from "../../state/AppState";
import { applyReminders } from "./control";
import { cancelReminders } from "./notify";

export const KEEP_DEBOUNCE_MS = 400;

export function ReminderKeeper({ now = Date.now }: { now?: () => number }) {
  const { mode, state } = useApp();
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (mode === "welcome") { cancelReminders().catch(() => {}); return undefined; }
    if (mode !== "ready") return undefined;
    const t = setTimeout(() => { applyReminders(latest.current, now()).catch(() => {}); }, KEEP_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [mode, state, now]);
  useEffect(() => {
    if (mode !== "ready") return undefined;
    const sub = RNAppState.addEventListener("change", (s) => { if (s === "active") applyReminders(latest.current, now()).catch(() => {}); });
    return () => sub.remove();
  }, [mode, now]);
  return null;
}
