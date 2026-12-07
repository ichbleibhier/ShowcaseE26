/* THE KIT (Phase A of the redesign): every shared component, built on the dark glass tokens
   (tokens.ts, theme.ts; docs/native/redesign/DIRECTION.md). Screens import from here and from nothing else, so the
   app has one look. Looks only: the names, props, testIDs, roles, labels and haptics the screens already rely on are unchanged.

   GlassCard (Card)  frosted panel: blur, tint, sheen, specular top edge, hairline, soft shadow
   Button            primary (cream, one per screen) / secondary / quiet / danger, plus the Start pill (`hero`)
   PressableScale    spring press-in and the buzz; every tappable thing in the kit sits on it
   Chip, Segmented (Seg), PillButton, Toggle, Field
   Section, SectionLabel (Label), PageLabel, CardLabel, Row, Stat
   Sheet, Toast, Empty, Skeleton, ProgressTrack
   Tab screens take their bottom inset from useTabInset() (inset.ts). */
import * as buzz from "../lib/haptics";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { ACCENT, C, DEPTH, ELEV, FONT, GLASS, SEM, T, TYPE, toneOf, type GlassLevel, type Tone } from "./theme";
import { ArrowIcon } from "./NavIcons";
import { BLUR, BTN_HEIGHT, DANGER_INK, FS, GAP, GUTTER, HAPTIC_FOR, HIT, MOTION, NUM, R, SP, type FeelKind } from "./tokens";
import { joinLabel, useLargeText } from "./a11y";
import { AView, RAM, hasMotion, useEnter, usePress, useReduceMotion, useShimmer, useSlide, useTicker } from "./anim";

const CONT = { borderCurve: "continuous" } as const;
const PRISM_AT = [0, 0.22, 0.4, 0.66, 0.86, 1] as const;

/* the buzz for a kind of press (lib/haptics) */
export function feelNow(k: FeelKind | undefined) {
  if (k === "tap") buzz.tap(); else if (k === "press") buzz.press(); else if (k === "warn") buzz.warn();
  else if (k === "select") buzz.select(); else if (k === "success") buzz.success();
}

/* ------------------------------------------------------------------------------------------ PressableScale */
/* A Pressable that shrinks to 0.97 on press-in (110 ms ease-out) and springs back, with the buzz on press.
   `style` lays it out (flex, margins, alignSelf); `contentStyle` is what scales (its look). `scale={false}` is for
   full-width rows: they dim instead of shrinking. Reduce Motion: no scale, a short dim. */
export type PressableScaleProps = Omit<PressableProps, "style" | "children"> & {
  children?: ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; feel?: FeelKind; scale?: boolean;
};
export function PressableScale({ children, style, contentStyle, feel, scale = true, onPress, onPressIn, onPressOut, disabled, ...rest }: PressableScaleProps) {
  const reduce = useReduceMotion();
  const p = usePress(scale, reduce);
  return (
    <Pressable {...rest} disabled={disabled} style={[style, disabled && { opacity: 0.45 }]}
      onPressIn={(e) => { p.onIn(); onPressIn?.(e); }} onPressOut={(e) => { p.onOut(); onPressOut?.(e); }}
      onPress={onPress ? (e) => { feelNow(feel); onPress(e); } : undefined}>
      <AView style={[contentStyle, p.style]}>{children}</AView>
    </Pressable>
  );
}

/* ------------------------------------------------------------------------------------------ GlassCard */
/* The surface of the whole app. Blur needs something behind it to frost, so lists of many cards pass `blur={false}`
   (tint and sheen only: the same look, much cheaper). `tone` lights the rim in a semantic colour. */
