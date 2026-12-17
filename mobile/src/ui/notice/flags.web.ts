/* BROWSER PREVIEW ONLY (Metro picks this over flags.ts for react-native-web), under the same "e26.preview." prefix
   as the reminders switch so a preview's sign-out clears it too. */
const KEY = "e26.preview.pushask";
export interface PushFlags { asked: string | null; never: boolean }
export async function readPushFlags(): Promise<PushFlags> {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { asked: typeof o.asked === "string" ? o.asked : null, never: !!o.never };
  } catch { return { asked: null, never: false }; }
}
export async function writePushFlags(patch: Partial<PushFlags>): Promise<void> {
  try { localStorage.setItem(KEY, JSON.stringify({ ...(await readPushFlags()), ...patch })); } catch { /* reads as unasked next time */ }
}
