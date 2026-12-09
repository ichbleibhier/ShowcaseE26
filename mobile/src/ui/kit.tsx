/* THE KIT (Phase A of the redesign): every shared component, built on the dark glass tokens
   (tokens.ts, theme.ts; docs/native/redesign/DIRECTION.md). Screens import from here and from nothing else, so the
   app has one look. Looks only: the names, props, testIDs, roles, labels and haptics the screens already rely on are unchanged.

   GlassCard (Card)  frosted panel: blur, tint, sheen, specular top edge, hairline, soft shadow
   Button            primary (cream, one per screen) / secondary / quiet / danger, plus the Start pill (`hero`)
   PressableScale    spring press-in and the buzz; every tappable thing in the kit sits on it
   Chip, Segmented (Seg), PillButton, Toggle, Field
   Section, SectionLabel (Label), PageLabel, CardLabel, Row, Stat
   Sheet, Toast, Empty, Skeleton, ProgressTrack
   Tick, Cell, RestDock (floating glass dock), Rise, Landed          (promoted from the B lanes in Phase C)
   Tab screens take their bottom inset from useTabInset() (inset.ts).

   TWO LOOKS (redesign, owner decisions 16-18). Every primitive is drawn in the approved EDITORIAL look by default (flat near-black,
   cream ink, hairlines, Inter Display figures, glass only on sheet, toast and dock). The Today page is exempt (decision 17): the
   tab layout wraps it in <LitLook>, and inside it each primitive keeps the "lit glass" values it always had. Same names, props,
   testIDs, roles and labels in both looks. */
import * as buzz from "../lib/haptics";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { ACCENT, C, DEPTH, E, ELEV, ETYPE, FONT, GLASS, SEM, T, TYPE, toneOf, type GlassLevel, type Tone } from "./theme";
import { ArrowIcon } from "./NavIcons";
import { BLUR, BTN_HEIGHT, DANGER_INK, ED, FS, GAP, GUTTER, HAPTIC_FOR, HIT, MOTION, NUM, R, SP, type FeelKind } from "./tokens";
import { focusElement, joinLabel, useLargeText } from "./a11y";
import { AView, RAM, hasMotion, useEnter, useLanded, usePop, usePress, useReduceMotion, useRing, useShimmer, useSlide, useTicker } from "./anim";

const CONT = { borderCurve: "continuous" } as const;

/* THE LOOK. "editorial" everywhere; "lit" inside the Today page (wrapped by (tabs)/_layout.tsx). */
const LookCtx = createContext<"editorial" | "lit">("editorial");
export function LitLook({ children }: { children?: ReactNode }) { return <LookCtx.Provider value="lit">{children}</LookCtx.Provider>; }
export const useLit = (): boolean => useContext(LookCtx) === "lit";
/* a tone in the editorial look: ink, a faint fill and a line. Only "good" is coloured (done, new best); danger keeps the web's coral;
   warn and accent are cream, so nothing becomes a rainbow. */
export const etone = (t: Tone): { ink: string; fill: string; line: string; glow?: string } => t === "good" ? { ink: E.green, fill: E.greenFill, line: E.greenLine }
  : t === "bad" ? { ink: E.danger, fill: "rgba(255,122,110,.10)", line: "rgba(255,122,110,.4)" }
    : t === "neutral" ? { ink: E.ink, fill: "transparent", line: E.hair } : { ink: E.ink, fill: "rgba(235,230,220,.08)", line: E.ink3 };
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
  const lit = useLit();
  const p = usePress(scale, reduce, !lit);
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
  const look = useLit();
  const g = GLASS[level], t = toneOf(tone);
  const lit = tone !== "neutral";
  if (!look) {
    /* editorial: a plain raised surface with a hairline, no blur, sheen or shadow. Lists should prefer hairline rows; this is for the few things that need a surface. */
    const et = etone(tone);
    return (
      <View testID={testID} style={[{ borderRadius: R.inner, backgroundColor: E.raise, borderWidth: 1, borderColor: lit ? et.line : E.hair, overflow: "hidden" }, CONT,
        !bare && { marginHorizontal: GUTTER, marginBottom: SP.md }, style]}>
        <View style={pad ? { padding: pad === true ? SP.lg : pad } : undefined}>{children}</View>
      </View>
    );
  }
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

/* THE RIM (lane RB, owner decision 26, narrowed): ONE thin prism edge per screen, on the editorial cream main button only; never on
   segments, tabs, secondary buttons or rows. A prism gradient fills the shape and a cream fill sits inset by `width`, so only the edge shows. */
