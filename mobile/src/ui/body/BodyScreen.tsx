/* BODY. The web's Body tab (viewBody / viewBodyBody) on the phone: the verdict, the numbers,
   what it means, the weak points, the muscles against their personal landmarks, the load, the
   niggles, and weigh-ins with tape measurements. Every figure is the shared engine's
   (computeBodyAnalysisAt, bodyStatusNow, bodyTiles, bodyRecoveryTiles, bodyFactRows,
   bodyKnowRows, weightTrend, bodyLogList, activeHurts); see model.ts. No body-map drawing:
   the web's map is a hand-drawn figure of paths, so the phone has the muscle list instead,
   one row per muscle with the same MEV / MAV / MRV bands. */
import { useTabInset } from "../inset";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { Button, Chip, PressableScale, ProgressTrack, Rise, Segmented, Toast } from "../kit";
import { DisplayWord } from "../editorial";
import { GlassHead } from "../editorial/GlassHead";
import { eDelay } from "../anim";
import { CardLabel as Label } from "../look2/parts";
import { E, ETYPE } from "../theme";
import { announce, joinLabel, useLargeText } from "../a11y";
import { HurtSheet, MuscleSheet, WeighSheet } from "./BodySheets";
import { ChainSheet, DeclineSheet, EditorSheet, LogFixSheet, OwnFixSheet, RegionSheet, TapeSheet, WeakSheet } from "./BodySheets2";
import {
  applyLogFix, applyRecommended, applyWeak, convertTape, declineMuscle, endEase, quietWeak, saveMuscleMap, setTapeUnit, tapeHits,
  weakPointView, type LogFixScope,
} from "./fixes";
import { BodyT3 } from "./BodyT3";
import { BAND_LEGEND, ebandInk, ebandZone, toneOfColor, type Band } from "../scales";
import {
  HURT_AREA, HURT_LEVEL, MEAS_ALL, lenWord, PAIRS, bandFor, bandKey, bodyTrend, buildBody, dayOf, deleteWeighIn,
  deltaText, dayList, fmtLen, fmtW, gName, hurtDays, hurtOptions, logHurt, measPair, plain, r1, removeHurt,
  saveWeighIn, settleHurt, stateText, tracksWeight,
  type BodyView, type WeighInput,
} from "./model";

import { ED, SP } from "../tokens";
const GUTTER = ED.gutter;
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/* a figure with nothing behind it is the engine's dash; plain() turns a lone dash into a comma, so draw a hyphen instead */
const shown = (v: unknown) => { const t = plain(v).trim(); return !t || t === "," ? "-" : t; };

function Spark({ points, color = E.ink }: { points: number[]; color?: string }) {
  if (points.length < 2) return null;
  const lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const pts = points.map((v, i) => `${(i / (points.length - 1)) * 56},${22 - ((v - lo) / span) * 20}`).join(" ");
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Svg width={56} height={24}><Polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
}

/* the muscle's lane: four soft zones (under MEV, MEV to MAV, MAV to MRV, past MRV) and a luminous fill to where this
   window's volume sits, ending in a lit dot. The colours are the scales' (scales.ts), never olive or mustard. */
function BandBar({ view, g }: { view: BodyView; g: string }) {
  const b = bandFor(view.A, g);
  const key = bandKey(view.A, g) as Band, ink = ebandInk(key), Z = ebandZone;
  const pct = (v: number) => `${Math.min(100, (v / b.max) * 100)}%` as const;
  const at = Math.min(100, ((view.A.vol[g] || 0) / b.max) * 100);
  return (
    <View style={s.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={s.lane}>
        <View style={[s.zone, { left: 0, width: pct(b.mev), backgroundColor: Z.under }]} />
        <View style={[s.zone, { left: pct(b.mev), width: `${Math.max(0, ((b.mav - b.mev) / b.max) * 100)}%`, backgroundColor: Z.optimal }]} />
        <View style={[s.zone, { left: pct(b.mav), width: `${Math.max(0, ((b.mrv - b.mav) / b.max) * 100)}%`, backgroundColor: Z.high }]} />
        <View style={[s.zone, { left: pct(b.mrv), right: 0, backgroundColor: Z.over }]} />
        <View style={{ position: "absolute", left: 0, top: 3, bottom: 3, width: `${at}%`, borderRadius: 2, backgroundColor: ink }} />
      </View>
      <View style={{ position: "absolute", top: 0, bottom: 0, left: `${at}%`, marginLeft: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: ink }} />
    </View>
  );
}

/* a quiet text row that opens or closes something: one tap target, the state said to VoiceOver */
function Disclose({ testID, open, onPress, closed, opened }: { testID: string; open: boolean; onPress: () => void; closed: string; opened: string }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} scale={false} style={s.link}>
      <Text style={[ETYPE.bodyStrong, { textDecorationLine: "underline", textDecorationColor: E.ink3 }]}>{open ? opened : closed}</Text>
    </PressableScale>
  );
}

