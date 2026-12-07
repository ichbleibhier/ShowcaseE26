/* THE REST CLOCK'S CONTROLS, under the rest bar (index.html showRestUI): +30s and -30s for this
   rest only, and "I'm ready", which stops the clock and writes the rest on the set. When the
   rest reaches its target the alarm goes off once (restAlarm.ts): a buzz, the web's words on
   screen and to VoiceOver, and with "notify" a notification scheduled for that moment. */
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as buzz from "../../lib/haptics";
import { C, T } from "../theme";
import { announce } from "../a11y";
import { cancelRestNotice, restTargetSec, restUpWords, scheduleRestNotice, type RestAlertMode } from "./restAlarm";

import { R, SP } from "../tokens";
export interface RestControlsProps {
  start: number; target?: number; lo: number | null; alerted?: boolean; name: string; mode: RestAlertMode;
  onStop: () => void; onAdjust: (delta: number, targetNow: number) => void; onAlerted: () => void;
}
const btn = { minHeight: 44, minWidth: 44, paddingHorizontal: SP.lg, borderRadius: R.control, borderWidth: 1, borderColor: C.line,
  alignItems: "center", justifyContent: "center" } as const;

export function RestControls({ start, target, lo, alerted, name, mode, onStop, onAdjust, onAlerted }: RestControlsProps) {
  const goal = restTargetSec(target, lo);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const up = now - start >= goal * 1000;
  /* the alarm, once per rest */
  const fired = useRef(false);
  useEffect(() => { fired.current = !!alerted; }, [start, alerted]);
  useEffect(() => {
    if (mode === "off" || !up || fired.current) return;
    fired.current = true;
    buzz.restUp();
    announce(restUpWords(name), { queue: true });
    onAlerted();
  }, [up, mode, name, onAlerted]);
  /* the notification for a phone that has been put down: rescheduled when the target moves */
  useEffect(() => {
    if (mode !== "notify" || alerted) return;
    const left = (start + goal * 1000 - Date.now()) / 1000;
    if (left <= 0) return;
    let id: string | null = null, live = true;
    scheduleRestNotice(left, name).then((x) => { if (live) id = x; else cancelRestNotice(x); });
    return () => { live = false; cancelRestNotice(id); };
  }, [mode, start, goal, name, alerted]);
  return (
    <View testID="rest-controls" style={{ backgroundColor: C.card, paddingHorizontal: SP.xl, paddingBottom: SP.md }}>
      {up && mode !== "off" ? <Text testID="rest-up" style={[T.body, { color: C.ok, marginBottom: SP.sm }]}>{restUpWords(name)}</Text> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
        <Pressable testID="rest-minus" accessibilityRole="button" accessibilityLabel="Thirty seconds less rest" onPress={() => onAdjust(-30, goal)} style={btn}>
          <Text style={T.body}>−30s</Text>
        </Pressable>
        <Pressable testID="rest-plus" accessibilityRole="button" accessibilityLabel="Thirty seconds more rest" onPress={() => onAdjust(30, goal)} style={btn}>
          <Text style={T.body}>+30s</Text>
        </Pressable>
        <Pressable testID="rest-stop" accessibilityRole="button" accessibilityLabel="I'm ready. Stops the rest" onPress={onStop}
          style={[btn, { flexGrow: 1, backgroundColor: C.text, borderColor: C.text }]}>
          <Text style={[T.body, { color: C.bg, fontWeight: "700" }]}>{"I'm ready"}</Text>
        </Pressable>
      </View>
      <Text style={[T.small, { marginTop: SP.sm }]}>Target {Math.floor(goal / 60)}:{String(goal % 60).padStart(2, "0")}</Text>
    </View>
  );
}