export function PrismRim({ width = 1.5, radius = R.pill, fill = E.ink, testID, flat }: { width?: number; radius?: number; fill?: string; testID?: string; flat?: boolean }) {
  if (flat) return <View pointerEvents="none" testID={testID} accessibilityElementsHidden importantForAccessibility="no" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: fill }]} />;   // the same cream pill with no rim (see Button `flat`)
  /* the native gradient style, not an ExpoLinearGradient view: the editorial button stays free of gradient views */
  const stops = C.prism.map((c, i) => `${c} ${Math.round(PRISM_AT[i] * 100)}%`).join(", ");
  return (
    <View pointerEvents="none" testID={testID} accessibilityElementsHidden importantForAccessibility="no"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden", backgroundImage: `linear-gradient(105deg, ${stops})` } as ViewStyle]}>
      <View style={{ position: "absolute", top: width, left: width, right: width, bottom: width, borderRadius: Math.max(0, radius - width), backgroundColor: fill }} />
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Button */
/* haptic: what the press feels like (lib/haptics). Default: a soft tap; "danger" warns.
   primary = the one cream pill on a screen; secondary = glass; quiet = thin glass for the rest; danger = coral glow. */
/* `flat`: a cream primary WITHOUT the prism rim, for a second primary on a layer that already shows one (a sheet over a screen with the rim) */
export function Button({ title, onPress, kind = "primary", disabled, testID, haptic, hero, block, flat }:
  { title: string; onPress: () => void; kind?: "primary" | "secondary" | "quiet" | "danger"; disabled?: boolean; testID?: string;
    haptic?: "tap" | "press" | "warn" | "none"; hero?: boolean; block?: boolean; flat?: boolean }) {
  const feel: FeelKind = haptic ?? (kind === "danger" ? HAPTIC_FOR.danger : HAPTIC_FOR.button);
  const look = useLit();
  if (!look) {
    /* editorial: ONE cream pill per screen (primary); secondary is an outline; quiet is bare text; danger an outline in the coral. */
    const cream = kind === "primary";
    const ink = cream ? E.bg : kind === "danger" ? E.danger : kind === "quiet" ? E.ink2 : E.ink;
    const isHero = hero && cream;
    return (
      <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={isHero ? title : undefined} accessibilityState={{ disabled: !!disabled }} disabled={disabled} feel={feel} onPress={onPress}
        style={[{ marginVertical: SP.sm }, isHero && { alignSelf: block ? "stretch" : "flex-start" }]}
        contentStyle={[es.btn, CONT, kind === "secondary" && { borderWidth: 1, borderColor: E.ink3 },
          kind === "danger" && { borderWidth: 1, borderColor: "rgba(255,122,110,.5)" }, isHero && { justifyContent: block ? "space-between" : "center", gap: SP.lg, paddingRight: SP.xs, paddingLeft: SP.xxl, flexDirection: "row" }]}>
        {cream ? <PrismRim flat={flat} width={1.5} testID={testID ? `${testID}-rim` : undefined} /> : null}
        <Text style={[ETYPE.button, { color: ink }]}>{title}</Text>
        {isHero ? <View style={es.heroDisc}><ArrowIcon color={E.ink} /></View> : null}
      </PressableScale>
    );
  }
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
  const look = useLit();
  if (!look) return (
    <PressableScale testID={testID} accessibilityRole="button" feel={haptic === "tap" ? "tap" : "none"} onPress={onPress}
      contentStyle={[es.pill, CONT, small && { minHeight: HIT, paddingHorizontal: SP.lg },
        kind === "primary" ? null : { borderWidth: 1, borderColor: E.ink3 }, style]}>
      {kind === "primary" ? <PrismRim width={1.5} /> : null}
      {icon}<Text style={[ETYPE.button, small && { fontSize: FS.meta }, { color: kind === "primary" ? E.bg : E.ink }]}>{title}</Text>
    </PressableScale>
  );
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
export const Label = ({ children, header = true, focusRef }: { children: ReactNode; header?: boolean; focusRef?: Ref<any> }) => {
  const lit = useLit();
  return <Text ref={focusRef} accessibilityRole={header ? "header" : undefined} style={[lit ? TYPE.caption : ETYPE.label, { marginBottom: SP.sm }]}>{children}</Text>;
};
export const SectionLabel = ({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: ViewStyle }) => {
  const large = useLargeText();
  const lit = useLit();
  return (
    <View style={[{ marginHorizontal: GUTTER + SP.xs, marginTop: GAP.section, marginBottom: SP.sm, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }, style]}>
      <Text accessibilityRole="header" style={lit ? TYPE.caption : ETYPE.label}>{children}</Text>
      {right ? <Text style={[lit ? TYPE.caption : ETYPE.label, lit && { color: C.faint }]}>{right}</Text> : null}
    </View>
  );
};
/* look2's page-level label (same thing, kept under its name) */
export const PageLabel = SectionLabel;
/* the label inside a card */
export const CardLabel = ({ children, right, header = true }: { children: ReactNode; right?: ReactNode; header?: boolean }) => {
  const lit = useLit();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: SP.sm }}>
      <Text accessibilityRole={header ? "header" : undefined} style={lit ? TYPE.caption : ETYPE.label}>{children}</Text>{right ? <Text style={[lit ? TYPE.caption : ETYPE.label, lit && { color: C.faint }]}>{right}</Text> : null}
    </View>);
};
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
  const lit = useLit();
  const spoken = label ?? joinLabel([joinLabel([left, right]), sub], ". ");
  return (
    <View style={[s.row, !lit && { paddingVertical: ED.rowPad, borderBottomColor: E.hair }, last && { borderBottomWidth: 0 }, large && { flexDirection: "column", alignItems: "flex-start" }]} accessible accessibilityLabel={spoken}>
      <View style={large ? undefined : { flex: 1 }}>
        <Text style={lit ? T.body : ETYPE.body}>{left}</Text>
        {sub ? <Text style={lit ? T.small : ETYPE.label}>{sub}</Text> : null}
      </View>
      {right ? <Text style={[lit ? T.body : ETYPE.body, NUM, { color: lit ? C.dim : E.ink2 }, large && { marginTop: 2 }]}>{right}</Text> : null}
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
  const lit = useLit();
  const ink = tone === "neutral" ? (lit ? C.text : E.ink) : lit ? toneOf(tone).ink : etone(tone).ink;
  const face = lit ? (size === "numeral" ? TYPE.numeral : size === "display" ? TYPE.display : { ...TYPE.title, ...NUM })
    : (size === "numeral" ? ETYPE.num : size === "display" ? ETYPE.numXL : ETYPE.numS);
  return (
    <View testID={testID} accessible accessibilityLabel={joinLabel([`${label}: ${value}${unit ? " " + unit : ""}`, sub], ". ")} style={{ alignItems: align === "center" ? "center" : "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: SP.xs }}>
        <Text style={[face, { color: ink }, lit && tone !== "neutral" && { textShadowColor: toneOf(tone).glow, textShadowRadius: 14 }]} maxFontSizeMultiplier={1.4}>{String(shown)}</Text>
        {unit ? <Text style={[lit ? TYPE.callout : ETYPE.callout, lit && { color: C.dim }]}>{unit}</Text> : null}
      </View>
      <Text style={[lit ? TYPE.caption : ETYPE.label, { marginTop: SP.xs }]}>{label}</Text>
      {sub ? <Text style={[lit ? TYPE.caption : ETYPE.label, lit && { color: C.faint }]}>{sub}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Chip */
/* a small glass pill; `on` = the cream selected state (as the hero's day pill); tone "ok" = a good (mint) glow;
   `lit` = the tone filled with its own light and dark ink (the done tick's look: a finished set, a record, a streak) */
export function Chip({ children, on, tone, lit, onPress, testID, label, big }: { children: ReactNode; on?: boolean; tone?: "ok" | "plain" | Tone; lit?: boolean; onPress?: () => void; testID?: string; label?: string; big?: boolean }) {
  const t: Tone = tone === "ok" ? "good" : tone === "plain" || !tone ? "neutral" : tone;
  const look = useLit();
  const k = look ? toneOf(t) : etone(t);
  const glowing = lit && t !== "neutral";
  const body = !look ? (
    <View style={[es.chip, CONT, big && { minHeight: HIT, paddingHorizontal: SP.lg, justifyContent: "center" },
      t !== "neutral" && { borderColor: k.line, backgroundColor: k.fill },
      glowing && { borderColor: k.ink, backgroundColor: k.ink },
      on && { backgroundColor: E.ink, borderColor: E.ink }]}>
      <Text style={[es.chipText, big && { fontSize: 15, color: E.ink }, t !== "neutral" && { color: k.ink }, glowing && { color: E.bg }, on && { color: E.bg }]}>{children}</Text>
    </View>
  ) : (
    <View style={[s.chip, CONT, big && { minHeight: HIT, paddingHorizontal: SP.lg, justifyContent: "center" },
      t !== "neutral" && { borderColor: k.line, backgroundColor: k.fill },
      glowing && { borderColor: k.ink, backgroundColor: k.ink, boxShadow: ELEV.glow(k.glow ?? "") },
      on && { backgroundColor: C.text, borderColor: C.text, boxShadow: ELEV.glow("rgba(233,230,225,.22)") }]}>
      <Text style={[s.chipText, big && { fontSize: 15, color: C.text }, t !== "neutral" && { color: k.ink }, glowing && { color: C.bg }, on && { color: C.bg }]}>{children}</Text>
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
/* `compact`: for a control inside a sheet that already has its own gutter and for five short choices (no outer margin, tight halves) */
export function Segmented({ items, value, compact }: { items: { id: string; label: string; onPress: () => void; testID?: string }[]; value: string; compact?: boolean }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const n = Math.max(1, items.length), idx = Math.max(0, items.findIndex((i) => i.id === value));
  const pad = 3, seg = w > 0 ? (w - pad * 2) / n : 0;
  const slide = useSlide(idx * seg, "liquid", reduce);
  const lit = useLit();
  return (
    <View accessibilityRole="tablist" style={[s.seg, CONT, compact && { marginHorizontal: 0, marginBottom: 0 }, !lit && { backgroundColor: "transparent", borderColor: E.hair, borderWidth: 1 }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && !lit ? (
        <AView pointerEvents="none" style={[{ position: "absolute", top: pad, left: pad, width: seg, bottom: pad }, slide]}>
          <View style={{ flex: 1, borderRadius: R.pill, backgroundColor: E.ink }} />
        </AView>) : null}
      {w > 0 && lit ? (
        <AView pointerEvents="none" style={[{ position: "absolute", top: pad, left: pad, width: seg, bottom: pad }, slide]}>
          <LinearGradient colors={C.prism as any} locations={PRISM_AT as any} start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={{ flex: 1, borderRadius: R.pill, padding: 1.5 }}>
            <View style={{ flex: 1, borderRadius: R.pill, backgroundColor: C.text }} />
          </LinearGradient>
        </AView>) : null}
      {items.map((it) => {
        const on = it.id === value;
        return (
          <PressableScale key={it.id} testID={it.testID} accessibilityRole="tab" accessibilityState={{ selected: on }} scale={false} onPress={on ? undefined : buzz.withSelect(it.onPress)} style={{ flex: 1 }}>
            <View style={[s.segIn, compact && { paddingHorizontal: SP.xs }]}><Text numberOfLines={1} style={[s.segText, compact && { fontSize: 14 }, !lit && { color: E.ink2 }, on && { color: C.bg }]}>{it.label}</Text></View>
          </PressableScale>);
      })}
    </View>
  );
}
export const Seg = Segmented;

/* ------------------------------------------------------------------------------------------ Toggle */
export function Toggle({ value, onValueChange, label, testID, disabled }: { value: boolean; onValueChange: (v: boolean) => void; label?: string; testID?: string; disabled?: boolean }) {
  const reduce = useReduceMotion();
  const slide = useSlide(value ? 20 : 0, "liquid", reduce);
  const lit = useLit();
  return (
    <PressableScale testID={testID} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled: !!disabled }} disabled={disabled}
      hitSlop={{ top: SP.sm, bottom: SP.sm, left: SP.sm, right: SP.sm }} onPress={() => { buzz.select(); onValueChange(!value); }}
      contentStyle={[s.toggle, CONT, lit ? (value ? { backgroundColor: ACCENT.soft, borderColor: ACCENT.line, boxShadow: ELEV.glow("rgba(124,147,255,.25)") } : null)
        : { backgroundColor: value ? E.ink : "transparent", borderColor: value ? E.ink : E.ink3 }]}>
      <AView style={[s.thumb, !lit && { backgroundColor: value ? E.bg : E.ink3, boxShadow: "0 0 0 rgba(0,0,0,0)" }, slide]} />
    </PressableScale>
  );
}

/* ------------------------------------------------------------------------------------------ Field */
export function Field({ label, error, helper, style, testID, ...rest }: TextInputProps & { label?: string; error?: string; helper?: string; style?: ViewStyle }) {
  const [focus, setFocus] = useState(false);
  const lit = useLit();
  const line = lit ? (error ? SEM.bad.line : focus ? ACCENT.line : GLASS.regular.border) : (error ? "rgba(255,122,110,.5)" : focus ? E.ink2 : E.hair);
  const cap = lit ? TYPE.caption : ETYPE.label;
  return (
    <View style={[{ marginBottom: SP.md }, style]}>
      {label ? <Text style={[cap, { marginBottom: SP.xs }]}>{label}</Text> : null}
      <View style={[s.field, CONT, { borderColor: line }, !lit && { backgroundColor: E.raise }, lit && focus && { boxShadow: ELEV.glow("rgba(124,147,255,.22)") }]}>
        <TextInput testID={testID} accessibilityLabel={rest.accessibilityLabel ?? label} placeholderTextColor={lit ? C.faint : E.ink3} selectionColor={lit ? ACCENT.solid : E.ink2} {...rest}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[lit ? TYPE.body : ETYPE.body, { color: lit ? C.text : E.ink, minHeight: HIT, paddingVertical: SP.sm }]} />
      </View>
      {error ? <Text style={[cap, { color: lit ? SEM.bad.ink : E.danger, marginTop: SP.xs }]} accessibilityLiveRegion="polite">{error}</Text>
        : helper ? <Text style={[cap, lit && { color: C.faint }, { marginTop: SP.xs }]}>{helper}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ ProgressTrack */
/* A glass track with a luminous fill. The fill is full width and slides in from the left (transform only), so it never relayouts. `mark` is a target tick (0..1). */
export function ProgressTrack({ value, mark, tone = "accent", height = 8, label, testID }: { value: number; mark?: number; tone?: Tone; height?: number; label?: string; testID?: string }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const v = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  const lit = useLit();
  const k = lit ? toneOf(tone) : { ...etone(tone === "accent" ? "neutral" : tone), glow: "" };
  const slide = useSlide(-(1 - v) * w, "settle", reduce);
  return (
    <View testID={testID} accessible={!!label} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[s.track, !lit && { backgroundColor: E.hair, borderWidth: 0 }, { height, borderRadius: height / 2 }]}>
      {w > 0 ? <AView style={[{ position: "absolute", left: 0, top: 0, bottom: 0, width: w, borderRadius: height / 2, backgroundColor: k.ink }, lit && { boxShadow: ELEV.glow(k.glow ?? "") }, slide]} /> : null}
      {mark != null && w > 0 ? <View style={{ position: "absolute", top: -2, bottom: -2, left: Math.max(0, Math.min(1, mark)) * w - 1, width: 2, borderRadius: 1, backgroundColor: lit ? "rgba(255,255,255,.5)" : E.ink2 }} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Skeleton */
export function Skeleton({ width = "100%", height = 16, radius = R.sm, style }: { width?: number | `${number}%`; height?: number; radius?: number; style?: ViewStyle }) {
  const reduce = useReduceMotion();
  const pulse = useShimmer(reduce);
  const lit = useLit();
  return <AView accessibilityElementsHidden importantForAccessibility="no" style={[{ width, height, borderRadius: radius, backgroundColor: lit ? GLASS.trackFill : E.hair }, CONT, pulse, style]} />;
}

/* ------------------------------------------------------------------------------------------ Empty */
/* An empty screen is an invitation to act: what is missing, then what to do. */
export function Empty({ title, body, action, testID }: { title: string; body?: string; action?: ReactNode; testID?: string }) {
  const lit = useLit();
  return (
    <GlassCard testID={testID} blur={false} style={{ alignItems: "stretch" }} pad={SP.xxl}>
      <Text style={[lit ? TYPE.headline : ETYPE.title, { textAlign: "left" }]} accessibilityRole="header">{title}</Text>
      {body ? <Text style={[lit ? TYPE.callout : ETYPE.callout, { marginTop: SP.sm }]}>{body}</Text> : null}
      {action ? <View style={{ marginTop: SP.lg }}>{action}</View> : null}
    </GlassCard>
  );
}

/* ------------------------------------------------------------------------------------------ Toast */
/* A small glass pill that springs up from below and leaves faster than it came. The caller decides when `visible` flips. */
export function Toast({ message, visible, tone = "neutral", testID, bottom = SP.huge }: { message: string; visible: boolean; tone?: Tone; testID?: string; bottom?: number }) {
  const reduce = useReduceMotion();
  const style = useEnter(visible, 24, "sheet", reduce);
  const lit = useLit();
  const k = lit ? toneOf(tone) : etone(tone);
  return (
    <AView pointerEvents="none" testID={testID} accessibilityLiveRegion="polite" accessibilityRole="alert"
      style={[{ position: "absolute", left: GUTTER, right: GUTTER, bottom, alignItems: "center" }, style]}>
      <View style={[s.toast, CONT, { borderColor: tone === "neutral" ? (lit ? GLASS.thick.border : E.glassEdge) : k.line, boxShadow: ELEV.float }]}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: lit ? GLASS.thick.tint : E.glassTint }]} />
        <Text style={[lit ? TYPE.callout : ETYPE.callout, { color: tone === "neutral" ? (lit ? C.text : E.ink) : k.ink }]}>{message}</Text>
      </View>
    </AView>
  );
}

/* ------------------------------------------------------------------------------------------ Sheet */
/* A glass sheet that springs up from the bottom. Tap the dim backdrop, or flick it down, to close. The caller owns `visible`;
   closing calls onClose. Content scrolls inside the caller's own ScrollView if it needs to. */
const GH: any = hasMotion ? (() => { try { return require("react-native-gesture-handler"); } catch { return null; } })() : null;
const WK: any = hasMotion ? (() => { try { return require("react-native-worklets"); } catch { return null; } })() : null;
export function Sheet({ visible, onClose, title, sub, children, testID, keyboard }:
  { visible: boolean; onClose: () => void; title?: string; sub?: string; children?: ReactNode; testID?: string; keyboard?: boolean }) {
  const reduce = useReduceMotion();
  const [mounted, setMounted] = useState(visible);
  /* with motion, a sheet created already open still springs up: it mounts hidden and flips shown a frame later */
  const [shown, setShown] = useState(hasMotion ? false : visible);
  useEffect(() => {
    if (visible) { setMounted(true); const t = setTimeout(() => setShown(true), 16); return () => clearTimeout(t); }
    setShown(false);
    const t = setTimeout(() => setMounted(false), hasMotion ? MOTION.dur.base : 0);
    return () => clearTimeout(t);
  }, [visible]);
  const rise = useEnter(shown, 520, "sheet", reduce);
  const dim = useEnter(shown, 0, "settle", reduce);
  /* keyboard sheets (a field inside): the content lifts with the keyboard, long content scrolls, VoiceOver reads the title first */
  const kb = useKeyboardHeight(!!keyboard && mounted);
  const { height } = useWindowDimensions();
  const head = useRef<any>(null);
  useEffect(() => (keyboard && visible && title ? focusElement(head.current, 250) : undefined), [keyboard, visible, title]);
  const lit = useLit();
  /* No motion (tests, Reduce Motion builds without Reanimated): there is no exit to wait for, so a
     hidden sheet is gone on this render, not a timer tick later. Every hook above runs either way. */
  if (!mounted || (!visible && !hasMotion)) return null;
  const heading = title ? <Text ref={keyboard ? head : undefined} accessibilityRole="header" style={[lit ? TYPE.headline : ETYPE.displayS, { marginBottom: sub ? SP.xs : SP.md }]}>{title}</Text> : null;
  const subline = sub ? <Text style={[TYPE.callout, { color: lit ? C.dim : E.ink2, marginBottom: SP.lg }, !lit && ETYPE.callout]}>{sub}</Text> : null;
  const panel = (
    <AView style={[s.sheet, CONT, { boxShadow: ELEV.sheet }, rise]}>
      <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: lit ? GLASS.thick.tint : E.glassTint }]} />
      {lit ? <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.3 }} style={StyleSheet.absoluteFill} /> : null}
      <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", top: 0, left: R.sheetTop, right: R.sheetTop, height: 1 }} />
      <View style={s.grab} accessibilityElementsHidden importantForAccessibility="no" />
      {keyboard ? (
        <View style={{ paddingBottom: kb }}>
          <ScrollView style={{ maxHeight: Math.max(240, (height - kb) * 0.72) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {heading}{subline}{children}
          </ScrollView>
        </View>
      ) : <>{heading}{subline}{children}</>}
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
/* the keyboard's height while `on` (0 otherwise); only subscribes for sheets that hold a field */
function useKeyboardHeight(on: boolean): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (!on) { setH(0); return undefined; }
    try {
      const a = Keyboard.addListener("keyboardWillShow", (e) => setH(e.endCoordinates?.height ?? 0));
      const b = Keyboard.addListener("keyboardDidShow", (e) => setH(e.endCoordinates?.height ?? 0));
      const c = Keyboard.addListener("keyboardWillHide", () => setH(0));
      const d = Keyboard.addListener("keyboardDidHide", () => setH(0));
      return () => { a.remove(); b.remove(); c.remove(); d.remove(); };
    } catch { return undefined; }
  }, [on]);
  return h;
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

/* ------------------------------------------------------------------------------------------ Rise, Landed */
const bez = (c: readonly number[]) => RAM!.Easing.bezier(c[0], c[1], c[2], c[3]);
/* RISE: a panel that eases up into place when it first mounts, staggered by its index (40 ms apart, capped at 6). The ONE entrance
   for things that arrive with a screen. `leave` also fades it out when it unmounts (a list row that is removed). Reduce Motion: fade only. */
export function Rise({ index = 0, delay, children, style, leave, reflow }: { index?: number; delay?: number; children?: ReactNode; style?: StyleProp<ViewStyle>; leave?: boolean; reflow?: boolean }) {
  const reduce = useReduceMotion();
  let entering: unknown, exiting: unknown, layout: unknown;
  if (RAM) {
    entering = reduce
      ? RAM.FadeIn.duration(MOTION.dur.fast)
      : RAM.FadeInDown.delay(delay ?? Math.min(index, 6) * MOTION.stagger).duration(MOTION.dur.slow).easing(bez(MOTION.ease.out));
    if (leave) exiting = RAM.FadeOut.duration(MOTION.dur.fast);
    /* `reflow`: when siblings are added or removed, this one slides to its new place on a spring (a layout transition, UI thread) */
    if (reflow && !reduce) layout = RAM.LinearTransition.springify().damping(18).stiffness(180);
  }
  return <AView {...({ entering, exiting, layout } as object)} style={style}>{children}</AView>;
}
/* LANDED: a floating thing that springs up from `hidden` px below when it mounts (a toast, a dock) */
export function Landed({ hidden = 40, kind = "liquid", children, style, pointerEvents }:
  { hidden?: number; kind?: keyof typeof MOTION.spring; children?: ReactNode; style?: StyleProp<ViewStyle>; pointerEvents?: "none" | "auto" | "box-none" }) {
  const reduce = useReduceMotion();
  const on = useLanded();
  const rise = useEnter(on, hidden, kind, reduce);
  return <AView pointerEvents={pointerEvents} style={[style, rise]}>{children}</AView>;
}

/* ------------------------------------------------------------------------------------------ Tick */
/* THE TICK: the button pressed hundreds of times a week, so it is the one that has to feel right.
   Press: the 0.97 spring. Landing: a squash then a springy pop, a ring of mint light opening out of it, the disc filling with
   luminous mint and a check. Un-ticking is quiet (no ring). The buzz stays where the screens had it (in onPress).
   Reduce Motion: no pop, no ring; the fill and the check still change. */
export const TICK = HIT;
export function Tick({ testID, done, label, hint, ready = false, onPress }:
  { testID: string; done: boolean; label: string; hint?: string; ready?: boolean; onPress: () => void }) {
  const reduce = useReduceMotion();
  const pop = usePop(done, reduce);
  const ring = useRing(done, reduce);
  const lit = useLit();
  return (
    <PressableScale testID={testID} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label}
      accessibilityHint={hint} hitSlop={8} onPress={onPress} style={{ width: TICK, height: TICK }}
      contentStyle={{ width: TICK, height: TICK }}>
      <AView pointerEvents="none" style={[StyleSheet.absoluteFill, s.tickRing, !lit && { borderColor: E.green }, ring]} />
      <AView style={[s.tickDisc, pop, lit ? (done ? s.tickOn : ready ? s.tickReady : s.tickOff) : (done ? es.tickOn : ready ? es.tickReady : es.tickOff)]}>
        {done ? <Text style={[s.tickCheck, !lit && { color: E.bg }]}>{"\u2713"}</Text> : null}
      </AView>
    </PressableScale>
  );
}

/* ------------------------------------------------------------------------------------------ Cell */
/* A number well (load, reps, RPE): a glass input that lights with the accent while you type. 48 tall via minHeight, so Dynamic Type
   can grow it. The Field variant for a row of figures; same props as a TextInput. */
export function Cell({ stacked, style, onFocus, onBlur, ...rest }: TextInputProps & { stacked?: boolean }) {
  const [on, setOn] = useState(false);
  const lit = useLit();
  return (
    <TextInput {...rest} placeholderTextColor={lit ? C.faint : E.ink3} selectionColor={lit ? ACCENT.solid : E.ink2}
      onFocus={(e) => { setOn(true); onFocus?.(e); }} onBlur={(e) => { setOn(false); onBlur?.(e); }}
      style={[{ ...TYPE.bodyStrong, backgroundColor: GLASS.trackFill, borderWidth: 1, borderColor: GLASS.trackLine, borderRadius: R.control,
        borderCurve: "continuous", minWidth: HIT, minHeight: BTN_HEIGHT, paddingVertical: SP.sm, paddingHorizontal: SP.xs, textAlign: "center", flex: 1 },
        stacked && { flex: 0, alignSelf: "stretch", textAlign: "left", paddingHorizontal: SP.md },
        !lit && { ...ETYPE.numXS, fontSize: 18, color: E.ink, backgroundColor: "transparent", borderColor: E.hair },
        lit && on && { borderColor: ACCENT.line, backgroundColor: ACCENT.soft, boxShadow: ELEV.glow("rgba(124,147,255,.22)") },
        !lit && on && { borderColor: E.ink2, backgroundColor: E.raise }, style]} />
  );
}

/* ------------------------------------------------------------------------------------------ Dock */
/* A FLOATING GLASS DOCK: thick frosted glass inset from the screen edges and clear of the home indicator. It springs up when it
   mounts and drops away when it unmounts. The rest timer uses it; any bottom bar can. A scroll view under it takes DOCK_SPACE
   (or the dock's own height) of bottom room so the last row is never covered. */
export const DOCK_SPACE = 236;
export function Dock({ bottom, children, testID = "dock" }: { bottom: number; children: ReactNode; testID?: string }) {
  const reduce = useReduceMotion();
  const lit = useLit();
  let entering: unknown, exiting: unknown;
  if (RAM) {
    entering = reduce ? RAM.FadeIn.duration(MOTION.dur.fast) : RAM.FadeInDown.springify().damping(15).stiffness(170).mass(0.9);
    exiting = reduce ? RAM.FadeOut.duration(MOTION.dur.fast) : RAM.FadeOutDown.duration(MOTION.dur.fast).easing(bez(MOTION.ease.out));
  }
  return (
    <AView {...({ entering, exiting } as object)} testID={testID} style={[s.dockOuter, { bottom: bottom + SP.sm, boxShadow: ELEV.float }]}>
      <View style={s.dockClip}>
        <BlurView intensity={BLUR.thick} tint="dark" style={StyleSheet.absoluteFill} />
        {/* SOLID ENOUGH THAT NOTHING BEHIND READS THROUGH (lane FW, as WB's web fix 72bc125: the set rows
            read through the rest dock). An opaque base under the tint, so the dock stays glass in
            look (tint, sheen, edge) but only its own words are legible, also where the blur does not run
            (Reduce Transparency, the web preview). */}
        <View testID="dock-base" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: lit ? "rgba(16,16,21,1)" : "rgba(18,17,16,1)" }]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: lit ? GLASS.thick.tint : E.glassTint }]} />
        {lit ? <LinearGradient pointerEvents="none" colors={GLASS.sheen as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.5 }} style={StyleSheet.absoluteFill} /> : null}
        <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)", GLASS.edgeTop, "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ position: "absolute", top: 0, left: R.panel, right: R.panel, height: 1 }} />
        {children}
      </View>
    </AView>
  );
}
/* the rest timer's dock keeps its testID */
export const RestDock = ({ bottom, children }: { bottom: number; children: ReactNode }) => <Dock bottom={bottom} testID="rest-dock">{children}</Dock>;

