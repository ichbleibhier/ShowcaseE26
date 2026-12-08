/* BROWSER PREVIEW ONLY (Metro picks this over switch.ts for react-native-web), beside
   lib/storage.web.ts and under the same "e26.preview." prefix, so a preview's sign-out clears it too. */
const KEY = "e26.preview.reminders";
export async function readSwitch(): Promise<boolean> {
  try { const raw = localStorage.getItem(KEY); return !!(raw && JSON.parse(raw).on); } catch { return false; }
}
export async function writeSwitch(on: boolean): Promise<void> {
  try { localStorage.setItem(KEY, JSON.stringify({ on, at: Date.now() })); } catch { /* reads as off next time */ }
}
