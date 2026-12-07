/* THE WORKOUT. One card per exercise, a row per set: load, reps, RPE, and a tick. Saved to
   the phone after every change, so a closed app or a dead battery loses nothing. Finish
   writes a session in the web app's shape (lib/workout.ts).

   Lane A, as on the web: a one-limb movement is logged as left/right pairs (ui/workout/
   PairSet), a superset is one card of rounds labelled A1/A2 with the rest after each round,
   each set shows what it asks for (a wave's week, a percentage, a technique), a movement
   can be switched for today (the web's applySwap), notes in your own words, and the rest
   clock has +30s, -30s, "I'm ready" and the web's alarm.

   Each card carries the web app's advice, worked out by the web app's code (lib/coach.ts):
   the Beat line, the warm-up ramp, a PR badge on a record set, and after a tick the rest
   window for that movement. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as buzz from "../lib/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName } from "@element26/core";
import { useApp } from "../state/AppState";
import { isPair, pairFacts, pairWanted, rpeTracked, sessionOrder, setIsDone, setTouched, supersetGroups, swapChoices, unitsOf,
  type ActiveEntry, type SupersetGroup } from "../lib/workout";
import { Coach, clock, type CardView, type RestWindow } from "../lib/coach";
import type { Run } from "../lib/richtext";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";
import { announce, joinLabel, useLargeText } from "../ui/a11y";
import { GlassHero } from "../ui/glass/GlassHero";
import { elapsed } from "../ui/glass/figure";
import { PairSet } from "../ui/workout/PairSet";
import { SetTag } from "../ui/workout/SetTag";
import { RestControls } from "../ui/workout/RestControls";
import { restAlertMode } from "../ui/workout/restAlarm";
import { NoteSheet } from "../ui/workout/NoteSheet";
import { SwapSheet, type SwapWhy } from "../ui/workout/SwapSheet";

import { FS, NUM, R, SP } from "../ui/tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* On a waved plan each set asks for its own reps (the web's frozen setReps, with "+" on
   the last set when it is as many as you can); shown as the hint in the reps box. */
function setRepsHint(e: { frozen?: Record<string, unknown> }, si: number): string | undefined {
  const r = e.frozen && Array.isArray(e.frozen.setReps) ? (e.frozen.setReps as unknown[])[si] : undefined;
  if (r == null || r === "") return undefined;
  const last = Array.isArray(e.frozen!.setReps) && si === (e.frozen!.setReps as unknown[]).length - 1;
  return String(r) + (last && e.frozen!.amrapLast ? "+" : "");
}
/* A set row's input. flex + a 44-pt floor, never a fixed 64: the row has to fit a 320-pt screen
   (card inner width 256) with index, three inputs and the tick, and stack at large text. */
const cell = { ...NUM, fontFamily: FONT, fontSize: FS.strong, color: C.text, backgroundColor: C.card2, borderRadius: R.sm, paddingVertical: SP.md,
  paddingHorizontal: SP.xs, textAlign: "center", minWidth: 44, minHeight: 44, flex: 1 } as const;
const cellStacked = { ...cell, flex: 0, alignSelf: "stretch", textAlign: "left", paddingHorizontal: SP.md } as const;
export const SET_GAP = 6, SET_INDEX_W = 24, SET_TICK = 44;
const spokenSecs = (sec: number) => {
  const m = Math.floor(sec / 60), r = sec % 60;
  return joinLabel([m ? `${m} ${m === 1 ? "minute" : "minutes"}` : "", r || !m ? `${r} ${r === 1 ? "second" : "seconds"}` : ""], " ");
};

