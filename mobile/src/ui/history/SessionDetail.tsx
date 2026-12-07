/* One logged session, read-only: the web's opened history card (showHistorySession), its stat card
   (sessionCardHTML), the grade breakdown (the sections of session.quality) and sessionTechLegend.
   Editing, deleting and exporting are not here. Figures come from the shared engine. */
import { useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button } from "../kit";
import { WebCard as Card, CardLabel as Label } from "../look2/parts";
import { C, T } from "../theme";
import { FEEL_WORDS, TECH, dayLabel, engineFor, figures, fmtDate, setLines, supersetMap } from "./model";

import { GUTTER, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export function SessionDetail({ id, onBack }: { id?: string; onBack?: () => void }) {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const unit = unitsOf(state);
  const s = (state.sessions || []).find((x) => x.id === id) as Any;
  const engine = useMemo(() => (s ? engineFor(state) : null), [state, s]);
  const top = { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 };
  if (!s || !engine) {
    return (
      <ScrollView testID="session-detail" contentContainerStyle={top} style={{ flex: 1, backgroundColor: C.bg }}>
        <Card><Text testID="session-missing" style={T.body}>That session is not in your history.</Text></Card>
        {onBack ? <View style={{ paddingHorizontal: SP.lg }}><Button title="Back to history" kind="quiet" onPress={onBack} /></View> : null}
      </ScrollView>
    );
  }
  const q = s.quality as Any;
  let prRows: Any[] = [];
  try { prRows = engine.sessionPRs(s) || []; } catch { prRows = []; }
  const f = figures(s, prRows.length);
  const entries = (s.entries || []) as Any[];
  const ss = supersetMap(entries);
  const techs = new Set<string>();
  entries.forEach((e) => (e.tech || []).forEach((t: Any) => { if (t && TECH[t.k]) techs.add(t.k); }));
  const supersets = ss.filter((x) => x && x.pos === 1).map((x) => x!.letter);
  const sections = q && Array.isArray(q.sections) ? (q.sections as Any[]).filter((x) => !x.skipped) : [];
  const name = dayLabel(state, s);
  const stat = (v: string, k: string) => (
    <View key={k} style={{ marginRight: SP.xl, marginBottom: SP.sm }} accessible accessibilityLabel={`${v} ${k}`}>
      <Text style={T.h2}>{v}</Text><Text style={T.small}>{k}</Text>
    </View>
  );
  return (
    <ScrollView testID="session-detail" style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={top}>
      <View style={{ paddingHorizontal: GUTTER, marginBottom: SP.md }}>
        {onBack ? <Button testID="session-back" title="Back to history" kind="quiet" onPress={onBack} /> : null}
        <Text style={T.label}>{fmtDate(s.date)}</Text>
        <Text testID="session-title" accessibilityRole="header" style={T.hero}>{name}</Text>
        {q ? <Text testID="session-grade" style={T.h2} accessibilityLabel={`Graded ${q.grade}, ${Math.round(q.pct * 100)} percent`}>{q.grade} · {Math.round(q.pct * 100)}%</Text> : null}
        {s.feel ? <Text testID="session-feel" style={T.small}>{FEEL_WORDS[s.feel - 1]}</Text> : null}
        {s.note ? <Text testID="session-note" style={[T.body, { fontStyle: "italic", marginTop: SP.sm }]}>“{s.note}”</Text> : null}
      </View>

      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {stat(`${fmt(f.volume)} ${unit}`, "moved")}
          {stat(String(f.sets), "sets")}
          {f.minutes ? stat(`${f.minutes} min`, "on the clock") : null}
          {f.prs ? stat(String(f.prs), f.prs > 1 ? "PRs" : "PR") : null}
        </View>
      </Card>

      {entries.map((e, i) => {
        const warm = (() => { try { return engine.entryWarmups(e) as boolean[]; } catch { return [] as boolean[]; } })();
        const lines = setLines(e, warm);
        const m = ss[i];
        const tags = ((e.tech || []) as Any[]).filter((t) => t && TECH[t.k]).map((t) => TECH[t.k].label + (t.detail ? ` (${t.detail})` : ""));
        return (
          <Card key={i}>
            <View testID={`entry-${i}`}>
              <Text accessibilityRole="header" style={T.h2}>{m ? `${m.letter}${m.pos} ` : ""}{e.name}</Text>
              {tags.length ? <Text style={T.small}>{tags.join(" · ")}</Text> : null}
              {e.swapFrom ? <Text style={T.small}>⇄ instead of {e.swapFrom}</Text> : null}
              {m && m.pos === 1 ? <Text style={T.small}>superset with {m.partner}: a set of each back to back, rest only after the pair</Text> : null}
              {e.note ? <Text style={[T.small, { fontStyle: "italic" }]}>{e.note}</Text> : null}
              {lines.map((l) => (
                <View key={l.key} testID={`entry-${i}-set`} accessible accessibilityLabel={l.label} style={{ paddingVertical: SP.xs }}>
                  <Text style={T.body}>{l.side ? `${l.side}  ` : ""}{l.text}{l.warmup ? "  · warm-up" : ""}</Text>
                  {l.flag ? <Text style={T.small}>{l.flag}</Text> : null}
                  {l.subs.length ? <Text style={T.small}>({l.subs.join(", ")})</Text> : null}
                </View>
              ))}
            </View>
          </Card>
        );
      })}

      {prRows.length ? (
        <Card>
          <Label>records set that day</Label>
          {prRows.map((r, i) => (
            <View key={i} testID={`record-${i}`} accessible accessibilityLabel={`${r.kind}, ${r.name}, ${r.weight} for ${r.reps}`} style={{ paddingVertical: SP.xs }}>
              <Text style={[T.label, { color: C.warn }]}>{String(r.kind)}</Text>
              <Text style={T.body}>{r.name} · {r.weight} × {r.reps}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {sections.length ? (
        <Card>
          <Label>the grade, part by part</Label>
          {q.total != null ? <Text testID="grade-total" style={T.small}>{q.total} of {q.max} points</Text> : null}
          {sections.map((x) => (
            <View key={x.key} testID={`section-${x.key}`} accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}. ${(x.why || []).join(" ")}${x.tip ? ` ${x.tip}` : ""}`} style={{ paddingVertical: SP.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={T.body}>{x.label}</Text>
                <Text style={[T.body, { color: C.dim }]}>{x.grade} · {Math.round(x.pts * 10) / 10}/{x.max}</Text>
              </View>
              {(x.why || []).map((w: string, k: number) => <Text key={k} style={T.small}>{w}</Text>)}
              {x.tip ? <Text style={[T.small, { color: C.ok }]}>{x.tip}</Text> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {supersets.length || techs.size ? (
        <Card>
          <Label>how to read this</Label>
          {supersets.length ? <Text style={[T.small, { marginBottom: SP.sm }]}>Superset {supersets.join(", ")}. The two movements sharing a letter were alternated: a set of one, straight into a set of the other, and only then a rest. They are listed separately so each keeps its own loads, but they were not done as separate blocks: read them a round at a time, set 1 against set 1.</Text> : null}
          {[...techs].map((k) => <Text key={k} style={[T.small, { marginBottom: SP.sm }]}>{TECH[k].label}. {TECH[k].cue}{TECH[k].sub ? ` Each ${TECH[k].sub} is listed on its own line under the set it came from.` : " It changes how the set is taken rather than adding pieces to it."}</Text>)}
        </Card>
      ) : null}
    </ScrollView>
  );
}
