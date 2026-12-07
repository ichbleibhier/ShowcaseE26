/* THE FINISH CELEBRATION, OVER THE GRADE CARD. The web's celebrate() / quietFinish(), with
   its timing and words (celebration.ts). Tap anywhere to go on, as on the web; it also goes
   on by itself. With Reduce Motion on there is none: onDone is called at once. */
import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Dimensions, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, DEPTH, ELEV, FONT, GLASS, TYPE } from "../theme";
import { R, SP } from "../tokens";
import { announce, focusElement, joinLabel } from "../a11y";
import { CONFETTI, CYCLE, QUIET, cycleVolume, quietCount, type CeleContent } from "./celebration";


/* What VoiceOver hears for the whole overlay (the figures are animated, so the final ones are spoken). */
export function celebrationLabel(c: CeleContent): string {
  if (c.kind === "cycle") return joinLabel(["Full cycle complete", c.volume > 0 && `${Math.round(c.volume).toLocaleString()} ${c.unit} moved`, "Tap to continue"], ". ");
  return joinLabel([c.kicker, c.pct != null && `${c.pct} percent`, c.head ? joinLabel([c.head.title, c.head.sub], ". ") : c.plainLine, "Tap to continue"], ". ");
}

function useReduceMotion(forced?: boolean): boolean | null {
  const [r, setR] = useState<boolean | null>(forced ?? null);
  useEffect(() => {
    if (forced !== undefined) return;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (live) setR(!!v); }).catch(() => { if (live) setR(false); });
    return () => { live = false; };
  }, [forced]);
  return r;
}
/* ms since the overlay went up, redrawn about 30 times a second while counting */
function useClock(until: number): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => { const e = Date.now() - t0; setT(e); if (e > until) clearInterval(id); }, 33);
    return () => clearInterval(id);
  }, [until]);
  return t;
}
/* an animated value that runs 0 → 1 after `delay` ms for `dur` ms */
function useStep(delay: number, dur: number, easing = Easing.bezier(0.2, 0.9, 0.3, 1)) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(v, { toValue: 1, delay, duration: dur, easing, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, dur, easing]);
  return v;
}
const up = (v: Animated.Value, dy = 9) => ({ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }] });

