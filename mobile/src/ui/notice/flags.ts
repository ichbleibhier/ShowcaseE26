/* THE PUSH ASK'S TWO FLAGS, kept on this phone only. The web keeps S.pushAsked and S.pushNever out of
   backups for the same reason: a subscription belongs to one installed app, so "not on this device" is the
   coherent unit, and a person who said no on their laptop should still be asked on the phone they train with.
   They live beside the reminders switch, in the app's own key-value store, so signing out clears them. */
import { SQLiteStorage } from "expo-sqlite/kv-store";

const KEY = "e26.native.pushask";
const db = new SQLiteStorage("element26");
export interface PushFlags { asked: string | null; never: boolean }
export async function readPushFlags(): Promise<PushFlags> {
  try {
    const raw = await db.getItemAsync(KEY);
    const o = raw ? JSON.parse(raw) : {};
    return { asked: typeof o.asked === "string" ? o.asked : null, never: !!o.never };
  } catch { return { asked: null, never: false }; }
}
export async function writePushFlags(patch: Partial<PushFlags>): Promise<void> {
  try { await db.setItemAsync(KEY, JSON.stringify({ ...(await readPushFlags()), ...patch })); } catch { /* reads as unasked next time */ }
}