export function GlassCard({ children, style, pad = true, level = "regular", blur = true, tone = "neutral", bare, testID }:
  { children?: ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean | number; level?: GlassLevel; blur?: boolean; tone?: Tone; bare?: boolean; testID?: string }) {
  const g = GLASS[level], t = toneOf(tone);
  const lit = tone !== "neutral";
  return (
    <View testID={testID} style={[s.cardOuter, !bare && { marginHorizontal: GUTTER, marginBottom: SP.md }, { boxShadow: lit ? `${ELEV.card}, ${ELEV.glow(t.glow)}` : ELEV.card }, style]}>
      <View style={[s.cardClip, { borderColor: lit ? t.line : g.border }]}>
        {blur ? <BlurView intensity={BLUR[g.blur]} tint="dark" style={StyleSheet.absoluteFill} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: DEPTH.raised }]} />}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: g.tint }]} />
        <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.45 }} style={StyleSheet.absoluteFill} />
        {lit ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.fill }]} /> : null}
        <SpecularEdge />
        <View style={pad ? { padding: pad === true ? SP.lg : pad } : undefined}>{children}</View>
      </View>
    </View>
  );
}
/* the soft specular line along the top: bright in the middle, gone at the corners */
function SpecularEdge() {
  return (
    <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={{ position: "absolute", top: 0, left: R.glass, right: R.glass, height: 1 }} />
  );
}
export const Card = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <GlassCard style={style}>{children}</GlassCard>;
/* the old web "cell" (look2/parts WebCard): same panel */
export const WebCard = ({ children, style, pad = true }: { children: ReactNode; style?: ViewStyle; pad?: boolean }) =>
  <GlassCard blur={false} pad={pad ? SP.lg : false} style={style}>{children}</GlassCard>;

/* ------------------------------------------------------------------------------------------ Button */
/* haptic: what the press feels like (lib/haptics). Default: a soft tap; "danger" warns.
   primary = the one cream pill on a screen; secondary = glass; quiet = thin glass for the rest; danger = coral glow. */
export function Button({ title, onPress, kind = "primary", disabled, testID, haptic, hero, block }:
  { title: string; onPress: () => void; kind?: "primary" | "secondary" | "quiet" | "danger"; disabled?: boolean; testID?: string;
    haptic?: "tap" | "press" | "warn" | "none"; hero?: boolean; block?: boolean }) {
  const feel: FeelKind = haptic ?? (kind === "danger" ? HAPTIC_FOR.danger : HAPTIC_FOR.button);
  /* The web's Start pill: ink fill, prism rim, the label then a dark disc with an arrow. */
  if (hero && kind === "primary") return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} feel={feel} onPress={onPress}
      style={{ alignSelf: block ? "stretch" : "flex-start", marginVertical: SP.sm }}>
      <LinearGradient colors={C.prism as any} locations={PRISM_AT as any} start={{ x: 0, y: 0.35 }} end={{ x: 1, y: 0.65 }} style={s.heroRim}>
        <View style={[s.heroIn, block && { justifyContent: "space-between" }]}>
          <Text style={[s.btnText, { color: C.bg, fontSize: FS.strong }]}>{title}</Text>
          <View style={s.heroDisc}><ArrowIcon color={C.text} /></View>
        </View>
      </LinearGradient>
    </PressableScale>
  );
  const k = kind === "danger" ? SEM.bad : null;
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} feel={feel} onPress={onPress}
      style={{ marginVertical: SP.sm }}
      contentStyle={[s.btn, CONT,
        kind === "primary" && s.primary,
        kind === "secondary" && { backgroundColor: GLASS.regular.tint, borderColor: GLASS.regular.border, borderWidth: 1 },
        kind === "quiet" && { backgroundColor: GLASS.thin.tint, borderColor: GLASS.thin.border, borderWidth: StyleSheet.hairlineWidth },
        k && { backgroundColor: k.fill, borderColor: k.line, borderWidth: 1, boxShadow: ELEV.glow(k.glow.replace(/[\d.]+\)$/, ".18)")) }]}>
      {kind === "primary" ? <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,.55)", "rgba(255,255,255,0)"]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.6 }} style={[StyleSheet.absoluteFill, { borderRadius: R.pill }]} /> : null}
      <Text style={[s.btnText, kind === "primary" && { color: C.bg }, kind === "danger" && { color: DANGER_INK }, kind === "quiet" && { color: C.dim }]}>{title}</Text>
    </PressableScale>
  );
}
/* .btn.ghost / the cream pill (look2 PillButton) */
export function PillButton({ title, onPress, kind = "ghost", testID, haptic = "tap", small, icon, style }:
  { title: string; onPress: () => void; kind?: "ghost" | "primary"; testID?: string; haptic?: "tap" | "none"; small?: boolean; icon?: ReactNode; style?: ViewStyle }) {
  return (
    <PressableScale testID={testID} accessibilityRole="button" feel={haptic === "tap" ? "tap" : "none"} onPress={onPress}
      contentStyle={[s.pill, CONT, small && { minHeight: HIT, paddingHorizontal: SP.lg },
        kind === "primary" ? { backgroundColor: C.text, borderColor: C.text } : { backgroundColor: GLASS.thin.tint, borderColor: GLASS.regular.border }, style]}>
      {icon}<Text style={[s.pillText, small && { fontSize: FS.meta }, kind === "primary" && { color: C.bg }]}>{title}</Text>
    </PressableScale>
  );
}

