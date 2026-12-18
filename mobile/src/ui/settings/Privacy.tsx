/* SETTINGS > HELP > PRIVACY POLICY (owner, 18 Dec 2026: "make the privacy policy").

   The web's own text (index.html PRIVACY_POLICY, through the engine), so the phone, the web
   and the public page (privacy.html) can never say different things. Editorial: the lead in
   cream, the date small, then one hairline section per heading. */
import { useMemo } from "react";
import { Linking, Text, View } from "react-native";
import { createEngine } from "@element26/core";
import { E, ETYPE } from "../theme";
import { ED, SP } from "../tokens";
import { SITE_URL } from "../../lib/config";

export const PRIVACY_URL = SITE_URL + "privacy.html";

export function privacyContent() {
  const e = createEngine({});
  return { policy: e.PRIVACY_POLICY, sections: e.privacyPolicyText() };
}

export function Privacy() {
  const { policy, sections } = useMemo(privacyContent, []);
  return (
    <View testID="privacy-policy" style={{ paddingHorizontal: ED.gutter }}>
      <Text style={[ETYPE.body, { marginBottom: SP.xs }]}>{policy.lead}</Text>
      <Text style={[ETYPE.label, { marginBottom: SP.md }]}>Last updated {policy.updated}</Text>
      {sections.map((sec, i) => (
        <View key={i} style={{ borderTopWidth: 1, borderTopColor: E.hair, paddingTop: SP.md, paddingBottom: SP.sm }}>
          <Text accessibilityRole="header" style={[ETYPE.title, { marginBottom: SP.xs }]}>{sec.h}</Text>
          {sec.p.map((line, j) => <Text key={j} style={[ETYPE.callout, { marginBottom: SP.sm }]}>{line}</Text>)}
        </View>
      ))}
      <Text accessibilityRole="link" testID="privacy-link" onPress={() => { Linking.openURL(PRIVACY_URL).catch(() => {}); }}
        style={[ETYPE.label, { textDecorationLine: "underline", marginTop: SP.sm }]}>{PRIVACY_URL}</Text>
    </View>
  );
}
