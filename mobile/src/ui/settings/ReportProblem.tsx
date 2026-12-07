/* "Report a problem", as the web's Contact support sheet: three kinds, a text box, what goes
   with it, and a Send button. Settings passes `onSend` (lib/api.ts sendReport, the web's
   POST /report); without it Send checks the text and nothing leaves the phone. */
import { useEffect, useRef, useState } from "react";
import * as buzz from "../../lib/haptics";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, Label, PressableScale } from "../kit";
import { ACCENT, C, ELEV, FONT, GLASS, T, TYPE } from "../theme";
import { announce, useFocusNow } from "../a11y";

import { BTN_HEIGHT, FS, R, SP } from "../tokens";
export const KINDS = [
  { k: "help", t: "I need help", q: "How can we help?", ph: "e.g. I can't find where to download my data" },
  { k: "bug", t: "Something's broken", q: "What happened?", ph: "e.g. Tapped finish on Upper A and the grade screen came up blank" },
  { k: "idea", t: "An idea", q: "What's your idea?", ph: "e.g. Let me reorder exercises during a workout" },
] as const;
export type Sender = (r: { kind: string; text: string }) => Promise<{ ok: boolean; why?: string }>;

export function ReportProblem({ onSend }: { onSend?: Sender }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>("help");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const { ref: resRef, focus: focusRes } = useFocusNow();
  const said = useRef("");
  /* the result (validation, sent, failed) is spoken once when it appears; an error also takes focus */
  useEffect(() => {
    if (!msg) { said.current = ""; return; }
    if (msg === said.current) return;
    said.current = msg;
    announce(msg, { queue: true, priority: "high" });
    if (!msg.startsWith("Sent to support")) focusRes();
  }, [msg]); // eslint-disable-line react-hooks/exhaustive-deps
  const ko = KINDS.find((o) => o.k === kind) || KINDS[0];
  const send = async () => {
    if (text.trim().length < 5) { setMsg("Tell us a bit more first."); return; }
    if (!onSend) { setMsg("Sending is not switched on in this preview yet. Nothing was sent, and your text is still here."); return; }
    const r = await onSend({ kind: ko.k, text: text.trim() });
    if (r.ok) { setText(""); setMsg("Sent to support. Thank you."); } else setMsg("Could not send that: " + (r.why || "try again later") + ". Your text is still here.");
  };
  return (
    <Card>
      <Label>Help and support</Label>
      {!open ? <Button testID="report-open" kind="quiet" title="Report a problem" onPress={() => setOpen(true)} /> : (<>
        <Text style={[T.small, { marginBottom: SP.sm }]}>Be as specific as you can: what you tapped, what you expected, and what happened instead.</Text>
        {/* one choice of three: a radio group, each option says whether it is the selected one */}
        <View accessibilityRole="radiogroup" accessibilityLabel="What kind of report">
          {KINDS.map((o) => {
            const on = o.k === kind;
            return (
              <PressableScale key={o.k} testID={"kind-" + o.k} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }} feel="none"
                accessibilityLabel={o.t} onPress={buzz.withSelect(() => setKind(o.k))}
                style={{ marginVertical: SP.xs }} contentStyle={[s.btn, on ? s.primary : s.quiet]}>
                <Text style={[s.btnText, on && { color: C.bg }]}>{o.t}</Text>
              </PressableScale>);
          })}
        </View>
        <Text style={[T.body, { marginTop: SP.sm }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{ko.q}</Text>
        <TextInput testID="report-text" accessibilityLabel={ko.q} placeholder={ko.ph} placeholderTextColor={C.faint}
          multiline value={text} onChangeText={setText}
          selectionColor={ACCENT.solid} style={{ minHeight: 120, marginTop: SP.sm, padding: SP.lg, borderRadius: R.inner, borderCurve: "continuous", borderWidth: 1, borderColor: GLASS.regular.border, backgroundColor: GLASS.thin.tint, color: C.text, fontFamily: FONT, fontSize: FS.body, textAlignVertical: "top" }} />
        <Text style={[T.small, { marginTop: SP.sm }]}>Sent with it: the app version, your phone's system, your units, how many sessions you have logged, your split, any recent error messages, and your Element 26 ID, so a reply can reach you. No workouts, loads or notes are sent.</Text>
        <Button testID="report-send" title="Send to support" onPress={send} />
        <Button kind="quiet" title="Cancel" onPress={() => { setOpen(false); setMsg(""); }} />
        {msg ? <Text style={[T.small, { marginTop: SP.sm }]} testID="report-msg" ref={resRef} accessible accessibilityRole={msg.startsWith("Sent to support") ? undefined : "alert"}>{msg}</Text> : null}
      </>)}
    </Card>
  );
}
const s = StyleSheet.create({
  btn: { minHeight: BTN_HEIGHT, borderRadius: R.pill, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl },
  primary: { backgroundColor: C.text, borderWidth: 1, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") },
  quiet: { backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.regular.border },
  btnText: { fontFamily: FONT, fontSize: FS.body, fontWeight: "600", color: C.text },
});
