/* BODY. The web's Body tab (viewBody / viewBodyBody) on the phone: the verdict, the numbers,
   what it means, the weak points, the muscles against their personal landmarks, the load, the
   niggles, and weigh-ins with tape measurements. Every figure is the shared engine's
   (computeBodyAnalysisAt, bodyStatusNow, bodyTiles, bodyRecoveryTiles, bodyFactRows,
   bodyKnowRows, weightTrend, bodyLogList, activeHurts); see model.ts. No body-map drawing:
   the web's map is a hand-drawn figure of paths, so the phone has the muscle list instead,
   one row per muscle with the same MEV / MAV / MRV bands. */
import { useTabInset } from "../inset";
import { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { Button, Chip, GlassCard, PressableScale, ProgressTrack, Stat } from "../kit";
import { CardLabel as Label } from "../look2/parts";
import { GlassHero } from "../glass/GlassHero";
import { ACCENT, C, ELEV, INK, TYPE, toneOf } from "../theme";
import { joinLabel, useLargeText } from "../a11y";
import { MuscleSheet, WeighSheet } from "./BodySheets";
import { BAND_LEGEND, BAND_TONE, BAND_ZONE, bandInk, toneOfColor, type Band } from "../scales";
import { Reveal, stagger } from "../reveal";
import {
  HURT_AREA, HURT_LEVEL, MEAS_ALL, PAIRS, bandFor, bandKey, bodyTrend, buildBody, dayOf, deleteWeighIn,
  deltaText, dayList, fmtLen, fmtW, gName, hurtDays, measPair, plain, r1, saveWeighIn, stateText, tracksWeight,
  type BodyView, type WeighInput,
} from "./model";

import { GAP, GUTTER, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

function Spark({ points, color = ACCENT.ink }: { points: number[]; color?: string }) {
  if (points.length < 2) return null;
  const lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const pts = points.map((v, i) => `${(i / (points.length - 1)) * 56},${22 - ((v - lo) / span) * 20}`).join(" ");
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Svg width={56} height={24}><Polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
}

/* the muscle's lane: four soft zones (under MEV, MEV to MAV, MAV to MRV, past MRV) and a luminous fill to where this
   window's volume sits, ending in a lit dot. The colours are the scales' (scales.ts), never olive or mustard. */
function BandBar({ view, g }: { view: BodyView; g: string }) {
  const b = bandFor(view.A, g);
  const key = bandKey(view.A, g) as Band, tone = toneOf(BAND_TONE[key] || "neutral"), ink = bandInk(key);
  const pct = (v: number) => `${Math.min(100, (v / b.max) * 100)}%` as const;
  const at = Math.min(100, ((view.A.vol[g] || 0) / b.max) * 100);
  return (
    <View style={s.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={s.lane}>
        <View style={[s.zone, { left: 0, width: pct(b.mev), backgroundColor: BAND_ZONE.under }]} />
        <View style={[s.zone, { left: pct(b.mev), width: `${Math.max(0, ((b.mav - b.mev) / b.max) * 100)}%`, backgroundColor: BAND_ZONE.optimal }]} />
        <View style={[s.zone, { left: pct(b.mav), width: `${Math.max(0, ((b.mrv - b.mav) / b.max) * 100)}%`, backgroundColor: BAND_ZONE.high }]} />
        <View style={[s.zone, { left: pct(b.mrv), right: 0, backgroundColor: BAND_ZONE.over }]} />
        <View style={{ position: "absolute", left: 0, top: 3, bottom: 3, width: `${at}%`, borderRadius: 2, backgroundColor: ink, boxShadow: ELEV.glow(tone.glow) }} />
      </View>
      <View style={{ position: "absolute", top: 0, bottom: 0, left: `${at}%`, marginLeft: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: ink, boxShadow: ELEV.glow(tone.glow) }} />
    </View>
  );
}

/* a quiet text row that opens or closes something: one tap target, the state said to VoiceOver */
function Disclose({ testID, open, onPress, closed, opened }: { testID: string; open: boolean; onPress: () => void; closed: string; opened: string }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} scale={false} style={s.link}>
      <Text style={[TYPE.bodyStrong, { color: ACCENT.ink }]}>{open ? opened : closed}</Text>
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
  const [muscle, setMuscle] = useState<string | null>(null);
  const [weigh, setWeigh] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  const [allFacts, setAllFacts] = useState(false);
  const [allWeak, setAllWeak] = useState(false);
  const [openWeak, setOpenWeak] = useState<number | null>(null);
  const [allMuscles, setAllMuscles] = useState(false);
  const scroll = useRef<Any>(null);
  const at = useRef<Record<string, number>>({});
  const mark = (k: string) => (e: Any) => { at.current[k] = e.nativeEvent.layout.y; };
  const go = (k: string) => { if (at.current[k] != null) scroll.current?.scrollTo({ y: Math.max(0, at.current[k] - 8), animated: true }); };

  if (!view) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabInset }}>
        <Text style={[TYPE.display, { margin: GUTTER, marginTop: GUTTER + SP.md }]} accessibilityRole="header">body.</Text>
        <GlassCard pad={SP.xl}>
          <View testID="body-empty">
            <Text style={TYPE.title} accessibilityRole="header">Nothing to show yet</Text>
            <Text style={[TYPE.body, { marginTop: SP.sm, color: INK.two }]}>Once you have logged a session or two, this tells you how recovered you are, how hard you have been training, and whether anything needs attention.</Text>
            <Text style={[TYPE.callout, { marginTop: SP.sm }]}>It reads your logged sets. There is nothing extra to fill in.</Text>
            <Button testID="body-start" title="Start your first workout" onPress={() => router.push("/")} />
          </View>
        </GlassCard>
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

  const { A, status, tiles, recTiles, know, facts } = view;
  const win = A.win, t = A.totals, cyc = A.cyc;
  const wk = A.cyc && (view.e.planWeekNow() as Any);
  const cycLine = cyc.complete ? `You have finished all ${cyc.total} workouts in this cycle.`
    : `You are ${cyc.done} of ${cyc.total} workouts through this cycle, with ${dayList(cyc.names || [])} still to come.`;
  const muscles = Object.keys(A.lm);
  const shownMuscles = allMuscles ? muscles : muscles.slice(0, 8);
  const weak: Any[] = view.hasHistory ? A.weak || [] : [];
  const shownWeak = allWeak ? weak : weak.slice(0, 3);
  const goto = (section: string) => (at.current[section] != null ? () => go(section) : undefined);
  const sTone = toneOf(toneOfColor(status.dot));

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
      <Text style={[TYPE.bodyStrong, { textTransform: "capitalize" }]}>{f.label}</Text>
      <Text style={[TYPE.callout, { flex: 1, textAlign: "right" }]}>{plain(f.value)}</Text>
      {target ? <Text style={[TYPE.bodyStrong, { color: INK.three, marginLeft: SP.sm }]} accessibilityElementsHidden>›</Text> : null}
    </>);
    return target
      ? <PressableScale key={f.section} testID={`fact-${f.section}`} accessibilityRole="button" accessibilityLabel={joinLabel([f.label, plain(f.value)])} accessibilityHint="Scrolls to it" onPress={target} scale={false} contentStyle={s.fact}>{body}</PressableScale>
      : <View key={f.section} testID={`fact-${f.section}`} accessible accessibilityLabel={joinLabel([f.label, plain(f.value)])} style={s.fact}>{body}</View>;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabInset }} testID="body-scroll">
        {/* the screen's name row sits in the flow above the glass, so it never lies over the figure */}
        <View style={{ paddingHorizontal: GUTTER + SP.xs, paddingTop: SP.md, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }}>
          <Text accessibilityRole="header" style={TYPE.headline}>body</Text>
          {wk && wk.week ? <Text testID="hero-top-right" style={[TYPE.callout, { color: C.dim }]}>{`week ${wk.week}${wk.of ? ` of ${wk.of}` : ""}`}</Text> : null}
        </View>
        <GlassHero scene="history" text="body." label="body" />

        {/* 1. AM I OK? The verdict is the screen's moment: a lit orb in the verdict's own tone, the word large, the reason under it. */}
        <Reveal delay={80}>
          <View style={{ marginHorizontal: GUTTER + SP.xs, marginBottom: GAP.group }}>
            <View testID="body-verdict" accessible accessibilityLabel={joinLabel([`Your body: ${status.title}`, plain(status.line)], ". ")}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: SP.md }}>
                <View style={[s.orb, { backgroundColor: sTone.ink, boxShadow: ELEV.glow(sTone.glow) }]} />
                <Text style={[TYPE.display, { flexShrink: 1, color: C.text }]} maxFontSizeMultiplier={1.4}>{status.title}</Text>
              </View>
              <Text style={[TYPE.body, { marginTop: SP.sm, fontSize: 17, lineHeight: 25, color: INK.two }]}>{plain(status.line)}</Text>
            </View>
          </View>
        </Reveal>

        {/* Things to know: the three rows the web picks, then every fact behind one door */}
        {know.length ? <GlassCard pad={SP.lg}>
          <Label>Things to know</Label>
          <View testID="body-know">{know.map(factRow)}</View>
          <Disclose testID="body-all-facts" open={allFacts} onPress={() => setAllFacts(!allFacts)} closed="See all details" opened="Hide the details" />
          {allFacts ? <View testID="body-facts">{facts.map(factRow)}</View> : null}
        </GlassCard> : null}

        {/* the numbers, each answering itself */}
        <GlassCard blur={false} pad={SP.lg}>
          <View style={s.tiles} testID="body-tiles">
            {tiles.map((x: Any) => (
              <View key={x.key} testID={`tile-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val)])} style={s.tile}>
                <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Stat value={plain(x.val)} label={x.label} size="title" /></View>
              </View>))}
          </View>
        </GlassCard>

        {/* 2. SO WHAT? */}
        <View onLayout={mark("cycle")}>
          <GlassCard pad={SP.lg}>
            <Label>What this means</Label>
            <Text style={TYPE.body}>{plain(status.advice)}</Text>
            <Text style={[TYPE.callout, { marginTop: SP.sm }]}>{cycLine}</Text>
            <Disclose testID="body-why" open={why} onPress={() => setWhy(!why)} closed="Why does it say that?" opened="Hide the detail" />
            {why ? <View testID="body-why-text" style={{ gap: SP.sm }}>
              <Text style={TYPE.callout}>{`Recovery ${t.rec}% is how far your muscles have got through the rest they need since you last worked them.`}</Text>
              <Text style={TYPE.callout}>{`Tiredness ${t.fat}% is how much fatigue is still sitting in them from recent sets.`}</Text>
              <Text style={TYPE.callout}>{`${t.setsWk} working sets ${win.short}${t.setsPrev > 0 ? `, ${t.setsWk >= t.setsPrev ? "up" : "down"} from ${t.setsPrev} over ${win.prevLabel}` : ""}.`}</Text>
              {t.acwr != null ? <Text style={TYPE.callout}>{`Load change ${t.acwr.toFixed(2)}x compares this week against your last four. Over 1.5x is a jump big enough to be worth noticing.`}</Text> : null}
              {A.modInfo && A.modInfo.why && A.modInfo.why.length ? <Text style={TYPE.callout}>{`Your recovery number is adjusted for what you have logged: ${plain(A.modInfo.why.join("; "))}.`}</Text> : null}
            </View> : null}
          </GlassCard>
        </View>

        <View style={s.recGrid} testID="body-recovery-tiles">
          {recTiles.map((x: Any, i: number) => {
            const tone = toneOfColor(x.color), k = toneOf(tone);
            return (
              <Reveal key={x.key} delay={stagger(i)} style={{ flexBasis: large ? "100%" : "47%", flexGrow: 1 }}>
                <GlassCard blur={false} bare pad={SP.lg} style={{ flex: 1 }}>
                  <View testID={`rec-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val), x.sub, plain(x.note)], ". ")}>
                    <Text style={TYPE.caption}>{x.label}</Text>
                    <Text style={[TYPE.title, { color: k.ink, marginTop: SP.xs, textShadowColor: k.glow, textShadowRadius: 12 }]} maxFontSizeMultiplier={1.4}>{plain(x.val)}</Text>
                    {x.sub ? <Text style={TYPE.caption}>{plain(x.sub)}</Text> : null}
                    <View style={{ marginVertical: SP.sm }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><ProgressTrack value={(x.pct || 0) / 100} tone={tone} height={6} /></View>
                    <Text style={TYPE.caption}>{plain(x.note)}</Text>
                  </View>
                </GlassCard>
              </Reveal>);
          })}
        </View>

        {/* 3. ANYTHING TO FIX? */}
        <GlassCard blur={false} pad={SP.lg}>
          <Label>{`Weak points${weak.length ? `, ${weak.length}` : ""}`}</Label>
          {!view.hasHistory ? <Text testID="weak-none" style={TYPE.callout}>Train a few more times and this will start pointing out anything that needs attention. It needs about a week of sessions before it can tell a real gap from a workout that has not come round yet.</Text>
            : !weak.length ? <Text testID="weak-none" style={TYPE.callout}>Nothing needs fixing. Every muscle is getting a sensible amount of work and nothing is being overdone.</Text>
            : shownWeak.map((w, i) => (
              <PressableScale key={i} testID={`weak-${i}`} accessibilityRole="button" accessibilityState={{ expanded: openWeak === i }} scale={false}
                accessibilityLabel={joinLabel([gName(w.muscle), plain(w.act), w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"], ". ")}
                onPress={() => setOpenWeak(openWeak === i ? null : i)} contentStyle={s.weak}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: SP.sm }}>
                  <Text style={[TYPE.bodyStrong, { flexShrink: 1 }]}>{gName(w.muscle)}</Text>
                  <Chip tone={w.sev >= 3 ? "bad" : w.sev === 2 ? "warn" : "neutral"}>{w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"}</Chip>
                </View>
                <Text style={[TYPE.body, { marginTop: SP.xs, color: INK.two }]}>{plain(w.act)}</Text>
                {openWeak === i ? <View><Text style={[TYPE.callout, { marginTop: SP.sm }]}>{plain(w.why)}</Text><Text style={[TYPE.callout, { marginTop: SP.sm }]}>{plain(w.detail)}</Text></View> : null}
              </PressableScale>))}
          {weak.length > 3 ? <Disclose testID="weak-more" open={allWeak} onPress={() => setAllWeak(!allWeak)} closed={`Show ${weak.length - 3} more`} opened="Show fewer" /> : null}
        </GlassCard>

        {/* 4. THE LOAD */}
        <View onLayout={mark("load")}>
          <GlassCard blur={false} pad={SP.lg}>
            <Label>Your training load</Label>
            {loadRows.map((r, i) => (
              <View key={r.k} testID={`load-${r.k}`} accessible accessibilityLabel={joinLabel([r.k, r.v, r.s], ". ")} style={[s.loadRow, i === loadRows.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}><Text style={TYPE.bodyStrong}>{r.k}</Text><Text style={[TYPE.bodyStrong, { color: ACCENT.ink }]}>{r.v}</Text></View>
                <Text style={[TYPE.callout, { marginTop: SP.xs }]}>{r.s}</Text>
              </View>))}
            <Text style={[TYPE.caption, { marginTop: SP.sm, color: C.faint }]}>{`Counted over ${plain(win.label)}. Change that in Settings.`}</Text>
          </GlassCard>
        </View>

        {/* 5. THE MUSCLES, against your own landmarks: the band scale, with a legend */}
        <GlassCard blur={false} pad={SP.lg}>
          <Label>Your muscles</Label>
          <Text style={[TYPE.callout, { marginBottom: SP.sm }]}>Weekly sets against your own range, from below it to past it.</Text>
          <View testID="band-legend" accessible accessibilityLabel={`Colours: ${BAND_LEGEND.map((l) => l.label).join(", ")}`}
            style={{ flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.xs, marginBottom: SP.sm }}>
            {BAND_LEGEND.map((l) => (
              <View key={l.band} style={{ flexDirection: "row", alignItems: "center", gap: SP.xs + 2 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: bandInk(l.band), boxShadow: ELEV.glow(toneOf(BAND_TONE[l.band]).glow) }} />
                <Text style={TYPE.caption}>{l.label}</Text>
              </View>))}
          </View>
          {A.midCycle ? <Text style={[TYPE.callout, { marginBottom: SP.sm }]}>Part-way through the cycle, so these are where each muscle is heading if the days still to come are done as written.</Text> : null}
          {shownMuscles.map((g) => {
            const b = bandFor(A, g);
            return (
              <PressableScale key={g} testID={`muscle-${g}`} accessibilityRole="button" accessibilityHint="Opens the muscle detail" scale={false}
                accessibilityLabel={joinLabel([gName(g), `${r1(A.vol[g] || 0)} sets, range ${b.mev} to ${b.mrv}`, stateText(A, g)], ". ")}
                onPress={() => setMuscle(g)} contentStyle={s.muscle}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}>
                  <Text style={TYPE.bodyStrong}>{gName(g)}</Text>
                  <Text style={[TYPE.callout, { color: bandInk(bandKey(A, g)) }]}>{`${r1(A.vol[g] || 0)} sets`}</Text>
                </View>
                <BandBar view={view} g={g} />
                <Text style={[TYPE.caption, { color: C.faint }]}>{`MEV ${b.mev}, MAV ${b.mav}, MRV ${b.mrv}`}</Text>
              </PressableScale>);
          })}
          {muscles.length > 8 ? <Disclose testID="muscles-more" open={allMuscles} onPress={() => setAllMuscles(!allMuscles)} closed={`Show all ${muscles.length} muscles`} opened="Show fewer muscles" /> : null}
        </GlassCard>

        {/* 6. NIGGLES (read; logging one starts from an exercise, in the workout) */}
        <View onLayout={mark("niggles")}>
          {view.hurts.length || view.recentSettled ? <GlassCard blur={false} tone={view.hurts.length ? "warn" : "neutral"} pad={SP.lg}>
            <Label>{`Niggles${view.hurts.length ? `, ${view.hurts.length}` : ""}`}</Label>
            {!view.hurts.length
              ? <Text testID="niggles-none" style={TYPE.callout}>{`Nothing open. ${view.recentSettled} settled in the last month.`}</Text>
              : view.hurts.map((h: Any) => (
                <View key={h.id} testID={`niggle-${h.id}`} accessible
                  accessibilityLabel={joinLabel([HURT_AREA[h.where] || "Somewhere", (HURT_LEVEL[h.level] || "").toLowerCase(), h.ex, hurtDays(h, now), h.times > 1 && `said ${h.times} times`, h.note], ". ")}
                  style={s.weak}>
                  <Text style={TYPE.bodyStrong}>{`${HURT_AREA[h.where] || "Somewhere"}, ${(HURT_LEVEL[h.level] || "").toLowerCase()}`}</Text>
                  <Text style={TYPE.callout}>{`${h.ex}, ${hurtDays(h, now)}${h.times > 1 ? `, said ${h.times} times` : ""}`}</Text>
                  {h.note ? <Text style={TYPE.callout}>{`“${h.note}”`}</Text> : null}
                </View>))}
            {view.hurts.length ? <Text style={[TYPE.caption, { marginTop: SP.sm }]}>While a niggle is open the app will not add weight to that movement, and it stops counting after four weeks with nothing said about it. Pain that is not settling is worth showing somebody. This app cannot see your joints.</Text> : null}
          </GlassCard> : null}
        </View>

        {/* 7. THE BODY ITSELF */}
        <View onLayout={mark("you")}><WeighBlock state={state} view={view} onAdd={() => setWeigh(dayOf(now))} onOpen={(d) => setWeigh(d)} /></View>
      </ScrollView>
      <MuscleSheet g={muscle} view={view} onClose={() => setMuscle(null)} />
      <WeighSheet day={weigh} view={view} state={state} onSave={save} onDelete={del} onClose={() => setWeigh(null)} />
    </View>
  );
}

