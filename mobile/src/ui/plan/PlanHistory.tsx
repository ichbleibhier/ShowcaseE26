/* WHAT CHANGED YOUR PLAN (index.html openPlanHistory): the plan log, newest first, with
   "Put back" on every change that carries a photograph. The putting back is the engine's
   planRevert, run on a copy. Changes read back from your logged sessions (the web's
   "from your log" rows) are not shown on the phone yet. */
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useApp } from "../../state/AppState";
import { Segmented } from "../kit";
import { E, ETYPE } from "../theme";
import { useTabInset } from "../inset";
import { announce, joinLabel } from "../a11y";
import { BackBar, Mini, Note } from "./parts";
import { changeLines, historyRows, planRevertable, revertChange } from "./planops";
import { undoAdopt } from "./build/model";

import { ED, GAP, SP } from "../tokens";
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
    await app.replaceState((s) => {
      /* A plan built by hand carries a photograph of the whole plan before it (lane PB); the
         engine's planRevert works one exercise at a time, so that row comes back through it. */
      const row = ((s as Any).planLog || []).find((c: Any) => c && c.at === at);
      if (row && row.before && !planRevertable(row)) {
        const u = undoAdopt(s, at, Date.now()); res = { ok: u.ok }; return u.ok ? u.state : s;
      }
      const r = revertChange(s, at, Date.now()); res = r.res; return r.res.ok ? r.state : s;
    });
    if (!res.ok) say(res.why === "missing" ? "Those movements are not in your plan any more." : "That one has already been put back.");
    else say(res.missing ? `Put back. ${res.missing} could not be found.` : "Put back.");
  };
  let day = "";
  return (
    <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingBottom: tabInset }}>
      <BackBar title="What changed your plan" onBack={onBack} />
      <View style={{ marginTop: SP.sm, marginHorizontal: ED.gutter }}>
        <Segmented value={all ? "all" : "struct"} items={[
          { id: "all", label: "Everything", onPress: () => setAll(true), testID: "ph-all" },
          { id: "struct", label: "Structural only", onPress: () => setAll(false), testID: "ph-struct" }]} />
      </View>
      <View style={{ paddingHorizontal: ED.gutter }}>
        <Note>{"Newest first. Anything Element 26 wrote from a finding can be put back exactly as it was. " + (all ? "Everything is here, loads included." : "Ordinary load changes are left out. This is the structural stuff.")}</Note>
        {shown.length === 0 ? (
          <Text style={ETYPE.callout} testID="ph-empty">{all
            ? "Nothing has changed your plan yet. Everything Element 26 writes into your plan lands here, and so does every edit you make yourself."
            : "Nothing has restructured your plan yet. Exercises added, swapped or removed, and rep ranges changed, land here with a way back."}</Text>) : null}
        {shown.map((c) => {
          const head = c.date !== day ? (day = c.date, <Text key={"d" + c.at} accessibilityRole="header" style={[ETYPE.label, { marginTop: GAP.group, marginBottom: SP.xs }]}>{dateWord(c.date)}</Text>) : null;
          const lines = changeLines(c).slice(0, 4);
          const title = c.kind === "revert" ? "Put back" : c.name || "Plan";
          return (
            <View key={c.at + ":" + title}>
              {head}
              <View style={{ paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: E.hair, opacity: c.reverted ? 0.6 : 1 }} testID={`ph-row-${c.at}`}>
                <Text style={ETYPE.bodyStrong} accessibilityLabel={joinLabel([title, ...lines, c.reverted ? "put back" : ""], ". ")}>{title}</Text>
                {lines.map((l, i) => <Text key={i} style={ETYPE.callout}>{l}</Text>)}
                {c.note && c.kind !== "weight" ? <Text style={[ETYPE.label, { color: E.ink3 }]}>{String(c.note)}</Text> : null}
                {c.reverted ? <Text style={[ETYPE.label, { color: E.green, marginTop: SP.xs }]}>Put back</Text>
                  : (planRevertable(c) || (c.before && c.kind !== "revert")) ? <View style={{ flexDirection: "row", marginTop: SP.sm }}><Mini title="Put back" label={`Put back the change to ${title}`} testID={`ph-undo-${c.at}`} onPress={() => back(c.at)} /></View> : null}
              </View>
            </View>
          );
        })}
        {rows.length > MAX ? <Note>{`Showing the newest ${MAX} of ${rows.length}.`}</Note> : null}
        {msg ? <Text style={[ETYPE.callout, { marginTop: SP.sm, color: E.ink }]} accessibilityLiveRegion="polite" testID="plan-msg">{msg}</Text> : null}
      </View>
    </ScrollView>
  );
}