/* The web's Beat line: its tag as a label, bold runs bold, the footnote smaller below. */
function Tip({ runs }: { runs: Run[] }) {
  if (!runs.length) return null;
  const tag = runs.find((r) => r.cls === "ins-tag");
  const main = runs.filter((r) => r.cls !== "ins-tag" && r.cls !== "po-sub");
  const sub = runs.filter((r) => r.cls === "po-sub").map((r) => r.text).join("").trim();
  return (
    <View testID="tip" style={{ backgroundColor: C.card2, borderRadius: R.control, padding: SP.md, marginBottom: SP.md }}>
      {tag ? <Text style={[T.label, { marginBottom: SP.xs }]}>{tag.text.trim()}</Text> : null}
      <Text style={T.body}>{main.map((r, i) => <Text key={i} style={r.bold ? { fontWeight: "700" } : null}>{r.text}</Text>)}</Text>
      {sub ? <Text style={[T.small, { marginTop: SP.xs }]}>{sub}</Text> : null}
    </View>
  );
}
/* The warm-up ramp: a checklist you tick down, as on the web. Done rungs stop being buttons. */
function Warm({ v, done, onTick, name, ei }: { v: CardView; done: boolean[]; onTick: (wi: number) => void; name: string; ei: number }) {
  if (!v.warm.length) return null;
  return (
    <View testID="warm" style={{ marginBottom: SP.md }}>
      <Text accessibilityRole="header" style={[T.label, { marginBottom: SP.sm }]}>Warm-up{v.warmKind === "plan" ? " · from your plan" : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
        {v.warm.map((r, wi) => {
          const on = !!done[wi];
          const face = r.label + (r.reps ? " ×" + r.reps : "");
          /* a done rung stays a 44-pt checkbox (checked) instead of struck-through text; the state has
             no "un-tick" yet (AppState.tickWarm only sets), so pressing a done rung does nothing */
          return <Pressable key={wi} testID={on ? `warmdone-${ei}-${wi}` : `warm-${ei}-${wi}`} onPress={() => { if (!on) onTick(wi); }} hitSlop={4}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              accessibilityLabel={`${name} warm-up ${face}${on ? ", done" : ""}`} accessibilityHint={on ? undefined : "Marks this warm-up step done"}
              style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.sm, borderWidth: 1,
                borderColor: on ? C.ok : C.line, backgroundColor: on ? C.card2 : "transparent", flexDirection: "row", alignItems: "center", gap: SP.sm }}>
              {on ? <Text style={[T.small, { color: C.ok }]}>✓</Text> : null}
              <Text style={[T.body, on && { color: C.dim }]}>{face}</Text>
            </Pressable>;
        })}
      </View>
    </View>
  );
}
/* After a tick: how long you have rested, against the window the web sets for the movement. */
/* THE WORKOUT HERO IS THE CLOCK (as on the web): this session's elapsed time, with the
   glass ring low and right over its last digit. Its own component, so the once-a-second
   tick redraws the clock and not the cards. */
