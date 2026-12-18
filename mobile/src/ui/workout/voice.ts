/* VOICE LOGGING ON THE PHONE (owner, 18 Dec 2026: "make the logging sets by voice ... more
   advanced ... it should be able to hear you even with music playing from the phone").

   HEARING. Apple's speech recognition, through expo-speech-recognition, on the phone itself
   where the phone can do it (nothing leaves it then). The audio session is opened as
   playAndRecord with mixWithOthers, so your music KEEPS PLAYING instead of stopping when the
   mic opens (the web cannot do this: a browser pauses it). Voice processing (Apple's echo
   cancellation) is on, so what the phone's own speaker is playing is taken out of what the
   mic hears, and the words of the set are what is left. Recognition is primed with the
   gym's words (reps, RPE, plates, bodyweight) and asked for several guesses; the engine's
   voiceBest() takes the one that makes a set.

   READING. Every phrase goes through the web's own parser (index.html parseVoiceCommand,
   through the engine), so "two plates and a ten for five", "a hundred kilos for five",
   "plus twenty for eight", "undo", "skip" and "no, nine reps" mean the same on both.

   EXPO GO. The speech module is native, so it exists only in a real build of the app (a
   development build or the App Store build). In Expo Go this says so instead of crashing:
   the module is loaded lazily, inside a try. */
import type { Engine, VoiceCtx, VoiceRead } from "@element26/core";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let MOD: Any = undefined;
export function speechModule(): Any {
  if (MOD !== undefined) return MOD;
  try { MOD = require("expo-speech-recognition"); } catch { MOD = null; }   // eslint-disable-line @typescript-eslint/no-require-imports
  return MOD;
}
export const voiceAvailable = (): boolean => {
  const m = speechModule();
  try { return !!(m && m.ExpoSpeechRecognitionModule && m.ExpoSpeechRecognitionModule.isRecognitionAvailable()); } catch { return false; }
};
/* The words a gym says, so the recogniser stops hearing "rp" as "harpy". */
export const GYM_WORDS = ["reps", "RPE", "rep", "plates", "plate", "a side", "bodyweight", "belt", "kilos", "pounds",
  "to failure", "undo", "scratch that", "skip", "next set", "same as last", "quarter", "forty-five", "twenty-five"];

export function startOptions(onDevice: boolean) {
  return {
    lang: "en-US",
    interimResults: true,
    continuous: false,
    maxAlternatives: 4,
    contextualStrings: GYM_WORDS,
    requiresOnDeviceRecognition: onDevice,
    addsPunctuation: false,
    iosTaskHint: "confirmation",
    /* THE MUSIC KEEPS PLAYING: a mixable session, out of the speaker, Bluetooth headphones allowed. */
    iosCategory: { category: "playAndRecord", categoryOptions: ["mixWithOthers", "defaultToSpeaker", "allowBluetooth", "allowBluetoothA2DP"], mode: "measurement" },
    /* and the phone's own playback is cancelled out of what the mic hears */
    iosVoiceProcessingEnabled: true,
    androidAudioFocus: false,
  };
}

export interface VoiceTarget { ei: number; si: number; name: string; bwOn: number; paired: boolean }
export function ctxFor(e: Engine, name: string, unit: "lb" | "kg", bar: number): VoiceCtx {
  let barbell = false;
  try { const eq = e.equipmentOf(name); barbell = eq === "barbell" || eq === "smith"; } catch { barbell = false; }
  return { unit, bar, barbell };
}
/* What one heard phrase does: the set patch to write, or a command, and what to say. */
export type VoiceAct =
  | { k: "set"; patch: { weight?: string; reps?: string; rpe?: string; done: true }; say: string }
  | { k: "fix"; patch: { weight?: string; reps?: string; rpe?: string }; say: string }
  | { k: "undo" | "skip" | "stop"; say: string }
  | { k: "none"; say: string };
const num = (v: number) => String(Math.round(v * 100) / 100);
export function actFor(r: VoiceRead | null, t: VoiceTarget | null, unit: string): VoiceAct {
  if (!r) return { k: "none", say: "Didn't catch that." };
  if (r.cmd === "stop") return { k: "stop", say: "Voice off." };
  if (r.cmd === "undo") return { k: "undo", say: "" };
  if (r.cmd === "skip") return t ? { k: "skip", say: "Skipped set " + (t.si + 1) + " of " + t.name + "." } : { k: "none", say: "Nothing left to log." };
  const p = r.set;
  if (!p) return { k: "none", say: "Didn't catch that." };
  let w: number | null = p.weight;
  if (r.plus != null) w = t && t.bwOn > 0 ? Math.round((t.bwOn + r.plus) * 10) / 10 : r.plus;
  const patch: { weight?: string; reps?: string; rpe?: string } = {};
  if (p.bw) patch.weight = "";
  else if (w != null) patch.weight = num(w);
  if (p.reps != null) patch.reps = num(p.reps);
  if (p.rpe != null) patch.rpe = num(Math.max(6, Math.min(10, Math.round(p.rpe * 2) / 2)));
  const words = (patch.weight ? patch.weight + " " + unit + (r.plates ? " (bar and " + r.plates.perSide + " a side)" : "")
    + (r.converted ? " (" + r.converted.from + " " + r.converted.fromUnit + ")" : "") + (r.plus != null ? " (you plus " + r.plus + ")" : "") + " × " : p.bw ? "bodyweight × " : "")
    + (patch.reps || "") + (patch.rpe ? " at RPE " + patch.rpe : "");
  if (r.cmd === "fix") {
    if (!Object.keys(patch).length) return { k: "none", say: "Heard \u201c" + r.heard + "\u201d, but not what to change." };
    return { k: "fix", patch, say: "Corrected: " + words + "." };
  }
  if (!t) return { k: "none", say: "Nothing left to log in this session." };
  if (t.paired) return { k: "none", say: t.name + " is logged a side at a time. Tap each side for this one." };
  if (p.reps == null && !p.same) return { k: "none", say: "Heard \u201c" + r.heard + "\u201d, but it needs a rep count: \u201cone twenty for eight\u201d." };
  return { k: "set", patch: { ...patch, done: true }, say: t.name + ": " + words + "." };
}
