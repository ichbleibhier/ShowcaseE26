/* THE ACCOUNT KEY LIVES IN THE PLATFORM KEYCHAIN (iOS Keychain / Android Keystore via
   expo-secure-store), never in the SQLite store with the training data and never in a
   backup or a sync payload. WHEN_UNLOCKED_THIS_DEVICE_ONLY: readable only while the
   phone is unlocked, and not carried to another device by an iCloud keychain restore. */
import * as SecureStore from "expo-secure-store";
import { normaliseCredential, type AccountCredential } from "@element26/core";

const ID = "e26.account.id", KEY = "e26.account.key";
const OPTS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function loadCredential(): Promise<AccountCredential | null> {
  const id = await SecureStore.getItemAsync(ID, OPTS), key = await SecureStore.getItemAsync(KEY, OPTS);
  return id && key ? normaliseCredential(id, key) : null;
}
export async function saveCredential(c: AccountCredential): Promise<void> {
  await SecureStore.setItemAsync(ID, c.id, OPTS);
  await SecureStore.setItemAsync(KEY, c.key, OPTS);
}
export async function clearCredential(): Promise<void> {
  await SecureStore.deleteItemAsync(ID, OPTS);
  await SecureStore.deleteItemAsync(KEY, OPTS);
}