function WorkoutHero({ startedAt, day, done }: { startedAt: number; day: string; done: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const t = elapsed(startedAt, now);
  const since = new Date(startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return <GlassHero scene="workout" text={t} label={`${t} elapsed, since ${since}`}
    top={{ title: day, right: `${done} ${done === 1 ? "set" : "sets"} done` }} />;
}
/* The clock runs as Settings > The rest clock says (prefs.restClock, the web's restClockNow):
   "down" (the web's default) counts from this rest's target to zero and on into overtime as
   "−0:12"; "up" is a stopwatch from zero. The target is the web's restTargetSec(): a hand
   override (±30s) on the timer, else the low end of the rest window, else 90 s. */
export function restClockText(sec: number, target: number, down: boolean): { text: string; over: boolean } {
  if (!down) return { text: clock(sec), over: target > 0 && sec > target };
  const left = Math.round(target - sec), a = Math.abs(left);
  return { text: (left < 0 ? "\u2212" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"), over: left < 0 };
}
export function RestBar({ since, w, name, down = false, target }: { since: number; w: RestWindow; name: string; down?: boolean; target?: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.round((now - since) / 1000));
  const phase = sec > w.hi ? "over" : sec >= w.lo ? "in" : "resting";
  const color = phase === "over" ? C.warn : phase === "in" ? C.ok : C.text;
  /* VoiceOver hears the thresholds only (rest window reached, over target), never the seconds */
  const seen = useRef<{ since: number; phase: string }>({ since, phase });
  useEffect(() => {
    if (seen.current.since !== since) { seen.current = { since, phase }; return; }
    if (seen.current.phase === phase) return;
    seen.current.phase = phase;
    if (phase === "in") announce(`Rest window reached for ${name}`, { queue: true });
    else if (phase === "over") announce(`Rest is over the target for ${name}`, { queue: true });
  }, [phase, since, name]);
  const why = w.why && w.why.includes(clock(w.lo)) ? w.why : `${clock(w.lo)}–${clock(w.hi)}${w.why ? " · " + w.why : ""}`;
  const tgt = target && target > 0 ? Math.round(target) : (w.lo > 0 ? Math.round(w.lo) : 90);
  const face = restClockText(sec, tgt, down);
  const left = tgt - sec;
  const state = phase === "over" ? "Over the target" : phase === "in" ? "In the rest window" : "Still resting";
  return (
    <View testID="rest" accessible accessibilityLabel={joinLabel([`Rest after ${name}`, down ? (left >= 0 ? `${spokenSecs(left)} left` : `${spokenSecs(-left)} over`) : spokenSecs(sec), state, `Target ${spokenSecs(w.lo)} to ${spokenSecs(w.hi)}`], ". ")}
      style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingHorizontal: SP.xl, paddingVertical: SP.md }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: SP.md }}>
        <Text testID="rest-clock" style={[T.h2, { color, fontVariant: ["tabular-nums"] }]}>{face.text}</Text>
        <Text style={[T.small, { flexShrink: 1 }]}>{down ? (face.over ? "overtime, " : "left, ") : ""}rest after {name}</Text>
      </View>
      {/* the web's reason, which usually names the window; the bare window when it does not */}
      <Text style={T.small}>{why}</Text>
    </View>
  );
}

/* One set: index, load, reps, RPE and the tick. Normal text: one row of flexible inputs (min 44 wide, so
   it fits a 320-pt screen). Large text: the row stacks, the tick beside "Set n", every input full width
   with its caption above, so nothing is squeezed or pushed off screen. */
function SetRow({ e, ei, s, si, unit, hint, pr, onSet }: { e: Any; ei: number; s: Any; si: number; unit: string; hint?: string; pr?: string;
  onSet: (patch: Record<string, unknown>) => void }) {
  const large = useLargeText();
  const n = si + 1, unitWord = unit === "kg" ? "kilograms" : "pounds";
  const load = <TextInput testID={`w-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="decimal-pad" value={s.weight}
    accessibilityLabel={`${e.name} set ${n} load in ${unitWord}`} onChangeText={(v) => onSet({ weight: v.replace(",", ".") })} />;
  const reps = <TextInput testID={`r-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="number-pad" value={s.reps}
    accessibilityLabel={`${e.name} set ${n} reps`} accessibilityHint={hint ? `Target ${hint}` : undefined}
    placeholder={hint} placeholderTextColor={C.faint} onChangeText={(v) => onSet({ reps: v.replace(/[^0-9]/g, "") })} />;
  const rpe = <TextInput testID={`p-${ei}-${si}`} style={large ? cellStacked : cell} keyboardType="decimal-pad" value={s.rpe}
    accessibilityLabel={`${e.name} set ${n} effort, RPE`} accessibilityHint="Rate of perceived exertion: 1 is very easy, 10 is nothing left in the tank."
    onChangeText={(v) => onSet({ rpe: v.replace(",", ".") })} />;
  const tick = (
    <Pressable testID={`d-${ei}-${si}`} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} accessibilityLabel={`${e.name} set ${n} done`}
      hitSlop={8} onPress={() => { if (!s.done) buzz.success(); else buzz.tap(); onSet({ done: !s.done }); }}
      style={{ width: SET_TICK, height: SET_TICK, borderRadius: R.pill, alignItems: "center", justifyContent: "center",
        backgroundColor: s.done ? C.ok : C.card2, borderWidth: 1, borderColor: s.done ? C.ok : C.line }}>
      <Text style={{ color: C.text, fontSize: FS.strong }}>{s.done ? "✓" : ""}</Text>
    </Pressable>);
  const caption = (t: string) => <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[T.label, { marginBottom: 2, marginTop: SP.sm }]}>{t}</Text>;
  return (
    <View testID={`set-${ei}-${si}`} style={{ marginBottom: SP.sm }}>
      {large ? (
        <View testID={`set-stacked-${ei}-${si}`}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[T.body, { color: C.faint }]}>Set {n}</Text>{tick}
          </View>
          {caption(unit)}{load}{caption("reps")}{reps}{caption("RPE")}{rpe}
        </View>
      ) : (
        <View testID={`set-row-${ei}-${si}`} style={{ flexDirection: "row", alignItems: "center", gap: SET_GAP }}>
          <Text style={[T.body, { width: SET_INDEX_W, color: C.faint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{n}</Text>
          {load}{reps}{rpe}{tick}
        </View>
      )}
      {/* under the row, so the row keeps its columns */}
      {pr ? <Text testID={`pr-${ei}-${si}`} style={[T.label, { color: C.warn, marginLeft: large ? 0 : 30, marginTop: SP.xs }]}>{pr}</Text> : null}
    </View>
  );
}

type Notice = { text: string; at: number } | null;
/* The web says things in a toast; here a line over the rest bar, also read to VoiceOver. */
function useNotice() {
  const [n, setN] = useState<Notice>(null);
  useEffect(() => { if (!n) return; const t = setTimeout(() => setN(null), 4000); return () => clearTimeout(t); }, [n]);
  const say = useCallback((text: string | null | undefined) => {
    if (!text) return;
    setN({ text, at: Date.now() });
    announce(text, { queue: true });
  }, []);
  return { notice: n, say };
}

/* the rows of one exercise (all its sets, or one round of a superset) */
function Rows({ e, ei, sis, v, unit, rpeOn, liveSi, label, onSet, onSide, onTickPair, onSwapSides }: {
  e: ActiveEntry; ei: number; sis: number[]; v?: CardView; unit: string; rpeOn: boolean; liveSi: number; label?: (si: number) => string;
  onSet: (si: number, patch: Record<string, unknown>) => void; onSide: (si: number, sd: "L" | "R", patch: Record<string, unknown>) => void;
  onTickPair: (si: number) => void; onSwapSides: (si: number) => void;
}) {
  const large = useLargeText();
  const pair = isPair(e);
  return <>
    {!pair && !large ? (
      /* the column captions of the row below; each input already has its full name */
      <View style={{ flexDirection: "row", gap: SET_GAP, marginBottom: SP.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={[T.label, { width: SET_INDEX_W }]}>#</Text>
        <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>{unit}</Text>
        <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>reps</Text>
        <Text style={[T.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>rpe</Text>
        <View style={{ width: SET_TICK }} />
      </View>) : null}
    {sis.map((si) => {
      const s = e.sets[si];
      if (!s) return null;
      const rx = v?.rx[si];
      return <View key={si}>
        <SetTag rx={rx} ei={ei} si={si} unit={unit} typedLoad={pair ? (s.sides && Object.values(s.sides)[0]?.weight) : s.weight} />
        {pair
          ? <PairSet name={e.name} ei={ei} si={si} unit={unit} want={pairWanted(e, si)} sides={s.sides || {}} facts={pairFacts(e, si, rpeOn)}
              rx={rx} rpeOn={rpeOn} live={si === liveSi} label={label ? label(si) : undefined}
              onSide={(sd, patch) => onSide(si, sd, patch)} onTick={() => onTickPair(si)} onSwap={() => onSwapSides(si)} />
          : <SetRow e={e} ei={ei} s={s} si={si} unit={unit} hint={rx?.reps ?? setRepsHint(e, si)} pr={v?.prs[si] || undefined}
              onSet={(patch) => onSet(si, patch)} />}
        {s.unote ? <Text testID={`setnote-${ei}-${si}`} style={[T.small, { marginTop: -4, marginBottom: SP.sm }]}>Note: {s.unote}</Text> : null}
      </View>;
    })}
  </>;
}
/* what sits above an exercise's rows: its name (A1/A2 in a superset), the plan's target,
   a switch or a note, the Beat line, the warm-up */
function Head({ e, ei, v, tag, onTickWarm, onSwap, onNote }: { e: ActiveEntry; ei: number; v?: CardView; tag?: string;
  onTickWarm: (wi: number) => void; onSwap: () => void; onNote: () => void }) {
  const from = e.frozen && (e.frozen.swapFrom as string | undefined);
  const target = [e.plan.reps && e.plan.reps + " reps", e.plan.rpe && "RPE " + e.plan.rpe].filter(Boolean).join(" · ");
  const pair = isPair(e);
  return <>
    <Label header={false}>{[tag, target, pair ? "each side" : ""].filter(Boolean).join(" · ")}</Label>
    <Text style={[T.h2, { marginBottom: SP.xs }]} accessibilityRole="header" accessibilityLabel={joinLabel([tag, e.name])}>{e.name}</Text>
    {from ? <Text testID={`swapfrom-${ei}`} style={[T.small, { marginBottom: SP.xs }]}>Instead of {from} today</Text> : null}
    {e.unote ? <Text testID={`exnote-${ei}`} style={[T.small, { marginBottom: SP.xs }]}>Note: {e.unote}</Text> : null}
    <View style={{ flexDirection: "row", gap: SP.sm, marginBottom: SP.sm, flexWrap: "wrap" }}>
      <Pressable testID={`swap-${ei}`} accessibilityRole="button" accessibilityLabel={`Switch ${e.name} for something else`} onPress={onSwap}
        style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.control, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
        <Text style={T.small}>⇄ Switch exercise</Text>
      </Pressable>
      <Pressable testID={`note-${ei}`} accessibilityRole="button" accessibilityLabel={`${e.unote || e.sets.some((s) => s.unote) ? "Edit the note" : "Add a note"} about ${e.name}`}
        onPress={onNote} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.control, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
        <Text style={T.small}>{e.unote || e.sets.some((s) => s.unote) ? "Edit note" : "Add a note"}</Text>
      </Pressable>
    </View>
    {v ? <Tip runs={v.tip} /> : null}
    {v ? <Warm v={v} ei={ei} done={e.warmDone || []} name={e.name} onTick={onTickWarm} /> : null}
  </>;
}

export default function Workout() {
  const app = useApp();
  buzz.setHaptics((app.state as any).prefs); /* Settings > Buzz (prefs.haptics) */
  const insets = useSafeAreaInsets();
  const a = app.active;
  const [coach] = useState(() => new Coach());
  const unitNow = unitsOf(app.state);
  const views = useMemo(() => {
    if (!a) return [];
    try { return coach.view(app.state, a, unitNow); } catch { return []; }   // advice never blocks logging
  }, [coach, app.state, a, unitNow]);
  const { notice, say } = useNotice();
  const [noteFor, setNoteFor] = useState<{ ei: number; si: number | null } | null>(null);
  const [swapFor, setSwapFor] = useState<number | null>(null);
  const rt = a && a.restTimer;
  const restW = useMemo(() => {
    if (!a || !rt) return null;
    try { return coach.restFor(app.state, a, unitNow, rt.e, rt.s); } catch { return null; }
  }, [coach, app.state, a, rt, unitNow]);
  const onAlerted = useCallback(() => { app.restAlerted(); }, [app]);
  if (!a) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 40 }}>
      <Card><Text style={T.body}>No workout in progress.</Text><Button title="Back" onPress={() => router.back()} /></Card>
    </View>);
  const unit = unitNow;
  const rpeOn = rpeTracked(app.state);
  const doneCount = a.entries.reduce((t, e, ei) => t + e.sets.filter((_, si) => setIsDone(a.entries[ei], si)).length, 0);
  const groups = supersetGroups(a);
  const groupAt = (i: number): SupersetGroup | undefined => groups.find((g) => g.a === i);
  const inGroup = (i: number) => groups.some((g) => g.b === i);
  const nextOf = (e: ActiveEntry) => e.sets.findIndex((_, si) => !setIsDone(e, si));
  const rowHandlers = (ei: number) => ({
    onSet: (si: number, patch: Record<string, unknown>) => app.setSet(ei, si, patch as any),
    onSide: (si: number, sd: "L" | "R", patch: Record<string, unknown>) => app.logSide(ei, si, sd, patch as any),
    onTickPair: async (si: number) => say(await app.tickPair(ei, si)),
    onSwapSides: async (si: number) => { await app.swapSides(ei, si); say(`Set ${si + 1}: left and right swapped`); },
  });
  const head = (ei: number, tag?: string) => <Head e={a.entries[ei]} ei={ei} v={views[ei]} tag={tag} onTickWarm={(wi) => app.tickWarm(ei, wi)}
    onSwap={() => setSwapFor(ei)} onNote={() => setNoteFor({ ei, si: null })} />;
  const order = sessionOrder(a);
  const lastOfSession = (ei: number, si: number) => { const o = order[order.length - 1]; return !!o && o.ei === ei && o.si === si; };
  const cards = a.entries.map((e, ei) => {
    if (inGroup(ei)) return null;
    const g = groupAt(ei);
    if (!g) return (
      <Card key={ei}>
        {head(ei)}
        <Rows e={e} ei={ei} sis={e.sets.map((_, si) => si)} v={views[ei]} unit={unit} rpeOn={rpeOn} liveSi={nextOf(e)} {...rowHandlers(ei)} />
      </Card>);
    /* THE SUPERSET AS ONE CARD OF ROUNDS (index.html supersetGroupHTML) */
    const legs = [g.a, g.b];
    return (
      <Card key={ei}>
        <View testID={`superset-${g.a}`}>
          <Text style={[T.label, { marginBottom: SP.md }]} accessibilityRole="header">Superset {g.letter} · alternate, then rest</Text>
          {legs.map((li, k) => <View key={li} style={{ marginBottom: SP.sm }}>{head(li, `${g.letter}${k + 1}`)}</View>)}
          {Array.from({ length: g.rounds }, (_, r) => {
            const closer = legs.filter((li) => a.entries[li].sets[r]).slice(-1)[0];
            const last = closer != null && lastOfSession(closer, r);
            return (
              <View key={r} testID={`round-${g.a}-${r}`} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: SP.md, marginTop: SP.xs }}>
                <Text style={[T.label, { marginBottom: SP.sm }]} accessibilityRole="header">Round {r + 1} of {g.rounds}</Text>
                {legs.map((li, k) => {
                  const en = a.entries[li];
                  if (!en.sets[r]) return <Text key={li} style={[T.small, { marginBottom: SP.sm }]}>{g.letter}{k + 1} {en.name}: no set this round</Text>;
                  return <View key={li}>
                    <Text style={[T.small, { marginBottom: SP.xs }]}>{g.letter}{k + 1} {en.name}</Text>
                    <Rows e={en} ei={li} sis={[r]} v={views[li]} unit={unit} rpeOn={rpeOn} liveSi={nextOf(en)} {...rowHandlers(li)} />
                  </View>;
                })}
                <Text testID={`roundrest-${g.a}-${r}`} style={[T.small, { marginBottom: SP.sm }]}>{last ? "Last round of the session, no rest needed" : "Rest after this round"}</Text>
              </View>);
          })}
        </View>
      </Card>);
  });
  const noteE = noteFor ? a.entries[noteFor.ei] : null;
  const swapE = swapFor != null ? a.entries[swapFor] : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <WorkoutHero startedAt={a.startedAt} day={dayName(app.state as any, a.workoutId).toLowerCase()} done={doneCount} />
        {cards}
        <View style={{ paddingHorizontal: SP.lg }}>
          <Button testID="finish" title="Finish workout" onPress={async () => {
            const id = await app.finish();
            buzz.finish();
            /* the grade card, in place of the workout */
            if (id) router.replace({ pathname: "/finished", params: { id } }); else router.back();
          }} />
          <Button kind="quiet" title="Close (keeps your progress)" onPress={() => router.back()} />
          <Button kind="danger" title="Discard workout" onPress={() => Alert.alert("Discard this workout?", "Nothing from it is saved.", [
            { text: "Keep it", style: "cancel" }, { text: "Discard", style: "destructive", onPress: async () => { await app.discard(); router.back(); } }])} />
        </View>
      </ScrollView>
      {notice ? <View testID="notice" accessibilityLiveRegion="polite" style={{ backgroundColor: C.card2, paddingHorizontal: SP.xl, paddingVertical: SP.md }}>
        <Text style={T.body}>{notice.text}</Text></View> : null}
      {rt && a.entries[rt.e] ? <View style={{ paddingBottom: insets.bottom, backgroundColor: C.card }}>
        <RestBar since={rt.start} w={restW || { lo: 90, hi: 90, why: "", band: "" }} name={a.entries[rt.e].name}
          down={((app.state as any).prefs?.restClock ?? "down") !== "up"} target={rt.target} />
        <RestControls start={rt.start} target={rt.target} lo={restW ? restW.lo : null} alerted={rt.alerted} name={a.entries[rt.e].name}
          mode={restAlertMode(app.state)} onStop={() => app.stopRest()} onAlerted={onAlerted}
          onAdjust={(d, now) => { app.adjustRest(d, now); say(d > 0 ? "Thirty seconds more" : "Thirty seconds less"); }} />
      </View> : null}
      {noteE && noteFor ? <NoteSheet name={noteE.name} sets={noteE.sets.length} exNote={noteE.unote} setNotes={noteE.sets.map((s) => s.unote)} start={noteFor.si}
        onClose={() => setNoteFor(null)} onSave={async (si, text) => {
          await app.noteOn(noteFor.ei, si, text);
          say(text.trim() ? (si == null ? `Noted on ${noteE.name}` : `Noted on set ${si + 1}`) : "Note removed");
        }} /> : null}
      {swapE && swapFor != null ? (() => {
        const ch = swapChoices(app.state, swapE);
        return <SwapSheet name={swapE.name} planName={(swapE.frozen && (swapE.frozen.swapFrom as string)) || swapE.name}
          filled={swapE.sets.filter(setTouched).length} back={ch.back} mine={ch.mine} library={ch.library} onClose={() => setSwapFor(null)}
          onPick={async (to: string, why: SwapWhy, isBack: boolean) => {
            const ei = swapFor;
            setSwapFor(null);
            const r = await app.swapExercise(ei, to, null, why);
            say(r.ok ? (isBack ? "Back to " + to : "Switched to " + to) : r.said);
          }} />;
      })() : null}
    </KeyboardAvoidingView>
  );
}
