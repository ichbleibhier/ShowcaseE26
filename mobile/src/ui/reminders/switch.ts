/* Whether THIS PHONE shows reminders: kept on the phone only, in the app's own key-value store
   (the same SQLite store as the training data, so signing out clears it with everything else). */
import { SQLiteStorage } from "expo-sqlite/kv-store";

const KEY = "e26.native.reminders";
const db = new SQLiteStorage("element26");
export async function readSwitch(): Promise<boolean> {
  try { const raw = await db.getItemAsync(KEY); return !!(raw && JSON.parse(raw).on); } catch { return false; }
}
export async function writeSwitch(on: boolean): Promise<void> {
  try { await db.setItemAsync(KEY, JSON.stringify({ on, at: Date.now() })); } catch { /* reads as off next time */ }
}
