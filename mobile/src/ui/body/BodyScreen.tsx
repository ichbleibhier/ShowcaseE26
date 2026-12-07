/* BODY. The web's Body tab (viewBody / viewBodyBody) on the phone: the verdict, the numbers,
   what it means, the weak points, the muscles against their personal landmarks, the load, the
   niggles, and weigh-ins with tape measurements. Every figure is the shared engine's
   (computeBodyAnalysisAt, bodyStatusNow, bodyTiles, bodyRecoveryTiles, bodyFactRows,
   bodyKnowRows, weightTrend, bodyLogList, activeHurts); see model.ts. No body-map drawing:
   the web's map is a hand-drawn figure of paths, so the phone has the muscle list instead,
   one row per muscle with the same MEV / MAV / MRV bands. */
import { useTabInset } from "../inset";
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../state/AppState";
import { Button } from "../kit";
import { WebCard as Card, CardLabel as Label, W } from "../look2/parts";
import { GlassHero } from "../glass/GlassHero";
import { C, T } from "../theme";
import { joinLabel, useLargeText } from "../a11y";
import { MuscleSheet, WeighSheet } from "./BodySheets";
import {
  BAND_COLOR, HURT_AREA, HURT_LEVEL, MEAS_ALL, PAIRS, bandFor, bandKey, bodyTrend, buildBody, dayOf, deleteWeighIn,
  deltaText, dayList, fmtLen, fmtW, gName, hurtDays, lenWord, measPair, plain, r1, saveWeighIn, stateText, tracksWeight,
  type BodyView, type WeighInput,
} from "./model";

import { GUTTER, R, SP } from "../tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

function Spark({ points, color = C.dim }: { points: number[]; color?: string }) {
  if (points.length < 2) return null;
  const lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const pts = points.map((v, i) => `${(i / (points.length - 1)) * 56},${22 - ((v - lo) / span) * 20}`).join(" ");
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Svg width={56} height={24}><Polyline points={pts} fill="none" stroke={color} strokeWidth={2} /></Svg></View>;
}

