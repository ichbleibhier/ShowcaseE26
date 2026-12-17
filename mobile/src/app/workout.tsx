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
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import * as buzz from "../lib/haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dayName } from "@element26/core";
import { useApp } from "../state/AppState";
import { addMovement, atGym, gymChoices, moveLift, movementNames, startCheckDue, suggestFor, travelApply, travelKit, travelPreview, travelStart } from "../lib/workout";
import { bwBoxKeep, bwBoxShow, bwOf, Facts, isPair, pairFacts, pairWanted, rpeTracked, sessionOrder, setIsDone, setTouched, supersetGroups, swapChoices, unitsOf,
  type ActiveEntry, type CardFacts, type PlateView, type SupersetGroup } from "../lib/workout";
import { Coach, clock, type CardView, type RestWindow } from "../lib/coach";
import type { Run } from "../lib/richtext";
import { Button, Cell, DOCK_SPACE, Empty, Landed, PressableScale, ProgressTrack, RestDock, Rise, Tick, TICK, Toast } from "../ui/kit";
import { E, ETYPE } from "../ui/theme";
import { PrimaryButton } from "../ui/editorial";
import { GlassArt } from "../ui/editorial/GlassHead";
import { WORKOUT } from "../ui/editorial/heads";
import { ED } from "../ui/tokens";
import { announce, joinLabel, useLargeText } from "../ui/a11y";
import { elapsed } from "../ui/glass/figure";
import { PairSet } from "../ui/workout/PairSet";
import { SetTag } from "../ui/workout/SetTag";
import { RestControls } from "../ui/workout/RestControls";
import { restAlertMode } from "../ui/workout/restAlarm";
import { NoteSheet } from "../ui/workout/NoteSheet";
import { prLabel } from "../ui/workout/prLabel";
import { SwapSheet, type SwapWhy } from "../ui/workout/SwapSheet";
import { PlateLine, PlateSheet } from "../ui/workout/Plates";
import { AddSheet } from "../ui/workout/AddSheet";
import { AddSetSheet } from "../ui/workout/AddSetSheet";
import { addSetOfKind, addedSaid, setKinds } from "../ui/workout/addset";
import { BarSheet } from "../ui/workout/BarSheet";
import { IntroSheet } from "../ui/workout/SidesSheet";
import { barChip, barFacts, introFacts, saveBar, setSides, sidesFacts, type BarKind } from "../ui/workout/barkit";
import { MaxSheet } from "../ui/plan/MaxSheet";
import { TravelSheet } from "../ui/workout/TravelSheet";
/* The same sheet Body opens, because there is one way to say a thing hurts and one place
   the rule about it lives (index.html openHurt). */
import { HurtSheet } from "../ui/body/BodySheets";
import { hurtOptions, logHurt, openHurts, removeHurt, settleHurt } from "../ui/body/model";
import { RampBand, RampEntryLine } from "../ui/rampback/RampBack";
import { fmtNum, gymBits, gymById, setPref } from "../ui/settings/prefs";
import { GymSheet } from "../ui/workout/GymSheet";
import { LiftNav, LiftStrip, nextUnfinished, useSwipe, type GymUnit } from "../ui/workout/gym/Gym";

import { GAP, GUTTER, HIT, R, SP } from "../ui/tokens";
/* the compact rest dock's height, so the set you log next is never under it */
const DOCK_H = 168;
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* On a waved plan each set asks for its own reps (the web's frozen setReps, with "+" on
   the last set when it is as many as you can); shown as the hint in the reps box. */
function setRepsHint(e: { frozen?: Record<string, unknown> }, si: number): string | undefined {
  const r = e.frozen && Array.isArray(e.frozen.setReps) ? (e.frozen.setReps as unknown[])[si] : undefined;
  if (r == null || r === "") return undefined;
  const last = Array.isArray(e.frozen!.setReps) && si === (e.frozen!.setReps as unknown[]).length - 1;
  return String(r) + (last && e.frozen!.amrapLast ? "+" : "");
}
/* kept for the tests and the layout maths: the row is an index, three wells and the tick */
export const SET_GAP = 6, SET_INDEX_W = 24, SET_TICK = TICK;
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
    <View testID="tip" style={st.tip}>
      {tag ? <Text style={[ETYPE.label, { color: E.ink, marginBottom: 2 }]}>{tag.text.trim()}</Text> : null}
      <Text style={ETYPE.callout}>{main.map((r, i) => <Text key={i} style={r.bold ? { fontWeight: "700" } : null}>{r.text}</Text>)}</Text>
      {sub ? <Text numberOfLines={1} style={[ETYPE.label, { marginTop: 2 }]}>{sub}</Text> : null}
    </View>
  );
}
/* The warm-up ramp: a checklist you tick down, as on the web. Done rungs stop being buttons. */
function Warm({ v, done, onTick, name, ei }: { v: CardView; done: boolean[]; onTick: (wi: number) => void; name: string; ei: number }) {
  if (!v.warm.length) return null;
  return (
    <View testID="warm" style={{ marginBottom: SP.md }}>
      <Text accessibilityRole="header" style={[ETYPE.label, { marginBottom: SP.sm }]}>Warm-up{v.warmKind === "plan" ? " · from your plan" : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }}>
        {v.warm.map((r, wi) => {
          const on = !!done[wi];
          const face = r.label + (r.reps ? " ×" + r.reps : "");
          /* a done rung stays a 44-pt checkbox (checked) instead of struck-through text; the state has
             no "un-tick" yet (AppState.tickWarm only sets), so pressing a done rung does nothing */
          return <PressableScale key={wi} testID={on ? `warmdone-${ei}-${wi}` : `warm-${ei}-${wi}`} onPress={() => { if (!on) onTick(wi); }} hitSlop={4}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }} feel={on ? "none" : "tap"} style={{ minHeight: HIT, minWidth: HIT, justifyContent: "center" }}
              accessibilityLabel={`${name} warm-up ${face}${on ? ", done" : ""}`} accessibilityHint={on ? undefined : "Marks this warm-up step done"}
              contentStyle={[st.rung, on && { backgroundColor: E.greenFill, borderColor: E.greenLine }]}>
              {on ? <Text style={[ETYPE.label, { color: E.green }]}>✓</Text> : null}
              <Text style={[ETYPE.callout, { color: on ? E.ink3 : E.ink }]}>{face}</Text>
            </PressableScale>;
        })}
      </View>
    </View>
  );
}
/* After a tick: how long you have rested, against the window the web sets for the movement. */
/* THE WORKOUT HERO IS THE CLOCK (as on the web): this session's elapsed time, with the
   glass ring low and right over its last digit. Its own component, so the once-a-second
   tick redraws the clock and not the cards. */