/* WEIGH-INS AND TAPE: the web's bodyLogHTML. */
function WeighBlock({ state, view, onAdd, onOpen }: { state: Any; view: BodyView | null; onAdd: () => void; onOpen?: (day: string) => void }) {
  if (!tracksWeight(state)) return null;
  const now = view ? view.now : Date.now();
  const unit = view ? view.unit : state.prefs?.units === "kg" ? "kg" : "lb";
  const list: Any[] = view ? view.list : Object.keys(state.bodyLog || {}).sort().reverse().map((d) => ({ d, ...state.bodyLog[d] }));
  const w = list.filter((x) => x.w > 0)[0];
  const tr = w ? bodyTrend(list, "w", now) : null;
  const taped = MEAS_ALL.filter((f) => list.some((x) => x[f.k] > 0));
  const gaps = PAIRS.map((p) => ({ p, x: measPair(p, list) })).filter((o) => o.x && o.x.wide);
  return (
    <GlassCard blur={false} pad={SP.lg}>
      <Label>You</Label>
      {!list.length ? (
        <View testID="weigh-empty">
          <Text style={TYPE.callout}>Element 26 measures your training and nothing about the body doing it. A weight every week or two is enough to tell whether the strength you are adding is coming with you.</Text>
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in" onPress={onAdd} />
        </View>
      ) : (
        <View>
          {w ? <PressableScale testID="weigh-hero" accessibilityRole="button" accessibilityHint="Opens the weigh-in" scale={false}
            accessibilityLabel={joinLabel([`Latest weigh-in ${fmtW(w.w, unit)}`, w.d, tr && tr.delta ? deltaText(tr, (n) => fmtW(n, unit)) : ""], ". ")}
            onPress={() => onOpen && onOpen(w.d)} contentStyle={s.hero}>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.numeral, { fontSize: 40, lineHeight: 44 }]} maxFontSizeMultiplier={1.4}>{fmtW(w.w, unit)}</Text>
              <Text style={TYPE.caption}>{w.d}</Text>
            </View>
            {tr && tr.delta ? <View style={{ alignItems: "flex-end", gap: SP.xs }}><Spark points={tr.points} /><Text style={TYPE.caption}>{deltaText(tr, (n) => fmtW(n, unit))}</Text></View> : null}
          </PressableScale> : null}
          {view && view.e.weightTrend() ? <Text testID="weigh-trend" style={[TYPE.callout, { marginBottom: SP.sm }]}>{(() => { const x = view.e.weightTrend() as Any; return `${x.delta > 0 ? "+" : ""}${r1(x.delta)} ${unit} across weekly readings`; })()}</Text> : null}
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in or tape" onPress={onAdd} />
          {taped.length ? <View testID="tape-list">{taped.map((f) => {
            const cur = list.filter((x) => x[f.k] > 0)[0];
            const t = bodyTrend(list, f.k, now);
            const d = deltaText(t, (n) => fmtLen(n, state), true);
            return (
              <View key={f.k} accessible accessibilityLabel={joinLabel([f.t, fmtLen(cur[f.k], state), d], ", ")} style={s.line}>
                <Text style={[TYPE.body, { flex: 1 }]}>{f.t}</Text>
                <Text style={TYPE.bodyStrong}>{fmtLen(cur[f.k], state)}</Text>
                <Text style={[TYPE.caption, { minWidth: 84, textAlign: "right" }]}>{d}</Text>
              </View>);
          })}</View> : null}
          {gaps.map((o) => (
            <Text key={o.p} testID={`gap-${o.p}`} style={[TYPE.callout, { marginTop: SP.sm }]}>
              {`Your ${o.p === "arm" ? "upper arms" : o.p + "s"} are ${fmtLen(o.x!.diff, state)} apart: ${fmtLen(o.x!.l, state)} left, ${fmtLen(o.x!.r, state)} right. Worth knowing rather than worth worrying about. Almost everybody is uneven, and what closes it is unilateral work on the smaller side, not more work overall.`}
            </Text>))}
          <Text style={[TYPE.caption, { marginTop: SP.sm, color: C.faint }]}>{`${list.length} ${list.length === 1 ? "entry" : "entries"}${list.length > 1 ? `, since ${list[list.length - 1].d}` : ""}${taped.length ? "" : ". Tape measurements are optional, inside the weigh-in"}`}</Text>
          {list.length > 1 && onOpen ? <View style={{ marginTop: SP.sm }}>{list.slice(0, 8).map((x) => (
            <PressableScale key={x.d} testID={`entry-${x.d}`} accessibilityRole="button" accessibilityHint="Opens this entry" scale={false}
              accessibilityLabel={joinLabel([x.d, x.w > 0 && fmtW(x.w, unit)])} onPress={() => onOpen(x.d)} contentStyle={[s.line, { minHeight: 44 }]}>
              <Text style={[TYPE.body, { flex: 1 }]}>{x.d}</Text><Text style={TYPE.callout}>{x.w > 0 ? fmtW(x.w, unit) : "tape only"}</Text>
            </PressableScale>))}</View> : null}
        </View>
      )}
    </GlassCard>
  );
}

const HAIR_LINE = "rgba(255,255,255,.09)";
const s = StyleSheet.create({
  orb: { width: 14, height: 14, borderRadius: 7 },
  tiles: { flexDirection: "row", flexWrap: "wrap", columnGap: SP.lg, rowGap: SP.lg },
  tile: { flexGrow: 1, flexBasis: "30%" },
  recGrid: { flexDirection: "row", flexWrap: "wrap", gap: SP.md, marginHorizontal: GUTTER, marginBottom: SP.md },
  link: { minHeight: 44, justifyContent: "center" },
  fact: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: HAIR_LINE },
  weak: { paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: HAIR_LINE, minHeight: 44 },
  loadRow: { paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: HAIR_LINE },
  muscle: { paddingVertical: SP.md, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: HAIR_LINE },
  bar: { height: 10, marginVertical: SP.sm },
  lane: { flex: 1, borderRadius: 5, overflow: "hidden" },
  zone: { position: "absolute", top: 0, bottom: 0 },
  hero: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: SP.sm },
  line: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingVertical: SP.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: HAIR_LINE },
});