/* ------------------------------------------------------------------------------------------ Labels, sections */
/* A section title: a heading for VoiceOver's heading rotor. `header={false}` for the few labels
   that are a caption on a value rather than a title. */
export const Label = ({ children, header = true, focusRef }: { children: ReactNode; header?: boolean; focusRef?: Ref<any> }) =>
  <Text ref={focusRef} accessibilityRole={header ? "header" : undefined} style={[TYPE.caption, { marginBottom: SP.sm }]}>{children}</Text>;
export const SectionLabel = ({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: ViewStyle }) => {
  const large = useLargeText();
  return (
    <View style={[{ marginHorizontal: GUTTER + SP.xs, marginTop: GAP.section, marginBottom: SP.sm, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }, style]}>
      <Text accessibilityRole="header" style={TYPE.caption}>{children}</Text>
      {right ? <Text style={[TYPE.caption, { color: C.faint }]}>{right}</Text> : null}
    </View>
  );
};
/* look2's page-level label (same thing, kept under its name) */
export const PageLabel = SectionLabel;
/* the label inside a card */
export const CardLabel = ({ children, right, header = true }: { children: ReactNode; right?: ReactNode; header?: boolean }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: SP.sm }}>
    <Text accessibilityRole={header ? "header" : undefined} style={TYPE.caption}>{children}</Text>{right ? <Text style={[TYPE.caption, { color: C.faint }]}>{right}</Text> : null}
  </View>);
