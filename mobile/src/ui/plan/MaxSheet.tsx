/* YOUR MAX FOR A MOVEMENT, SEEN AND CHANGED (index.html openMaxSheet).
   A plan that writes a lift in percentages needs one number to take them from. This sheet shows the one it
   is using, takes a true one-rep max or works one out from a set, and where the plan runs the lift on a
   training max (5/3/1) takes that too. The numbers are maxes.ts's, which asks the engine.

   <MaxSheet name visible onClose /> is for whatever screen shows a percentage load; it holds no state of
   its own beyond the boxes, and saves through the app. */
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button, Field, Sheet } from "../kit";
import { E, ETYPE } from "../theme";
import { SP } from "../tokens";
import { announce } from "../a11y";
import { maxRead, maxSave, maxWorkOut } from "./maxes";

export function MaxSheet({ name, visible, onClose }: { name: string; visible: boolean; onClose: () => void }) {
  const app = useApp();
  return <MaxSheetFor name={name} visible={visible} onClose={onClose} state={app.state as State} commit={(fn) => app.replaceState(fn)} now={Date.now()} />;
}

export function MaxSheetFor({ name, visible, onClose, state, commit, now }:
  { name: string; visible: boolean; onClose: () => void; state: State; commit: (fn: (s: State) => State) => unknown; now: number }) {
  const read = useMemo(() => maxRead(state, now, name), [state, now, name]);
  const [w, setW] = useState(read.cur);
  const [sw, setSw] = useState("");
  const [sr, setSr] = useState("");
  const [tm, setTm] = useState(read.tmSet);
  const [msg, setMsg] = useState("");
  /* reopened, the boxes show what is stored now, not what was typed last time */
  useEffect(() => { if (visible) { setW(read.cur); setTm(read.tmSet); setSw(""); setSr(""); setMsg(""); } }, [visible, name]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const r = maxSave(state, now, name, w, read.wantsTm ? tm : null);
    if (!r) { setMsg("A number for the weight, or leave the box empty"); return; }
    commit(() => r.state);
    announce(r.said);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={`Your ${name} max`} keyboard testID="max-sheet"
      sub="Your plan writes this lift in percentages, so it needs one number to take them from. A true one-rep max if you know it; otherwise the heaviest set you are sure of and how many reps it was.">
      <Field label="One-rep max" testID="max-w" keyboardType="decimal-pad" value={w} onChangeText={setW} placeholder={read.est != null ? String(read.est) : read.unit} />
      <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>Or work it out from a set you have done:</Text>
      <View style={{ flexDirection: "row", gap: SP.sm }}>
        <Field label="Weight" testID="max-sw" keyboardType="decimal-pad" value={sw} onChangeText={setSw} style={{ flex: 1 }} />
        <Field label="Reps" testID="max-sr" keyboardType="number-pad" value={sr} onChangeText={setSr} style={{ flex: 1 }} />
      </View>
      <Button title="Work it out" kind="secondary" testID="max-calc" onPress={() => {
        const r = maxWorkOut(state, now, sw, sr);
        if (!r) { setMsg("A weight and a rep count, and it'll do the rest"); return; }
        setW(String(r.max)); setMsg(r.said);
      }} />
      {read.est != null ? (
        <Text testID="max-est" style={[ETYPE.callout, { marginTop: SP.sm }]}>
          Your log's best estimate is <Text style={ETYPE.bodyStrong}>{read.estSay}</Text>. Leave the box empty to keep using that.
        </Text>
      ) : null}
      {read.wantsTm ? (
        <View style={{ marginTop: SP.lg }}>
          <Field label="Training max" testID="max-tm" keyboardType="decimal-pad" value={tm} onChangeText={setTm} placeholder={read.tmNow || read.unit} />
          <Text testID="max-tm-note" style={ETYPE.callout}>
            Your plan takes its percentages from this rather than from a true max. Empty keeps it at {read.tmPct}% of the figure above, which is where 5/3/1 says to start; it then goes up {read.tmStep} at the end of each cycle on its own.
          </Text>
        </View>
      ) : null}
      {msg ? <Text testID="max-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { color: E.ink2, marginTop: SP.md }]}>{msg}</Text> : null}
      <Button title="Save" testID="max-save" onPress={save} />
      <Button title="Cancel" kind="quiet" testID="max-cancel" onPress={onClose} />
    </Sheet>
  );
}
