/* THE EDITORIAL PIECES (lane RK): the shared parts every restyled screen is built from, in the approved
   "Editorial + liquid shapes" look (docs/native/redesign/editorial/editorial-liquid.png, owner decisions 16-18).
   Flat near-black, cream ink, hairlines, heavy lowercase display words, big tabular numbers, one cream primary
   button per screen, green only for done and new best. Pure looks: no state, no behaviour, no data.

   ScreenHead      small title left, meta right, then the big display word or number, with a slot for the glass render
   DisplayWord     "history." in Inter Display 800, lowercase, a full stop, tracking -0.065em
   BigNumber       a big tabular number that counts up (Reduce Motion and Jest: no count)
   HairlineRow     label, value, optional right figure, a hairline under it (no card)
   StatTriplet     three big numbers with small captions
   PrimaryButton   the ONE cream pill of a screen;  SecondaryButton  an outline
   DoneCheck       the green circle with a check (done, new best)
   SectionLabel    a sentence-case section label with an optional right figure */
import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { Button, PressableScale, Rise } from "../kit";
import { E, ETYPE } from "../theme";
import { ED, HIT, SP, type FeelKind } from "../tokens";
import { joinLabel, useLargeText } from "../a11y";
import { AView, eDelay, useCount, usePop, useReduceMotion } from "../anim";

export type DisplaySize = "xl" | "l" | "m" | "s";
const DISPLAY = { xl: ETYPE.displayXL, l: ETYPE.display, m: ETYPE.displayM, s: ETYPE.displayS } as const;
const NUMBER = { xl: ETYPE.numXL, l: ETYPE.num, m: ETYPE.numS, s: ETYPE.numXS } as const;

/* "Pull A" -> "pull a."  Lowercase, and one full stop at the end, never two. */
export const displayText = (word: string): string => {
  const w = String(word).trim().toLowerCase().replace(/\.+$/, "");
  return w ? `${w}.` : "";
};

/* ------------------------------------------------------------------------------------------ DisplayWord */
export function DisplayWord({ word, size = "l", color = E.ink, testID, style, label }:
  { word: string; size?: DisplaySize; color?: string; testID?: string; style?: StyleProp<TextStyle>; label?: string }) {
  const text = displayText(word);
  return (
    <Text testID={testID} accessibilityRole="header" accessibilityLabel={label ?? text.replace(/\.$/, "")} maxFontSizeMultiplier={1.15} numberOfLines={2} adjustsFontSizeToFit
      style={[DISPLAY[size], { color }, style]}>{text}</Text>
  );
}

/* ------------------------------------------------------------------------------------------ BigNumber */
/* Counts up from 0 when it mounts and to each new value. `format` turns the live number into text (default: whole numbers, or one
   decimal when the value has one). Reduce Motion and Jest: the value at once. The VoiceOver label is the FINAL value, never a mid-count. */
