/* BROWSER PREVIEW ONLY (see storage.web.ts). There is no keychain in a browser; previews use
   a fake account or none. The phone app stores the key in the iOS Keychain / Android
   Keystore (secure.ts). */
import { normaliseCredential, type AccountCredential } from "@element26/core";
const K = "e26.preview.cred";
export async function loadCredential(): Promise<AccountCredential | null> {
  try { const c = JSON.parse(sessionStorage.getItem(K) || "null"); return c ? normaliseCredential(c.id, c.key) : null; } catch { return null; }
}
export async function saveCredential(c: AccountCredential) { sessionStorage.setItem(K, JSON.stringify(c)); }
export async function clearCredential() { sessionStorage.removeItem(K); }
