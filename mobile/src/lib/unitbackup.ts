/* THE BACKUP KEPT BEFORE A UNITS SWITCH (lane L6). The web keeps it in localStorage
   "e26.unitBackup" + acctNS(): one per account on the device. Here it is its own key in the
   phone's SQLite key-value store, "e26.unitBackup" + "." + account ID ("" when the phone has
   no account), never inside the training state (so it is never synced or merged).

   It sits in the same SQLite database as the state (lib/storage.ts), so sign-out's
   wipeLocal() (clearAsync) erases it with everything else. */
import { SQLiteStorage } from "expo-sqlite/kv-store";
import type { UnitBackup } from "./unitswitch";

const db = new SQLiteStorage("element26");
export const UNIT_BACKUP_KEY = "e26.unitBackup";
export const backupKey = (accountId?: string | null) => UNIT_BACKUP_KEY + (accountId ? "." + accountId : "");

/* Throws when it could not be written: the caller must then not switch (as the web). */
export async function saveUnitBackup(accountId: string | null | undefined, b: UnitBackup): Promise<void> {
  await db.setItemAsync(backupKey(accountId), JSON.stringify(b));
}
export async function loadUnitBackup(accountId: string | null | undefined): Promise<UnitBackup | null> {
  try {
    const raw = await db.getItemAsync(backupKey(accountId));
    const b = raw ? JSON.parse(raw) : null;
    return b && typeof b === "object" ? b as UnitBackup : null;
  } catch { return null; }
}
export async function clearUnitBackup(accountId: string | null | undefined): Promise<void> {
  try { await db.removeItemAsync(backupKey(accountId)); } catch { /* as the web: ignored */ }
}
