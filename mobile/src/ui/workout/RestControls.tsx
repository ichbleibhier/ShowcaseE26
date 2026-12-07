/* THE REST CLOCK'S CONTROLS, under the rest bar (index.html showRestUI): +30s and -30s for this
   rest only, and "I'm ready", which stops the clock and writes the rest on the set. When the
   rest reaches its target the alarm goes off once (restAlarm.ts): a buzz, the web's words on
   screen and to VoiceOver, and with "notify" a notification scheduled for that moment. */
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as buzz from "../../lib/haptics";
import { PressableScale } from "../kit";
import { C, ELEV, GLASS, SEM, TYPE } from "../theme";
import { announce } from "../a11y";
import { cancelRestNotice, restTargetSec, restUpWords, scheduleRestNotice, type RestAlertMode } from "./restAlarm";

import { BTN_HEIGHT, R, SP } from "../tokens";
export interface RestControlsProps {
  start: number; target?: number; lo: number | null; alerted?: boolean; name: string; mode: RestAlertMode;
  onStop: () => void; onAdjust: (delta: number, targetNow: number) => void; onAlerted: () => void;
}
/* −30s and +30s are glass; "I'm ready" is the one cream pill with a soft light under it */
const base = { minHeight: BTN_HEIGHT, minWidth: BTN_HEIGHT, paddingHorizontal: SP.lg, borderRadius: R.pill, borderCurve: "continuous", alignItems: "center", justifyContent: "center" } as const;
const glass = { ...base, backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border } as const;
const go = { ...base, backgroundColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") } as const;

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
    <View testID="rest-controls" style={{ paddingHorizontal: SP.lg, paddingBottom: SP.lg }}>
      {up && mode !== "off" ? <Text testID="rest-up" style={[TYPE.bodyStrong, { color: SEM.good.ink, marginBottom: SP.sm }]}>{restUpWords(name)}</Text> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, alignItems: "center" }}>
        <PressableScale testID="rest-minus" accessibilityRole="button" accessibilityLabel="Thirty seconds less rest" onPress={() => onAdjust(-30, goal)} feel="tap" contentStyle={glass}>
          <Text style={TYPE.bodyStrong}>−30s</Text>
        </PressableScale>
        <PressableScale testID="rest-plus" accessibilityRole="button" accessibilityLabel="Thirty seconds more rest" onPress={() => onAdjust(30, goal)} feel="tap" contentStyle={glass}>
          <Text style={TYPE.bodyStrong}>+30s</Text>
        </PressableScale>
        <PressableScale testID="rest-stop" accessibilityRole="button" accessibilityLabel="I'm ready. Stops the rest" onPress={onStop} feel="tap"
          style={{ flexGrow: 1 }} contentStyle={go}>
          <Text style={[TYPE.bodyStrong, { color: C.bg }]}>{"I'm ready"}</Text>
        </PressableScale>
      </View>
      <Text style={[TYPE.caption, { marginTop: SP.sm }]}>Target {Math.floor(goal / 60)}:{String(goal % 60).padStart(2, "0")}</Text>
    </View>
  );
}
