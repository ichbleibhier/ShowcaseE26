/* "Report a problem", as the web's Contact support sheet (index.html openReportSheet): the kinds, a
   text box, what goes with it, and a Send button. Settings passes `onSend` (lib/api.ts sendReport,
   the web's POST /report); without it Send checks the text and nothing leaves the phone.

   THE KINDS AND THE REASONS ARE THE ENGINE'S NOW. They were typed out here, which meant a kind added
   to index.html would never reach the phone and a wording fixed there would have to be fixed twice.
   The same goes for what stops a report going out (reportBlocker) and the sentence that explains it
   (REPORT_WHY), which the phone did not say at all: it let somebody write a report, press send and
   find out afterwards. Now the reason is on the screen before they start writing.

   What goes with a report is read rather than described: reportDiag counts the sessions, names the
   split and the units and says whether the account is in the cloud, so the line under the box is
   this phone's own figures and not a sentence that might not be true any more. */
import { useEffect, useRef, useState } from "react";
import * as buzz from "../../lib/haptics";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, Label, PressableScale } from "../kit";
import { ACCENT, C, ELEV, FONT, GLASS, T, TYPE } from "../theme";
import { announce, useFocusNow } from "../a11y";
import { createEngine } from "@element26/core";

import { BTN_HEIGHT, FS, R, SP } from "../tokens";
export interface ReportKind { k: string; send: string; t: string; q: string; ph: string }
export type Sender = (r: { kind: string; text: string }) => Promise<{ ok: boolean; why?: string }>;

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/* index.html's REPORT_KINDS, REPORT_WHY, reportDiag and reportBlocker, read off the engine. The
   `why` sentences carry the web's <b> tags, which have no meaning here, so they are stripped. */
const plain = (h: string) => String(h || "").replace(/<[^>]+>/g, "");
export interface ReportFacts { kinds: ReportKind[]; blocked: string; why: string; sent: string }
/* THE ENGINE CANNOT SEE THIS PHONE'S ACCOUNT. reportBlocker reads the web's own ACCT, and the phone
   keeps its credential in the keychain (lib/secure.ts) rather than in the training state, so the
   engine would always answer "account" here however the person is signed in. `signedIn` is what the
   app knows, and it clears that one blocker; every other reason the engine gives still stands. */
export function reportFacts(st: Any, version: string, signedIn = false): ReportFacts {
  try {
    const e: Any = createEngine({});
    e.setState(JSON.parse(JSON.stringify(st || {})));
    const kinds: ReportKind[] = (e.REPORT_KINDS || []).map((o: Any) => ({ k: String(o.k), send: String(o.send || o.k),
      t: String(o.t), q: String(o.q), ph: String(o.ph) }));
    let blocked = String(e.reportBlocker() || "");
    if (blocked === "account" && signedIn) blocked = "";
    const WHY = e.REPORT_WHY || {};
    const d: Any = e.reportDiag() || {};
    /* the web's "Sent with it" line, read from this phone rather than described */
    const sent = [version, d.units, `${d.sessions} ${d.sessions === 1 ? "session" : "sessions"}`,
      d.split || "no split", d.cloud ? "cloud account" : "device account"].filter(Boolean).join(" \u00b7 ");
    return { kinds, blocked, why: blocked ? plain(WHY[blocked] || WHY.server) : "", sent };
  } catch {
    return { kinds: [], blocked: "", why: "", sent: "" };
  }
}
/* KINDS is kept as an export because tests and Settings read it; it is now whatever the engine says,
   read once, with the web's own three as the answer when the engine cannot be built at all. */
export const KINDS: ReportKind[] = reportFacts({}, "").kinds.length ? reportFacts({}, "").kinds : [
  { k: "help", send: "other", t: "I need help", q: "How can we help?", ph: "e.g. I can't find where to download my data" },
  { k: "bug", send: "bug", t: "Something's broken", q: "What happened?", ph: "e.g. Tapped finish on Upper A and the grade screen came up blank" },
  { k: "idea", send: "idea", t: "An idea", q: "What's your idea?", ph: "e.g. Let me reorder exercises during a workout" },
];

/* `state` and `version` are passed in rather than read from the app, so this component stays pure
   and can be rendered on its own, which is how its tests render it. With neither, it falls back to
   the web's own three kinds and says nothing about a blocker, because it has nothing to read.
   `signedIn` is whether this phone holds a cloud credential, which only the app knows. */
export function ReportProblem({ onSend, state, version = "", signedIn = false }: { onSend?: Sender; state?: Any; version?: string; signedIn?: boolean }) {
  const facts = reportFacts(state || {}, version, signedIn);
  const kinds = facts.kinds.length ? facts.kinds : KINDS;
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
  const ko = kinds.find((o) => o.k === kind) || kinds[0];
  const send = async () => {
    if (text.trim().length < 5) { setMsg("Tell us a bit more first."); return; }
    if (!onSend) { setMsg("Sending is not switched on in this preview yet. Nothing was sent, and your text is still here."); return; }
    /* the engine names what the service calls each kind ("help" goes out as "other"), which the
       phone was sending as its own key */
    const r = await onSend({ kind: ko.send, text: text.trim() });
    if (r.ok) { setText(""); setMsg("Sent to support. Thank you."); } else setMsg("Could not send that: " + (r.why || "try again later") + ". Your text is still here.");
  };
  return (
    <Card>
      <Label>Help and support</Label>
      {!open ? <Button testID="report-open" kind="quiet" title="Report a problem" onPress={() => setOpen(true)} /> : (<>
        <Text style={[T.small, { marginBottom: SP.sm }]}>Be as specific as you can: what you tapped, what you expected, and what happened instead.</Text>
        {/* WHY IT WOULD NOT GO, BEFORE ANYTHING IS WRITTEN (index.html reportBlocker / REPORT_WHY).
            The phone used to let somebody write a report, press send and find out afterwards. */}
        {facts.blocked ? <Text testID="report-blocked" accessibilityRole="alert" style={[T.small, { marginBottom: SP.sm, color: C.text }]}>{facts.why}</Text> : null}
        {/* one choice of three: a radio group, each option says whether it is the selected one */}
        <View accessibilityRole="radiogroup" accessibilityLabel="What kind of report">
            {kinds.map((o) => {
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
        {/* read from this phone (reportDiag), not described, so the line is true as it stands */}
        <Text testID="report-sent-with" style={[T.small, { marginTop: SP.sm }]}>Sent with it: {facts.sent}. And your Element 26 ID, so a reply can reach you. No workouts, loads or notes are sent.</Text>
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
