/* WHAT WENT WRONG, KEPT FOR THE "REPORT A PROBLEM" SCREEN. The last 30 uncaught errors and
   console errors, with time and screen, in memory and on the phone. No training data, no
   account key, no names: messages are cut to 300 characters and anything that looks like
   a key or an account ID is masked before it is kept. */
import { Platform } from "react-native";

export interface Problem { at: number; kind: "crash" | "error" | "note"; msg: string; where?: string }
const MAX = 30;
let list: Problem[] = [];
let where = "";
let persist: ((p: Problem[]) => void) | null = null;

export function mask(s: string): string {
  return String(s || "").replace(/E26-[0-9A-Z]{4}-[0-9A-Z]{4}/g, "E26-••••-••••").replace(/\b[a-f0-9]{32,64}\b/gi, "•key•").slice(0, 300);
}
export function record(kind: Problem["kind"], e: unknown) {
  const msg = mask(e instanceof Error ? (e.name + ": " + e.message) : String(e));
  list = [...list, { at: Date.now(), kind, msg, where }].slice(-MAX);
  persist && persist(list);
}
export const problems = () => list;
export const setScreen = (s: string) => { where = s; };
export function restore(saved: Problem[] | null, save: (p: Problem[]) => void) { if (saved) list = saved.slice(-MAX); persist = save; }
export function clearProblems() { list = []; persist && persist(list); }

let installed = false;
export function install() {
  if (installed) return; installed = true;
  const EU = (globalThis as any).ErrorUtils;
  if (EU && EU.getGlobalHandler) {
    const prev = EU.getGlobalHandler();
    EU.setGlobalHandler((e: unknown, fatal?: boolean) => { record(fatal ? "crash" : "error", e); prev && prev(e, fatal); });
  }
  const ce = console.error;
  console.error = (...a: unknown[]) => { try { record("error", a.map((x) => x instanceof Error ? x.message : String(x)).join(" ")); } catch {} ce(...a); };
}
export function reportText(version: string): string {
  const lines = ["Element 26 problem report", "App " + version + " · " + Platform.OS + " " + String(Platform.Version),
    "Made " + new Date().toISOString(), ""];
  if (!list.length) lines.push("No errors recorded.");
  list.forEach((p) => lines.push(new Date(p.at).toISOString() + "  " + p.kind.toUpperCase() + (p.where ? "  [" + p.where + "]" : "") + "\n  " + p.msg));
  return lines.join("\n");
}