function WorkoutHero({ startedAt, day, done, topInset }: { startedAt: number; day: string; done: number; topInset: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const t = elapsed(startedAt, now);
  const artLeft = Math.round(useWindowDimensions().width - 390 * WORKOUT.scale);   /* the plate bleeds off the canvas's right edge: that edge is the screen's */
  const since = new Date(startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  /* GYM HEAD: the session name and the clock on one compact band (the sets you tap stay above the fold on a 390x844 phone).
     GLASS SLOT: a small liquid shape from the shapes lane goes at the right of the clock (absoluteFill of the right half). */
  return (
    <View style={{ paddingTop: topInset + SP.sm, paddingHorizontal: ED.gutter }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text accessibilityRole="header" style={ETYPE.title}>{day}</Text>
        <Text testID="hero-top-right" style={ETYPE.meta}>{`${done} ${done === 1 ? "set" : "sets"} done`}</Text>
      </View>
      {/* the live clock is drawn as text; the text-free glass plate (lane RS) lies over it, so the digits are seen through the glass
          (bent by the rim and its highlights, but not refracted: the plate was rendered without them) */}
      <View testID="glass-workout" accessible accessibilityRole="header" accessibilityLabel={`${t} elapsed, since ${since}`}
        style={{ height: Math.round((WORKOUT.bottom - WORKOUT.top) * WORKOUT.scale), overflow: "hidden", marginHorizontal: -ED.gutter }}>
        <Text testID="glass-figure-workout" maxFontSizeMultiplier={1.15} numberOfLines={1}
          style={[ETYPE.num, { position: "absolute", left: artLeft + Math.round(WORKOUT.left * WORKOUT.scale), top: Math.round((WORKOUT.baseline - WORKOUT.top) * WORKOUT.scale - WORKOUT.lineHeight * 0.5 - WORKOUT.fontSize * 0.365),
            fontSize: WORKOUT.fontSize, lineHeight: WORKOUT.lineHeight }]}>{t}</Text>
        <View style={{ position: "absolute", left: artLeft, top: -Math.round(WORKOUT.top * WORKOUT.scale), width: Math.round(390 * WORKOUT.scale), height: Math.round(420 * WORKOUT.scale) }}>
          <GlassArt head="workout" width={Math.round(390 * WORKOUT.scale)} height={Math.round(420 * WORKOUT.scale)} />
        </View>
      </View>
    </View>
  );
}
/* The clock runs as Settings > The rest clock says (prefs.restClock, the web's restClockNow):
   "down" (the web's default) counts from this rest's target to zero and on into overtime as
   "−0:12"; "up" is a stopwatch from zero. The target is the web's restTargetSec(): a hand
   override (±30s) on the timer, else the low end of the rest window, else 90 s. */
/* LANE FW 5: THE REST GLASS HEAD, QUIET (lane RS hero-rest-drop). A small copy of the drop sits at the
   dock's top right, cropped to the drop (the baked "rest." stays out of frame: the dock already says
   rest). GlassArt plays the loop only with Reduce Motion off and the screen in focus; under Reduce
   Motion it is the still. Hidden from VoiceOver: the clock is the information. */
const REST_K = 0.27, DROP = { x: 225, y: 78, w: 165, h: 288 };   /* the drop inside the 390 x 420 pt canvas */
const REST_W = Math.round(DROP.w * REST_K), REST_H = Math.round(DROP.h * REST_K);
function RestGlass() {
  return (
    <View testID="rest-glass" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[{ position: "absolute", right: SP.lg, top: SP.sm, width: REST_W, height: REST_H, overflow: "hidden" },
        /* the clip is drawn on black: blended with screen, its black adds nothing to the dock's glass (as the workout plate) */
        { mixBlendMode: "screen" } as object]}>
      <View style={{ position: "absolute", left: -Math.round(DROP.x * REST_K), top: -Math.round(DROP.y * REST_K), width: Math.round(390 * REST_K), height: Math.round(420 * REST_K) }}>
        <GlassArt head="rest" width={Math.round(390 * REST_K)} height={Math.round(420 * REST_K)} />
      </View>
    </View>
  );
}
export function restClockText(sec: number, target: number, down: boolean): { text: string; over: boolean } {
  if (!down) return { text: clock(sec), over: target > 0 && sec > target };
  const left = Math.round(target - sec), a = Math.abs(left);
  return { text: (left < 0 ? "\u2212" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"), over: left < 0 };
}
export function RestBar({ since, w, name, down = false, target, glass = false }: { since: number; w: RestWindow; name: string; down?: boolean; target?: number | null; glass?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.round((now - since) / 1000));
  const phase = sec > w.hi ? "over" : sec >= w.lo ? "in" : "resting";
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
  const ink = phase === "in" ? E.green : E.ink;
  const tone = phase === "in" ? "good" : "accent";
  return (
    <View testID="rest" accessible accessibilityLabel={joinLabel([`Rest after ${name}`, down ? (left >= 0 ? `${spokenSecs(left)} left` : `${spokenSecs(-left)} over`) : spokenSecs(sec), state, `Target ${spokenSecs(w.lo)} to ${spokenSecs(w.hi)}`], ". ")}
      style={{ paddingHorizontal: SP.lg, paddingTop: SP.md, paddingBottom: SP.xs }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: SP.md, marginRight: glass ? REST_W : 0 }}>
        <Text testID="rest-clock" maxFontSizeMultiplier={1.3} style={[ETYPE.num, { color: ink }]}>{face.text}</Text>
        <Text style={[ETYPE.callout, { flexShrink: 1 }]}>{down ? (face.over ? "overtime, " : "left, ") : ""}rest after {name}</Text>
      </View>
      <View style={{ marginTop: SP.xs, marginBottom: SP.xs }}>
        <ProgressTrack value={tgt > 0 ? sec / tgt : 0} tone={tone} height={6} />
      </View>
      {/* the web's reason, which usually names the window; the bare window when it does not */}
      <Text style={ETYPE.label}>{why}</Text>
    </View>
  );
}

/* One set: index, load, reps, RPE and the tick. Normal text: one row of flexible inputs (min 44 wide, so
   it fits a 320-pt screen). Large text: the row stacks, the tick beside "Set n", every input full width
   with its caption above, so nothing is squeezed or pushed off screen. */
function SetRow({ e, ei, s, si, unit, hint, pr, live, bw = 0, onSet }: { e: Any; ei: number; s: Any; si: number; unit: string; hint?: string; pr?: string; live?: boolean;
  bw?: number; onSet: (patch: Record<string, unknown>) => void }) {
  const large = useLargeText();
  const n = si + 1, unitWord = unit === "kg" ? "kilograms" : "pounds";
  /* LANE FW: on a lift that counts you the box holds what you add, under a fixed "bw+" (the web's
     bwBoxText / bwBoxStore); the set still stores the total */
  const cell = <Cell testID={`w-${ei}-${si}`} stacked={large} style={[{ fontSize: 34, lineHeight: 38, minHeight: 56 }, bw > 0 && !large ? { paddingTop: SP.lg } : null]}
    keyboardType="decimal-pad" value={bw > 0 ? bwBoxShow(bw, s.weight) : s.weight}
    accessibilityLabel={bw > 0 ? `${e.name} set ${n} load added to your bodyweight, in ${unitWord}` : `${e.name} set ${n} load in ${unitWord}`}
    onChangeText={(v) => { const t = v.replace(",", "."); onSet({ weight: bw > 0 ? bwBoxKeep(bw, t) : t }); }} />;
  const load = bw > 0 && !large ? <View style={{ flex: 1, minWidth: 44 }}>
    {cell}
    <Text testID={`bwpre-${ei}-${si}`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[ETYPE.label, { position: "absolute", top: 3, left: 0, right: 0, textAlign: "center" }]}>bw+</Text>
  </View> : cell;
  const reps = <Cell testID={`r-${ei}-${si}`} stacked={large} style={{ fontSize: 34, lineHeight: 38, minHeight: 56 }} keyboardType="number-pad" value={s.reps}
    accessibilityLabel={`${e.name} set ${n} reps`} accessibilityHint={hint ? `Target ${hint}` : undefined}
    placeholder={hint} onChangeText={(v) => onSet({ reps: v.replace(/[^0-9]/g, "") })} />;
  const rpe = <Cell testID={`p-${ei}-${si}`} stacked={large} style={{ fontSize: 22, lineHeight: 26, minHeight: 56 }} keyboardType="decimal-pad" value={s.rpe}
    accessibilityLabel={`${e.name} set ${n} effort, RPE`} accessibilityHint="Rate of perceived exertion: 1 is very easy, 10 is nothing left in the tank."
    onChangeText={(v) => onSet({ rpe: v.replace(",", ".") })} />;
  const tick = <Tick testID={`d-${ei}-${si}`} done={!!s.done} label={`${e.name} set ${n} done`}
    onPress={() => { if (!s.done) buzz.success(); else buzz.tap(); onSet({ done: !s.done }); }} />;
  const caption = (t: string) => <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[ETYPE.label, { marginBottom: 2, marginTop: SP.sm }]}>{t}</Text>;
  return (
    <View testID={`set-${ei}-${si}`} style={[st.tile, live && !s.done && st.live, s.done && st.done]}>
      {large ? (
        <View testID={`set-stacked-${ei}-${si}`}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[ETYPE.body, { color: E.ink3 }]}>Set {n}</Text>{tick}
          </View>
          {caption(bw > 0 ? `bw+ ${unit}` : unit)}{load}{caption("reps")}{reps}{caption("RPE")}{rpe}
        </View>
      ) : (
        <View testID={`set-row-${ei}-${si}`} style={{ flexDirection: "row", alignItems: "center", gap: SET_GAP }}>
          <Text style={[ETYPE.bodyStrong, { width: SET_INDEX_W, textAlign: "center", color: s.done ? E.green : live ? E.ink : E.ink3 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{n}</Text>
          {load}{reps}{rpe}{tick}
        </View>
      )}
      {/* under the row, so the row keeps its columns */}
      {pr ? <Text testID={`pr-${ei}-${si}`} style={[ETYPE.label, { color: E.green, marginLeft: large ? 0 : SET_INDEX_W + SET_GAP, marginTop: SP.xs }]}>{prLabel(pr)}</Text> : null}
    </View>
  );
}

/* "2 of 6 lifts · aim rpe 8" with one segment per lift: cream while open, green once every set of it is done. */
function LiftsLine({ entries }: { entries: ActiveEntry[] }) {
  const doneL = entries.map((e) => e.sets.length > 0 && e.sets.every((_, si) => setIsDone(e, si)));
  const n = doneL.filter(Boolean).length;
  const rpe = entries.map((e) => e.plan.rpe).find(Boolean);
  const text = `${n} of ${entries.length} ${entries.length === 1 ? "lift" : "lifts"}${rpe ? ` · aim rpe ${rpe}` : ""}`;
  return (
    <View testID="lifts-line" style={{ paddingHorizontal: ED.gutter, marginBottom: SP.md }} accessible accessibilityLabel={text}>
      <Text style={ETYPE.callout}>{text}</Text>
      <View style={{ flexDirection: "row", gap: 4, marginTop: SP.sm }}>
        {doneL.map((d, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: d ? E.green : E.hair }} />)}
      </View>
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
function Rows({ e, ei, sis, v, unit, rpeOn, liveSi, label, plate, onPlate, onSet, onSide, onTickPair, onSwapSides }: {
  e: ActiveEntry; ei: number; sis: number[]; v?: CardView; unit: string; rpeOn: boolean; liveSi: number; label?: (si: number) => string;
  plate?: PlateView; onPlate?: () => void;
  onSet: (si: number, patch: Record<string, unknown>) => void; onSide: (si: number, sd: "L" | "R", patch: Record<string, unknown>) => void;
  onTickPair: (si: number) => void; onSwapSides: (si: number) => void;
}) {
  const large = useLargeText();
  const pair = isPair(e);
  const bw = pair ? 0 : bwOf(e);
  return <>
    {!pair && !large ? (
      /* the column captions of the row below; each input already has its full name */
      <View style={{ flexDirection: "row", gap: SET_GAP, marginBottom: SP.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={[ETYPE.label, { width: SET_INDEX_W, textAlign: "center" }]}>#</Text>
        <Text style={[ETYPE.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>{unit}</Text>
        <Text style={[ETYPE.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>reps</Text>
        <Text style={[ETYPE.label, { flex: 1, minWidth: 44, textAlign: "center" }]}>rpe</Text>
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
          : <SetRow e={e} ei={ei} s={s} si={si} unit={unit} hint={rx?.reps ?? setRepsHint(e, si)} pr={v?.prs[si] || undefined} live={si === liveSi} bw={bw}
              onSet={(patch) => onSet(si, patch)} />}
        {plate && plate.si === si && onPlate ? <PlateLine ei={ei} v={plate} onOpen={onPlate} /> : null}
        {s.unote ? <Text testID={`setnote-${ei}-${si}`} style={[ETYPE.label, { marginTop: -4, marginBottom: SP.sm, marginLeft: SP.sm }]}>Note: {s.unote}</Text> : null}
      </View>;
    })}
  </>;
}
/* what sits above an exercise's rows: its name (A1/A2 in a superset), the plan's target,
   a switch or a note, the Beat line, the warm-up */
function Head({ e, ei, v, tag, f, bar, onBar }: { e: ActiveEntry; ei: number; v?: CardView; tag?: string; f?: CardFacts;
  bar?: { kind: BarKind; weight: string; label: string } | null; onBar?: () => void }) {
  const from = e.frozen && (e.frozen.swapFrom as string | undefined);
  const target = [e.plan.reps && e.plan.reps + " reps", e.plan.rpe && "RPE " + e.plan.rpe].filter(Boolean).join(" · ");
  const pair = isPair(e);
  const total = e.sets.length, doneN = e.sets.filter((_, si) => setIsDone(e, si)).length;
  return <>
    <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={ETYPE.label}>{tag ?? String(ei + 1).padStart(2, "0")}</Text>
    {/* THE BAR BEHIND THE NAME (index.html exNameHTML / openBarModal). Warm-up percentages come off
        the bar, and a bar is not the same weight in every gym, so the name of a barbell or Smith
        movement is the way to say what this one weighs. */}
    <Text style={[ETYPE.numS, { marginBottom: SP.xs }]} accessibilityRole="header" accessibilityLabel={joinLabel([tag, e.name])}>{e.name}</Text>
    {bar && onBar ? (
      <PressableScale testID={`bar-name-${ei}`} accessibilityRole="button" accessibilityLabel={bar.label} onPress={onBar} style={{ marginBottom: SP.xs }}>
        <Text style={ETYPE.label} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {bar.kind === "smith" ? "Carriage" : "Bar"} {bar.weight}</Text>
      </PressableScale>
    ) : null}
    <Text style={[ETYPE.label, { marginBottom: SP.xs }]}>{[target, pair ? "each side" : ""].filter(Boolean).join(" · ")}</Text>
    {from ? <Text testID={`swapfrom-${ei}`} style={[ETYPE.label, { marginBottom: SP.xs }]}>Instead of {from} today</Text> : null}
    {e.unote ? <Text testID={`exnote-${ei}`} style={[ETYPE.label, { marginBottom: SP.xs }]}>Note: {e.unote}</Text> : null}
    {/* LANE FW: the web's hint line, what to load and what you did last time (on a belt, both as the belt) */}
    {f && f.hint ? <Text testID={`hint-${ei}`} style={[ETYPE.callout, { marginBottom: SP.sm }]}>{f.hint}</Text> : null}
    {!tag && total > 0 ? <View style={{ marginTop: SP.xs, marginBottom: SP.sm }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <ProgressTrack value={doneN / total} tone={doneN === total ? "good" : "accent"} height={4} />
    </View> : null}
    {v ? <Tip runs={v.tip} /> : null}
  </>;
}
/* below the sets: the warm-up ramp, switch and note (still one tap away, but not between you and the set you log) */
function Tools({ e, ei, v, hurt, onTickWarm, onSwap, onNote, onMove, onHurt, onAddSet, onIntro, onMax }: { e: ActiveEntry; ei: number; v?: CardView; hurt?: boolean;
  onTickWarm: (wi: number) => void; onSwap: () => void; onNote: () => void; onHurt: () => void; onAddSet: () => void; onIntro: () => void; onMax?: () => void;
  onMove?: (dir: -1 | 1) => void }) {
  const noted = !!(e.unote || e.sets.some((s) => s.unote));
  /* LANE FW: the order is yours (index.html moveEntry); a lift that is done keeps its place */
  const doneEx = e.sets.length > 0 && e.sets.every((_, si) => setIsDone(e, si));
  return <View style={{ marginTop: SP.md }}>
    {v ? <Warm v={v} ei={ei} done={e.warmDone || []} name={e.name} onTick={onTickWarm} /> : null}
    <View style={{ flexDirection: "row", gap: SP.sm, marginBottom: SP.md, flexWrap: "wrap" }}>
      <PressableScale testID={`swap-${ei}`} accessibilityRole="button" accessibilityLabel={`Switch ${e.name} for something else`} onPress={onSwap} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>⇄ Switch exercise</Text>
      </PressableScale>
      <PressableScale testID={`note-${ei}`} accessibilityRole="button" accessibilityLabel={`${noted ? "Edit the note" : "Add a note"} about ${e.name}`}
        onPress={onNote} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>{noted ? "Edit note" : "Add a note"}</Text>
      </PressableScale>
      {/* WHERE A NIGGLE IS ACTUALLY NOTICED (index.html openHurt). Body has the same sheet,
          but mid-set is where somebody finds out, and an open niggle is what stops the app
          adding weight to this movement. */}
      <PressableScale testID={`hurt-${ei}`} accessibilityRole="button"
        accessibilityLabel={hurt ? `Update what hurts on ${e.name}` : `Say something hurt on ${e.name}`}
        onPress={onHurt} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>{hurt ? "Update what hurts" : "Something hurt"}</Text>
      </PressableScale>
      {/* THE MAX THE PERCENTAGE COMES OFF (index.html openMaxSheet). A load written as a share of a
          training max is unreadable until you can see, and change, the number it is a share of. */}
      {onMax ? <PressableScale testID={`max-${ei}`} accessibilityRole="button" accessibilityLabel={`The max ${e.name} is worked out from`}
        onPress={onMax} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>Training max</Text>
      </PressableScale> : null}
      {/* WHAT THIS MOVEMENT TRAINS, AND WHICH SIDE (index.html openExerciseIntro / openSidesPicker).
          A movement the app cannot place counts towards nothing, and a one-limb movement logged as
          two sides is a different set from one logged as a pair. Both are read and set here. */}
      <PressableScale testID={`intro-${ei}`} accessibilityRole="button" accessibilityLabel={`What ${e.name} trains, and which side`}
        onPress={onIntro} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>What this trains</Text>
      </PressableScale>
      {/* ONE MORE SET THAN THE PLAN ASKED FOR (index.html openAddSetMenu). The last one went well
          and there is another in there, or the load ran out and a drop set finishes the job. */}
      <PressableScale testID={`addset-${ei}`} accessibilityRole="button" accessibilityLabel={`Add a set to ${e.name}`}
        onPress={onAddSet} contentStyle={st.pill}>
        <Text style={ETYPE.callout}>+ Add a set</Text>
      </PressableScale>
      {onMove && !doneEx ? <>
        <PressableScale testID={`mv-up-${ei}`} accessibilityRole="button" accessibilityLabel={`Do ${e.name} earlier`} onPress={() => onMove(-1)} contentStyle={st.pill}>
          <Text style={ETYPE.callout}>↑ Earlier</Text>
        </PressableScale>
        <PressableScale testID={`mv-down-${ei}`} accessibilityRole="button" accessibilityLabel={`Do ${e.name} later`} onPress={() => onMove(1)} contentStyle={st.pill}>
          <Text style={ETYPE.callout}>↓ Later</Text>
        </PressableScale>
      </> : null}
    </View>
  </View>;
}

export default function Workout() {
  const app = useApp();
  buzz.setHaptics((app.state as any).prefs); /* Settings > Buzz (prefs.haptics) */
  const insets = useSafeAreaInsets();
  const a = app.active;
  /* The choices the sheet offers and the niggles already open, one read per state rather
     than one per card. */
  const hurtOpts = useMemo(() => hurtOptions(app.state, Date.now()), [app.state]);
  const hurtsNow = useMemo(() => openHurts(app.state, Date.now()), [app.state]);
  const hurtOpen = (name: string) => hurtsNow.find((h: Any) => h && String(h.ex || "") === name) || null;
  const [coach] = useState(() => new Coach());
  const unitNow = unitsOf(app.state);
  const views = useMemo(() => {
    if (!a) return [];
    try { return coach.view(app.state, a, unitNow); } catch { return []; }   // advice never blocks logging
  }, [coach, app.state, a, unitNow]);
  const [facts] = useState(() => new Facts());
  const cardFacts = useMemo(() => {
    if (!a) return [];
    try { return facts.cards(app.state, a, unitNow); } catch { return []; }   // never blocks logging
  }, [facts, app.state, a, unitNow]);
  const { notice, say } = useNotice();
  const [noteFor, setNoteFor] = useState<{ ei: number; si: number | null } | null>(null);
  const [swapFor, setSwapFor] = useState<number | null>(null);
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [travel, setTravel] = useState(false);
  /* null = closed; a movement name = open on it (index.html openHurt). */
  const [hurtFor, setHurtFor] = useState<string | null>(null);
  const [addSetFor, setAddSetFor] = useState<number | null>(null);
  const [barFor, setBarFor] = useState<BarKind | null>(null);
  const [introFor, setIntroFor] = useState<number | null>(null);
  const [maxFor, setMaxFor] = useState<string | null>(null);
  const rt = a && a.restTimer;
  const restW = useMemo(() => {
    if (!a || !rt) return null;
    try { return coach.restFor(app.state, a, unitNow, rt.e, rt.s); } catch { return null; }
  }, [coach, app.state, a, rt, unitNow]);
  const onAlerted = useCallback(() => { app.restAlerted(); }, [app]);
  /* GYM MODE (decision 20): one lift, or one superset (a unit), in focus. `units` is the strip; focus is the unit's first entry. */
  const units: GymUnit[] = useMemo(() => {
    if (!a) return [];
    const gs = supersetGroups(a);
    return a.entries.flatMap((e, ei) => {
      if (gs.some((g) => g.b === ei)) return [];
      const g = gs.find((x) => x.a === ei);
      const legs = g ? [g.a, g.b] : [ei];
      return [{ ei, name: legs.map((li) => a.entries[li].name).join(" + "),
        done: legs.every((li) => a.entries[li].sets.length > 0 && a.entries[li].sets.every((_, si) => setIsDone(a.entries[li], si))) }];
    });
  }, [a]);
  const [focus, setFocus] = useState<number | null>(null);
  const firstOpen = units.find((u) => !u.done)?.ei ?? units[0]?.ei ?? 0;
  const cur = focus != null && units.some((u) => u.ei === focus) ? focus : firstOpen;
  const pos = Math.max(0, units.findIndex((u) => u.ei === cur));
  const goTo = useCallback((ei: number) => { setFocus(ei); }, []);
  /* when the lift in focus has its last set done, move on to the next unfinished one (Rise fades under Reduce Motion) */
  const wasDone = useRef<Record<number, boolean>>({});
  useEffect(() => {
    const u = units.find((x) => x.ei === cur);
    if (!u) return;
    const was = wasDone.current[u.ei];
    wasDone.current[u.ei] = u.done;
    if (was === false && u.done) { const n = nextUnfinished(units, pos); if (n >= 0) setFocus(n); }
  }, [units, cur, pos]);
  const unitsRef = useRef({ units, pos });
  unitsRef.current = { units, pos };
  const step = useCallback((d: number) => { const { units: us, pos: p } = unitsRef.current; const t = us[p + d]; if (t) setFocus(t.ei); }, []);
  const swipe = useSwipe(() => step(1), () => step(-1));
  if (!a) return (
    <View style={{ flex: 1, backgroundColor: E.bg, paddingTop: insets.top + 40 }}>
      <Empty title="No workout in progress." action={<Button title="Back" onPress={() => router.back()} />} />
    </View>);
  const unit = unitNow;
  const rpeOn = rpeTracked(app.state);
  const doneCount = a.entries.reduce((t, e, ei) => t + e.sets.filter((_, si) => setIsDone(a.entries[ei], si)).length, 0);
  const groups = supersetGroups(a);
  const groupAt = (i: number): SupersetGroup | undefined => groups.find((g) => g.a === i);
  const inGroup = (i: number) => groups.some((g) => g.b === i);
  const nextOf = (e: ActiveEntry) => e.sets.findIndex((_, si) => !setIsDone(e, si));
  const rowHandlers = (ei: number) => ({
    plate: cardFacts[ei]?.plate, onPlate: () => setPlateFor(ei),
    onSet: (si: number, patch: Record<string, unknown>) => app.setSet(ei, si, patch as any),
    onSide: (si: number, sd: "L" | "R", patch: Record<string, unknown>) => app.logSide(ei, si, sd, patch as any),
    onTickPair: async (si: number) => say(await app.tickPair(ei, si)),
    onSwapSides: async (si: number) => { await app.swapSides(ei, si); say(`Set ${si + 1}: left and right swapped`); },
  });
  const head = (ei: number, tag?: string) => {
    const chip = barChip(app.state, a, Date.now(), a.entries[ei].name);
    return <Head e={a.entries[ei]} ei={ei} v={views[ei]} tag={tag} f={cardFacts[ei]} bar={chip}
      onBar={chip ? () => setBarFor(chip.kind) : undefined} />;
  };
  const move = async (ei: number, dir: -1 | 1) => {
    let said: string | null = null, to: number | null = null;
    await app.changeActive((w) => { const r = moveLift(w, ei, dir); said = r.said; if (!r.ok || !r.map) return null; to = r.map[cur] ?? null; return r.active; });
    if (to != null) { setFocus(to); buzz.tap(); say(`${a.entries[ei].name} moved ${dir < 0 ? "earlier" : "later"}`); } else if (said) say(said);
  };
  const tools = (ei: number) => <Tools e={a.entries[ei]} ei={ei} v={views[ei]} onTickWarm={(wi) => app.tickWarm(ei, wi)}
    hurt={!!hurtOpen(a.entries[ei].name)}
    onSwap={() => setSwapFor(ei)} onNote={() => setNoteFor({ ei, si: null })} onMove={(dir) => move(ei, dir)}
    onHurt={() => setHurtFor(a.entries[ei].name)} onAddSet={() => setAddSetFor(ei)} onIntro={() => setIntroFor(ei)}
    onMax={/^.*%/.test(String(a.entries[ei].plan.weight ?? "")) ? () => setMaxFor(a.entries[ei].name) : undefined} />;
  const order = sessionOrder(a);
  const lastOfSession = (ei: number, si: number) => { const o = order[order.length - 1]; return !!o && o.ei === ei && o.si === si; };
  const cards = a.entries.map((e, ei) => {
    if (inGroup(ei)) return null;
    const g = groupAt(ei);
    const allDone = e.sets.length > 0 && nextOf(e) === -1;
    if (!g) return (
      <View key={ei} style={[st.block, allDone && { borderLeftColor: E.green }]}>
        {head(ei)}
        {/* coming back from a break: what this session asks of this lift, and what it usually asks */}
        <RampEntryLine state={app.state} now={new Date()} entry={e} testID={`ramp-line-${ei}`} />
        <Rows e={e} ei={ei} sis={e.sets.map((_, si) => si)} v={views[ei]} unit={unit} rpeOn={rpeOn} liveSi={nextOf(e)} {...rowHandlers(ei)} />
        {tools(ei)}
      </View>);
    /* THE SUPERSET AS ONE CARD OF ROUNDS (index.html supersetGroupHTML) */
    const legs = [g.a, g.b];
    return (
      <View key={ei} style={st.block}>
        <View testID={`superset-${g.a}`}>
          <Text style={[ETYPE.label, { marginBottom: SP.md, color: E.ink }]} accessibilityRole="header">Superset {g.letter} · alternate, then rest</Text>
          {legs.map((li, k) => <View key={li} style={{ marginBottom: SP.sm }}>{head(li, `${g.letter}${k + 1}`)}</View>)}
          {Array.from({ length: g.rounds }, (_, r) => {
            const closer = legs.filter((li) => a.entries[li].sets[r]).slice(-1)[0];
            const last = closer != null && lastOfSession(closer, r);
            return (
              <View key={r} testID={`round-${g.a}-${r}`} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: E.hair, paddingTop: SP.md, marginTop: SP.xs }}>
                <Text style={[ETYPE.label, { marginBottom: SP.sm }]} accessibilityRole="header">Round {r + 1} of {g.rounds}</Text>
                {legs.map((li, k) => {
                  const en = a.entries[li];
                  if (!en.sets[r]) return <Text key={li} style={[ETYPE.label, { marginBottom: SP.sm }]}>{g.letter}{k + 1} {en.name}: no set this round</Text>;
                  return <View key={li}>
                    <Text style={[ETYPE.bodyStrong, { marginBottom: SP.xs }]}>{g.letter}{k + 1} {en.name}</Text>
                    {r === 0 ? <RampEntryLine state={app.state} now={new Date()} entry={en} testID={`ramp-line-${li}`} /> : null}
                    <Rows e={en} ei={li} sis={[r]} v={views[li]} unit={unit} rpeOn={rpeOn} liveSi={nextOf(en)} {...rowHandlers(li)} />
                  </View>;
                })}
                <Text testID={`roundrest-${g.a}-${r}`} style={[ETYPE.label, { marginBottom: SP.sm }]}>{last ? "Last round of the session, no rest needed" : "Rest after this round"}</Text>
              </View>);
          })}
          {legs.map((li) => <View key={li}>{tools(li)}</View>)}
        </View>
      </View>);
  });
  const noteE = noteFor ? a.entries[noteFor.ei] : null;
  const swapE = swapFor != null ? a.entries[swapFor] : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: E.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: (rt ? DOCK_H : SP.huge) + insets.bottom }} keyboardShouldPersistTaps="handled">
        <WorkoutHero startedAt={a.startedAt} day={dayName(app.state as any, a.workoutId).toLowerCase()} done={doneCount} topInset={insets.top} />
        <LiftsLine entries={a.entries} />
        {/* the plan that is running, with the way out, as on the web's workout screen */}
        <RampBand state={app.state} now={new Date()} commit={(fn) => { void app.replaceState(fn); }} />
        <LiftStrip units={units} focus={cur} next={firstOpen} onPick={goTo} />
        <View testID="gym-focus" {...swipe}>
          <Rise key={cur} index={0}>{cards[cur]}</Rise>
        </View>
        <LiftNav pos={pos} count={units.length} prevName={units[pos - 1]?.name} nextName={units[pos + 1]?.name} onPrev={() => step(-1)} onNext={() => step(1)} />
        {/* LANE FW: change today's session: one more movement, or the room you are in */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, paddingHorizontal: ED.gutter, marginTop: SP.lg }}>
          <PressableScale testID="add-ex" accessibilityRole="button" accessibilityLabel="Add an exercise to this workout" onPress={() => setAdding(true)} contentStyle={st.pill}>
            <Text style={ETYPE.callout}>+ Add an exercise</Text>
          </PressableScale>
          <PressableScale testID="travel" accessibilityRole="button" accessibilityLabel="Training somewhere else today: say what the place has" onPress={() => setTravel(true)} contentStyle={st.pill}>
            <Text style={ETYPE.callout}>Somewhere else today</Text>
          </PressableScale>
        </View>
        <View style={{ paddingHorizontal: GUTTER, marginTop: GAP.group }}>
          <PrimaryButton testID="finish" title="Finish workout" onPress={async () => {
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
      {notice ? <Landed key={notice.at} hidden={24} kind="sheet" pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: rt ? DOCK_SPACE + insets.bottom - SP.huge : insets.bottom + SP.xl }}>
        <Toast testID="notice" visible message={notice.text} bottom={0} /></Landed> : null}
      {rt && a.entries[rt.e] ? <RestDock bottom={insets.bottom}>
        <RestGlass />
        <RestBar glass since={rt.start} w={restW || { lo: 90, hi: 90, why: "", band: "" }} name={a.entries[rt.e].name}
          down={((app.state as any).prefs?.restClock ?? "down") !== "up"} target={rt.target} />
        <RestControls start={rt.start} target={rt.target} lo={restW ? restW.lo : null} alerted={rt.alerted} name={a.entries[rt.e].name}
          mode={restAlertMode(app.state)} onStop={() => app.stopRest()} onAlerted={onAlerted}
          onAdjust={(d, now) => { app.adjustRest(d, now); say(d > 0 ? "Thirty seconds more" : "Thirty seconds less"); }} />
      </RestDock> : null}
      {noteE && noteFor ? <NoteSheet name={noteE.name} sets={noteE.sets.length} exNote={noteE.unote} setNotes={noteE.sets.map((s) => s.unote)} start={noteFor.si}
        onClose={() => setNoteFor(null)} onSave={async (si, text) => {
          await app.noteOn(noteFor.ei, si, text);
          say(text.trim() ? (si == null ? `Noted on ${noteE.name}` : `Noted on set ${si + 1}`) : "Note removed");
        }} /> : null}
      {plateFor != null && a.entries[plateFor] && cardFacts[plateFor] ? <PlateSheet v={cardFacts[plateFor].plate} name={a.entries[plateFor].name} unit={unit}
        where={a.gymName || ""} onClose={() => setPlateFor(null)} onPlateStep={async (v) => {
          await app.replaceState((st) => setPref(st, "plateStep", v));
          say(`Smallest plate ${v} ${unit} a side, so the bar moves in ${v * 2} ${unit}`);
        }} /> : null}
      {startCheckDue(app.state, a) && !travel ? <GymSheet gyms={gymChoices(app.state)}
        bits={(id) => { const g = gymById(app.state, id); return g ? gymBits(app.state, g, (n) => fmtNum(n) + " " + unit).join(" · ") : ""; }}
        onSkip={() => app.changeActive((w) => ({ ...w, gymAsked: true }))}
        onElsewhere={async () => { await app.changeActive((w) => ({ ...w, gymAsked: true })); setTravel(true); }}
        onPick={async (g) => {
          const r = atGym(app.state, a, g.id, unit);
          if (!r) { await app.changeActive((w) => ({ ...w, gymAsked: true })); return; }
          await app.replaceState(() => r.state);
          await app.changeActive(() => r.active);
          buzz.tap();
          say(r.swaps.length ? `At ${g.name}. Switched ${r.swaps.length} this gym does not have, for today` : `At ${g.name}`);
        }} /> : null}
      {adding ? <AddSheet onClose={() => setAdding(false)} names={(q) => movementNames(app.state, a, q)} suggest={(q) => suggestFor(app.state, a, q, unit)}
        onAdd={async (name, want) => {
          let said = "", n = -1;
          await app.changeActive((w, s) => { const r = addMovement(s, w, name, want, unit); said = r.said; if (!r.ok) return null; n = r.active.entries.length - 1; return r.active; });
          if (n >= 0) { setFocus(n); buzz.success(); }
          say(said);
        }} /> : null}
      {maxFor ? <MaxSheet name={maxFor} visible onClose={() => setMaxFor(null)} /> : null}
      {barFor ? <BarSheet facts={barFacts(app.state, a, Date.now(), barFor)} onClose={() => setBarFor(null)}
        onSave={async (raw) => { const r = saveBar(app.state, a, Date.now(), barFor, raw); setBarFor(null);
          await app.replaceState(() => r.state); buzz.tap(); say(r.said); }} /> : null}
      {introFor != null && a.entries[introFor] ? <IntroSheet name={a.entries[introFor].name}
        facts={introFacts(app.state, a.entries[introFor].name)}
        sides={sidesFacts(app.state, a.entries[introFor] as Any)}
        onPickSides={(m) => { const ei = introFor;
          void app.changeActive((w) => ({ ...w, entries: w.entries.map((x, i) => (i === ei ? setSides(app.state, x as Any, m) : x)) }));
          say(`${a.entries[ei].name}: ${m === "side" ? "one side at a time" : m === "cross" ? "left and right alternated" : "both sides together"}`); }}
        onClose={() => setIntroFor(null)} /> : null}
      {addSetFor != null ? <AddSetSheet name={a.entries[addSetFor] ? a.entries[addSetFor].name : ""}
        kinds={setKinds(app.state, a, Date.now(), addSetFor)} onClose={() => setAddSetFor(null)}
        onPick={(k) => { const ei = addSetFor; const said = addedSaid(app.state, a, Date.now(), ei, k);
          void app.changeActive((w, s) => addSetOfKind(s, w, Date.now(), ei, k)); buzz.tap(); say(said); }} /> : null}
      <HurtSheet open={hurtFor !== null} exName={hurtFor} options={hurtOpts} current={hurtFor ? hurtOpen(hurtFor) : null}
        onLog={(ex, where, level, note) => { setHurtFor(null); buzz.tap();
          void app.replaceState((st) => logHurt(st, Date.now(), ex, where, level, note));
          say(`Logged on ${ex}. No weight will be added here until it has settled`); }}
        onSettle={(id, ex) => { setHurtFor(null);
          void app.replaceState((st) => settleHurt(st, Date.now(), id, ex));
          say(`${ex} is clear again`); }}
        onRemove={(id, ex) => { setHurtFor(null); void app.replaceState((st) => removeHurt(st, Date.now(), id, ex)); }}
        onClose={() => setHurtFor(null)} />
      {travel ? <TravelSheet start={travelStart(app.state, a)} kit={travelKit()} preview={(g) => travelPreview(app.state, a, g, unit)} onClose={() => setTravel(false)}
        onApply={async (g) => {
          let n = 0;
          await app.changeActive((w, s) => { const r = travelApply(s, w, g, unit); n = r.swaps.length; return n ? r.active : { ...w, travelGear: g.slice() }; });
          say(n ? `Switched ${n} for today. Your plan is unchanged` : "Nothing to switch");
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

/* the exercise card's own small parts: a set tile, the Beat tile, warm-up rungs and the glass pills (all from the kit's tokens) */
const st = StyleSheet.create({
  tile: { paddingVertical: SP.sm, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  live: {},
  done: {},
  tip: { borderLeftWidth: 2, borderLeftColor: E.ink3, paddingLeft: SP.md, marginBottom: SP.sm },
  rung: { minHeight: HIT, minWidth: HIT, paddingHorizontal: SP.md, borderRadius: R.pill, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderColor: E.hair,
    backgroundColor: "transparent", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SP.sm },
  block: { marginHorizontal: ED.gutter, paddingTop: SP.xl, marginBottom: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair },
  pill: { minHeight: HIT, justifyContent: "center", paddingHorizontal: SP.md, borderRadius: R.pill, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth,
    borderColor: E.hair, backgroundColor: "transparent" },
});