export function BigNumber({ value, size = "l", tone = "neutral", unit, label, testID, delay = 0, format, style }:
  { value: number; size?: DisplaySize; tone?: "neutral" | "good"; unit?: string; label?: string; testID?: string; delay?: number; format?: (n: number) => string; style?: StyleProp<TextStyle> }) {
  const reduce = useReduceMotion();
  const live = useCount(value, reduce, { delay });
  const dec = !Number.isInteger(value);
  const text = format ? format(live) : dec ? (Math.round(live * 10) / 10).toFixed(1) : String(Math.round(live));
  const final = format ? format(value) : dec ? value.toFixed(1) : String(value);
  return (
    <View testID={testID} accessible accessibilityLabel={joinLabel([label ? `${label}: ${final}${unit ? " " + unit : ""}` : `${final}${unit ? " " + unit : ""}`])} style={{ flexDirection: "row", alignItems: "baseline", gap: SP.xs }}>
      <Text maxFontSizeMultiplier={1.15} style={[NUMBER[size], { color: tone === "good" ? E.green : E.ink }, style]}>{text}</Text>
      {unit ? <Text style={ETYPE.callout}>{unit}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ ScreenHead */
/* The top of a tab screen: a small title on the left and a meta line on the right (as in the mockup), then the big display word or
   number. `glass` is a slot for the liquid-shape render: it is drawn absolutely, BEHIND the type by default (the render already
   refracts the word), or over it with glassOver. Give it a fixed `height` for the word's band. Insets are the screen's own:
   pass the top safe-area inset as `topInset`. */
export function ScreenHead({ title, meta, word, number, numberUnit, size = "xl", glass, glassOver, height, topInset = 0, tone, children, testID, index = 0 }:
  { title?: string; meta?: string; word?: string; number?: number; numberUnit?: string; size?: DisplaySize; glass?: ReactNode; glassOver?: boolean; height?: number;
    topInset?: number; tone?: "neutral" | "good"; children?: ReactNode; testID?: string; index?: number }) {
  return (
    <View testID={testID} style={{ paddingTop: topInset + SP.sm }}>
      {title || meta ? (
        <View style={st.top}>
          <Text accessibilityRole="header" style={ETYPE.title}>{title}</Text>
          {meta ? <Text style={ETYPE.meta}>{meta}</Text> : null}
        </View>
      ) : null}
      <Rise delay={eDelay(index)}>
        <View style={[st.band, height ? { height } : null]}>
          {glass && !glassOver ? <View pointerEvents="none" style={StyleSheet.absoluteFill}>{glass}</View> : null}
          <View style={st.word}>
            {word ? <DisplayWord word={word} size={size} /> : null}
            {number != null ? <BigNumber value={number} size={size} unit={numberUnit} tone={tone} /> : null}
          </View>
          {glass && glassOver ? <View pointerEvents="none" style={StyleSheet.absoluteFill}>{glass}</View> : null}
        </View>
      </Rise>
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ HairlineRow */
/* ONE VoiceOver element, read "label, value. sub" (a value is never heard without its name). `right` is an optional bigger figure at
   the far end. A hairline underneath, none around it. With onPress it is a button and presses with the editorial spring. */
export function HairlineRow({ label, value, right, sub, onPress, testID, last, index, tone, spoken, feel = "tap" }:
  { label: string; value?: string; right?: string; sub?: string; onPress?: () => void; testID?: string; last?: boolean; index?: number; tone?: "neutral" | "good"; spoken?: string; feel?: FeelKind }) {
  const large = useLargeText();
  const read = spoken ?? joinLabel([joinLabel([label, value, right]), sub], ". ");
  const body = (
    <View style={[st.row, last && { borderBottomWidth: 0 }, large && { flexDirection: "column", alignItems: "flex-start" }]}>
      <View style={large ? undefined : { flex: 1 }}>
        <Text style={ETYPE.body}>{label}</Text>
        {sub ? <Text style={ETYPE.label}>{sub}</Text> : null}
      </View>
      {value ? <Text style={[ETYPE.body, { color: E.ink2, marginLeft: SP.md }]}>{value}</Text> : null}
      {right ? <Text style={[ETYPE.numXS, { marginLeft: SP.lg }, tone === "good" && { color: E.green }]}>{right}</Text> : null}
    </View>
  );
  const el = onPress ? (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={read} scale={false} feel={feel} onPress={onPress}>{body}</PressableScale>
  ) : (
    <View testID={testID} accessible accessibilityLabel={read}>{body}</View>
  );
  return index == null ? el : <Rise delay={eDelay(index)}>{el}</Rise>;
}

/* ------------------------------------------------------------------------------------------ StatTriplet */
export type TripletItem = { value: number | string; caption: string; unit?: string; tone?: "neutral" | "good"; testID?: string };
export function StatTriplet({ items, testID, size = "m" }: { items: TripletItem[]; testID?: string; size?: DisplaySize }) {
  const large = useLargeText();
  return (
    <View testID={testID} style={[st.triplet, large && { flexDirection: "column", gap: SP.lg }]}>
      {items.slice(0, 3).map((it, i) => (
        <View key={i} testID={it.testID} style={{ flex: large ? 0 : 1 }} accessible accessibilityLabel={`${it.caption}: ${it.value}${it.unit ? " " + it.unit : ""}`}>
          {typeof it.value === "number"
            ? <BigNumber value={it.value} size={size} unit={it.unit} tone={it.tone} delay={i * 90} />
            : <Text style={[NUMBER[size], it.tone === "good" && { color: E.green }]} maxFontSizeMultiplier={1.15}>{it.value}</Text>}
          <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{it.caption}</Text>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------------------------------ Buttons */
/* The cream pill. ONE per screen. `arrow` adds the dark disc with an arrow (the Start pill). */
export function PrimaryButton({ title, onPress, testID, disabled, arrow, block }: { title: string; onPress: () => void; testID?: string; disabled?: boolean; arrow?: boolean; block?: boolean }) {
  return <Button kind="primary" title={title} onPress={onPress} testID={testID} disabled={disabled} hero={arrow} block={block} haptic="press" />;
}
export function SecondaryButton({ title, onPress, testID, disabled }: { title: string; onPress: () => void; testID?: string; disabled?: boolean }) {
  return <Button kind="secondary" title={title} onPress={onPress} testID={testID} disabled={disabled} />;
}

/* ------------------------------------------------------------------------------------------ DoneCheck */
/* The green circle with a check: done, or a new best. Pops once when it turns on (Reduce Motion: no pop). Decorative by default:
   the row that holds it already says "done". Pass `label` to make it its own element. */
export function DoneCheck({ done = true, size = 28, label, testID }: { done?: boolean; size?: number; label?: string; testID?: string }) {
  const reduce = useReduceMotion();
  const pop = usePop(done, reduce);
  return (
    <AView testID={testID} accessible={!!label} accessibilityLabel={label} accessibilityElementsHidden={!label} importantForAccessibility={label ? "yes" : "no-hide-descendants"}
      style={[{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", borderWidth: 1.5,
        backgroundColor: done ? E.green : "transparent", borderColor: done ? E.green : E.ink3 }, pop]}>
      {done ? <Text style={{ color: E.bg, fontSize: size * 0.56, lineHeight: size * 0.7, fontWeight: "800" }}>{"✓"}</Text> : null}
    </AView>
  );
}

/* ------------------------------------------------------------------------------------------ SectionLabel */
export function SectionLabel({ children, right, first, style }: { children: ReactNode; right?: ReactNode; first?: boolean; style?: StyleProp<ViewStyle> }) {
  const large = useLargeText();
  return (
    <View style={[{ marginHorizontal: ED.gutter, marginTop: first ? SP.lg : ED.section, marginBottom: SP.xs, flexDirection: large ? "column" : "row", justifyContent: "space-between", alignItems: large ? "flex-start" : "baseline" }, style]}>
      <Text accessibilityRole="header" style={ETYPE.label}>{children}</Text>
      {right ? <Text style={ETYPE.meta}>{right}</Text> : null}
    </View>
  );
}

/* A page's horizontal padding, one place: the editorial gutter. */
export function Page({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ paddingHorizontal: ED.gutter }, style]}>{children}</View>;
}

const st = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: ED.gutter, minHeight: HIT },
  band: { paddingHorizontal: ED.gutter, justifyContent: "flex-end", paddingTop: SP.sm, paddingBottom: ED.headGap },
  word: { },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: ED.rowPad, borderBottomWidth: ED.hair, borderBottomColor: E.hair, marginHorizontal: ED.gutter },
  triplet: { flexDirection: "row", gap: SP.lg, paddingHorizontal: ED.gutter, paddingVertical: SP.xl, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair },
});