/* the editorial look's own static styles */
const es = StyleSheet.create({
  btn: { minHeight: BTN_HEIGHT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: SP.xl, overflow: "hidden" },
  heroDisc: { width: 44, height: 44, borderRadius: R.pill, backgroundColor: E.bg, alignItems: "center", justifyContent: "center" },
  pill: { minHeight: BTN_HEIGHT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: SP.sm, paddingHorizontal: SP.xl - 2 },
  chip: { borderWidth: 1, borderColor: E.hair, borderRadius: R.pill, paddingHorizontal: SP.md, paddingVertical: SP.xs, alignSelf: "flex-start" },
  chipText: { fontFamily: FONT, fontSize: FS.caption, fontWeight: "500", color: E.ink2 },
  tickOff: { borderColor: E.ink3, backgroundColor: "transparent" },
  tickReady: { borderColor: E.ink, backgroundColor: "transparent" },
  tickOn: { backgroundColor: E.green, borderColor: E.green },
});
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
  tickRing: { borderRadius: R.pill, borderWidth: 2, borderColor: SEM.good.ink },
  tickDisc: { width: TICK, height: TICK, borderRadius: R.pill, alignItems: "center", justifyContent: "center", borderWidth: 1, borderCurve: "continuous" },
  tickOff: { backgroundColor: GLASS.thin.tint, borderColor: GLASS.regular.border },
  tickReady: { backgroundColor: ACCENT.soft, borderColor: ACCENT.line, boxShadow: ELEV.glow(ACCENT.glow.replace(/[\d.]+\)$/, ".25)")) },
  tickOn: { backgroundColor: SEM.good.ink, borderColor: SEM.good.ink, boxShadow: ELEV.glow(SEM.good.glow) },
  tickCheck: { ...TYPE.bodyStrong, color: C.bg },
  dockOuter: { position: "absolute", left: GUTTER, right: GUTTER, borderRadius: R.panel, borderCurve: "continuous" },
  dockClip: { borderRadius: R.panel, borderCurve: "continuous", overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.thick.border },
  grab: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,.22)", marginBottom: SP.lg },
});
