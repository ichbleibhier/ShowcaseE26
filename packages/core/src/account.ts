/* The account service contract (proxy/accountworker.js). The native app speaks to the SAME
   Worker as the web app, so an existing ID + recovery key signs in on a phone with no
   migration. No secret is compiled into the app: the key is the user's own, typed or
   created on the device, and kept in the platform keychain (mobile/src/lib/secure.ts). */
export const ACCOUNT_ID_RE = /^E26-[0-9A-Z]{4}-[0-9A-Z]{4}$/;
export const ACCOUNT_KEY_RE = /^[a-f0-9]{32,64}$/;
export interface AccountCredential { id: string; key: string }

/* Same normalisation the Worker applies on /session. */
export function normaliseCredential(id: string, key: string): AccountCredential | null {
  const i = String(id || "").trim().toUpperCase();
  const k = String(key || "").trim().toLowerCase();
  return ACCOUNT_ID_RE.test(i) && ACCOUNT_KEY_RE.test(k) ? { id: i, key: k } : null;
}
export function authHeader(c: AccountCredential): string {
  return "Bearer " + c.id + "." + c.key;
}
/* Newer wins, by the blob's own stamp; an empty device always takes the account's copy.
   Port of the decision in index.html accountPull(). */
export function shouldAdoptRemote(local: { savedAt?: number; sessions?: unknown[]; setup?: unknown } | null,
                                  remoteSavedAt: number | undefined): boolean {
  const localEmpty = !(local && local.sessions && local.sessions.length) && !(local && local.setup);
  if (localEmpty) return true;
  return (remoteSavedAt || 0) > ((local && local.savedAt) || 0);
}
