/* Picking a plan off the phone and reading its bytes (lane PI). The web takes a PDF, a photo
   or a text file (index.html aiFilePart); so does this. The bytes go to lib/planimport.ts as
   base64; nothing is sent from here. */
import * as DocumentPicker from "expo-document-picker";
import { MAX_FILE_BYTES, isTextFile, tooLargeMessage, ImportError, type PickedFile } from "../../../lib/planimport";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export const PICK_TYPES = ["application/pdf", "image/*", "text/*", "text/csv", "application/json"];

/* The file as base64: the picker gives it directly on the web; on a phone it is read from
   the cached copy (fetch of a file:// address, then FileReader, both built into React Native). */
async function base64Of(a: Any): Promise<string> {
  if (typeof a.base64 === "string" && a.base64) return a.base64;
  if (typeof a.uri === "string" && a.uri.startsWith("data:")) return a.uri.slice(a.uri.indexOf(",") + 1);
  const blob = await (await fetch(a.uri)).blob();
  return await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("read"));
    r.onload = () => { const s = String(r.result || ""); resolve(s.slice(s.indexOf(",") + 1)); };
    r.readAsDataURL(blob);
  });
}
const mimeFor = (name: string, given?: string | null): string => {
  if (given) return given;
  const ext = (name.split(".").pop() || "").toLowerCase();
  return ({ pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", heic: "image/heic", heif: "image/heif",
    txt: "text/plain", md: "text/markdown", csv: "text/csv", tsv: "text/tab-separated-values", json: "application/json" } as Record<string, string>)[ext] || "";
};

/* null when the person closed the picker without choosing. */
export async function pickPlanFiles(): Promise<PickedFile[] | null> {
  const res: Any = await DocumentPicker.getDocumentAsync({ type: PICK_TYPES, multiple: true, copyToCacheDirectory: true });
  if (!res || res.canceled || !Array.isArray(res.assets) || !res.assets.length) return null;
  const out: PickedFile[] = [];
  for (const a of res.assets) {
    const name = String(a.name || "file");
    const mimeType = mimeFor(name, a.mimeType);
    if (!isTextFile(name, mimeType) && typeof a.size === "number" && a.size > MAX_FILE_BYTES) throw new ImportError("tooLarge", tooLargeMessage(name));
    let base64: string;
    try { base64 = await base64Of(a); }
    catch (e) { throw new ImportError("unreadable", "Couldn't read " + name); }
    out.push({ name, mimeType, size: typeof a.size === "number" ? a.size : undefined, base64 });
  }
  return out;
}
