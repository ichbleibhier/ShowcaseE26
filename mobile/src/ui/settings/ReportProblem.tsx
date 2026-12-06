/* "Report a problem", as the web's Contact support sheet: three kinds, a text box, what goes
   with it, and a Send button. Settings passes `onSend` (lib/api.ts sendReport, the web's
   POST /report); without it Send checks the text and nothing leaves the phone. */
import { useState } from "react";
import { Text, TextInput } from "react-native";
import { Button, Card, Label } from "../kit";
import { C, FONT, T } from "../theme";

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
        <Text style={[T.small, { marginBottom: 8 }]}>Be as specific as you can: what you tapped, what you expected, and what happened instead.</Text>
        {KINDS.map((o) => (
          <Button key={o.k} testID={"kind-" + o.k} kind={o.k === kind ? "primary" : "quiet"} title={o.t} onPress={() => setKind(o.k)} />
        ))}
        <Text style={[T.body, { marginTop: 8 }]}>{ko.q}</Text>
        <TextInput testID="report-text" accessibilityLabel={ko.q} placeholder={ko.ph} placeholderTextColor={C.faint}
          multiline value={text} onChangeText={setText}
          style={{ minHeight: 110, marginTop: 6, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2, color: C.text, fontFamily: FONT, fontSize: 16, textAlignVertical: "top" }} />
        <Text style={[T.small, { marginTop: 8 }]}>Sent with it: the app version, your phone's system, your units, how many sessions you have logged, your split, any recent error messages, and your Element 26 ID, so a reply can reach you. No workouts, loads or notes are sent.</Text>
        <Button testID="report-send" title="Send to support" onPress={send} />
        <Button kind="quiet" title="Cancel" onPress={() => { setOpen(false); setMsg(""); }} />
        {msg ? <Text style={[T.small, { marginTop: 6 }]} testID="report-msg" accessibilityLiveRegion="polite">{msg}</Text> : null}
      </>)}
    </Card>
  );
}