function Quiet({ c }: { c: CeleContent }) {
  const t = useClock(QUIET.hold + QUIET.dur + 200);
  const dark = useStep(0, 400, Easing.ease), k = useStep(100, 500), num = useStep(180, 600);
  const head = useStep(1250, 550), sub = useStep(c.head ? 1420 : 1250, 550);
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: DEPTH.void, opacity: dark }]}>
        <LinearGradient pointerEvents="none" colors={[DEPTH.bloomA, "rgba(0,0,0,0)"] as any} start={{ x: 0.5, y: 0.35 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={s.stack}>
        <Animated.Text style={[s.qfK, up(k)]}>{c.kicker}</Animated.Text>
        <Animated.View style={[{ flexDirection: "row", alignItems: "baseline" }, { opacity: num, transform: [
          { translateY: num.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          { scale: num.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
          {c.pct == null
            ? <Text testID="cele-score" style={[s.qfN, { color: c.color }]}>{"✓"}</Text>
            : <><Text testID="cele-score" style={[s.qfN, { color: c.color }]}>{quietCount(c.pct, t)}</Text><Text style={s.qfPct}>%</Text></>}
        </Animated.View>
        {c.head
          ? <>
              <Animated.Text testID="cele-head" style={[s.qfHead, up(head)]}>{c.head.title}</Animated.Text>
              {c.head.sub ? <Animated.Text style={[s.qfSub, up(sub)]}>{c.head.sub}</Animated.Text> : null}
            </>
          : <Animated.Text testID="cele-line" style={[s.qfSub, { marginTop: SP.xl }, up(sub)]}>{c.plainLine}</Animated.Text>}
      </View>
    </>
  );
}

interface Piece { left: number; w: number; h: number; color: string; round: boolean; dur: number; delay: number; opacity: number; spin: Animated.Value }
function Confetti({ go }: { go: boolean }) {
  const { width, height } = Dimensions.get("window");
  const pieces = useMemo<Piece[]>(() => Array.from({ length: CYCLE.confetti }, () => {
    const size = 7 + Math.random() * 9;
    return { left: Math.random() * width, w: size, h: size * (0.7 + Math.random()), color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      round: Math.random() < 0.35, dur: 1900 + Math.random() * 1500, delay: Math.random() * 500, opacity: 0.75 + Math.random() * 0.25,
      spin: new Animated.Value(0) };
  }), [width]);
  useEffect(() => {
    if (!go) return;
    const anims = pieces.map((p) => Animated.timing(p.spin, { toValue: 1, duration: p.dur, delay: p.delay, easing: Easing.linear, useNativeDriver: true }));
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [go, pieces]);
  if (!go) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View key={i} style={{ position: "absolute", top: -36, left: p.left, width: p.w, height: p.h, backgroundColor: p.color,
          borderRadius: p.round ? p.w / 2 : 3, opacity: p.opacity, transform: [
            { translateY: p.spin.interpolate({ inputRange: [0, 1], outputRange: [0, height * 1.18] }) },
            { rotate: p.spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "760deg"] }) }] }} />
      ))}
    </View>
  );
}
function Cycle({ c }: { c: CeleContent }) {
  const t = useClock(CYCLE.volAt + CYCLE.volDur + 200);
  const { height } = Dimensions.get("window");
  const dark = useStep(0, 450, Easing.ease);
  const plate = useStep(CYCLE.plateAt, CYCLE.plateDur, Easing.bezier(0.24, 1.3, 0.4, 1));
  const text = useStep(CYCLE.textAt, 500, Easing.bezier(0.34, 1.56, 0.64, 1));
  const vol = useStep(1200, 500, Easing.bezier(0.34, 1.56, 0.64, 1));
  const size = Math.min(Dimensions.get("window").width * 0.58, 270);
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: DEPTH.void, opacity: dark.interpolate({ inputRange: [0, 1], outputRange: [0, 0.94] }) }]} />
      <View style={[s.stack, { gap: SP.xxl, transform: [{ translateY: -height * 0.03 }] }]}>
        <Animated.View testID="cele-plate" style={{ width: size, height: size, boxShadow: ELEV.glow("rgba(111,125,255,.45)"), borderRadius: size / 2,
          opacity: plate.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [
            { translateY: plate.interpolate({ inputRange: [0, 1], outputRange: [-height * 1.18, 0] }) },
            { scale: plate.interpolate({ inputRange: [0, 1], outputRange: [1.45, 1] }) },
            { rotate: plate.interpolate({ inputRange: [0, 1], outputRange: ["-24deg", "0deg"] }) }] }}>
          <LinearGradient colors={C.prism as any} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={{ flex: 1, borderRadius: size / 2, padding: 3 }}>
            <View style={{ flex: 1, borderRadius: size / 2, backgroundColor: C.text, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontFamily: FONT, fontWeight: "600", letterSpacing: -2, fontSize: Math.min(size * 0.3, 80), color: C.bg }}>{c.plate}</Text>
            </View>
          </LinearGradient>
        </Animated.View>
        <Animated.Text testID="cele-text" style={[s.celeText, { opacity: text, transform: [{ scale: text.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
          {"FULL CYCLE\nCOMPLETE"}
        </Animated.Text>
        {c.volume > 0
          ? <Animated.View style={[s.celeVol, { opacity: vol, transform: [{ scale: vol.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
              <Text testID="cele-vol" style={s.celeVolT}>{cycleVolume(c.volume, t).toLocaleString()} {c.unit} moved</Text>
            </Animated.View>
          : null}
      </View>
      <Confetti go={t >= CYCLE.confettiAt} />
    </>
  );
}

export function Celebration({ content, onDone, reduceMotion }: { content: CeleContent; onDone: () => void; reduceMotion?: boolean }) {
  const reduce = useReduceMotion(reduceMotion);
  const fade = useRef(new Animated.Value(1)).current;
  const out = useRef(false);
  const done = useRef(onDone); done.current = onDone;
  const isCycle = content.kind === "cycle";
  const [sr, setSr] = useState(false);
  const box = useRef<any>(null);
  useEffect(() => { AccessibilityInfo.isScreenReaderEnabled().then((v) => setSr(!!v)).catch(() => {}); }, []);
  const dismiss = () => {
    if (out.current) return;
    out.current = true;
    Animated.timing(fade, { toValue: 0, duration: isCycle ? CYCLE.fade : QUIET.fade, useNativeDriver: true }).start(() => done.current());
  };
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) { out.current = true; done.current(); return; }
    /* with VoiceOver on it does not leave by itself: it is read, and the user taps to go on */
    if (sr) return;
    const id = setTimeout(dismiss, isCycle ? CYCLE.auto : QUIET.auto);
    return () => clearTimeout(id);
  }, [reduce, sr]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (reduce !== false) return;
    announce(celebrationLabel(content), { queue: true });
    return focusElement(box.current, 300);
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  if (reduce !== false) return null;
  return (
    <Animated.View testID="celebrate" style={[StyleSheet.absoluteFill, { opacity: fade, zIndex: 100 }]}>
      <Pressable testID="celebrate-tap" ref={box} accessibilityViewIsModal style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]} onPress={dismiss}
        accessibilityRole="button" accessibilityLabel={celebrationLabel(content)}>
        {isCycle ? <Cycle c={content} /> : <Quiet c={content} />}
        <Text style={s.hint}>tap to continue</Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  stack: { alignItems: "center", paddingHorizontal: SP.xxl, zIndex: 2 },
  qfK: { ...TYPE.caption, marginBottom: SP.lg, textAlign: "center" },
  qfN: { ...TYPE.numeral, fontSize: 96, lineHeight: 100, letterSpacing: -4, textShadowColor: "rgba(169,188,255,.45)", textShadowRadius: 30 },
  qfPct: { ...TYPE.title, color: C.faint, marginLeft: 2 },
  qfHead: { ...TYPE.headline, maxWidth: 300, marginTop: SP.xl, textAlign: "center" },
  qfSub: { ...TYPE.callout, marginTop: SP.md, textAlign: "center" },
  celeText: { ...TYPE.title, fontSize: 36, lineHeight: 40, color: C.text, textAlign: "center", textShadowColor: "rgba(255,255,255,.5)", textShadowRadius: 40 },
  celeVol: { backgroundColor: GLASS.regular.tint, borderWidth: 1, borderColor: GLASS.thick.border, paddingVertical: SP.sm, paddingHorizontal: SP.xl, borderRadius: R.pill },
  celeVolT: { ...TYPE.bodyStrong, fontSize: 18, color: C.text },
  hint: { ...TYPE.caption, position: "absolute", bottom: SP.xxxl, left: 0, right: 0, textAlign: "center", color: C.faint },
});
