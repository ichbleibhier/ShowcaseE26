/* One logged session, read-only: the web's opened history card (showHistorySession), its stat card
   (sessionCardHTML), the grade breakdown (the sections of session.quality) and sessionTechLegend.
   Fixing it (lane FG): a quiet "Fix this session" row at the foot opens SessionEditor. Figures come from the shared engine.
   Editorial + liquid shapes (lane RP2): the session's name is the big lowercase word, the grade is a big number (green when it is a
   good one), the figures are a stat triplet, each exercise is a heading over hairline set rows, the grade parts are hairline rows
   with a thin bar. No card per item, no glow. */
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { unitsOf } from "../../lib/workout";
import { Button, Chip, ProgressTrack, Rise } from "../kit";
import { E, ETYPE } from "../theme";
import { FEEL_WORDS, TECH, dayLabel, engineFor, figures, fmtDate, setLines, supersetMap } from "./model";
import { gradeTone } from "../scales";
import { eDelay } from "../anim";
import { ED, SP } from "../tokens";
import { GlassHead } from "../editorial/GlassHead";
import { sessionHead } from "../editorial/heads";
import { HairlineRow } from "../editorial";
import { SessionEditor } from "./SessionEditor";
import { workoutOut } from "../data/model";
import { shareFile } from "../data/files";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const GUT = { marginHorizontal: ED.gutter } as const;

