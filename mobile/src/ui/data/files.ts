/* The phone's side of a file: write it and hand it to the system share sheet (Save to Files,
   AirDrop, Mail), or pick one and read its text. The text itself comes from model.ts.

   The file is written to the app's cache folder, which iOS may clear; the copy that matters
   is the one the person saves from the share sheet. Picking copies the chosen file into the
   cache first (expo-document-picker, as the plan reader does in plan/import/pickfile.ts). */
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import type { OutFile } from "./model";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/* A backup bigger than this is not one this app wrote (the fixture's 74 workouts are 1.2 MB). */
export const MAX_BACKUP_BYTES = 40 * 1024 * 1024;

export type Shared = "shared" | "unavailable";
export async function shareFile(f: OutFile): Promise<Shared> {
  const file = new File(Paths.cache, f.name);
  if (file.exists) file.delete();
  file.create();
  await file.write(f.text);
  if (!(await Sharing.isAvailableAsync())) return "unavailable";
  await Sharing.shareAsync(file.uri, { mimeType: f.mime, UTI: f.uti, dialogTitle: f.name });
  return "shared";
}

export class PickError extends Error {}
/* null when the person closed the picker without choosing. Throws PickError with a plain
   sentence when the file cannot be read. */
export async function pickBackup(): Promise<{ name: string; text: string } | null> {
  const res: Any = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain", "*/*"], multiple: false, copyToCacheDirectory: true });
  if (!res || res.canceled || !Array.isArray(res.assets) || !res.assets.length) return null;
  const a = res.assets[0];
  const name = String(a.name || "file");
  if (typeof a.size === "number" && a.size > MAX_BACKUP_BYTES) throw new PickError(name + " is too big to be a backup from this app.");
  /* the browser preview's picker hands over a web File; the phone gives a file:// copy */
  try { return { name, text: a.file && typeof a.file.text === "function" ? await a.file.text() : await new File(a.uri).text() }; }
  catch { throw new PickError("Couldn't read that file."); }
}
