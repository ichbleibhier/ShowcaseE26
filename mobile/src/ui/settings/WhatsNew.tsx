/* SETTINGS > HELP > WHAT CHANGED (owner, 18 Dec 2026: "add the whats new but make it in the new
   theme"). The web's NEWS list through the engine, so both apps announce the same things in the
   same words. Editorial: the release's day as the big tabular number, "what changed." in the
   display face, the promise that nothing logged has moved, then one hairline row per change with
   its number in the margin. The big figure is the release's day (2026.12.18 -> 18). Green is kept for done and new best, so nothing here is green. */
import { useMemo } from "react";
import { Text, View } from "react-native";
import { createEngine } from "@element26/core";
import { htmlRuns } from "../../lib/richtext";
import { BigNumber, DisplayWord } from "../editorial";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";

export function newsContent() {
  const e = createEngine({});
  return { news: e.NEWS, version: e.NEWS_FOR };
}
function Rich({ html }: { html: string }) {
  return (
    <Text style={[ETYPE.callout, { marginBottom: SP.sm }]}>
      {htmlRuns(html).map((r, i) => <Text key={i} style={r.bold ? { color: E.ink, fontWeight: "600" } : undefined}>{r.text}</Text>)}
    </Text>
  );
}
export function WhatsNew() {
  const { news, version } = useMemo(newsContent, []);
  /* the release's own date, read out of its number (YYYY.MM.DD.N): the big figure is its day */
  const m = /^(\d{4})\.(\d{2})\.(\d{2})/.exec(version);
  const day = m ? +m[3] : 0;
  const made = m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "";
  return (
    <View testID="whats-new" style={{ paddingHorizontal: ED.gutter }}>
      <Text style={ETYPE.label}>Version {version}</Text>
      <View style={{ marginTop: SP.md }}><BigNumber value={day} size="l" label="Day of this release" /></View>
      <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{(made ? "This release, " + made + ". " : "") + news.length + " changes listed, newest first."}</Text>
      <View style={{ marginTop: SP.lg }}><DisplayWord word="What changed" size="m" /></View>
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: E.hair, paddingVertical: SP.md, marginTop: SP.md }}>
        <Text style={ETYPE.callout}><Text style={{ color: E.ink, fontWeight: "600" }}>Nothing you logged has changed.</Text> Every workout, every weight and every note is exactly where it was, and your programme has not been rewritten.</Text>
      </View>
      {news.map((x, i) => (
        <View key={i} testID={"news-" + i} style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: E.hair, paddingVertical: SP.md }}>
          <Text accessible={false} style={[ETYPE.numXS, { width: 40, color: E.ink3 }]}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[ETYPE.title, { marginBottom: SP.xs }]}>{x.k}</Text>
            {x.s.map((line, j) => <Rich key={j} html={line} />)}
          </View>
        </View>
      ))}
    </View>
  );
}
