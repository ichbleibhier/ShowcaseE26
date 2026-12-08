/* THE SAFETY COPY KEPT BEFORE A RESTORE. Like the units switch's backup (lib/unitbackup.ts):
   its own key in the phone's SQLite key-value store, "e26.restoreBackup" + "." + account ID
   ("" when the phone has no account), never inside the training state, so it is never synced,
   merged or written into a backup file. Sign-out's wipeLocal() (clearAsync) erases it with
   everything else. One copy: the next restore replaces it. */
import { SQLiteStorage } from "expo-sqlite/kv-store";
import type { SafetyCopy } from "./model";

const db = new SQLiteStorage("element26");
export const SAFETY_KEY = "e26.restoreBackup";
export const safetyKey = (accountId?: string | null) => SAFETY_KEY + (accountId ? "." + accountId : "");

/* Throws when it could not be written: the caller must then not restore. */
export async function saveSafety(accountId: string | null | undefined, b: SafetyCopy): Promise<void> {
  await db.setItemAsync(safetyKey(accountId), JSON.stringify(b));
}
export async function loadSafety(accountId: string | null | undefined): Promise<SafetyCopy | null> {
  try {
    const raw = await db.getItemAsync(safetyKey(accountId));
    const b = raw ? JSON.parse(raw) : null;
    return b && typeof b === "object" && typeof b.body === "string" ? b as SafetyCopy : null;
  } catch { return null; }
}