/* a label and what belongs to it, with the section rhythm between sections */
export function Section({ title, right, children, first }: { title?: string; right?: ReactNode; children?: ReactNode; first?: boolean }) {
  return (
    <View>
      {title ? <SectionLabel right={right} style={first ? { marginTop: GAP.group } : undefined}>{title}</SectionLabel> : null}
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Row */
/* One row = ONE VoiceOver element, read as "left, right. sub" (so a value is never heard
   without its field). `label` overrides the composed reading where the screen can say it better
   ("3 sets of 5 reps"). At large text the value drops under the name instead of squeezing it.
   `last` drops the divider under the final row of a panel. */
export function Row({ left, right, sub, label, last }: { left: string; right?: string; sub?: string; label?: string; last?: boolean }) {
  const large = useLargeText();
  const spoken = label ?? joinLabel([joinLabel([left, right]), sub], ". ");
  return (
    <View style={[s.row, last && { borderBottomWidth: 0 }, large && { flexDirection: "column", alignItems: "flex-start" }]} accessible accessibilityLabel={spoken}>
      <View style={large ? undefined : { flex: 1 }}>
        <Text style={T.body}>{left}</Text>
        {sub ? <Text style={T.small}>{sub}</Text> : null}
      </View>
      {right ? <Text style={[T.body, NUM, { color: C.dim }, large && { marginTop: 2 }]}>{right}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Stat */
/* A big number with its label. Counts to a new value (ticker) unless Reduce Motion is on. `value` may be text ("5.4 of 6"):
   only a plain number ticks. One element for VoiceOver: "label: value unit". */
export function Stat({ value, label, unit, tone = "neutral", size = "numeral", sub, testID, align = "left" }:
  { value: number | string; label: string; unit?: string; tone?: Tone; size?: "numeral" | "display" | "title"; sub?: string; testID?: string; align?: "left" | "center" }) {
  const reduce = useReduceMotion();
  const isNum = typeof value === "number";
  const live = useTicker(isNum ? value : 0, reduce);
  const shown = isNum ? (Number.isInteger(value) ? Math.round(live) : Math.round(live * 10) / 10) : value;
  const ink = tone === "neutral" ? C.text : toneOf(tone).ink;
  const face = size === "numeral" ? TYPE.numeral : size === "display" ? TYPE.display : { ...TYPE.title, ...NUM };
  return (
    <View testID={testID} accessible accessibilityLabel={joinLabel([`${label}: ${value}${unit ? " " + unit : ""}`, sub], ". ")} style={{ alignItems: align === "center" ? "center" : "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: SP.xs }}>
        <Text style={[face, { color: ink }, tone !== "neutral" && { textShadowColor: toneOf(tone).glow, textShadowRadius: 14 }]} maxFontSizeMultiplier={1.4}>{String(shown)}</Text>
        {unit ? <Text style={[TYPE.callout, { color: C.dim }]}>{unit}</Text> : null}
      </View>
      <Text style={[TYPE.caption, { marginTop: SP.xs }]}>{label}</Text>
      {sub ? <Text style={[TYPE.caption, { color: C.faint }]}>{sub}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Chip */
/* a small glass pill; `on` = the cream selected state (as the hero's day pill); tone "ok" = a good (mint) glow */
export function Chip({ children, on, tone, onPress, testID, label, big }: { children: ReactNode; on?: boolean; tone?: "ok" | "plain" | Tone; onPress?: () => void; testID?: string; label?: string; big?: boolean }) {
  const t: Tone = tone === "ok" ? "good" : tone === "plain" || !tone ? "neutral" : tone;
  const k = toneOf(t);
  const body = (
    <View style={[s.chip, CONT, big && { minHeight: HIT, paddingHorizontal: SP.lg, justifyContent: "center" },
      t !== "neutral" && { borderColor: k.line, backgroundColor: k.fill },
      on && { backgroundColor: C.text, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") }]}>
      <Text style={[s.chipText, big && { fontSize: 15, color: C.text }, t !== "neutral" && { color: k.ink }, on && { color: C.bg }]}>{children}</Text>
    </View>);
  if (!onPress) return body;
  return (
    <PressableScale testID={testID} onPress={onPress} feel="select" accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}
      hitSlop={big ? undefined : { top: SP.md, bottom: SP.md, left: SP.xs, right: SP.xs }}>{body}</PressableScale>
  );
}

/* ------------------------------------------------------------------------------------------ Segmented */
/* A glass track with ONE cream thumb that slides (a spring with a little overshoot) to the chosen half; the prism edge rides on it.
   Each half is still its own tab button. */
export function Segmented({ items, value }: { items: { id: string; label: string; onPress: () => void; testID?: string }[]; value: string }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const n = Math.max(1, items.length), idx = Math.max(0, items.findIndex((i) => i.id === value));
  const pad = 3, seg = w > 0 ? (w - pad * 2) / n : 0;
  const slide = useSlide(idx * seg, "liquid", reduce);
  return (
    <View accessibilityRole="tablist" style={[s.seg, CONT]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <AView pointerEvents="none" style={[{ position: "absolute", top: pad, left: pad, width: seg, bottom: pad }, slide]}>
          <LinearGradient colors={C.prism as any} locations={PRISM_AT as any} start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={{ flex: 1, borderRadius: R.pill, padding: 1.5 }}>
            <View style={{ flex: 1, borderRadius: R.pill, backgroundColor: C.text }} />
          </LinearGradient>
        </AView>) : null}
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Pressable key={it.id} testID={it.testID} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={on ? undefined : buzz.withSelect(it.onPress)} style={{ flex: 1 }}>
            <View style={s.segIn}><Text style={[s.segText, on && { color: C.bg }]}>{it.label}</Text></View>
          </Pressable>);
      })}
    </View>
  );
}
export const Seg = Segmented;

/* ------------------------------------------------------------------------------------------ Toggle */
export function Toggle({ value, onValueChange, label, testID, disabled }: { value: boolean; onValueChange: (v: boolean) => void; label?: string; testID?: string; disabled?: boolean }) {
  const reduce = useReduceMotion();
  const slide = useSlide(value ? 20 : 0, "liquid", reduce);
  return (
    <Pressable testID={testID} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled: !!disabled }} disabled={disabled}
      hitSlop={{ top: SP.sm, bottom: SP.sm, left: SP.sm, right: SP.sm }} onPress={() => { buzz.select(); onValueChange(!value); }}
      style={[s.toggle, CONT, value ? { backgroundColor: ACCENT.soft, borderColor: ACCENT.line, boxShadow: ELEV.glow("rgba(124,147,255,.25)") } : null, disabled && { opacity: 0.45 }]}>
      <AView style={[s.thumb, slide]} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------------------------------ Field */
export function Field({ label, error, helper, style, testID, ...rest }: TextInputProps & { label?: string; error?: string; helper?: string; style?: ViewStyle }) {
  const [focus, setFocus] = useState(false);
  const line = error ? SEM.bad.line : focus ? ACCENT.line : GLASS.regular.border;
  return (
    <View style={[{ marginBottom: SP.md }, style]}>
      {label ? <Text style={[TYPE.caption, { marginBottom: SP.xs }]}>{label}</Text> : null}
      <View style={[s.field, CONT, { borderColor: line }, focus && { boxShadow: ELEV.glow("rgba(124,147,255,.22)") }]}>
        <TextInput testID={testID} accessibilityLabel={rest.accessibilityLabel ?? label} placeholderTextColor={C.faint} selectionColor={ACCENT.solid} {...rest}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[TYPE.body, { color: C.text, minHeight: HIT, paddingVertical: SP.sm }]} />
      </View>
      {error ? <Text style={[TYPE.caption, { color: SEM.bad.ink, marginTop: SP.xs }]} accessibilityLiveRegion="polite">{error}</Text>
        : helper ? <Text style={[TYPE.caption, { color: C.faint, marginTop: SP.xs }]}>{helper}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ ProgressTrack */
/* A glass track with a luminous fill. The fill is full width and slides in from the left (transform only), so it never relayouts. `mark` is a target tick (0..1). */
export function ProgressTrack({ value, mark, tone = "accent", height = 8, label, testID }: { value: number; mark?: number; tone?: Tone; height?: number; label?: string; testID?: string }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const v = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  const k = toneOf(tone);
  const slide = useSlide(-(1 - v) * w, "settle", reduce);
  return (
    <View testID={testID} accessible={!!label} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[s.track, { height, borderRadius: height / 2 }]}>
      {w > 0 ? <AView style={[{ position: "absolute", left: 0, top: 0, bottom: 0, width: w, borderRadius: height / 2, backgroundColor: k.ink, boxShadow: ELEV.glow(k.glow) }, slide]} /> : null}
      {mark != null && w > 0 ? <View style={{ position: "absolute", top: -2, bottom: -2, left: Math.max(0, Math.min(1, mark)) * w - 1, width: 2, borderRadius: 1, backgroundColor: "rgba(255,255,255,.5)" }} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Skeleton */
export function Skeleton({ width = "100%", height = 16, radius = R.sm, style }: { width?: number | `${number}%`; height?: number; radius?: number; style?: ViewStyle }) {
  const reduce = useReduceMotion();
  const pulse = useShimmer(reduce);
  return <AView accessibilityElementsHidden importantForAccessibility="no" style={[{ width, height, borderRadius: radius, backgroundColor: GLASS.trackFill }, CONT, pulse, style]} />;
}

/* ------------------------------------------------------------------------------------------ Empty */
/* An empty screen is an invitation to act: what is missing, then what to do. */
export function Empty({ title, body, action, testID }: { title: string; body?: string; action?: ReactNode; testID?: string }) {
  return (
    <GlassCard testID={testID} blur={false} style={{ alignItems: "stretch" }} pad={SP.xxl}>
      <Text style={[TYPE.headline, { textAlign: "left" }]} accessibilityRole="header">{title}</Text>
      {body ? <Text style={[TYPE.callout, { marginTop: SP.sm }]}>{body}</Text> : null}
      {action ? <View style={{ marginTop: SP.lg }}>{action}</View> : null}
    </GlassCard>
  );
}

/* ------------------------------------------------------------------------------------------ Toast */
/* A small glass pill that springs up from below and leaves faster than it came. The caller decides when `visible` flips. */
export function Toast({ message, visible, tone = "neutral", testID, bottom = SP.huge }: { message: string; visible: boolean; tone?: Tone; testID?: string; bottom?: number }) {
  const reduce = useReduceMotion();
  const style = useEnter(visible, 24, "sheet", reduce);
  const k = toneOf(tone);
  return (
    <AView pointerEvents="none" testID={testID} accessibilityLiveRegion="polite" accessibilityRole="alert"
      style={[{ position: "absolute", left: GUTTER, right: GUTTER, bottom, alignItems: "center" }, style]}>
      <View style={[s.toast, CONT, { borderColor: tone === "neutral" ? GLASS.thick.border : k.line, boxShadow: ELEV.float }]}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: GLASS.thick.tint }]} />
        <Text style={[TYPE.callout, { color: tone === "neutral" ? C.text : k.ink }]}>{message}</Text>
      </View>
    </AView>
  );
}

/* ------------------------------------------------------------------------------------------ Sheet */
/* A glass sheet that springs up from the bottom. Tap the dim backdrop, or flick it down, to close. The caller owns `visible`;
   closing calls onClose. Content scrolls inside the caller's own ScrollView if it needs to. */
const GH: any = hasMotion ? (() => { try { return require("react-native-gesture-handler"); } catch { return null; } })() : null;
const WK: any = hasMotion ? (() => { try { return require("react-native-worklets"); } catch { return null; } })() : null;
export function Sheet({ visible, onClose, title, children, testID }: { visible: boolean; onClose: () => void; title?: string; children?: ReactNode; testID?: string }) {
  const reduce = useReduceMotion();
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(visible);
  useEffect(() => {
    if (visible) { setMounted(true); const t = setTimeout(() => setShown(true), 16); return () => clearTimeout(t); }
    setShown(false);
    const t = setTimeout(() => setMounted(false), hasMotion ? MOTION.dur.base : 0);
    return () => clearTimeout(t);
  }, [visible]);
  const rise = useEnter(shown, 520, "sheet", reduce);
  const dim = useEnter(shown, 0, "settle", reduce);
  if (!mounted) return null;
  const panel = (
    <AView style={[s.sheet, CONT, { boxShadow: ELEV.sheet }, rise]}>
      <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: GLASS.thick.tint }]} />
      <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.3 }} style={StyleSheet.absoluteFill} />
      <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", top: 0, left: R.sheetTop, right: R.sheetTop, height: 1 }} />
      <View style={s.grab} accessibilityElementsHidden importantForAccessibility="no" />
      {title ? <Text accessibilityRole="header" style={[TYPE.headline, { marginBottom: SP.md }]}>{title}</Text> : null}
      {children}
    </AView>);
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View testID={testID} style={{ flex: 1, justifyContent: "flex-end" }}>
        <AView style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,.55)" }, dim]}>
          <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
        </AView>
        {GH && RAM && WK ? <DragDismiss onClose={onClose}>{panel}</DragDismiss> : panel}
      </View>
    </Modal>
  );
}
/* flick the sheet down to close: follows the finger, rubber-bands upward, and a quick flick is enough (velocity or distance) */
function DragDismiss({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const y = RAM!.useSharedValue(0);
  const pan = GH.Gesture.Pan()
    .onUpdate((e: any) => { "worklet"; y.set(e.translationY > 0 ? e.translationY : e.translationY * 0.12); })
    .onEnd((e: any) => {
      "worklet";
      if (e.translationY > 110 || e.velocityY > 800) WK.scheduleOnRN(onClose);
      y.set(RAM!.withSpring(0, MOTION.spring.snap));
    });
  const st = RAM!.useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <GH.GestureHandlerRootView style={{ justifyContent: "flex-end" }}>
      <GH.GestureDetector gesture={pan}><AView style={st as any}>{children}</AView></GH.GestureDetector>
    </GH.GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  cardOuter: { borderRadius: R.glass, ...CONT },
  cardClip: { borderRadius: R.glass, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden", ...CONT },
  btn: { minHeight: BTN_HEIGHT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl, overflow: "hidden" },
  primary: { backgroundColor: C.text, boxShadow: "0 8px 26px rgba(233,230,225,.16)" },
  btnText: { fontFamily: FONT, fontSize: FS.body, fontWeight: "600", color: C.text },
  heroRim: { padding: 2, borderRadius: R.pill },
  heroIn: { flexDirection: "row", alignItems: "center", gap: SP.lg, minHeight: 52, paddingLeft: SP.xxl, paddingRight: SP.xs, borderRadius: R.pill, backgroundColor: C.text },
  heroDisc: { width: 44, height: 44, borderRadius: R.pill, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: SP.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,.09)" },
  pill: { minHeight: BTN_HEIGHT, borderRadius: R.pill, borderWidth: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: SP.sm, paddingHorizontal: SP.xl - 2 },
  pillText: { fontFamily: FONT, fontSize: FS.body, fontWeight: "600", color: C.text },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border, borderRadius: R.pill, paddingHorizontal: SP.md, paddingVertical: SP.xs, backgroundColor: GLASS.regular.tint, alignSelf: "flex-start" },
  chipText: { fontFamily: FONT, fontSize: FS.caption, fontWeight: "500", color: C.dim },
  seg: { flexDirection: "row", padding: 3, borderRadius: R.pill, backgroundColor: GLASS.trackFill, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.trackLine, marginHorizontal: GUTTER, marginBottom: SP.lg },
  segIn: { minHeight: HIT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: SP.lg },
  segText: { fontFamily: FONT, fontSize: 15, fontWeight: "600", color: C.dim },
  toggle: { width: 51, height: 31, borderRadius: R.pill, padding: 2, backgroundColor: GLASS.trackFill, borderWidth: 1, borderColor: GLASS.trackLine, justifyContent: "center" },
  thumb: { width: 25, height: 25, borderRadius: R.pill, backgroundColor: C.text, boxShadow: "0 2px 6px rgba(0,0,0,.5)" },
  field: { borderRadius: R.inner, borderWidth: 1, backgroundColor: GLASS.thin.tint, paddingHorizontal: SP.lg },
  track: { backgroundColor: GLASS.trackFill, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.trackLine, overflow: "hidden" },
  toast: { overflow: "hidden", borderRadius: R.pill, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SP.xl, paddingVertical: SP.md, minHeight: HIT, justifyContent: "center" },
  sheet: { overflow: "hidden", borderTopLeftRadius: R.sheetTop, borderTopRightRadius: R.sheetTop, borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0, borderColor: GLASS.thick.border, paddingHorizontal: GUTTER + SP.xs, paddingTop: SP.sm, paddingBottom: SP.xxxl },
  grab: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,.22)", marginBottom: SP.lg },
});
