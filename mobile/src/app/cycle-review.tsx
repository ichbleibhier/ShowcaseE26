/* THE END-OF-CYCLE REVIEW, shown after the grade card when a workout closes the cycle, or
   on opening the app once the cycle's last rest day has come (the web's held review).
   Same as the web: the "wrapped" slideshow (each slide 5.2 s, tap the right side for the
   next, the left for the one before, ✕ to close), or with Reduce Motion the plain review.
   The figures are the web's own S.lastReview (lib/workout.ts settle); see ui/finish/review.ts. */
import { useEffect, useMemo, useRef, useState } from "react";
import * as buzz from "../lib/haptics";
import { AccessibilityInfo, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createEngine, dayName, todayStr } from "@element26/core";
import { useApp } from "../state/AppState";
import { unitsOf } from "../lib/workout";
import { Button, Card, Label } from "../ui/kit";
import { C, FONT, T } from "../ui/theme";
import { announce, focusElement, joinLabel } from "../ui/a11y";
import { PLAN_ANSWERS, SLIDE_MS, simpleReview, wrappedSlides, type Slide } from "../ui/finish/review";
import { outCubic } from "../ui/finish/celebration";

import { FS, R, SP } from "../ui/tokens";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

function CountUp({ to, dur, style }: { to: number; dur: number; style: Any }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / dur); setV(Math.round(to * outCubic(p))); if (p >= 1) clearInterval(id); }, 33);
    return () => clearInterval(id);
  }, [to, dur]);
  return <Text testID="wr-big" style={style}>{v.toLocaleString()}</Text>;
}

/* What VoiceOver reads for one slide, in order: kicker, headline, figure, unit, pill, chips, rows, sub. */
export function slideLabel(sl: Slide): string {
  const fig = sl.big ? ("to" in sl.big ? sl.big.to.toLocaleString() : sl.big.text) : "";
  return joinLabel([sl.kicker, sl.hero && sl.hero.replace(/\s*\n\s*/g, " "), joinLabel([fig, sl.unit], " "), sl.pill,
    sl.chips && sl.chips.map((c) => c.label).join(", "), sl.rows && sl.rows.map((r) => joinLabel([r[0], r[1]], " ")).join(". "), sl.sub], ". ");
}

const big = { fontFamily: FONT, fontSize: 88, fontWeight: "700" as const, letterSpacing: -4, color: C.text, lineHeight: 92, textAlign: "center" as const };
const hero = { fontFamily: FONT, fontSize: 40, fontWeight: "700" as const, letterSpacing: -1.5, color: C.text, lineHeight: 44, textAlign: "center" as const };

function SlideView({ sl, rec, onPlan, onNote, onFocus, onDone }: { sl: Slide; rec: Any; onPlan: (v: string) => void; onNote: (v: string) => void;
  onFocus: (f: boolean) => void; onDone: () => void }) {
  const [note, setNote] = useState<string>(rec?.note || "");
  return (
    <View testID="slide-body" accessible={!sl.questions && !sl.last} accessibilityLabel={!sl.questions && !sl.last ? slideLabel(sl) : undefined}
      style={{ alignItems: "center", paddingHorizontal: SP.xxl, gap: SP.md }}>
      {sl.kicker ? <Text style={[T.label, { textAlign: "center" }]}>{sl.kicker}</Text> : null}
      {sl.hero ? <Text style={hero}>{sl.hero}</Text> : null}
      {sl.big ? ("to" in sl.big ? <CountUp to={sl.big.to} dur={sl.big.dur} style={big} /> : <Text testID="wr-big" style={big}>{sl.big.text}</Text>) : null}
      {sl.unit ? <Text style={[T.body, { color: C.dim, textAlign: "center" }]}>{sl.unit}</Text> : null}
      {sl.pill ? <Text style={[T.small, { color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingVertical: SP.sm, paddingHorizontal: SP.lg }]}>{sl.pill}</Text> : null}
      {sl.chips && sl.chips.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm, justifyContent: "center" }}>
          {sl.chips.map((c, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: SP.sm, borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingVertical: SP.sm, paddingHorizontal: SP.md }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.color }} />
              <Text style={T.small}>{c.label}</Text>
            </View>))}
        </View>) : null}
      {sl.rows && sl.rows.length ? (
        <View style={{ alignSelf: "stretch", marginTop: SP.sm }}>
          {sl.rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.sm, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <Text style={[T.body, { flexShrink: 1 }]}>{r[0]}</Text><Text style={[T.body, { color: C.dim }]}>{r[1]}</Text>
            </View>))}
        </View>) : null}
      {sl.questions ? (
        <View style={{ alignSelf: "stretch", gap: SP.md }}>
          <Text style={T.body}>Is this still the programme you want?</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SP.sm }} accessibilityRole="radiogroup" accessibilityLabel="Is this still the programme you want?">
            {PLAN_ANSWERS.map(([k, label]) => {
              const on = rec?.plan === k;
              return (
                <Pressable key={k} testID={`wr-plan-${k}`} onPress={buzz.withSelect(() => onPlan(k))} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
                  style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SP.lg, borderRadius: R.pill, borderWidth: 1,
                    borderColor: on ? C.text : C.line, backgroundColor: on ? C.card2 : "transparent" }}>
                  <Text style={T.body}>{label}</Text>
                </Pressable>);
            })}
          </View>
          <Text style={[T.body, { marginTop: SP.sm }]}>Anything outside training, this cycle?</Text>
          <TextInput testID="wr-ctx" value={note} onChangeText={setNote} placeholder={"illness, travel, a hard month at work…"}
            placeholderTextColor={C.faint} onFocus={() => onFocus(true)} onBlur={() => { onFocus(false); onNote(note); }}
            onSubmitEditing={() => onNote(note)} autoComplete="off"
            accessibilityLabel="Anything outside training, this cycle?"
            style={{ fontFamily: FONT, fontSize: FS.body, color: C.text, backgroundColor: C.card2, borderRadius: R.sm, padding: SP.md, minHeight: 44 }} />
        </View>) : null}
      {sl.sub ? <Text style={[T.body, { color: C.dim, textAlign: "center", fontSize: sl.questions ? 13 : 16 }]}>{sl.sub}</Text> : null}
      {sl.last ? <View style={{ alignSelf: "stretch", marginTop: SP.md }}><Button testID="wr-done" title="Let's go" onPress={onDone} /></View> : null}
    </View>
  );
}

