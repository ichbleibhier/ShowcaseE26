/* THE SHEETS BEHIND A VOLUME BAR (index.html openVolFix, openVolAdjust).
   Tap a muscle's bar in "A look at your plan" and this opens: where the muscle stands against its
   minimum, target and ceiling, what to do about it in the web's own words, and the ways to do it.
   "Choose where it comes off" (or "goes") opens the second sheet, the adjuster, where every movement
   that trains the muscle has its own stepper and the weekly total is recomputed as you go. Nothing is
   written until Apply.

   The numbers and the writes are vol.ts's, which asks the engine. This file is the arrangement. Both
   sheets are one component because the web's adjuster has a Back that returns to the first. State
   comes in as a prop and every write goes out through `commit(fn)`, the same shape as the ramp-back
   sheet, so a test can hold the state in a box; VolSheetsHost is the one that holds it in the app. */
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { Button, PressableScale, Sheet } from "../kit";
import { E, ETYPE, SEM } from "../theme";
import { R, SP } from "../tokens";
import { announce } from "../a11y";
import { Mini } from "./parts";
import { r1, lm } from "./quality";
import { volAdd, volAddExerciseDay, volAdjTotal, volAdjust, volApplyAdjust, volCut, volFix, volLeave, volSpread, volUnleave,
  type Done, type VolFix } from "./vol";

type Commit = (fn: (s: State) => State) => unknown;
const inkOf = (s: string) => (s === "under" ? SEM.bad.ink : s === "over" ? SEM.warn.ink : SEM.good.ink);

/* **bold** markers in the web's sentences become bold runs */
function Rich({ text, style, testID }: { text: string; style?: object; testID?: string }) {
  const parts = text.split("**");
  return (
    <Text testID={testID} style={[ETYPE.callout, style]}>
      {parts.map((p, i) => (i % 2 ? <Text key={i} style={ETYPE.bodyStrong}>{p}</Text> : p))}
    </Text>
  );
}

