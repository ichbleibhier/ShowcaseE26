/* WHAT CHANGED YOUR PLAN (index.html openPlanHistory): the plan log, newest first, with
   "Put back" on every change that carries a photograph. The putting back is the engine's
   planRevert, run on a copy. Changes read back from your logged sessions (the web's
   "from your log" rows) are not shown on the phone yet. */
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useApp } from "../../state/AppState";
import { GlassCard, Seg } from "../kit";
import { C, INK, SEM, TYPE } from "../theme";
import { useTabInset } from "../inset";
import { announce, joinLabel } from "../a11y";
import { BackBar, Mini, Note } from "./parts";
import { changeLines, historyRows, planRevertable, revertChange } from "./planops";

import { GAP, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const dateWord = (d: string) => { const t = new Date(d + "T12:00:00"); return isNaN(t.getTime()) ? d : t.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }); };
const MAX = 60;

export function PlanHistory({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const tabInset = useTabInset();
  const [all, setAll] = useState(true);
  const [msg, setMsg] = useState("");
  const rows = historyRows(app.state, all);
  const shown = rows.slice(0, MAX);
  const say = (m: string) => { setMsg(m); announce(m, { queue: true }); };
  const back = async (at: number) => {
    let res: Any = null;
    await app.replaceState((s) => { const r = revertChange(s, at, Date.now()); res = r.res; return r.res.ok ? r.state : s; });
    if (!res.ok) say(res.why === "missing" ? "Those movements are not in your plan any more." : "That one has already been put back.");
    else say(res.missing ? `Put back. ${res.missing} could not be found.` : "Put back.");
  };
  let day = "";
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <BackBar title="What changed your plan" onBack={onBack} />
      <View style={{ marginTop: SP.sm }}>
        <Seg value={all ? "all" : "struct"} items={[
          { id: "all", label: "Everything", onPress: () => setAll(true), testID: "ph-all" },
          { id: "struct", label: "Structural only", onPress: () => setAll(false), testID: "ph-struct" }]} />
      </View>
      <GlassCard blur={false} pad={SP.lg}>
        <Note>{"Newest first. Anything Element 26 wrote from a finding can be put back exactly as it was. " + (all ? "Everything is here, loads included." : "Ordinary load changes are left out. This is the structural stuff.")}</Note>
        {shown.length === 0 ? (
          <Text style={TYPE.callout} testID="ph-empty">{all
            ? "Nothing has changed your plan yet. Everything Element 26 writes into your plan lands here, and so does every edit you make yourself."
            : "Nothing has restructured your plan yet. Exercises added, swapped or removed, and rep ranges changed, land here with a way back."}</Text>) : null}
        {shown.map((c) => {
          const head = c.date !== day ? (day = c.date, <Text key={"d" + c.at} accessibilityRole="header" style={[TYPE.caption, { marginTop: GAP.group, marginBottom: SP.xs }]}>{dateWord(c.date)}</Text>) : null;
          const lines = changeLines(c).slice(0, 4);
          const title = c.kind === "revert" ? "Put back" : c.name || "Plan";
          return (
            <View key={c.at + ":" + title}>
              {head}
              <View style={{ paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,.09)", opacity: c.reverted ? 0.6 : 1 }} testID={`ph-row-${c.at}`}>
                <Text style={TYPE.bodyStrong} accessibilityLabel={joinLabel([title, ...lines, c.reverted ? "put back" : ""], ". ")}>{title}</Text>
                {lines.map((l, i) => <Text key={i} style={TYPE.callout}>{l}</Text>)}
                {c.note && c.kind !== "weight" ? <Text style={[TYPE.caption, { color: C.faint }]}>{String(c.note)}</Text> : null}
                {c.reverted ? <Text style={[TYPE.caption, { color: SEM.good.ink, marginTop: SP.xs }]}>Put back</Text>
                  : planRevertable(c) ? <View style={{ flexDirection: "row", marginTop: SP.sm }}><Mini title="Put back" label={`Put back the change to ${title}`} testID={`ph-undo-${c.at}`} onPress={() => back(c.at)} /></View> : null}
              </View>
            </View>
          );
        })}
        {rows.length > MAX ? <Note>{`Showing the newest ${MAX} of ${rows.length}.`}</Note> : null}
        {msg ? <Text style={[TYPE.callout, { marginTop: SP.sm, color: INK.one }]} accessibilityLiveRegion="polite" testID="plan-msg">{msg}</Text> : null}
      </GlassCard>
    </ScrollView>
  );
}
