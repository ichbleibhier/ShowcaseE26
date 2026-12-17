/* WHAT CHANGED, ON THE PHONE (index.html openWhatsNew).

   The web draws this as a full page over the app with a numbered section per entry. On the phone it
   is a sheet, opened from Settings > Help, because that is where the version already lives and a
   reader looking for what changed looks there. Closing it marks the notes seen, exactly as the web's
   closeWhatsNew does, so the two surfaces agree about whether you have read them.

   The notes are the web's own words, read off the engine, and they carry <b> markup, so every
   paragraph goes through lib/richtext rather than being printed. No markup is shown as text. */
import { ScrollView, Text, View } from "react-native";
import { Button, Card, Sheet } from "../kit";
import { ETYPE, E } from "../theme";
import { SP, R } from "../tokens";
import { newsFacts, type NewsSection } from "./news";
import type { Run } from "../../lib/richtext";

function Para({ runs }: { runs: Run[] }) {
  return (
    <Text style={[ETYPE.callout, { marginTop: SP.sm }]}>
      {runs.map((r, i) => <Text key={i} style={r.bold ? ETYPE.bodyStrong : undefined}>{r.text}</Text>)}
    </Text>
  );
}

function Section({ s }: { s: NewsSection }) {
  return (
    <View testID={`news-sec-${s.n}`} style={{ marginBottom: SP.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SP.sm }}>
        <View style={{ width: 24, height: 24, borderRadius: R.pill, backgroundColor: E.hair,
          alignItems: "center", justifyContent: "center" }}>
          <Text style={[ETYPE.label, { color: E.ink3 }]} accessible={false}>{s.n}</Text>
        </View>
        <Text accessibilityRole="header" style={[ETYPE.bodyStrong, { flex: 1 }]}>{s.head}</Text>
      </View>
      {s.paras.map((p, i) => <Para key={i} runs={p} />)}
    </View>
  );
}

/* `buildOffer` is the web's closing card. The phone's plan builder is on another tab, so the caller
   passes what to do about it; with nothing passed the card is simply not drawn. */
export function WhatsNewSheet({ visible, onClose, onBuild }:
  { visible: boolean; onClose: () => void; onBuild?: () => void }) {
  const facts = newsFacts();
  return (
    <Sheet visible={visible} onClose={onClose} testID="whatsnew" title="What changed"
      sub={facts.version ? `Version ${facts.version}` : undefined}>
      <ScrollView style={{ maxHeight: 460 }}>
        <Card>
          <Text style={ETYPE.bodyStrong}>Nothing you logged has changed.</Text>
          <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>Every workout, every weight and every note is exactly where it was, and your programme has not been rewritten. The only thing that changes a plan is you asking for one.</Text>
        </Card>
        <View style={{ marginTop: SP.lg }}>
          {facts.sections.length
            ? facts.sections.map((s) => <Section key={s.n} s={s} />)
            : <Text style={ETYPE.callout}>There is nothing new to read.</Text>}
        </View>
        {onBuild ? (
          <Card>
            <Text style={ETYPE.bodyStrong}>Want to see the new builder?</Text>
            <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>It asks seven questions and shows you the plan before anything is saved. Your current programme stays exactly as it is unless you choose the new one.</Text>
            <View style={{ marginTop: SP.sm }}>
              <Button testID="news-build" title="Build me a plan" onPress={onBuild} />
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ marginTop: SP.sm }}>
        <Button testID="news-close" title="Got it" onPress={onClose} />
      </View>
    </Sheet>
  );
}
