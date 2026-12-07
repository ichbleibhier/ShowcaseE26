/* DEV-ONLY EDITORIAL KIT SHEET (lane RK): every editorial piece in one column, so a screen lane can see what exists and the owner can
   judge the kit before screens use it. Mounted at the top of StyleGuide (a modal behind __DEV__, never a route). Looks only. */
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { Chip, Empty, Field, ProgressTrack, Row, Segmented, Sheet, Stat, Tick, Toggle, Button, SectionLabel as KitSectionLabel } from "../kit";
import { DisplayWord, DoneCheck, HairlineRow, PrimaryButton, ScreenHead, SecondaryButton, SectionLabel, StatTriplet, BigNumber } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, EMOTION, SP } from "../tokens";

const Swatch = ({ name, color }: { name: string; color: string }) => (
  <View style={{ width: "30%", marginRight: "3%", marginBottom: SP.md }}>
    <View style={{ height: 44, borderRadius: 12, backgroundColor: color, borderWidth: 1, borderColor: E.hair }} />
    <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{name}</Text>
    <Text style={[ETYPE.meta, { color: E.ink3 }]}>{color}</Text>
  </View>
);
const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <View><SectionLabel>{title}</SectionLabel>{children}</View>
);

export default function KitSheet() {
  const [seg, setSeg] = useState("a");
  const [on, setOn] = useState(true);
  const [done, setDone] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [text, setText] = useState("");
  return (
    <View testID="kit-sheet" style={{ backgroundColor: E.bg }}>
      <ScreenHead title="Kit" meta="editorial, 7 Dec" word="kit" size="xl" height={170}
        glass={<View style={{ position: "absolute", right: 24, top: 36, width: 96, height: 96, borderRadius: 48, borderWidth: 1, borderColor: E.glassEdge, backgroundColor: "rgba(235,230,220,.06)" }} />} />
      <Block title="Colour">
        <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: ED.gutter, paddingTop: SP.sm }}>
          <Swatch name="background" color={E.bg} /><Swatch name="ink" color={E.ink} /><Swatch name="ink 2" color={E.ink2} />
          <Swatch name="ink 3" color={E.ink3} /><Swatch name="hairline" color={E.hair} /><Swatch name="green (done only)" color={E.green} />
        </View>
      </Block>
      <Block title="Display words">
        <View style={{ paddingHorizontal: ED.gutter, gap: SP.md }}>
          <DisplayWord word="history" size="xl" /><DisplayWord word="Pull A" size="l" /><DisplayWord word="rest" size="m" /><DisplayWord word="a" size="s" />
        </View>
      </Block>
      <Block title="Big numbers (count up when they appear)">
        <View style={{ paddingHorizontal: ED.gutter, gap: SP.md }}>
          <BigNumber value={41} size="xl" label="Sessions" /><BigNumber value={1240} size="l" unit="lb" /><BigNumber value={7.5} size="m" tone="good" />
        </View>
      </Block>
      <Block title="Stat triplet">
        <StatTriplet items={[{ value: 12, caption: "sessions", unit: "" }, { value: 4.5, caption: "hours", tone: "good" }, { value: 96, caption: "percent" }]} />
      </Block>
      <Block title="Hairline rows">
        <HairlineRow label="Bench press" value="3 × 5" right="205" />
        <HairlineRow label="Overhead press" value="3 × 8" right="105" sub="Held the same weight" />
        <HairlineRow label="Barbell row" right="155" tone="good" sub="New best" onPress={() => {}} last />
      </Block>
      <Block title="Buttons (one cream pill per screen)">
        <View style={{ paddingHorizontal: ED.gutter, alignItems: "flex-start" }}>
          <PrimaryButton title="Start" arrow onPress={() => {}} />
          <SecondaryButton title="Skip today" onPress={() => {}} />
          <Button kind="quiet" title="Not now" onPress={() => {}} />
          <Button kind="danger" title="Delete" onPress={() => {}} />
        </View>
      </Block>
      <Block title="Done check">
        <View style={{ flexDirection: "row", gap: SP.xl, paddingHorizontal: ED.gutter, alignItems: "center" }}>
          <DoneCheck done={false} /><DoneCheck /><DoneCheck size={44} />
          <Tick testID="kit-tick" done={done} label="Set one" onPress={() => setDone(!done)} />
        </View>
      </Block>
      <Block title="Controls">
        <View style={{ paddingHorizontal: ED.gutter, gap: SP.md }}>
          <Segmented value={seg} items={[{ id: "a", label: "Week", onPress: () => setSeg("a") }, { id: "b", label: "Month", onPress: () => setSeg("b") }, { id: "c", label: "Year", onPress: () => setSeg("c") }]} />
          <View style={{ flexDirection: "row", gap: SP.sm }}><Chip>quiet</Chip><Chip on>selected</Chip><Chip tone="ok">in range</Chip><Chip tone="ok" lit>new best</Chip></View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SP.lg }}><Toggle value={on} onValueChange={setOn} label="Example" /><Text style={ETYPE.body}>Reminders</Text></View>
          <Field label="Note" value={text} onChangeText={setText} placeholder="What happened?" />
          <ProgressTrack value={0.62} label="Week" /><ProgressTrack value={1} tone="good" label="Done" />
        </View>
      </Block>
      <Block title="Kit rows, stat, empty, sheet">
        <View style={{ paddingHorizontal: ED.gutter }}><Row left="Squat" right="225 lb" sub="Last week 215" last /></View>
        <View style={{ paddingHorizontal: ED.gutter, paddingVertical: SP.lg }}><Stat value={86} label="Recovery" unit="%" size="display" tone="good" /></View>
        <Empty title="Nothing logged yet." body="Your first session will show up here." />
        <View style={{ paddingHorizontal: ED.gutter }}><SecondaryButton title="Open a sheet" onPress={() => setSheet(true)} /></View>
        <KitSectionLabel>kit section label</KitSectionLabel>
      </Block>
      <Block title="Motion">
        <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter }]}>press scale {EMOTION.press.scale}, stagger {EMOTION.stagger} ms, count {EMOTION.count.ms} ms. Reduce Motion: fades only, no count.</Text>
      </Block>
      <Sheet visible={sheet} onClose={() => setSheet(false)} title="a sheet." sub="Glass is for sheets, the tab bar and the liquid shapes.">
        <PrimaryButton title="Done" onPress={() => setSheet(false)} />
      </Sheet>
    </View>
  );
}