export function SessionDetail({ id, onBack }: { id?: string; onBack?: () => void }) {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const [fixing, setFixing] = useState(false);
  const [said, setSaid] = useState("");
  const unit = unitsOf(state);
  const s = (state.sessions || []).find((x) => x.id === id) as Any;
  const engine = useMemo(() => (s ? engineFor(state) : null), [state, s]);
  /* what the export would hold, for the row under it (index.html openWorkoutExport's subtitle) */
  const out = useMemo(() => { try { return id ? workoutOut(state, Date.now(), id) : null; } catch { return null; } }, [state, id]);
  const top = { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 };
  if (!s || !engine) {
    return (
      <ScrollView testID="session-detail" contentContainerStyle={top} style={{ flex: 1, backgroundColor: E.bg }}>
        <View style={GUT}><Text testID="session-missing" style={ETYPE.title}>That session is not in your history.</Text></View>
        {onBack ? <View style={GUT}><Button title="Back to history" kind="quiet" onPress={onBack} /></View> : null}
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
  const head = sessionHead(s.workoutId);
  const gt = q ? gradeTone(q.pct) : "neutral";
  const gradeInk = gt === "good" ? E.green : E.ink;
  /* one VoiceOver element per figure, read as it always was ("1,234 lb moved"); the number inside is drawing only */
  const stat = (v: string, k: string, u?: string, say?: string) => (
    <View key={k} accessible accessibilityLabel={say || `${v}${u ? " " + u : ""} ${k}`} style={{ flexBasis: "44%", flexGrow: 1 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: SP.xs }}><Text style={ETYPE.numS} maxFontSizeMultiplier={1.15}>{v}</Text>{u ? <Text style={ETYPE.callout}>{u}</Text> : null}</View>
        <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{k}</Text>
      </View>
    </View>
  );
  const heading = (t: string) => <Text accessibilityRole="header" style={[ETYPE.bodyStrong, st.section]}>{t}</Text>;
  return (
    <ScrollView testID="session-detail" style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={top}>
      <View style={GUT}>
        {onBack ? <Button testID="session-back" title="Back to history" kind="quiet" onPress={onBack} /> : null}
        <Text style={[ETYPE.meta, { marginTop: SP.sm }]}>{fmtDate(s.date)}</Text>
        {/* GLASS SLOT: the shapes lane's render for the session word goes behind this word */}
        {head ? <Rise delay={eDelay(0)}>
          {/* the six days with art: the word is baked into the glass head; the live title stays (testID) but is drawn invisible */}
          <GlassHead head={head} label={name} testID="session-head" style={{ marginHorizontal: -ED.gutter, marginTop: SP.sm }}>
            <Text testID="session-title" numberOfLines={2} maxFontSizeMultiplier={1.15} style={[ETYPE.displayM, { textTransform: "lowercase" }]}>{name}</Text>
          </GlassHead>
        </Rise> : <Rise delay={eDelay(0)}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: SP.sm }}>
            <Text testID="session-title" accessibilityRole="header" accessibilityLabel={name} numberOfLines={2} maxFontSizeMultiplier={1.15}
              style={[ETYPE.displayM, { textTransform: "lowercase", flexShrink: 1 }]}>{name}</Text>
            <Text importantForAccessibility="no" accessibilityElementsHidden style={ETYPE.displayM}>{"."}</Text>
          </View>
        </Rise>}
        {/* ramp-back (index.html rmpBadgeHTML): a session logged while a ramp ran is marked, nothing more */}
        {s.rampBack ? <View testID="session-rampback" style={{ flexDirection: "row", marginTop: SP.sm }}><Chip>Ramp-Back</Chip></View> : null}
        {s.feel ? <Text testID="session-feel" style={[ETYPE.callout, { marginTop: SP.sm }]}>{FEEL_WORDS[s.feel - 1]}</Text> : null}
        {s.note ? <Text testID="session-note" style={[ETYPE.body, { fontStyle: "italic", marginTop: SP.sm, color: E.ink2 }]}>“{s.note}”</Text> : null}
      </View>

      {q ? <Rise delay={eDelay(1)}>
        <View style={[GUT, { marginTop: SP.xl }]}>
          <Text testID="session-grade" style={[ETYPE.num, { color: gradeInk }]} maxFontSizeMultiplier={1.4}
            accessibilityLabel={`Graded ${q.grade}, ${Math.round(q.pct * 100)} percent`}>{q.grade} · {Math.round(q.pct * 100)}%</Text>
          <View style={{ marginTop: SP.md }}><ProgressTrack value={q.pct} tone={gt === "good" ? "good" : "neutral"} height={4} label={`Grade ${Math.round(q.pct * 100)} percent`} /></View>
        </View>
      </Rise> : null}

      <Rise delay={eDelay(2)}>
        <View style={[st.stats, GUT]}>
          {stat(fmt(f.volume), "moved", unit)}
          {stat(String(f.sets), "sets")}
          {f.minutes ? stat(String(f.minutes), "on the clock", "min") : null}
          {f.prs ? stat(String(f.prs), f.prs > 1 ? "records" : "record", undefined, `${f.prs} ${f.prs > 1 ? "PRs" : "PR"}`) : null}
        </View>
      </Rise>

      {entries.map((e, i) => {
        const warm = (() => { try { return engine.entryWarmups(e) as boolean[]; } catch { return [] as boolean[]; } })();
        const lines = setLines(e, warm);
        const m = ss[i];
        const tags = ((e.tech || []) as Any[]).filter((t) => t && TECH[t.k]).map((t) => TECH[t.k].label + (t.detail ? ` (${t.detail})` : ""));
        const card = (
          <View testID={`entry-${i}`} style={[GUT, { marginTop: ED.section - SP.md }]}>
            <Text accessibilityRole="header" style={ETYPE.title}>{m ? `${m.letter}${m.pos} ` : ""}{e.name}</Text>
            {tags.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.xs, marginTop: SP.sm }}>{tags.map((t) => <Chip key={t}>{t}</Chip>)}</View> : null}
            {e.swapFrom ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>⇄ instead of {e.swapFrom}</Text> : null}
            {m && m.pos === 1 ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>superset with {m.partner}: a set of each back to back, rest only after the pair</Text> : null}
            {e.note ? <Text style={[ETYPE.label, { fontStyle: "italic", marginTop: SP.xs }]}>{e.note}</Text> : null}
            <View style={{ marginTop: SP.sm }}>
              {lines.map((l, k) => (
                <View key={l.key} testID={`entry-${i}-set`} accessible accessibilityLabel={l.label}
                  style={{ paddingVertical: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
                  <Text style={[ETYPE.body, { opacity: l.warmup ? 0.6 : 1 }]}>{l.side ? `${l.side}  ` : ""}{l.text}{l.warmup ? "  · warm-up" : ""}</Text>
                  {l.flag ? <Text style={[ETYPE.label, { color: E.ink2 }]}>{l.flag}</Text> : null}
                  {l.subs.length ? <Text style={ETYPE.label}>({l.subs.join(", ")})</Text> : null}
                </View>
              ))}
            </View>
          </View>);
        return <Rise key={i} delay={eDelay(3 + Math.min(i, 3))}>{card}</Rise>;
      })}

      {prRows.length ? (
        <View style={GUT}>
          {heading("Records set that day")}
          {prRows.map((r, i) => (
            <View key={i} testID={`record-${i}`} accessible accessibilityLabel={`${r.kind}, ${r.name}, ${r.weight} for ${r.reps}`} style={st.line}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{r.name}</Text>
              <Text style={[ETYPE.bodyStrong, { color: E.green }]}>{r.weight} × {r.reps}</Text>
              <Text style={[ETYPE.label, { color: E.green, marginLeft: SP.sm }]}>{String(r.kind)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {sections.length ? (
        <View style={GUT}>
          {heading("The grade, part by part")}
          {q.total != null ? <Text testID="grade-total" style={[ETYPE.callout, { marginBottom: SP.sm }]}>{q.total} of {q.max} points</Text> : null}
          {sections.map((x) => {
            const r = x.max ? x.pts / x.max : 0, good = gradeTone(r) === "good";
            return (
              <View key={x.key} testID={`section-${x.key}`} accessible accessibilityLabel={`${x.label}: ${x.grade}, ${x.pts} of ${x.max}. ${(x.why || []).join(" ")}${x.tip ? ` ${x.tip}` : ""}`} style={st.sec}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}>
                  <Text style={[ETYPE.bodyStrong, { flexShrink: 1 }]}>{x.label}</Text>
                  <Text style={[ETYPE.callout, good && { color: E.green }]}>{x.grade} · {Math.round(x.pts * 10) / 10}/{x.max}</Text>
                </View>
                <View style={{ marginVertical: SP.sm }}><ProgressTrack value={r} tone={good ? "good" : "neutral"} height={3} /></View>
                {(x.why || []).map((w: string, k: number) => <Text key={k} style={ETYPE.label}>{w}</Text>)}
                {x.tip ? <Text style={[ETYPE.label, { color: E.ink2 }]}>{x.tip}</Text> : null}
              </View>);
          })}
        </View>
      ) : null}

      {supersets.length || techs.size ? (
        <View style={GUT}>
          {heading("How to read this")}
          {supersets.length ? <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>Superset {supersets.join(", ")}. The two movements sharing a letter were alternated: a set of one, straight into a set of the other, and only then a rest. They are listed separately so each keeps its own loads, but they were not done as separate blocks: read them a round at a time, set 1 against set 1.</Text> : null}
          {[...techs].map((k) => <Text key={k} style={[ETYPE.callout, { marginBottom: SP.sm }]}>{TECH[k].label}. {TECH[k].cue}{TECH[k].sub ? ` Each ${TECH[k].sub} is listed on its own line under the set it came from.` : " It changes how the set is taken rather than adding pieces to it."}</Text>)}
        </View>
      ) : null}
      {/* lane FG: correct what was logged */}
      <View style={{ marginTop: ED.section - SP.md }}>
        <HairlineRow testID="session-fix" label="Fix this session" sub="Weights, reps, date, or delete it" onPress={() => setFixing(true)} />
        {/* ONE WORKOUT, OUT (index.html openWorkoutExport). The backup is every workout; this is the
            one on the screen, which is what goes to a coach or beside a spreadsheet. The web offers
            Copy and Download; a phone has one share sheet that covers both, so there is one action. */}
        <HairlineRow testID="session-export" label="Export this workout"
          sub={out ? `${out.exercises} ${out.exercises === 1 ? "exercise" : "exercises"}, ${out.workingSets} working sets, as JSON` : "Every set with its load, reps, effort and rest"}
          last onPress={async () => {
            if (!out) { setSaid("That session is not here any more."); return; }
            try { const r = await shareFile(out.file); setSaid(r === "shared" ? "" : "Sharing is not available on this device."); }
            catch { setSaid("Couldn't write the file. Try again."); }
          }} />
        {said ? <Text testID="session-export-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, GUT, { marginTop: SP.sm }]}>{said}</Text> : null}
      </View>
      {id ? <SessionEditor id={id} visible={fixing} onClose={() => setFixing(false)} onDeleted={() => { setFixing(false); onBack?.(); }} /> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.lg, marginTop: SP.xl, paddingVertical: SP.xl, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair },
  section: { marginTop: ED.section, marginBottom: SP.sm },
  line: { flexDirection: "row", alignItems: "baseline", paddingVertical: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair },
  sec: { paddingVertical: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair },
});
