/* BROWSER PREVIEW ONLY, like lib/unitbackup.web.ts: Metro picks this instead of safety.ts when
   the native code is rendered in a browser for design previews. The phone never loads it. */
import type { SafetyCopy } from "./model";

const P = "e26.preview.";
export const SAFETY_KEY = "e26.restoreBackup";
export const safetyKey = (accountId?: string | null) => SAFETY_KEY + (accountId ? "." + accountId : "");
export async function saveSafety(accountId: string | null | undefined, b: SafetyCopy): Promise<void> {
  localStorage.setItem(P + safetyKey(accountId), JSON.stringify(b));
}
export async function loadSafety(accountId: string | null | undefined): Promise<SafetyCopy | null> {
  try { const r = localStorage.getItem(P + safetyKey(accountId)); return r ? JSON.parse(r) as SafetyCopy : null; } catch { return null; }
}