export default function CycleReview() {
  const { held } = useLocalSearchParams<{ held?: string }>();
  const app = useApp();
  const insets = useSafeAreaInsets();
  const st = app.state as Any;
  const r = st.lastReview;
  const unit = unitsOf(app.state);
  const name = (id: string) => dayName(app.state as Any, id);
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then((v) => setReduce(!!v)).catch(() => setReduce(false)); }, []);
  const slides = useMemo(() => {
    try {
      const E = createEngine({});
      const doc = JSON.parse(JSON.stringify(app.state || {}));
      if (!Array.isArray(doc.sessions)) doc.sessions = [];
      doc.active = null;
      E.setState(doc);
      return wrappedSlides(r, unit, name, E);
    } catch { return []; }
  }, [r, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  /* with VoiceOver on, the slides do not move by themselves (5 s is too short to listen) and Back/Next are real buttons */
  const [sr, setSr] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isScreenReaderEnabled().then((v) => { if (live) setSr(!!v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.("screenReaderChanged", (v: boolean) => setSr(!!v));
    return () => { live = false; try { sub?.remove?.(); } catch { /* ignore */ } };
  }, []);
  const [idx, setIdx] = useState(0);
  const slideRef = useRef<any>(null);
  const firstSlide = useRef(true);
  useEffect(() => {
    if (firstSlide.current) { firstSlide.current = false; return; }
    const stop = focusElement(slideRef.current, 200);
    return stop;
  }, [idx]);
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const close = () => { if (router.canGoBack()) router.back(); else router.replace("/"); };
  const rec = (Array.isArray(st.reviews) ? st.reviews : []).filter((x: Any) => x && x.cycle === reviewKey(st)).slice(-1)[0];
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (reduce !== false || sr || typing || idx >= slides.length - 1) return;
    timer.current = setTimeout(() => setIdx((i) => Math.min(i + 1, slides.length - 1)), SLIDE_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [idx, reduce, sr, typing, slides.length]);

  const heldLine = held ? <Text testID="review-held" style={[T.small, { textAlign: "center", marginBottom: SP.sm }]}>Cycle complete. Rest day done, the next one starts now.</Text> : null;
  if (!r || !r.cur) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 24, paddingHorizontal: SP.lg }}>
        <Text style={T.h2}>No review to show.</Text>
        <Button testID="review-close" title="Done" onPress={close} />
      </View>);
  }
  /* the plain review: with Reduce Motion, or if the slideshow would be one slide */
  if (reduce || slides.length < 2) {
    const v = simpleReview(r, unit, name)!;
    return (
      <ScrollView testID="review-simple" style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
        {heldLine}
        <Card>
          <Text style={[T.h2, { marginBottom: SP.md }]} accessibilityRole="header">Cycle review</Text>
          <Text style={T.body}><Text style={{ fontWeight: "700", fontSize: FS.title }}>{v.vol}</Text> moved
            {v.pct != null ? <Text style={{ color: v.pct >= 0 ? C.ok : C.bad }}>{"  "}{v.pct >= 0 ? "+" : ""}{v.pct}% vs last cycle</Text> : null}</Text>
          <Text style={[T.body, { marginTop: SP.sm }]}>{v.line}</Text>
          {v.dur ? <Text style={[T.body, { marginTop: SP.sm }]}>Average workout: {v.dur}</Text> : null}
          {v.feel ? <Text style={[T.body, { marginTop: SP.sm }]}>Average feel: {v.feel}</Text> : null}
        </Card>
        {v.moved.length ? <Card><Label>Moved up</Label>{v.moved.map((m, i) => (
          <View key={i} accessible accessibilityLabel={`${m[0]}, ${m[1]}`} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.xs }}><Text style={[T.body, { fontWeight: "700" }]}>{m[0]}</Text><Text style={T.body}>{m[1]}</Text></View>))}</Card> : null}
        {v.stalled.length ? <Card><Label>Held steady</Label>{v.stalled.map((m, i) => (
          <View key={i} accessible accessibilityLabel={`${m[0]}, ${m[1]}`} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: SP.xs }}><Text style={[T.body, { fontWeight: "700" }]}>{m[0]}</Text><Text style={T.body}>{m[1]}</Text></View>))}</Card> : null}
        {v.first ? <Card><Text style={T.small}>First full cycle logged, from the next one on, this review compares against it.</Text></Card> : null}
        <View style={{ paddingHorizontal: SP.lg }}><Button testID="review-close" title="Done" onPress={close} /></View>
      </ScrollView>);
  }
  if (reduce === null) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const sl = slides[idx];
  const last = idx === slides.length - 1;
  return (
    <View testID="review-wrapped" style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View style={{ flexDirection: "row", gap: SP.xs, paddingHorizontal: SP.md }} accessible accessibilityRole="progressbar"
        accessibilityLabel={`Slide ${idx + 1} of ${slides.length}`} accessibilityValue={{ min: 1, max: slides.length, now: idx + 1 }}>
        {slides.map((_, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= idx ? C.text : C.line }} />)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: SP.lg, paddingTop: SP.sm }}>
        <Text style={T.label} accessibilityRole="header">Element 26 · Wrapped</Text>
        <Pressable testID="review-x" onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close"
          style={{ width: 44, height: 44, borderRadius: R.pill, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}><Text style={[T.body, { color: C.text }]} accessible={false}>✕</Text></Pressable>
      </View>
      {heldLine}
      <View style={{ flex: 1, justifyContent: "center" }}>
        {/* tap halves, as the web: left goes back, right goes on; not over the last slide's button */}
        {!last && !sl.questions && !sr ? <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, flexDirection: "row", zIndex: 1 }}>
          <Pressable testID="review-prev" style={{ flex: 1 }} onPress={() => setIdx((i) => Math.max(0, i - 1))} accessibilityRole="button" accessibilityLabel="Previous" />
          <Pressable testID="review-next" style={{ flex: 1 }} onPress={() => setIdx((i) => Math.min(slides.length - 1, i + 1))} accessibilityRole="button" accessibilityLabel="Next" />
        </View> : null}
        <View testID={`slide-${sl.key}`} ref={slideRef} pointerEvents={!last && !sl.questions && !sr ? "none" : "auto"}>
          <SlideView key={sl.key} sl={sl} rec={rec} onDone={close} onFocus={setTyping}
            onPlan={(v) => { app.noteReview({ plan: v }); }} onNote={(v) => { app.noteReview({ note: v }); }} />
        </View>
      </View>
      {sl.questions || (sr && !last) || (sr && last && idx > 0) ? <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: SP.lg }}>
        <Button testID="review-back" kind="quiet" title="Back" disabled={idx === 0} onPress={() => setIdx((i) => Math.max(0, i - 1))} />
        {last ? <View /> : <Button testID="review-next" kind="quiet" title="Next" onPress={() => setIdx((i) => Math.min(slides.length - 1, i + 1))} />}
      </View> : null}
    </View>
  );
}
/* the web's reviewNote() key: the day the current cycle started */
const reviewKey = (st: Any): string => todayStr(new Date(st.cycleStart || Date.now()));
