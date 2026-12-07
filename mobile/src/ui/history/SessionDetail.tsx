/* One logged session, read-only: the web's opened history card (showHistorySession), its stat card
   (sessionCardHTML), the grade breakdown (the sections of session.quality) and sessionTechLegend.
   Editing, deleting and exporting are not here. Figures come from the shared engine.
   Redesign RB2: the grade is the moment (a lit panel with a bar), the figures are Stats on glass, each exercise is a
   frosted panel with its sets as rows, the grade sections carry ProgressTrack bars in luminous tones. */
import { useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button, Chip, GlassCard, ProgressTrack, Stat } from "../kit";
import { CardLabel as Label } from "../look2/parts";
import { C, INK, SEM, TYPE, toneOf } from "../theme";
import { FEEL_WORDS, TECH, dayLabel, engineFor, figures, fmtDate, setLines, supersetMap } from "./model";
import { gradeTone } from "../scales";
import { Reveal, stagger } from "../reveal";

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
        <GlassCard blur={false}><Text testID="session-missing" style={TYPE.headline}>That session is not in your history.</Text></GlassCard>
        {onBack ? <View style={{ paddingHorizontal: GUTTER }}><Button title="Back to history" kind="quiet" onPress={onBack} /></View> : null}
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
  const gt = q ? gradeTone(q.pct) : "neutral";
  /* one VoiceOver element per figure, read as it always was ("1,234 lb moved"); the Stat inside is drawing only */
  const stat = (v: string, k: string, u?: string, say?: string) => (
    <View key={k} accessible accessibilityLabel={say || `${v}${u ? " " + u : ""} ${k}`} style={{ flexBasis: "46%", flexGrow: 1 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Stat value={v} label={k} unit={u} size="title" /></View>
    </View>
  );
  return (
    <ScrollView testID="session-detail" style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={top}>
      <View style={{ paddingHorizontal: GUTTER, marginBottom: SP.md }}>
        {onBack ? <Button testID="session-back" title="Back to history" kind="quiet" onPress={onBack} /> : null}
        <Text style={[TYPE.caption, { marginTop: SP.sm }]}>{fmtDate(s.date)}</Text>
        <Text testID="session-title" accessibilityRole="header" style={[TYPE.display, { marginTop: SP.xs }]}>{name}</Text>
        {s.feel ? <Text testID="session-feel" style={[TYPE.callout, { marginTop: SP.sm }]}>{FEEL_WORDS[s.feel - 1]}</Text> : null}
        {s.note ? <Text testID="session-note" style={[TYPE.body, { fontStyle: "italic", marginTop: SP.sm, color: INK.two }]}>“{s.note}”</Text> : null}
      </View>

      {q ? <Reveal delay={60}>
        <GlassCard tone={gt} pad={SP.xl}>
          <Text testID="session-grade" style={[TYPE.numeral, { color: toneOf(gt).ink, textShadowColor: toneOf(gt).glow, textShadowRadius: 18 }]} maxFontSizeMultiplier={1.4}
            accessibilityLabel={`Graded ${q.grade}, ${Math.round(q.pct * 100)} percent`}>{q.grade} · {Math.round(q.pct * 100)}%</Text>
          <View style={{ marginTop: SP.md }}><ProgressTrack value={q.pct} tone={gt} height={10} label={`Grade ${Math.round(q.pct * 100)} percent`} /></View>
        </GlassCard>
      </Reveal> : null}

      <Reveal delay={120}>
        <GlassCard blur={false} pad={SP.xl}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.lg }}>
            {stat(fmt(f.volume), "moved", unit)}
            {stat(String(f.sets), "sets")}
            {f.minutes ? stat(String(f.minutes), "on the clock", "min") : null}
            {f.prs ? stat(String(f.prs), f.prs > 1 ? "records" : "record", undefined, `${f.prs} ${f.prs > 1 ? "PRs" : "PR"}`) : null}
          </View>
        </GlassCard>
      </Reveal>

      {entries.map((e, i) => {
        const warm = (() => { try { return engine.entryWarmups(e) as boolean[]; } catch { return [] as boolean[]; } })();
        const lines = setLines(e, warm);
        const m = ss[i];
        const tags = ((e.tech || []) as Any[]).filter((t) => t && TECH[t.k]).map((t) => TECH[t.k].label + (t.detail ? ` (${t.detail})` : ""));
        const card = (
          <GlassCard blur={false} pad={SP.lg}>
            <View testID={`entry-${i}`}>
              <Text accessibilityRole="header" style={TYPE.headline}>{m ? `${m.letter}${m.pos} ` : ""}{e.name}</Text>
              {tags.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.xs, marginTop: SP.sm }}>{tags.map((t) => <Chip key={t} tone="accent">{t}</Chip>)}</View> : null}
              {e.swapFrom ? <Text style={[TYPE.caption, { marginTop: SP.xs }]}>⇄ instead of {e.swapFrom}</Text> : null}
              {m && m.pos === 1 ? <Text style={[TYPE.caption, { marginTop: SP.xs }]}>superset with {m.partner}: a set of each back to back, rest only after the pair</Text> : null}
              {e.note ? <Text style={[TYPE.caption, { fontStyle: "italic", marginTop: SP.xs }]}>{e.note}</Text> : null}
              <View style={{ marginTop: SP.sm }}>
                {lines.map((l, k) => (
                  <View key={l.key} testID={`entry-${i}-set`} accessible accessibilityLabel={l.label}
                    style={{ paddingVertical: SP.sm, borderTopWidth: k ? 0.5 : 0, borderTopColor: "rgba(255,255,255,.09)" }}>
                    <Text style={[TYPE.body, { opacity: l.warmup ? 0.7 : 1 }]}>{l.side ? `${l.side}  ` : ""}{l.text}{l.warmup ? "  · warm-up" : ""}</Text>
                    {l.flag ? <Text style={[TYPE.caption, { color: SEM.warn.ink }]}>{l.flag}</Text> : null}
                    {l.subs.length ? <Text style={TYPE.caption}>({l.subs.join(", ")})</Text> : null}
                  </View>
                ))}
              </View>
            </View>
          </GlassCard>);
        return <Reveal key={i} delay={180 + stagger(i, 5)}>{card}</Reveal>;
      })}

      {prRows.length ? (
        <GlassCard blur={false} tone="warn" pad={SP.lg}>
          <Label>records set that day</Label>
          {prRows.map((r, i) => (
            <View key={i} testID={`record-${i}`} accessible accessibilityLabel={`${r.kind}, ${r.name}, ${r.weight} for ${r.reps}`} style={{ paddingVertical: SP.xs }}>
              <Text style={[TYPE.caption, { color: SEM.warn.ink }]}>{String(r.kind)}</Text>
              <Text style={TYPE.body}>{r.name} · {r.weight} × {r.reps}</Text>
            </View>
          ))}
        </GlassCard>
      ) : null}

      {sections.length ? (
        <GlassCard blur={false} pad={SP.lg}>
          <Label>the grade, part by part</Label>
          {q.total != null ? <Text testID="grade-total" style={[TYPE.callout, { marginBottom: SP.sm }]}>{q.total} of {q.max} points</Text> : null}
          {sections.map((x) => (
            <View key={x.key} testID={`section-${x.key}`} accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}. ${(x.why || []).join(" ")}${x.tip ? ` ${x.tip}` : ""}`} style={{ paddingVertical: SP.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}>
                <Text style={[TYPE.bodyStrong, { flexShrink: 1 }]}>{x.label}</Text>
                <Text style={[TYPE.callout, { color: toneOf(gradeTone(x.max ? x.pts / x.max : 0)).ink }]}>{x.grade} · {Math.round(x.pts * 10) / 10}/{x.max}</Text>
              </View>
              <View style={{ marginVertical: SP.sm }}><ProgressTrack value={x.max ? x.pts / x.max : 0} tone={gradeTone(x.max ? x.pts / x.max : 0)} height={6} /></View>
              {(x.why || []).map((w: string, k: number) => <Text key={k} style={TYPE.caption}>{w}</Text>)}
              {x.tip ? <Text style={[TYPE.caption, { color: SEM.good.ink }]}>{x.tip}</Text> : null}
            </View>
          ))}
        </GlassCard>
      ) : null}

      {supersets.length || techs.size ? (
        <GlassCard blur={false} pad={SP.lg}>
          <Label>how to read this</Label>
          {supersets.length ? <Text style={[TYPE.callout, { marginBottom: SP.sm }]}>Superset {supersets.join(", ")}. The two movements sharing a letter were alternated: a set of one, straight into a set of the other, and only then a rest. They are listed separately so each keeps its own loads, but they were not done as separate blocks: read them a round at a time, set 1 against set 1.</Text> : null}
          {[...techs].map((k) => <Text key={k} style={[TYPE.callout, { marginBottom: SP.sm }]}>{TECH[k].label}. {TECH[k].cue}{TECH[k].sub ? ` Each ${TECH[k].sub} is listed on its own line under the set it came from.` : " It changes how the set is taken rather than adding pieces to it."}</Text>)}
        </GlassCard>
      ) : null}
    </ScrollView>
  );
}