/* the volume bar: four zones (under MEV, MEV to MAV, MAV to MRV, past MRV) and where this window's volume sits */
function BandBar({ view, g }: { view: BodyView; g: string }) {
  const b = bandFor(view.A, g);
  const pct = (v: number) => `${Math.min(100, (v / b.max) * 100)}%` as const;
  return (
    <View style={s.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[s.zone, { left: 0, width: pct(b.mev), backgroundColor: "#2a2a2f" }]} />
      <View style={[s.zone, { left: pct(b.mev), width: `${Math.max(0, ((b.mav - b.mev) / b.max) * 100)}%`, backgroundColor: "#2f4a35" }]} />
      <View style={[s.zone, { left: pct(b.mav), width: `${Math.max(0, ((b.mrv - b.mav) / b.max) * 100)}%`, backgroundColor: "#55481f" }]} />
      <View style={[s.zone, { left: pct(b.mrv), right: 0, backgroundColor: "#5a2c28" }]} />
      <View style={[s.mark, { left: pct(view.A.vol[g] || 0), backgroundColor: BAND_COLOR[bandKey(view.A, g)] }]} />
    </View>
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
        <Text style={[T.hero, { margin: GUTTER }]} accessibilityRole="header">body.</Text>
        <Card>
          <View testID="body-empty">
            <Text style={T.h2} accessibilityRole="header">Nothing to show yet</Text>
            <Text style={[T.body, { marginTop: SP.sm }]}>Once you have logged a session or two, this tells you how recovered you are, how hard you have been training, and whether anything needs attention.</Text>
            <Text style={[T.small, { marginTop: SP.sm }]}>It reads your logged sets. There is nothing extra to fill in.</Text>
            <Button testID="body-start" title="Start your first workout" onPress={() => router.push("/")} />
          </View>
        </Card>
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
      <Text style={[T.body, { fontWeight: "600", textTransform: "capitalize" }]}>{f.label}</Text>
      <Text style={[T.small, { flex: 1, textAlign: "right" }]}>{plain(f.value)}</Text>
      {target ? <Text style={[T.body, { color: C.faint, marginLeft: SP.sm }]} accessibilityElementsHidden>›</Text> : null}
    </>);
    return target
      ? <Pressable key={f.section} testID={`fact-${f.section}`} accessibilityRole="button" accessibilityLabel={joinLabel([f.label, plain(f.value)])} accessibilityHint="Scrolls to it" onPress={target} style={s.fact}>{body}</Pressable>
      : <View key={f.section} testID={`fact-${f.section}`} accessible accessibilityLabel={joinLabel([f.label, plain(f.value)])} style={s.fact}>{body}</View>;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabInset }} testID="body-scroll">
        <GlassHero scene="history" text="body." label="body" top={{ title: "body", right: wk && wk.week ? `week ${wk.week}${wk.of ? ` of ${wk.of}` : ""}` : undefined }} />

        {/* 1. AM I OK? */}
        <View style={{ marginHorizontal: 20, marginBottom: SP.lg }}>
          <View testID="body-verdict" accessible accessibilityLabel={joinLabel([`Your body: ${status.title}`, plain(status.line)], ". ")}>
            <Text style={[T.small, { color: W.ink2, marginBottom: SP.xs, textTransform: "lowercase" }]}>your body</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SP.md }}>
              <View style={[s.dot, { backgroundColor: status.dot }]} />
              <Text style={[T.h2, { fontSize: 32, lineHeight: 38, flexShrink: 1 }]}>{status.title}</Text>
            </View>
            <Text style={[T.body, { marginTop: SP.sm, fontSize: 17, lineHeight: 24, color: W.ink2 }]}>{plain(status.line)}</Text>
          </View>
        </View>

        {/* Things to know: the three rows the web picks, then every fact behind one door */}
        {know.length ? <Card>
          <Label>Things to know</Label>
          <View testID="body-know">{know.map(factRow)}</View>
          <Pressable testID="body-all-facts" accessibilityRole="button" accessibilityState={{ expanded: allFacts }} onPress={() => setAllFacts(!allFacts)} style={s.link}>
            <Text style={T.body}>{allFacts ? "Hide the details" : "See all details"}</Text>
          </Pressable>
          {allFacts ? <View testID="body-facts">{facts.map(factRow)}</View> : null}
        </Card> : null}

        {/* the numbers, each answering itself */}
        <View style={s.tiles} testID="body-tiles">
          {tiles.map((x: Any) => (
            <View key={x.key} testID={`tile-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val)])} style={s.tile}>
              <Text style={T.h2}>{plain(x.val)}</Text>
              <Text style={T.small}>{x.label}</Text>
            </View>))}
        </View>

        {/* 2. SO WHAT? */}
        <View onLayout={mark("cycle")}>
          <Card>
            <Label>What this means</Label>
            <Text style={T.body}>{plain(status.advice)}</Text>
            <Text style={[T.small, { marginTop: SP.sm }]}>{cycLine}</Text>
            <Pressable testID="body-why" accessibilityRole="button" accessibilityState={{ expanded: why }} onPress={() => setWhy(!why)} style={s.link}>
              <Text style={T.body}>{why ? "Hide the detail" : "Why does it say that?"}</Text>
            </Pressable>
            {why ? <View testID="body-why-text" style={{ gap: SP.sm }}>
              <Text style={T.small}>{`Recovery ${t.rec}% is how far your muscles have got through the rest they need since you last worked them.`}</Text>
              <Text style={T.small}>{`Tiredness ${t.fat}% is how much fatigue is still sitting in them from recent sets.`}</Text>
              <Text style={T.small}>{`${t.setsWk} working sets ${win.short}${t.setsPrev > 0 ? `, ${t.setsWk >= t.setsPrev ? "up" : "down"} from ${t.setsPrev} over ${win.prevLabel}` : ""}.`}</Text>
              {t.acwr != null ? <Text style={T.small}>{`Load change ${t.acwr.toFixed(2)}x compares this week against your last four. Over 1.5x is a jump big enough to be worth noticing.`}</Text> : null}
              {A.modInfo && A.modInfo.why && A.modInfo.why.length ? <Text style={T.small}>{`Your recovery number is adjusted for what you have logged: ${plain(A.modInfo.why.join("; "))}.`}</Text> : null}
            </View> : null}
          </Card>
        </View>

        <View style={s.tiles} testID="body-recovery-tiles">
          {recTiles.map((x: Any) => (
            <View key={x.key} testID={`rec-${x.key}`} accessible accessibilityLabel={joinLabel([x.label, plain(x.val), x.sub, plain(x.note)], ". ")} style={[s.tile, { flexBasis: large ? "100%" : "46%" }]}>
              <Text style={T.small}>{x.label}</Text>
              <Text style={[T.h2, { color: x.color }]}>{plain(x.val)}</Text>
              {x.sub ? <Text style={T.small}>{plain(x.sub)}</Text> : null}
              <View style={s.meter}><View style={{ height: 4, borderRadius: 2, width: `${Math.max(0, Math.min(100, x.pct || 0))}%`, backgroundColor: x.color }} /></View>
              <Text style={T.small}>{plain(x.note)}</Text>
            </View>))}
        </View>

        {/* 3. ANYTHING TO FIX? */}
        <Card>
          <Label>{`Weak points${weak.length ? `, ${weak.length}` : ""}`}</Label>
          {!view.hasHistory ? <Text testID="weak-none" style={T.small}>Train a few more times and this will start pointing out anything that needs attention. It needs about a week of sessions before it can tell a real gap from a workout that has not come round yet.</Text>
            : !weak.length ? <Text testID="weak-none" style={T.small}>Nothing needs fixing. Every muscle is getting a sensible amount of work and nothing is being overdone.</Text>
            : shownWeak.map((w, i) => (
              <Pressable key={i} testID={`weak-${i}`} accessibilityRole="button" accessibilityState={{ expanded: openWeak === i }}
                accessibilityLabel={joinLabel([gName(w.muscle), plain(w.act), w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"], ". ")}
                onPress={() => setOpenWeak(openWeak === i ? null : i)} style={s.weak}>
                <Text style={T.body}>{gName(w.muscle)}</Text>
                <Text style={T.body}>{plain(w.act)}</Text>
                <Text style={[T.small, { color: w.sev >= 3 ? C.bad : w.sev === 2 ? C.warn : C.dim }]}>{w.sev >= 3 ? "worth doing soon" : w.sev === 2 ? "worth doing" : "minor"}</Text>
                {openWeak === i ? <View><Text style={[T.small, { marginTop: SP.sm }]}>{plain(w.why)}</Text><Text style={[T.small, { marginTop: SP.sm }]}>{plain(w.detail)}</Text></View> : null}
              </Pressable>))}
          {weak.length > 3 ? <Pressable testID="weak-more" accessibilityRole="button" onPress={() => setAllWeak(!allWeak)} style={s.link}>
            <Text style={T.body}>{allWeak ? "Show fewer" : `Show ${weak.length - 3} more`}</Text></Pressable> : null}
        </Card>

        {/* 4. THE LOAD */}
        <View onLayout={mark("load")}>
          <Card>
            <Label>Your training load</Label>
            {loadRows.map((r) => (
              <View key={r.k} testID={`load-${r.k}`} accessible accessibilityLabel={joinLabel([r.k, r.v, r.s], ". ")} style={s.loadRow}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={T.body}>{r.k}</Text><Text style={T.body}>{r.v}</Text></View>
                <Text style={T.small}>{r.s}</Text>
              </View>))}
            <Text style={[T.small, { marginTop: SP.sm }]}>{`Counted over ${plain(win.label)}. Change that in Settings.`}</Text>
          </Card>
        </View>

        {/* 5. THE MUSCLES, against your own landmarks */}
        <Card>
          <Label>Your muscles</Label>
          <Text style={[T.small, { marginBottom: SP.sm }]}>Weekly sets against your own range. Grey is below MEV, green up to MAV, gold up to MRV, red past it.</Text>
          {A.midCycle ? <Text style={[T.small, { marginBottom: SP.sm }]}>Part-way through the cycle, so these are where each muscle is heading if the days still to come are done as written.</Text> : null}
          {shownMuscles.map((g) => {
            const b = bandFor(A, g);
            return (
              <Pressable key={g} testID={`muscle-${g}`} accessibilityRole="button" accessibilityHint="Opens the muscle detail"
                accessibilityLabel={joinLabel([gName(g), `${r1(A.vol[g] || 0)} sets, range ${b.mev} to ${b.mrv}`, stateText(A, g)], ". ")}
                onPress={() => setMuscle(g)} style={s.muscle}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SP.sm }}>
                  <Text style={T.body}>{gName(g)}</Text>
                  <Text style={[T.small, { color: BAND_COLOR[bandKey(A, g)] }]}>{`${r1(A.vol[g] || 0)} sets`}</Text>
                </View>
                <BandBar view={view} g={g} />
                <Text style={T.small}>{`MEV ${b.mev}, MAV ${b.mav}, MRV ${b.mrv}`}</Text>
              </Pressable>);
          })}
          {muscles.length > 8 ? <Pressable testID="muscles-more" accessibilityRole="button" onPress={() => setAllMuscles(!allMuscles)} style={s.link}>
            <Text style={T.body}>{allMuscles ? "Show fewer muscles" : `Show all ${muscles.length} muscles`}</Text></Pressable> : null}
        </Card>

        {/* 6. NIGGLES (read; logging one starts from an exercise, in the workout) */}
        <View onLayout={mark("niggles")}>
          {view.hurts.length || view.recentSettled ? <Card>
            <Label>{`Niggles${view.hurts.length ? `, ${view.hurts.length}` : ""}`}</Label>
            {!view.hurts.length
              ? <Text testID="niggles-none" style={T.small}>{`Nothing open. ${view.recentSettled} settled in the last month.`}</Text>
              : view.hurts.map((h: Any) => (
                <View key={h.id} testID={`niggle-${h.id}`} accessible
                  accessibilityLabel={joinLabel([HURT_AREA[h.where] || "Somewhere", (HURT_LEVEL[h.level] || "").toLowerCase(), h.ex, hurtDays(h, now), h.times > 1 && `said ${h.times} times`, h.note], ". ")}
                  style={s.weak}>
                  <Text style={T.body}>{`${HURT_AREA[h.where] || "Somewhere"}, ${(HURT_LEVEL[h.level] || "").toLowerCase()}`}</Text>
                  <Text style={T.small}>{`${h.ex}, ${hurtDays(h, now)}${h.times > 1 ? `, said ${h.times} times` : ""}`}</Text>
                  {h.note ? <Text style={T.small}>{`“${h.note}”`}</Text> : null}
                </View>))}
            {view.hurts.length ? <Text style={[T.small, { marginTop: SP.sm }]}>While a niggle is open the app will not add weight to that movement, and it stops counting after four weeks with nothing said about it. Pain that is not settling is worth showing somebody. This app cannot see your joints.</Text> : null}
          </Card> : null}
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
  const len = lenWord(state);
  const gaps = PAIRS.map((p) => ({ p, x: measPair(p, list) })).filter((o) => o.x && o.x.wide);
  return (
    <Card>
      <Label>You</Label>
      {!list.length ? (
        <View testID="weigh-empty">
          <Text style={T.small}>Element 26 measures your training and nothing about the body doing it. A weight every week or two is enough to tell whether the strength you are adding is coming with you.</Text>
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in" onPress={onAdd} />
        </View>
      ) : (
        <View>
          {w ? <Pressable testID="weigh-hero" accessibilityRole="button" accessibilityHint="Opens the weigh-in"
            accessibilityLabel={joinLabel([`Latest weigh-in ${fmtW(w.w, unit)}`, w.d, tr && tr.delta ? deltaText(tr, (n) => fmtW(n, unit)) : ""], ". ")}
            onPress={() => onOpen && onOpen(w.d)} style={s.hero}>
            <View style={{ flex: 1 }}><Text style={T.h2}>{fmtW(w.w, unit)}</Text><Text style={T.small}>{w.d}</Text></View>
            {tr && tr.delta ? <View style={{ alignItems: "flex-end" }}><Spark points={tr.points} /><Text style={T.small}>{deltaText(tr, (n) => fmtW(n, unit))}</Text></View> : null}
          </Pressable> : null}
          {view && view.e.weightTrend() ? <Text testID="weigh-trend" style={[T.small, { marginBottom: SP.sm }]}>{(() => { const x = view.e.weightTrend() as Any; return `${x.delta > 0 ? "+" : ""}${r1(x.delta)} ${unit} across weekly readings`; })()}</Text> : null}
          <Button testID="weigh-add" kind="quiet" title="Log a weigh-in or tape" onPress={onAdd} />
          {taped.length ? <View testID="tape-list">{taped.map((f) => {
            const cur = list.filter((x) => x[f.k] > 0)[0];
            const t = bodyTrend(list, f.k, now);
            const d = deltaText(t, (n) => fmtLen(n, state), true);
            return (
              <View key={f.k} accessible accessibilityLabel={joinLabel([f.t, fmtLen(cur[f.k], state), d], ", ")} style={s.line}>
                <Text style={[T.body, { flex: 1 }]}>{f.t}</Text>
                <Text style={T.body}>{fmtLen(cur[f.k], state)}</Text>
                <Text style={[T.small, { minWidth: 84, textAlign: "right" }]}>{d}</Text>
              </View>);
          })}</View> : null}
          {gaps.map((o) => (
            <Text key={o.p} testID={`gap-${o.p}`} style={[T.small, { marginTop: SP.sm }]}>
              {`Your ${o.p === "arm" ? "upper arms" : o.p + "s"} are ${fmtLen(o.x!.diff, state)} apart: ${fmtLen(o.x!.l, state)} left, ${fmtLen(o.x!.r, state)} right. Worth knowing rather than worth worrying about. Almost everybody is uneven, and what closes it is unilateral work on the smaller side, not more work overall.`}
            </Text>))}
          <Text style={[T.small, { marginTop: SP.sm }]}>{`${list.length} ${list.length === 1 ? "entry" : "entries"}${list.length > 1 ? `, since ${list[list.length - 1].d}` : ""}${taped.length ? "" : ". Tape measurements are optional, inside the weigh-in"}`}</Text>
          {list.length > 1 && onOpen ? <View style={{ marginTop: SP.sm }}>{list.slice(0, 8).map((x) => (
            <Pressable key={x.d} testID={`entry-${x.d}`} accessibilityRole="button" accessibilityHint="Opens this entry"
              accessibilityLabel={joinLabel([x.d, x.w > 0 && fmtW(x.w, unit)])} onPress={() => onOpen(x.d)} style={[s.line, { minHeight: 44 }]}>
              <Text style={[T.body, { flex: 1 }]}>{x.d}</Text><Text style={T.small}>{x.w > 0 ? fmtW(x.w, unit) : "tape only"}</Text>
            </Pressable>))}</View> : null}
        </View>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  dot: { width: 12, height: 12, borderRadius: 6 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, marginHorizontal: SP.lg, marginBottom: SP.md },
  tile: { flexGrow: 1, flexBasis: "46%", backgroundColor: W.slab, borderRadius: R.card, borderWidth: 1, borderColor: W.frame, padding: SP.lg },
  meter: { height: 4, borderRadius: 2, backgroundColor: C.card2, marginVertical: SP.sm },
  link: { minHeight: 44, justifyContent: "center" },
  fact: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
  weak: { paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule, minHeight: 44 },
  loadRow: { paddingVertical: SP.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
  muscle: { paddingVertical: SP.md, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
  bar: { height: 8, borderRadius: 4, marginVertical: SP.sm, backgroundColor: C.card2, overflow: "hidden" },
  zone: { position: "absolute", top: 0, bottom: 0 },
  mark: { position: "absolute", top: -2, bottom: -2, width: 4, borderRadius: 2 },
  hero: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingVertical: SP.sm },
  line: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingVertical: SP.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.rule },
});
