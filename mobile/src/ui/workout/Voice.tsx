/* The voice strip in gym mode: one tap opens the mic for one set (music keeps playing), what
   it heard, and what it did. See voice.ts for how it hears and reads. */
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { createEngine } from "@element26/core";
import { PressableScale } from "../kit";
import { announce } from "../a11y";
import { E, ETYPE } from "../theme";
import { ED, HIT, R, SP } from "../tokens";
import { actFor, ctxFor, speechModule, startOptions, voiceAvailable, type VoiceTarget } from "./voice";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface VoiceProps {
  target: VoiceTarget | null;
  resting: boolean;
  unit: "lb" | "kg";
  bar: number;
  /* write the next set and tick it; correct the last one; take the last one back; skip */
  onSet(ei: number, si: number, patch: Record<string, unknown>): Promise<void> | void;
  onFix(ei: number, si: number, patch: Record<string, unknown>): Promise<void> | void;
  onUndo(ei: number, si: number, before: Record<string, unknown>): Promise<void> | void;
  onSkip(ei: number, si: number): void;
  beforeOf(ei: number, si: number): Record<string, unknown>;
}

export function VoiceStrip(p: VoiceProps) {
  const [live, setLive] = useState(false);
  const [heard, setHeard] = useState("");
  const [said, setSaid] = useState("");
  const last = useRef<{ ei: number; si: number; before: Record<string, unknown> } | null>(null);
  const engine = useRef(createEngine({}));
  const pRef = useRef(p); pRef.current = p;
  const mod = speechModule();
  const ok = voiceAvailable();

  const handle = async (alts: string[]) => {
    const q = pRef.current;
    const t = q.target;
    const ctx = ctxFor(engine.current, t ? t.name : "", q.unit, q.bar);
    const r = engine.current.voiceBest(alts, ctx);
    const act = actFor(r, t, q.unit);
    let msg = act.say;
    if (act.k === "set" && t) {
      if (q.resting) msg = "Still resting. Tap again when the clock is done.";
      else { last.current = { ei: t.ei, si: t.si, before: q.beforeOf(t.ei, t.si) }; await q.onSet(t.ei, t.si, act.patch); }
    } else if (act.k === "fix") {
      if (!last.current) msg = "Nothing logged yet to correct.";
      else await q.onFix(last.current.ei, last.current.si, act.patch);
    } else if (act.k === "undo") {
      if (!last.current) msg = "Nothing said to undo yet.";
      else { await q.onUndo(last.current.ei, last.current.si, last.current.before); msg = "Taken back."; last.current = null; }
    } else if (act.k === "skip" && t) q.onSkip(t.ei, t.si);
    setSaid(msg);
    if (msg) announce(msg, { queue: true });
  };

  useEffect(() => {
    if (!mod || !ok) return;
    const M = mod.ExpoSpeechRecognitionModule;
    const subs = [
      M.addListener("start", () => setLive(true)),
      M.addListener("end", () => setLive(false)),
      M.addListener("error", (ev: Any) => { setLive(false); if (ev && (ev.error === "not-allowed" || ev.error === "service-not-allowed")) setSaid("Microphone or speech access is off for Element 26. Turn it on in the iPhone's Settings."); }),
      M.addListener("result", (ev: Any) => {
        const alts = (ev.results || []).map((x: Any) => String(x.transcript || "")).filter(Boolean);
        setHeard(alts[0] || "");
        if (ev.isFinal && alts.length) { void handle(alts); }
      }),
    ];
    return () => { subs.forEach((s: Any) => { try { s.remove(); } catch { /* gone */ } }); try { M.abort(); } catch { /* not running */ } };
  }, [mod, ok]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = async () => {
    if (!mod || !ok) { setSaid("Voice needs the full app build. It isn't available in this preview."); return; }
    const M = mod.ExpoSpeechRecognitionModule;
    if (live) { try { M.stop(); } catch { /* already stopped */ } return; }
    const perm = await M.requestPermissionsAsync();
    if (!perm || !perm.granted) { setSaid("Microphone or speech access is off for Element 26. Turn it on in the iPhone's Settings."); return; }
    setHeard(""); setSaid("");
    let onDevice = false;
    try { onDevice = !!M.supportsOnDeviceRecognition(); } catch { onDevice = false; }
    try { M.start(startOptions(onDevice)); } catch { setSaid("The microphone would not open. Try again."); }
  };
  const t = p.target;
  const label = live ? "Listening. Say the set" : t ? "Say set " + (t.si + 1) + " of " + t.name : "Voice";
  return (
    <View testID="voice-strip" style={{ marginHorizontal: ED.gutter, marginTop: SP.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: E.hair, paddingVertical: SP.sm }}>
      <PressableScale testID="voice-btn" accessibilityRole="button" accessibilityLabel={live ? "Stop listening" : "Log the next set by voice"} accessibilityState={{ selected: live }}
        onPress={tap} contentStyle={{ minHeight: HIT, flexDirection: "row", alignItems: "center", gap: SP.sm, borderRadius: R.pill }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: live ? E.ink : E.ink3 }} />
        <Text style={ETYPE.bodyStrong}>{label}</Text>
      </PressableScale>
      {heard ? <Text testID="voice-heard" style={[ETYPE.label, { marginTop: 2 }]}>{"\u201c" + heard + "\u201d"}</Text> : null}
      {said ? <Text testID="voice-said" style={[ETYPE.callout, { marginTop: 2 }]}>{said}</Text> : null}
      {!said && !live ? <Text style={[ETYPE.label, { marginTop: 2 }]}>{"\u201cone twenty for eight at eight\u201d, \u201ctwo plates for five\u201d, \u201cundo\u201d. Music keeps playing."}</Text> : null}
    </View>
  );
}
