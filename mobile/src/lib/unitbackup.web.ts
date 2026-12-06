/* BROWSER PREVIEW ONLY, like storage.web.ts: Metro picks this instead of unitbackup.ts when
   the native code is rendered in a browser for design previews. The phone never loads it. */
import type { UnitBackup } from "./unitswitch";

const P = "e26.preview.";
export const UNIT_BACKUP_KEY = "e26.unitBackup";
export const backupKey = (accountId?: string | null) => UNIT_BACKUP_KEY + (accountId ? "." + accountId : "");
export async function saveUnitBackup(accountId: string | null | undefined, b: UnitBackup): Promise<void> {
  localStorage.setItem(P + backupKey(accountId), JSON.stringify(b));
}
export async function loadUnitBackup(accountId: string | null | undefined): Promise<UnitBackup | null> {
  try { const r = localStorage.getItem(P + backupKey(accountId)); return r ? JSON.parse(r) as UnitBackup : null; } catch { return null; }
}
export async function clearUnitBackup(accountId: string | null | undefined): Promise<void> {
  try { localStorage.removeItem(P + backupKey(accountId)); } catch { /* ignored */ }
}