export function VolSheets({ g, state, commit, now, onClose, onAddExercise }:
  { g: string | null; state: State; commit: Commit; now: number; onClose: () => void; onAddExercise?: (wid: string) => void }) {
  const [view, setView] = useState<"fix" | "adjust">("fix");
  const [want, setWant] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");
  const { height } = useWindowDimensions();
  /* a fresh muscle always opens on the fix sheet, with nothing half-typed from the last one */
  useEffect(() => { setView("fix"); setWant({}); setMsg(""); }, [g]);

  const fix = useMemo(() => (g ? volFix(state, now, g) : null), [g, state, now]);
  const adj = useMemo(() => (g ? volAdjust(state, now, g) : null), [g, state, now]);

  /* a write: the engine's answer is committed and the sheet closes, or the reason it said no stays on screen */
  const run = (d: Done) => {
    if (!d.ok) { setMsg(d.said); if (d.said) announce(d.said); return; }
    commit(() => d.state);
    if (d.said) announce(d.said);
    onClose();
  };
  const visible = !!g && !!fix;

  if (view === "adjust" && g && adj) {
    const t = volAdjTotal(adj, want);
    const word = t.state === "under" ? "under the minimum" : t.state === "over" ? "past the ceiling" : "in range";
    return (
      <Sheet visible onClose={onClose} title={adj.name} testID="vadj-sheet">
        <ScrollView style={{ maxHeight: height * 0.7 }} showsVerticalScrollIndicator={false}>
          <View style={s.tot}>
            <Text testID="vadj-total" style={[ETYPE.numS, { color: inkOf(t.state) }]}>{r1(t.v)}</Text>
            <Text style={[ETYPE.callout, { flex: 1 }]}>
              {`sets a week: ${word}\n${r1(adj.mev)} minimum, ${r1(adj.mrv)} ceiling${Math.abs(t.v - adj.was) > 0.05 ? ", was " + r1(adj.was) : ""}`}
            </Text>
          </View>
          {adj.entries.map((c) => {
            const n = want[c.key] == null ? c.sets : want[c.key];
            const step = (d: number) => setWant((w) => ({ ...w, [c.key]: Math.max(0, Math.min(adj.max, (w[c.key] == null ? c.sets : w[c.key]) + d)) }));
            return (
              <View key={c.key} testID={`vadj-row-${c.key}`} style={[s.row, n === 0 && { opacity: 0.6 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={ETYPE.bodyStrong}>{c.name}</Text>
                  <Text style={ETYPE.label}>{`${c.day} \u00b7 ${Math.round(c.f * 100)}% of each set${n === 0 ? " \u00b7 will be removed" : ""}`}</Text>
                </View>
                <Mini title={"\u2212"} label={`One fewer set of ${c.name}`} testID={`vadj-minus-${c.key}`} onPress={() => step(-1)} />
                <Text testID={`vadj-n-${c.key}`} accessibilityLabel={`${n} sets`} style={[ETYPE.numXS, s.n, n !== c.sets && { color: SEM.good.ink }]}>{n}</Text>
                <Mini title="+" label={`One more set of ${c.name}`} testID={`vadj-plus-${c.key}`} onPress={() => step(1)} />
              </View>
            );
          })}
          <Text style={[ETYPE.callout, { color: E.ink3, marginTop: SP.md }]}>
            Nothing is saved until you apply it. A movement taken to zero is removed from the day.
          </Text>
          <Button title="Apply" testID="vadj-apply" onPress={() => {
            const d = volApplyAdjust(state, now, adj.g, want);
            /* nothing changed: the web just closes */
            if (!d.ok) { onClose(); return; }
            run(d);
          }} />
          <Button title="Back" kind="quiet" testID="vadj-back" onPress={() => { setWant({}); setView("fix"); }} />
        </ScrollView>
      </Sheet>
    );
  }

  const f: VolFix | null = fix;
  return (
    <Sheet visible={visible} onClose={onClose} title={f ? `${f.sym}  ${f.name}` : undefined} testID="volfix-sheet">
      {f ? (
        <ScrollView style={{ maxHeight: height * 0.72 }} showsVerticalScrollIndicator={false}>
          <View testID="volfix-bar" accessible accessibilityRole="image"
            accessibilityLabel={`${r1(f.v)} sets a week. Minimum ${lm(f.mev)}, target ${lm(f.top)}, ceiling ${lm(f.mrv)}`} style={s.track}>
            <View style={[s.fill, { width: `${f.fillPct}%`, backgroundColor: inkOf(f.state) }]} />
            {f.overTo > f.overFrom ? <View style={[s.over, { left: `${f.overFrom}%`, width: `${f.overTo - f.overFrom}%` }]} /> : null}
            {f.ticks.map((k, i) => <View key={i} style={[s.tick, { left: `${k.at}%` }, k.aim && s.aim]} />)}
          </View>
          <View style={s.scale} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {f.scale.map((w, i) => (
              <Text key={i} style={[ETYPE.label, s.word, w.at === "start" ? { left: 0 } : w.at === "end" ? { right: 0 } : { left: `${w.at}%` },
                w.warn && { color: SEM.warn.ink }]}>{w.text}</Text>
            ))}
          </View>
          <Rich testID="volfix-say" style={{ marginTop: SP.md }}
            text={`Your plan gives ${f.name.toLowerCase()} **${r1(f.v)} sets a week**. ${f.say}`} />
          {f.kept ? (
            <View testID="volfix-kept" style={s.kept}>
              <Rich text={f.kept === "priority"
                ? "**Kept on purpose.** You asked the builder to prioritise this one, so it is not flagged below its ceiling."
                : `**Kept on purpose.** You left this as it is at ${f.keptV} sets a week. It comes back if the figure moves by more than a set, or if a cycle says this muscle is overreached.`} />
              {f.kept !== "priority" ? <Mini title="Undo" label="Stop keeping it on purpose" testID="volfix-unleave"
                onPress={() => { const d = volUnleave(state, now, f.g); commit(() => d.state); onClose(); }} /> : null}
            </View>
          ) : null}
          {f.choices.length ? (
            <View style={{ marginTop: SP.lg }}>
              <Text style={ETYPE.label}>What would you like to do?</Text>
              {f.choices.map((c) => {
                /* the exercise editor belongs to the day screen; with no way there, the row is not offered */
                if (c.id === "ex" && !onAddExercise) return null;
                const go = () => {
                  setMsg("");
                  if (c.id === "leave") return run(volLeave(state, now, f.g));
                  if (c.id === "pick") return setView("adjust");
                  if (c.id === "ex") { const wid = volAddExerciseDay(state, now, f.g); onClose(); if (wid && onAddExercise) onAddExercise(wid); return undefined; }
                  if (c.id === "spread") return run(volSpread(state, now, f.g, f.state));
                  if (c.id === "cut") return run(volCut(state, now, f.g, false));
                  if (c.id === "cutdeep") return run(volCut(state, now, f.g, true));
                  return run(volAdd(state, now, f.g));
                };
                return (
                  <PressableScale key={c.id + c.title} testID={`volfix-${c.id}`} accessibilityRole="button" scale={false}
                    accessibilityLabel={`${c.title}. ${c.sub}`} onPress={go}
                    contentStyle={[s.choice, c.primary && { borderColor: E.ink }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={ETYPE.bodyStrong}>{c.title}</Text>
                      <Text style={ETYPE.callout}>{c.sub}</Text>
                    </View>
                    <Text style={[ETYPE.title, { color: E.ink3 }]}>{"\u203a"}</Text>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}
          {msg ? <Text testID="volfix-msg" accessibilityLiveRegion="polite" style={[ETYPE.callout, { color: SEM.warn.ink, marginTop: SP.md }]}>{msg}</Text> : null}
          <View style={{ marginTop: SP.xl }}>
            <Text style={ETYPE.label}>What to aim for</Text>
            {f.rows.map((r) => (
              <View key={r.k} style={s.fact}><Text style={[ETYPE.callout, { flex: 1 }]}>{r.k}</Text><Text style={ETYPE.bodyStrong}>{r.v}</Text></View>
            ))}
            <Text testID="volfix-science" style={[ETYPE.callout, { marginTop: SP.md, color: E.ink3 }]}>{f.science}</Text>
          </View>
          <Button title="Done" kind="quiet" testID="volfix-done" onPress={onClose} />
        </ScrollView>
      ) : null}
    </Sheet>
  );
}

/* the sheets as the Plan tab mounts them: the live state, and the app's own save */
export function VolSheetsHost({ g, onClose, onAddExercise }: { g: string | null; onClose: () => void; onAddExercise?: (wid: string) => void }) {
  const app = useApp();
  return <VolSheets g={g} state={app.state as State} commit={(fn) => app.replaceState(fn)} now={Date.now()} onClose={onClose} onAddExercise={onAddExercise} />;
}

const s = StyleSheet.create({
  track: { height: 12, borderRadius: 6, backgroundColor: E.hair, overflow: "hidden", position: "relative", marginTop: SP.sm },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  over: { position: "absolute", top: 0, bottom: 0, backgroundColor: SEM.warn.ink, opacity: 0.55 },
  tick: { position: "absolute", top: 0, bottom: 0, width: 2, backgroundColor: E.ink2 },
  aim: { backgroundColor: E.ink3 },
  scale: { height: 20, marginTop: SP.xs, position: "relative" },
  word: { position: "absolute", top: 0 },
  kept: { marginTop: SP.md, padding: SP.md, borderWidth: 1, borderColor: E.hair, borderRadius: R.card },
  choice: { flexDirection: "row", alignItems: "center", gap: SP.md, minHeight: 44, paddingVertical: SP.md, paddingHorizontal: SP.lg,
    borderWidth: 1, borderColor: E.hair, borderRadius: R.card, marginTop: SP.sm },
  fact: { flexDirection: "row", gap: SP.md, paddingVertical: SP.xs, alignItems: "baseline" },
  tot: { flexDirection: "row", alignItems: "center", gap: SP.md, marginBottom: SP.md },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: SP.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: E.hair },
  n: { minWidth: 32, textAlign: "center", marginHorizontal: SP.xs },
});