export default function BodyScreen({ nowMs = Date.now }: { nowMs?: () => number } = {}) {
  const tabInset = useTabInset();
  const { state, replaceState } = useApp();
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  /* one instant per state: the analysis and its words are drawn from the same moment */
  const now = useMemo(() => nowMs(), [state, nowMs]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = useMemo(() => buildBody(state, now), [state, now]);
  /* The areas, the levels and the movements to choose from. Built once per state rather
     than per render, because it walks the log for exercise names. */
  const hurtOpts = useMemo(() => hurtOptions(state, now), [state, now]);
  const [muscle, setMuscle] = useState<string | null>(null);
  const [weigh, setWeigh] = useState<string | null>(null);
  /* null = the sheet is closed. "" = open with no movement chosen yet. A name = open on
     that movement, which is what tapping an existing niggle does. */
  const [hurt, setHurt] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  const [allFacts, setAllFacts] = useState(false);
  const [door, setDoor] = useState(false);
  const [allWeak, setAllWeak] = useState(false);
  const [openWeak, setOpenWeak] = useState<number | null>(null);
  /* the second layer of sheets: a head of a muscle, a weak point and its fixes, the landmark chain, the
     tape unit switch, the log repair and the muscle editor. One is open at a time, as on the web. */
  const [region, setRegion] = useState<string | null>(null);
  const [weakIdx, setWeakIdx] = useState<number | null>(null);
  const [decline, setDecline] = useState<{ g: string; idx: number } | null>(null);
  const [ownIdx, setOwnIdx] = useState<number | null>(null);
  const [chain, setChain] = useState<string | null>(null);
  const [tape, setTape] = useState<{ to: "cm" | "in"; count: number } | null>(null);
  const [logFix, setLogFix] = useState(false);
  const [editor, setEditor] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (noteTimer.current) clearTimeout(noteTimer.current); }, []);
  /* the web's toast: said on screen and to a screen reader, and gone after a few seconds */
  const say = (msg: string) => {
    setNote(msg); announce(msg);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3500);
  };
  const [allMuscles, setAllMuscles] = useState(false);
  const scroll = useRef<Any>(null);
  const at = useRef<Record<string, number>>({});
  const mark = (k: string) => (e: Any) => { at.current[k] = e.nativeEvent.layout.y; };
  const go = (k: string) => { if (at.current[k] != null) scroll.current?.scrollTo({ y: Math.max(0, at.current[k] - 8), animated: true }); };

  if (!view) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabInset }}>
        <View style={{ margin: GUTTER, marginTop: GUTTER + SP.md }}><DisplayWord word="body" size="xl" /></View>
        <View style={sec}>
          <View testID="body-empty">
            <Text style={ETYPE.title} accessibilityRole="header">Nothing to show yet</Text>
            <Text style={[ETYPE.body, { marginTop: SP.sm, color: E.ink2 }]}>Once you have logged a session or two, this tells you how recovered you are, how hard you have been training, and whether anything needs attention.</Text>
            <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>It reads your logged sets. There is nothing extra to fill in.</Text>
            <Button testID="body-start" title="Start your first workout" onPress={() => router.push("/")} />
          </View>
        </View>
        <WeighBlock state={state} view={null} onAdd={() => setWeigh(dayOf(now))} />
        <WeighSheet day={weigh} view={{ list: [], unit: state.prefs?.units === "kg" ? "kg" : "lb", now } as Any} state={state}
          onSave={(d, i) => save(d, i)} onDelete={(d) => del(d)} onClose={() => setWeigh(null)} />
      </ScrollView>
    );
  }

  function save(day: string, input: WeighInput) {
    const r = saveWeighIn(state as Any, day, input);
    setWeigh(null);
    void replaceState(() => r.state);
  }
  function del(day: string) { setWeigh(null); void replaceState((s) => deleteWeighIn(s, day)); }
  /* index.html data-tapeunit: the unit switches at once, and what is already written is offered the same switch */
  function switchTape(to: "cm" | "in") {
    if (to === lenWord(state)) return;
    const next = setTapeUnit(state, to);
    void replaceState(() => next);
    const count = tapeHits(next, now, to);
    if (count) setTape({ to, count }); else say(`Tape measurements in ${to === "cm" ? "centimetres" : "inches"}`);
  }

  const { A, status, tiles, recTiles, know, facts } = view;
  const win = A.win, t = A.totals, cyc = A.cyc;
  const wk = A.cyc && (view.e.planWeekNow() as Any);
  const cycLine = cyc.complete ? `You have finished all ${cyc.total} workouts in this cycle.`
    : `You are ${cyc.done} of ${cyc.total} workouts through this cycle, with ${dayList(cyc.names || [])} still to come.`;
  const muscles = Object.keys(A.lm);
  const shownMuscles = allMuscles ? muscles : muscles.slice(0, 8);
  const weak: Any[] = view.hasHistory ? A.weak || [] : [];
  const shownWeak = allWeak ? weak : weak.slice(0, 3);
  /* sections the door holds that a row can jump to: opening the door first, then scrolling once it has laid out */
  const MARKED = ["cycle", "load", "niggles", "you"];
  const goto = (section: string) => (MARKED.indexOf(section) > -1 ? () => { setDoor(true); setTimeout(() => go(section), 120); } : undefined);
  const sTone = toneOfColor(status.dot);

  /* the web's "Your training load" rows */
  const topVol = muscles.slice().sort((a, b) => (A.vol[b] || 0) - (A.vol[a] || 0))[0];
  const topO = topVol ? A.wk[topVol] || {} : {};
  const topSets = topVol ? r1(win.mode === "cycle" ? topO.eff || 0 : A.vol[topVol] || 0) : 0;
  const topDays = Object.keys(topO.effDates || {}).length;
  const topAgo = topO.lastMs ? Math.floor((now - topO.lastMs) / 864e5) : null;
  const topWhen = topAgo == null ? "" : topAgo <= 0 ? "trained today" : topAgo === 1 ? "last trained yesterday" : `last trained ${topAgo} days ago`;
  const fat = topVol ? A.fat[topVol] || 0 : 0;
  const loadRows = [
    { k: "Sets this week", v: String(t.setsWk), s: t.setsPrev > 0
        ? (t.setsWk === t.setsPrev ? `Level with ${win.prevLabel}.` : `${t.setsWk > t.setsPrev ? "Up" : "Down"} ${Math.abs(Math.round((t.setsWk - t.setsPrev) / t.setsPrev * 100))}% on ${win.prevLabel}.`)
        : `Your first ${String(win.short).replace(/^this /, "")} on record.` },
    { k: "Against your usual", v: t.acwr == null ? "-" : `${t.acwr.toFixed(1)}x`, s: t.acwr == null ? "A few more weeks of training and this starts tracking your pace."
        : t.acwr > 1.5 ? "A big jump. Worth holding here rather than adding more." : t.acwr < 0.8 ? "Lighter than usual, which is fine for an easy spell." : "A steady, sustainable rate." },
    { k: "Most worked muscle", v: topSets > 0 ? gName(topVol) : "-", s: topSets <= 0 ? `Nothing logged ${win.short} yet.`
        : `${topSets} effective ${topSets === 1 ? "set" : "sets"} ${topDays > 1 ? `across ${topDays} days ` : ""}${win.short}${topWhen ? `, ${topWhen}` : ""}. ${fat >= 60 ? "It is carrying real tiredness, so give it a day." : fat >= 35 ? "Normally tired, nothing unusual." : "It is back to fresh."}` },
    { k: "Anything overdone", v: t.inj >= 55 ? "Yes" : "No", s: t.inj >= 55 ? "At least one muscle is being pushed harder than it recovers from." : "Nothing is being pushed past what it can recover from." },
  ];

  const factRow = (f: Any) => {
    const target = goto(f.section);
    const body = (<>
      <Text style={[ETYPE.bodyStrong, { textTransform: "capitalize" }]}>{f.label}</Text>
      <Text style={[ETYPE.callout, { flex: 1, textAlign: "right" }]}>{plain(f.value)}</Text>
      {target ? <Text style={[ETYPE.bodyStrong, { color: E.ink3, marginLeft: SP.sm }]} accessibilityElementsHidden>›</Text> : null}
    </>);
    return target
      ? <PressableScale key={f.section} testID={`fact-${f.section}`} accessibilityRole="button" accessibilityLabel={joinLabel([f.label, plain(f.value)])} accessibilityHint="Scrolls to it" onPress={target} scale={false} contentStyle={s.fact}>{body}</PressableScale>
      : <View key={f.section} testID={`fact-${f.section}`} accessible accessibilityLabel={joinLabel([f.label, plain(f.value)])} style={s.fact}>{body}</View>;
  };

  return (
    <View style={{ flex: 1, backgroundColor: E.bg }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabInset }} testID="body-scroll">
        <View style={{ paddingHorizontal: GUTTER, paddingTop: SP.md, minHeight: 44, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }}>
          <Text accessibilityRole="header" style={ETYPE.title}>body</Text>
          {wk && wk.week ? <Text testID="hero-top-right" style={ETYPE.meta}>{`week ${wk.week}${wk.of ? ` of ${wk.of}` : ""}`}</Text> : null}
        </View>
        {/* the two-cells head has "body." baked in, so the word is not drawn a second time */}
        <GlassHead head="body" label="Body" testID="body-head" />

        {/* 1. AM I OK? The deck: the verdict is card one (green only when it is good), then recovery, load, weak points, weight. */}
        <Rise delay={eDelay(2)}>
          <BodyT3 model={view.e.bodyT3Model(A, status)} verdict={{ title: status.title, line: status.line, level: status.level }} />
        </Rise>

        {/* 5. THE MUSCLES, against your own landmarks: the band scale, with a legend */}
        <View style={sec}>
          <Label>Your muscles</Label>
          <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>Weekly sets against your own range, from below it to past it.</Text>
          <View testID="band-legend" accessible accessibilityLabel={`Colours: ${BAND_LEGEND.map((l) => l.label).join(", ")}`}
            style={{ flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.xs, marginBottom: SP.sm }}>
            {BAND_LEGEND.map((l) => (
              <View key={l.band} style={{ flexDirection: "row", alignItems: "center", gap: SP.sm }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ebandInk(l.band) }} />
                <Text style={ETYPE.label}>{l.label}</Text>
              </View>))}
          </View>
          {A.midCycle ? <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>Part-way through the cycle, so these are where each muscle is heading if the days still to come are done as written.</Text> : null}
          {shownMuscles.map((g) => {
            const b = bandFor(A, g);
            return (
              <PressableScale key={g} testID={`muscle-${g}`} accessibilityRole="button" accessibilityHint="Opens the muscle detail" scale={false}
                accessibilityLabel={joinLabel([gName(g), `${r1(A.vol[g] || 0)} sets, range ${b.mev} to ${b.mrv}`, stateText(A, g)], ". ")}
                onPress={() => setMuscle(g)} contentStyle={s.muscle}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}>
                  <Text style={ETYPE.bodyStrong}>{gName(g)}</Text>
                  <Text style={[ETYPE.callout, { color: ebandInk(bandKey(A, g)) }]}>{`${r1(A.vol[g] || 0)} sets`}</Text>
                </View>
                <BandBar view={view} g={g} />
                <Text style={[ETYPE.label, { color: E.ink3 }]}>{`MEV ${b.mev}, MAV ${b.mav}, MRV ${b.mrv}`}</Text>
              </PressableScale>);
          })}
          {muscles.length > 8 ? <Disclose testID="muscles-more" open={allMuscles} onPress={() => setAllMuscles(!allMuscles)} closed={`Show all ${muscles.length} muscles`} opened="Show fewer muscles" /> : null}
        </View>

        {/* Things to know: the three rows the web picks, then every fact behind one door */}
        {know.length ? <View style={[sec, { marginTop: SP.xl }]}>
          <Label>Things to know</Label>
          <View testID="body-know">{know.map(factRow)}</View>
          <Disclose testID="body-all-facts" open={allFacts} onPress={() => setAllFacts(!allFacts)} closed="See all details" opened="Hide the details" />
          {allFacts ? <View testID="body-facts">{facts.map(factRow)}</View> : null}
        </View> : null}

        {/* THE DOOR: everything else the page held, as the web's "See all details" */}
        <View style={sec}>
          <Disclose testID="body-door" open={door} onPress={() => setDoor(!door)} closed="See all details" opened="Hide the details" />
        </View>
        <View testID="body-door-content" style={door ? undefined : { height: 0, overflow: "hidden" }}>
        {/* the numbers, each answering itself */}
        <View style={sec}>
          <View style={s.tiles} testID="body-tiles">
            {tiles.map((x: Any) => (
              <View key={x.key} testID={`tile-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val)])} style={s.tile}>
                <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  <Text style={ETYPE.numS} maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit>{shown(x.val)}</Text>
                  <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{x.label}</Text>
                </View>
              </View>))}
          </View>
        </View>

        {/* 2. SO WHAT? */}
        <View onLayout={mark("cycle")}>
          <View style={sec}>
            <Label>What this means</Label>
            <Text style={ETYPE.body}>{plain(status.advice)}</Text>
            <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{cycLine}</Text>
            <Disclose testID="body-why" open={why} onPress={() => setWhy(!why)} closed="Why does it say that?" opened="Hide the detail" />
            {why ? <View testID="body-why-text" style={{ gap: SP.sm }}>
              <Text style={ETYPE.callout}>{`Recovery ${t.rec}% is how far your muscles have got through the rest they need since you last worked them.`}</Text>
              <Text style={ETYPE.callout}>{`Tiredness ${t.fat}% is how much fatigue is still sitting in them from recent sets.`}</Text>
              <Text style={ETYPE.callout}>{`${t.setsWk} working sets ${win.short}${t.setsPrev > 0 ? `, ${t.setsWk >= t.setsPrev ? "up" : "down"} from ${t.setsPrev} over ${win.prevLabel}` : ""}.`}</Text>
              {t.acwr != null ? <Text style={ETYPE.callout}>{`Load change ${t.acwr.toFixed(2)}x compares this week against your last four. Over 1.5x is a jump big enough to be worth noticing.`}</Text> : null}
              {A.modInfo && A.modInfo.why && A.modInfo.why.length ? <Text style={ETYPE.callout}>{`Your recovery number is adjusted for what you have logged: ${plain(A.modInfo.why.join("; "))}.`}</Text> : null}
            </View> : null}
          </View>
        </View>

        <View style={s.recGrid} testID="body-recovery-tiles">
          {recTiles.map((x: Any, i: number) => {
            const tone = toneOfColor(x.color);
            return (
              <Rise key={x.key} delay={eDelay(3 + i)} style={{ flexBasis: large ? "100%" : "47%", flexGrow: 1 }}>
                <View style={{ flex: 1, paddingTop: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair }}>
                  <View testID={`rec-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val), x.sub, plain(x.note)], ". ")}>
                    <Text style={ETYPE.label}>{x.label}</Text>
                    <Text style={[ETYPE.numS, { marginTop: SP.xs }, tone === "bad" && { color: E.danger }]} maxFontSizeMultiplier={1.4}>{shown(x.val)}</Text>
                    {x.sub ? <Text style={ETYPE.label}>{plain(x.sub)}</Text> : null}
                    <View style={{ marginVertical: SP.sm }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><ProgressTrack value={(x.pct || 0) / 100} tone={tone === "bad" ? "bad" : "neutral"} height={3} /></View>
                    <Text style={ETYPE.label}>{plain(x.note)}</Text>
                  </View>
                </View>
              </Rise>);
          })}
        </View>

        {/* 3. ANYTHING TO FIX? */}
        <View style={sec} onLayout={mark("weak")}>
          <Label>{`Weak points${weak.length ? `, ${weak.length}` : ""}`}</Label>
          {!view.hasHistory ? <Text testID="weak-none" style={ETYPE.callout}>Train a few more times and this will start pointing out anything that needs attention. It needs about a week of sessions before it can tell a real gap from a workout that has not come round yet.</Text>
            : !weak.length ? <Text testID="weak-none" style={ETYPE.callout}>Nothing needs fixing. Every muscle is getting a sensible amount of work and nothing is being overdone.</Text>
            : shownWeak.map((w, i) => (
              <PressableScale key={i} testID={`weak-${i}`} accessibilityRole="button" accessibilityState={{ expanded: openWeak === i }} scale={false}
                accessibilityLabel={joinLabel([gName(w.muscle), plain(w.act), w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"], ". ")}
                onPress={() => setOpenWeak(openWeak === i ? null : i)} contentStyle={s.weak}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: SP.sm }}>
                  <Text style={[ETYPE.bodyStrong, { flexShrink: 1 }]}>{gName(w.muscle)}</Text>
                  <Chip tone={w.sev >= 3 ? "bad" : w.sev === 2 ? "warn" : "neutral"}>{w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"}</Chip>
                </View>
                <Text style={[ETYPE.body, { marginTop: SP.xs, color: E.ink2 }]}>{plain(w.act)}</Text>
                {openWeak === i ? <View><Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{plain(w.why)}</Text><Text style={[ETYPE.callout, { marginTop: SP.sm }]}>{plain(w.detail)}</Text>
                  <Button testID={`weak-case-${i}`} kind="secondary" title="See the case and what to do" onPress={() => setWeakIdx(i)} /></View> : null}
              </PressableScale>))}
          {weak.length > 3 ? <Disclose testID="weak-more" open={allWeak} onPress={() => setAllWeak(!allWeak)} closed={`Show ${weak.length - 3} more`} opened="Show fewer" /> : null}
        </View>

        {/* 4. THE LOAD */}
        <View onLayout={mark("load")}>
          <View style={sec}>
            <Label>Your training load</Label>
            {loadRows.map((r, i) => (
              <View key={r.k} testID={`load-${r.k}`} accessible accessibilityLabel={joinLabel([r.k, r.v, r.s], ". ")} style={[s.loadRow, i === loadRows.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}><Text style={ETYPE.bodyStrong}>{r.k}</Text><Text style={ETYPE.numXS}>{r.v}</Text></View>
                <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{r.s}</Text>
              </View>))}
            <Text style={[ETYPE.label, { marginTop: SP.sm, color: E.ink3 }]}>{`Counted over ${plain(win.label)}. Change that in Settings.`}</Text>
          </View>
        </View>

        {/* 6. NIGGLES. Read AND written here (index.html openHurt, 17 Dec). The section used
               to appear only when there was already something in it, with a note saying
               logging one started from an exercise in the workout: there was no such control
               there either, so on the phone a niggle could be read and never said. An open
               niggle is what stops the app adding weight to a movement, so the section is
               always drawn now and always carries the button. */}
        <View onLayout={mark("niggles")}>
          <View style={sec}>
            <Label>{`Niggles${view.hurts.length ? `, ${view.hurts.length}` : ""}`}</Label>
            {!view.hurts.length
              ? <Text testID="niggles-none" style={ETYPE.callout}>{view.recentSettled
                  ? `Nothing open. ${view.recentSettled} settled in the last month.`
                  : "Nothing open. If something starts to bother you, say so here and the app will stop adding weight to it."}</Text>
              : view.hurts.map((h: Any) => (
                <PressableScale key={h.id} testID={`niggle-${h.id}`} accessibilityRole="button"
                  accessibilityHint="Opens it to update, settle or remove it"
                  accessibilityLabel={joinLabel([HURT_AREA[h.where] || "Somewhere", (HURT_LEVEL[h.level] || "").toLowerCase(), h.ex, hurtDays(h, now), h.times > 1 && `said ${h.times} times`, h.note], ". ")}
                  onPress={() => setHurt(h.ex)} scale={false} contentStyle={s.weak}>
                  <Text style={ETYPE.bodyStrong}>{`${HURT_AREA[h.where] || "Somewhere"}, ${(HURT_LEVEL[h.level] || "").toLowerCase()}`}</Text>
                  <Text style={ETYPE.callout}>{`${h.ex}, ${hurtDays(h, now)}${h.times > 1 ? `, said ${h.times} times` : ""}`}</Text>
                  {h.note ? <Text style={ETYPE.callout}>{`\u201c${h.note}\u201d`}</Text> : null}
                </PressableScale>))}
            <Button testID="niggle-add" kind="quiet" title="Something hurt" onPress={() => setHurt("")} />
            {view.hurts.length ? <Text style={[ETYPE.label, { marginTop: SP.sm }]}>While a niggle is open the app will not add weight to that movement, and it stops counting after four weeks with nothing said about it. Pain that is not settling is worth showing somebody. This app cannot see your joints.</Text> : null}
          </View>
        </View>

        {/* 7. THE BODY ITSELF */}
        <View onLayout={mark("you")}><WeighBlock state={state} view={view} onAdd={() => setWeigh(dayOf(now))} onOpen={(d) => setWeigh(d)} onTapeUnit={switchTape} /></View>
        <View style={sec}>
          <Button testID="logfix-open" kind="quiet" title="Been logging one side of the bar?" onPress={() => setLogFix(true)} />
        </View>
        </View>
      </ScrollView>
      <MuscleSheet g={muscle} view={view} onClose={() => setMuscle(null)}
        onRegion={(k) => { setMuscle(null); setRegion(k); }} onChain={(g) => { setMuscle(null); setChain(g); }}
        onEditor={(n) => { setMuscle(null); setEditor(n); }} />
      <RegionSheet k={region} view={view} onClose={() => setRegion(null)} onBack={(g) => { setRegion(null); setMuscle(g); }} />
      <ChainSheet g={chain} view={view} onClose={() => setChain(null)} />
      <EditorSheet name={editor} view={view} onClose={() => setEditor(null)} onSave={(n, picked) => {
        const next = saveMuscleMap(state, now, n, picked);
        if (!next) return "Pick at least one main muscle";
        setEditor(null); void replaceState(() => next); say("Counted from now on, and every session already logged");
        return null;
      }} />
      {/* index.html openWeakPoint and the sheets it leads to. Each writer is the engine's, run on a copy of the state. */}
      <WeakSheet idx={weakIdx} view={view} onClose={() => setWeakIdx(null)}
        onOpenMuscle={(g) => { setWeakIdx(null); setMuscle(g); }}
        onOwn={(i) => { setWeakIdx(null); setOwnIdx(i); }}
        onDecline={(g, i) => { setWeakIdx(null); setDecline({ g, idx: i }); }}
        onEnd={(g) => { setWeakIdx(null); void replaceState((st) => endEase(st, now, g)); say("Back to your normal plan"); }}
        onQuiet={(i) => { setWeakIdx(null); void replaceState((st) => quietWeak(st, now, i)); say("Quiet until it matters"); }}
        onApply={(i) => {
          const v = weakPointView(view, i);
          setWeakIdx(null); void replaceState((st) => applyWeak(st, now, i));
          say(`${plain(v && v.plan ? v.plan.label : "Change")}: done`);
        }} />
      <DeclineSheet g={decline ? decline.g : null} view={view} onClose={() => setDecline(null)}
        onKeep={() => { const i = decline ? decline.idx : null; setDecline(null); if (i != null) setOwnIdx(i); }}
        onDrop={(g) => { setDecline(null); void replaceState((st) => declineMuscle(st, now, g)); say(`${gName(g)} won't be flagged again`); }} />
      <OwnFixSheet idx={ownIdx} view={view} onClose={() => setOwnIdx(null)} onApply={(i) => {
        const r = applyRecommended(state, now, i), w = (view.A.weak || [])[i];
        const label = weakPointView(view, i)?.plan?.label;
        setOwnIdx(null); void replaceState(() => r.state);
        say(r.held ? `${gName(w ? w.muscle : "")} change held until the deload finishes` : `${plain(label || "Change")}: done`);
      }} />
      <TapeSheet to={tape ? tape.to : null} count={tape ? tape.count : 0}
        onLeave={() => { const to = tape && tape.to; setTape(null); if (to) say(`Left as they were. New measurements use ${to === "cm" ? "centimetres" : "inches"}`); }}
        onConvert={() => {
          if (!tape) return;
          const { to, count } = tape;
          setTape(null); void replaceState((st) => convertTape(st, now, to).state);
          say(`${count} measurement${count === 1 ? "" : "s"} rewritten in ${to === "cm" ? "centimetres" : "inches"}`);
        }} />
      <LogFixSheet open={logFix} state={state} now={now} onClose={() => setLogFix(false)} onApply={(scope: LogFixScope) => {
        const r = applyLogFix(state, now, scope);
        setLogFix(false); void replaceState(() => r.state);
        say(r.n ? `${r.n} set${r.n === 1 ? "" : "s"} corrected` : "Nothing to change");
      }} />
      {/* mounted only while it is being said: the Body screen is flat editorial, and a hidden glass pill still carries its shadow */}
      {note ? <Toast testID="body-toast" message={note} visible /> : null}
      <HurtSheet open={hurt !== null} exName={hurt || null} options={hurtOpts}
        current={hurt ? view.hurts.find((h: Any) => h.ex === hurt) || null : null}
        onLog={(ex, where, level, note) => { setHurt(null); replaceState((st) => logHurt(st, now, ex, where, level, note)); }}
        onSettle={(id, ex) => { setHurt(null); replaceState((st) => settleHurt(st, now, id, ex)); }}
        onRemove={(id, ex) => { setHurt(null); replaceState((st) => removeHurt(st, now, id, ex)); }}
        onClose={() => setHurt(null)} />
      <WeighSheet day={weigh} view={view} state={state} onSave={save} onDelete={del} onClose={() => setWeigh(null)} />
    </View>
  );
}

/* WEIGH-INS AND TAPE: the web's bodyLogHTML. */
function WeighBlock({ state, view, onAdd, onOpen, onTapeUnit }: { state: Any; view: BodyView | null; onAdd: () => void; onOpen?: (day: string) => void; onTapeUnit?: (to: "cm" | "in") => void }) {
  if (!tracksWeight(state)) return null;
  const now = view ? view.now : Date.now();
  const unit = view ? view.unit : state.prefs?.units === "kg" ? "kg" : "lb";
  const list: Any[] = view ? view.list : Object.keys(state.bodyLog || {}).sort().reverse().map((d) => ({ d, ...state.bodyLog[d] }));
  const w = list.filter((x) => x.w > 0)[0];
  const tr = w ? bodyTrend(list, "w", now) : null;
  const taped = MEAS_ALL.filter((f) => list.some((x) => x[f.k] > 0));
  const gaps = PAIRS.map((p) => ({ p, x: measPair(p, list) })).filter((o) => o.x && o.x.wide);
  return (
    <View style={sec}>
      <Label>You</Label>
      {!list.length ? (
        <View testID="weigh-empty">
          <Text style={ETYPE.callout}>Element 26 measures your training and nothing about the body doing it. A weight every week or two is enough to tell whether the strength you are adding is coming with you.</Text>
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in" onPress={onAdd} />
        </View>
      ) : (
        <View>
          {w ? <PressableScale testID="weigh-hero" accessibilityRole="button" accessibilityHint="Opens the weigh-in" scale={false}
            accessibilityLabel={joinLabel([`Latest weigh-in ${fmtW(w.w, unit)}`, w.d, tr && tr.delta ? deltaText(tr, (n) => fmtW(n, unit)) : ""], ". ")}
            onPress={() => onOpen && onOpen(w.d)} contentStyle={s.hero}>
            <View style={{ flex: 1 }}>
              <Text style={ETYPE.num} maxFontSizeMultiplier={1.4}>{fmtW(w.w, unit)}</Text>
              <Text style={ETYPE.label}>{w.d}</Text>
            </View>
            {tr && tr.delta ? <View style={{ alignItems: "flex-end", gap: SP.xs }}><Spark points={tr.points} /><Text style={ETYPE.label}>{deltaText(tr, (n) => fmtW(n, unit))}</Text></View> : null}
          </PressableScale> : null}
          {view && view.e.weightTrend() ? <Text testID="weigh-trend" style={[ETYPE.callout, { marginBottom: SP.sm }]}>{(() => { const x = view.e.weightTrend() as Any; return `${x.delta > 0 ? "+" : ""}${r1(x.delta)} ${unit} across weekly readings`; })()}</Text> : null}
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in or tape" onPress={onAdd} />
          {taped.length ? <View testID="tape-list">{taped.map((f) => {
            const cur = list.filter((x) => x[f.k] > 0)[0];
            const t = bodyTrend(list, f.k, now);
            const d = deltaText(t, (n) => fmtLen(n, state), true);
            return (
              <View key={f.k} accessible accessibilityLabel={joinLabel([f.t, fmtLen(cur[f.k], state), d], ", ")} style={s.line}>
                <Text style={[ETYPE.body, { flex: 1 }]}>{f.t}</Text>
                <Text style={ETYPE.bodyStrong}>{fmtLen(cur[f.k], state)}</Text>
                <Text style={[ETYPE.label, { minWidth: 84, textAlign: "right" }]}>{d}</Text>
              </View>);
          })}</View> : null}
          {onTapeUnit ? (
            <View testID="tape-unit" style={{ marginTop: SP.md }}>
              <Text style={[ETYPE.label, { marginBottom: SP.xs }]}>Tape measured in</Text>
              <Segmented value={lenWord(state)} items={[
                { id: "in", label: "Inches", testID: "tape-unit-in", onPress: () => onTapeUnit("in") },
                { id: "cm", label: "Centimetres", testID: "tape-unit-cm", onPress: () => onTapeUnit("cm") }]} />
            </View>) : null}
          {gaps.map((o) => (
            <Text key={o.p} testID={`gap-${o.p}`} style={[ETYPE.callout, { marginTop: SP.sm }]}>
              {`Your ${o.p === "arm" ? "upper arms" : o.p + "s"} are ${fmtLen(o.x!.diff, state)} apart: ${fmtLen(o.x!.l, state)} left, ${fmtLen(o.x!.r, state)} right. Worth knowing rather than worth worrying about. Almost everybody is uneven, and what closes it is unilateral work on the smaller side, not more work overall.`}
            </Text>))}
          <Text style={[ETYPE.label, { marginTop: SP.sm, color: E.ink3 }]}>{`${list.length} ${list.length === 1 ? "entry" : "entries"}${list.length > 1 ? `, since ${list[list.length - 1].d}` : ""}${taped.length ? "" : ". Tape measurements are optional, inside the weigh-in"}`}</Text>
          {list.length > 1 && onOpen ? <View style={{ marginTop: SP.sm }}>{list.slice(0, 8).map((x) => (
            <PressableScale key={x.d} testID={`entry-${x.d}`} accessibilityRole="button" accessibilityHint="Opens this entry" scale={false}
              accessibilityLabel={joinLabel([x.d, x.w > 0 && fmtW(x.w, unit)])} onPress={() => onOpen(x.d)} contentStyle={[s.line, { minHeight: 44 }]}>
              <Text style={[ETYPE.body, { flex: 1 }]}>{x.d}</Text><Text style={ETYPE.callout}>{x.w > 0 ? fmtW(x.w, unit) : "tape only"}</Text>
            </PressableScale>))}</View> : null}
        </View>
      )}
    </View>
  );
}

const HAIR_LINE = E.hair;
const sec = { marginHorizontal: ED.gutter, marginTop: ED.section } as const;
const s = StyleSheet.create({
    tiles: { flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.lg, paddingVertical: SP.xl, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair },
  tile: { flexGrow: 1, flexBasis: "30%" },
  recGrid: { flexDirection: "row", flexWrap: "wrap", gap: SP.lg, marginHorizontal: GUTTER, marginTop: ED.section },
  link: { minHeight: 44, justifyContent: "center" },
  fact: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: SP.md, borderBottomWidth: ED.hair, borderBottomColor: HAIR_LINE },
  weak: { paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: HAIR_LINE, minHeight: 44 },
  loadRow: { paddingVertical: SP.md, borderBottomWidth: ED.hair, borderBottomColor: HAIR_LINE },
  muscle: { paddingVertical: SP.md, minHeight: 44, borderBottomWidth: ED.hair, borderBottomColor: HAIR_LINE },
  bar: { height: 10, marginVertical: SP.sm },
  lane: { flex: 1, borderRadius: 5, overflow: "hidden" },
  zone: { position: "absolute", top: 0, bottom: 0 },
  hero: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: SP.sm },
  line: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingVertical: SP.sm, borderBottomWidth: ED.hair, borderBottomColor: HAIR_LINE },
});
