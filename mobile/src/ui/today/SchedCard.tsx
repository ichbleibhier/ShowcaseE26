/* LANE AS: THE MISSED-WORKOUT CARD ON THE PHONE, the web's schedCardHTML in the editorial kit. Hairline above,
   one cream button (the engine's best option), the rest as quiet buttons, "Why this?" folded, a preview sheet
   before anything is written, and an undo line afterwards. Every word comes from the engine (sched.ts). */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { State } from "@element26/core";
import { Button, Sheet } from "../kit";
import { PrimaryButton } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, HIT, SP } from "../tokens";
import type { Commit } from "./CheckIns";
import { schedApply, schedPreview, schedUndo, type SchedOffer, type SchedRow } from "./sched";

export function SchedCard({ state, offer, commit, now, onHide }: { state: State; offer: SchedOffer; commit: Commit; now: Date; onHide: () => void }) {
  const [why, setWhy] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const best = offer.options.find((o) => o.k === offer.best) || offer.options[0];
  const rest = offer.options.filter((o) => o !== best);
  const choose = (k: string) => { if (k === "rest" || k === "today") onHide(); else setPick(k); };
  const pv = pick ? schedPreview(state, now, pick) : null;
  const opt = pick ? offer.options.find((o) => o.k === pick) : null;
  return (
    <View testID="sched-card" style={{ marginHorizontal: ED.gutter, marginTop: SP.xl, paddingTop: SP.lg, borderTopWidth: 1, borderTopColor: E.hair }}>
      <Text accessibilityRole="header" style={[ETYPE.title, { marginBottom: SP.xs }]} testID="sched-title">{offer.title}</Text>
      <Text style={[ETYPE.callout, { marginBottom: SP.md }]} testID="sched-body">{offer.body}</Text>
      <PrimaryButton testID={"sched-" + best.k} title={best.label} onPress={() => choose(best.k)} block />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginTop: SP.sm }}>
        {rest.map((o) => <Button key={o.k} testID={"sched-" + o.k} kind="quiet" title={o.label} onPress={() => choose(o.k)} />)}
      </View>
      <Pressable testID="sched-why" accessibilityRole="button" accessibilityState={{ expanded: why }} onPress={() => setWhy(!why)}
        style={{ minHeight: HIT, justifyContent: "center" }}>
        <Text style={ETYPE.bodyStrong}>Why this?</Text>
      </Pressable>
      {why ? offer.why.map((w, i) => <Text key={i} style={[ETYPE.callout, { marginBottom: SP.xs }]} testID={"sched-why-" + i}>{"• " + w}</Text>) : null}
      <Sheet visible={!!pick} onClose={() => setPick(null)} testID="sched-preview" title={opt ? opt.label : ""}
        sub={pick === "letgo" ? offer.name + " is let go. Your week carries on as planned."
          : pick === "swap" ? (offer.today ? "Today's workout is the one that waits now. It will be offered on your next rest day." : "")
          : "Only today changes. The rest of your week stays as it is."}>
        <View style={{ flexDirection: "row", paddingVertical: SP.sm }}>
          <Text style={[ETYPE.label, { flex: 1.1 }]}> </Text><Text style={[ETYPE.label, { flex: 1 }]}>Planned</Text><Text style={[ETYPE.label, { flex: 1 }]}>After</Text>
        </View>
        {(pv ? pv.rows : []).map((r) => (
          <View key={r.date} accessible accessibilityLabel={r.day + ": " + (r.changed ? r.now + ", becomes " + r.after : r.now)}
            style={{ flexDirection: "row", paddingVertical: SP.sm, borderTopWidth: 1, borderTopColor: E.hair }}>
            <Text style={[ETYPE.callout, { flex: 1.1 }]}>{r.day}</Text>
            <Text style={[ETYPE.callout, { flex: 1 }]}>{r.now}</Text>
            <Text style={[r.changed ? ETYPE.bodyStrong : ETYPE.callout, { flex: 1 }]}>{r.after}</Text>
          </View>
        ))}
        <View style={{ marginTop: SP.lg }}>
          <PrimaryButton testID="sched-apply" title="Apply" block onPress={() => {
            const k = pick as string; setPick(null);
            commit((s) => schedApply(s, now, k) || s, k === "letgo" ? "Let go. Your week carries on" : offer.name + " is today");
          }} />
          <Button testID="sched-cancel" kind="quiet" title="Cancel" onPress={() => setPick(null)} />
        </View>
      </Sheet>
    </View>
  );
}

export function SchedUndo({ row, say, commit, now }: { row: SchedRow; say: string; commit: Commit; now: Date }) {
  if (!say) return null;
  return (
    <View testID="sched-done" style={{ marginHorizontal: ED.gutter, marginTop: SP.xl, paddingTop: SP.lg, borderTopWidth: 1, borderTopColor: E.hair }}>
      <Text style={ETYPE.callout}>{say}</Text>
      <View style={{ alignSelf: "flex-start" }}>
        <Button testID="sched-undo" kind="quiet" title="Undo" onPress={() => commit((s) => schedUndo(s, now, row.id) || s, "Put back")} />
      </View>
    </View>
  );
}
