/* DEV-ONLY STYLE GUIDE (redesign Phase A): every token and every kit component in every state, on one scrolling screen.
   No route file lives here on purpose; see handoff/lanes/RA.md for how the lead mounts it (dev builds only, behind __DEV__).
   Looks only: nothing here reads or writes app data. */
import { useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ACCENT, C, DEPTH, ELEV, GLASS, INK, SEM, TYPE } from "../theme";
import { BLUR, GAP, GUTTER, MOTION, R, SP, tabInset } from "../tokens";
import { useTabInset } from "../inset";
import {
  Button, Card, CardLabel, Chip, Empty, Field, GlassCard, PageLabel, PillButton, PressableScale, ProgressTrack, Row, Section,
  SectionLabel, Seg, Segmented, Sheet, Skeleton, Stat, Toast, Toggle,
} from "../kit";

const Swatch = ({ name, color, ink = C.text }: { name: string; color: string; ink?: string }) => (
  <View style={{ width: "30%", marginRight: "3%", marginBottom: SP.md }}>
    <View style={{ height: 48, borderRadius: R.inner, backgroundColor: color, borderWidth: 0.5, borderColor: GLASS.regular.border, borderCurve: "continuous" }} />
    <Text style={[TYPE.caption, { color: ink, marginTop: SP.xs }]} numberOfLines={1}>{name}</Text>
  </View>
);
const Wrap = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: GUTTER }}>{children}</View>;
const Note = ({ children }: { children: ReactNode }) => <Text style={[TYPE.caption, { color: C.faint, marginHorizontal: GUTTER + SP.xs, marginBottom: SP.sm }]}>{children}</Text>;

