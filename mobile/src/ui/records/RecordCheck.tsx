/* SETTINGS > CHECK YOUR RECORDS (owner, 18 Dec 2026: "do the fixing and finding bad records").

   The web's own checker (index.html recordIssues / recordFix / recordUndo, through the engine):
   a weight far from anything you lift on that exercise, reps or effort nobody does, a ticked set
   with no reps, a workout dated in the future or saved twice. Each one offers what it thinks was
   meant, taking it out, or "It's right" (never asked again). Nothing changes without a tap, and
   the last change can be undone. Editorial: the count as the big number, one hairline row per
   finding, small outline buttons; the one cream button is Undo, and only when there is one. */
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { RecordIssue } from "@element26/core";
import { useApp } from "../../state/AppState";
import { changeWith, readEngine } from "../../lib/engineops";
import { BigNumber, PrimaryButton } from "../editorial";
import { Chip } from "../settings/controls";
import { announce } from "../a11y";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";

const KIND: Record<RecordIssue["kind"], string> = { weight: "Weight", reps: "Reps", rpe: "Effort", noreps: "No reps", future: "Date", dupe: "Saved twice" };
const removeWord = (k: RecordIssue["kind"]) => k === "dupe" ? "Remove the copy" : k === "rpe" ? "Clear the effort" : "Take the set out";

export function RecordCheck() {
  const { state, replaceState } = useApp();
  const [said, setSaid] = useState("");
  const { list, undo } = useMemo(() => {
    const e = readEngine(state);
    return { list: e.recordIssues(), undo: ((state as any).recordFixLog || []).length as number };
  }, [state]);
  const act = async (fn: (e: ReturnType<typeof readEngine>) => string | null, fallback: string) => {
    let msg: string | null = null;
    await replaceState((st) => { const r = changeWith(st, fn); msg = r.out; return msg ? r.state : st; });
    const text = msg || fallback;
    setSaid(text);
    announce(text, { queue: true });
  };
  return (
    <View testID="record-check" style={{ paddingHorizontal: ED.gutter }}>
      <BigNumber value={list.length} size="l" label="Worth a look" testID="rc-count" />
      <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{list.length ? (list.length === 1 ? "thing worth a look" : "things worth a look") : "nothing looks wrong"}</Text>
      <Text style={[ETYPE.callout, { marginTop: SP.md }]}>Typos that sit far from what you usually lift, impossible reps or effort, and workouts saved twice. Nothing changes until you choose.</Text>
      {said ? <Text testID="rc-said" accessibilityRole="alert" style={[ETYPE.meta, { marginTop: SP.md }]}>{said}</Text> : null}
      {list.map((x) => (
        <View key={x.key} testID={"rc-" + x.kind} style={{ borderTopWidth: 1, borderTopColor: E.hair, paddingTop: SP.md, paddingBottom: SP.sm, marginTop: SP.md }}>
          <Text style={ETYPE.label}>{KIND[x.kind]}</Text>
          <Text style={[ETYPE.bodyStrong, { marginTop: 2 }]}>{x.where}</Text>
          <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{x.say}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginTop: SP.sm }}>
            {x.suggest != null ? <Chip testID="rc-suggest" title={"Make it " + x.suggest} onPress={() => act((e) => e.recordFix(x.key, "suggest"), "That record has changed since this list was drawn.")} /> : null}
            {x.kind !== "future" ? <Chip testID="rc-remove" title={removeWord(x.kind)} onPress={() => act((e) => e.recordFix(x.key, "remove"), "That record has changed since this list was drawn.")} /> : null}
            <Chip testID="rc-keep" title="It's right" onPress={() => act((e) => e.recordFix(x.key, "keep"), "That record has changed since this list was drawn.")} />
          </View>
        </View>
      ))}
      {undo ? <View style={{ marginTop: SP.xl }}><PrimaryButton testID="rc-undo" title="Undo the last change" onPress={() => act((e) => e.recordUndo(), "Nothing to undo.")} /></View> : null}
    </View>
  );
}