export default function StyleGuide() {
  const inset = useTabInset();
  const [seg, setSeg] = useState("a");
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState("two");
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(false);
  const [n, setN] = useState(5);
  const [text, setText] = useState("");
  return (
    <View style={{ flex: 1, backgroundColor: DEPTH.base }}>
      <LinearGradient pointerEvents="none" colors={[DEPTH.bloomA, "rgba(70,90,220,.05)", "rgba(70,90,220,0)"]} locations={[0, 0.6, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 700 }} />
      <LinearGradient pointerEvents="none" colors={["rgba(170,80,210,0)", DEPTH.bloomB, "rgba(170,80,210,0)"]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", top: 380, left: 0, right: 0, height: 900 }} />
      <ScrollView testID="styleguide" contentContainerStyle={{ paddingTop: SP.huge + SP.xxxl, paddingBottom: inset }}>
        <Text style={[TYPE.display, { marginHorizontal: GUTTER + SP.xs }]}>style guide</Text>
        <Note>Dark glass system. Tokens in tokens.ts and theme.ts; direction in docs/native/redesign/DIRECTION.md.</Note>

        <Section title="depth">
          <Wrap>{Object.entries({ void: DEPTH.void, base: DEPTH.base, raised: DEPTH.raised, lifted: DEPTH.lifted, top: DEPTH.top, bloomA: DEPTH.bloomA }).map(([k, v]) => <Swatch key={k} name={k} color={v} />)}</Wrap>
        </Section>
        <Section title="text tiers and accent">
          <GlassCard>
            <Text style={[TYPE.body, { color: INK.one }]}>ink one: 13.5 to 1 on glass</Text>
            <Text style={[TYPE.body, { color: INK.two }]}>ink two: 7.1 to 1</Text>
            <Text style={[TYPE.body, { color: INK.three }]}>ink three: 5.1 to 1</Text>
            <Text style={[TYPE.body, { color: INK.four }]}>ink four: decoration and disabled only</Text>
            <Text style={[TYPE.body, { color: ACCENT.ink }]}>accent ink: focus, selection, progress light</Text>
          </GlassCard>
        </Section>
        <Section title="semantic: they glow">
          <GlassCard tone="good"><Text style={[TYPE.bodyStrong, { color: SEM.good.ink }]}>good: on target</Text></GlassCard>
          <GlassCard tone="warn"><Text style={[TYPE.bodyStrong, { color: SEM.warn.ink }]}>warn: ease off soon</Text></GlassCard>
          <GlassCard tone="bad"><Text style={[TYPE.bodyStrong, { color: SEM.bad.ink }]}>bad: missed</Text></GlassCard>
        </Section>

        <Section title="type scale">
          <GlassCard>
            {(["display", "numeral", "title", "headline", "bodyStrong", "body", "callout", "caption", "micro"] as const).map((k) =>
              <Text key={k} style={[TYPE[k], { marginBottom: SP.sm }]} numberOfLines={1}>{k} 0123456789</Text>)}
          </GlassCard>
        </Section>

        <Section title="spacing, radii, glass, motion">
          <GlassCard>
            <Text style={TYPE.caption}>SP {Object.values(SP).join(" ")}</Text>
            <Text style={TYPE.caption}>GAP {Object.values(GAP).join(" ")}</Text>
            <Text style={TYPE.caption}>R inner {R.inner}, glass {R.glass}, panel {R.panel}, sheetTop {R.sheetTop}</Text>
            <Text style={TYPE.caption}>BLUR {BLUR.thin} / {BLUR.regular} / {BLUR.thick}</Text>
            <Text style={TYPE.caption}>press {MOTION.press.scale} in {MOTION.press.inMs} ms, springs {Object.keys(MOTION.spring).join(" ")}</Text>
            <Text style={TYPE.caption}>tab inset on a 34 pt home bar: {tabInset(34)}</Text>
          </GlassCard>
          <Wrap>
            {(["thin", "regular", "thick"] as const).map((l) => <View key={l} style={{ width: "31%", marginRight: "2%" }}><GlassCard level={l} bare style={{ marginBottom: SP.md }}><Text style={TYPE.caption}>{l}</Text></GlassCard></View>)}
          </Wrap>
          <View style={{ marginHorizontal: GUTTER, height: 56, borderRadius: R.glass, backgroundColor: DEPTH.lifted, boxShadow: `${ELEV.float}, ${ELEV.glow(SEM.good.glow)}`, borderCurve: "continuous" }} />
        </Section>

        <Section title="buttons: one primary per screen">
          <View style={{ paddingHorizontal: GUTTER }}>
            <Button title="Start workout" onPress={() => {}} />
            <Button title="Start workout (hero pill)" hero block onPress={() => {}} />
            <Button title="Secondary" kind="secondary" onPress={() => {}} />
            <Button title="Quiet" kind="quiet" onPress={() => {}} />
            <Button title="Delete workout" kind="danger" onPress={() => {}} />
            <Button title="Disabled" disabled onPress={() => {}} />
            <PillButton title="Ghost pill" onPress={() => {}} />
            <View style={{ height: SP.sm }} />
            <PillButton title="Cream pill, small" kind="primary" small onPress={() => {}} />
          </View>
          <Note>Press any of them: it shrinks to 0.97 and springs back, with the buzz. Reduce Motion drops the scale.</Note>
        </Section>

        <Section title="chips and segmented">
          <Wrap>
            {["one", "two", "three"].map((k) => <View key={k} style={{ marginRight: SP.sm, marginBottom: SP.sm }}><Chip on={chip === k} onPress={() => setChip(k)}>{k}</Chip></View>)}
            <View style={{ marginRight: SP.sm }}><Chip tone="good">good</Chip></View>
            <View style={{ marginRight: SP.sm }}><Chip tone="warn">warn</Chip></View>
            <Chip tone="bad">bad</Chip>
          </Wrap>
          <View style={{ height: SP.md }} />
          <Segmented value={seg} items={[{ id: "a", label: "Sessions", onPress: () => setSeg("a") }, { id: "b", label: "Records", onPress: () => setSeg("b") }, { id: "c", label: "Body", onPress: () => setSeg("c") }]} />
          <Seg value="a" items={[{ id: "a", label: "Two halves", onPress: () => {} }, { id: "b", label: "Static", onPress: () => {} }]} />
        </Section>

        <Section title="stat, rows, progress">
          <GlassCard>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Stat value={n} label="sessions logged" />
              <Stat value="5.4" unit="of 6" label="sets this week" tone="warn" size="title" />
              <Stat value={12} label="week streak" tone="good" size="title" />
            </View>
            <View style={{ height: SP.md }} />
            <Button title="Tick the number" kind="quiet" onPress={() => setN((v) => v + 7)} />
          </GlassCard>
          <GlassCard>
            <CardLabel right="week 18">under target this week</CardLabel>
            <Row left="Lower back" right="5.4 of 6" />
            <ProgressTrack value={0.9} mark={1} tone="warn" label="Lower back, 5.4 of 6 sets" />
            <View style={{ height: SP.lg }} />
            <Row left="Abs" right="4.9 of 6" />
            <ProgressTrack value={0.82} mark={1} tone="bad" />
            <View style={{ height: SP.lg }} />
            <Row left="Chest" right="12 of 12" sub="on target" last />
            <ProgressTrack value={1} tone="good" />
          </GlassCard>
        </Section>

        <Section title="field and toggle">
          <GlassCard>
            <Field label="Weight" placeholder="e.g. 80" value={text} onChangeText={setText} helper="In pounds." />
            <Field label="With an error" defaultValue="abc" error="Enter a number." />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}>
              <Text style={TYPE.body}>Buzz</Text><Toggle value={on} onValueChange={setOn} label="Buzz" />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}>
              <Text style={TYPE.body}>Off</Text><Toggle value={false} onValueChange={() => {}} label="Off" />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}>
              <Text style={TYPE.body}>Disabled</Text><Toggle value disabled onValueChange={() => {}} label="Disabled" />
            </View>
          </GlassCard>
        </Section>

        <Section title="loading and empty">
          <GlassCard blur={false}>
            <Skeleton width="60%" height={20} style={{ marginBottom: SP.md }} />
            <Skeleton height={14} style={{ marginBottom: SP.sm }} />
            <Skeleton width="80%" height={14} />
          </GlassCard>
          <Empty title="Nothing logged yet" body="Finish a workout and it shows up here." action={<Button title="Go to today" kind="secondary" onPress={() => {}} />} />
        </Section>

        <Section title="sheet and toast">
          <View style={{ paddingHorizontal: GUTTER }}>
            <Button title="Open the sheet" kind="secondary" onPress={() => setSheet(true)} />
            <Button title="Show a toast" kind="quiet" onPress={() => { setToast(true); setTimeout(() => setToast(false), 2200); }} />
          </View>
        </Section>

        <Section title="pressable scale and row press">
          <Wrap>
            <PressableScale feel="tap" accessibilityRole="button" accessibilityLabel="Press me" onPress={() => {}} contentStyle={{ padding: SP.xl, borderRadius: R.glass, backgroundColor: GLASS.regular.tint, borderColor: GLASS.regular.border, borderWidth: 1 }}>
              <Text style={TYPE.bodyStrong}>press me (scales)</Text>
            </PressableScale>
          </Wrap>
        </Section>
        <SectionLabel right="end">the end</SectionLabel>
        <PageLabel>page label</PageLabel>
        <Card><Text style={TYPE.body}>Card is GlassCard, kept for the screens that already use it.</Text></Card>
      </ScrollView>
      <Sheet visible={sheet} onClose={() => setSheet(false)} title="A glass sheet">
        <Text style={TYPE.callout}>It springs up, a flick down closes it, and the backdrop closes it too.</Text>
        <Button title="Done" onPress={() => setSheet(false)} />
      </Sheet>
      <Toast visible={toast} message="Saved" tone="good" />
    </View>
  );
}
