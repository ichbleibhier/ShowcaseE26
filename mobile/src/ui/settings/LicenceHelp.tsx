/* SETTINGS > LICENSING and HELP (lane H): the web's settingsLicensingHTML and settingsHelpHTML,
   as text. The MIT notice travels with the work, in full, offline. Contact support is the report
   card on the Settings page itself. */
import { useState } from "react";
import { Linking, Text } from "react-native";
import Constants from "expo-constants";
import { Card, Label } from "./group";
import { E, ETYPE } from "../theme";
import { Chip } from "./controls";
import { MIT_MUSCLEMAP } from "./prefs";

import { SP } from "../tokens";
const link = (url: string) => () => { Linking.openURL(url).catch(() => {}); };

export function Licensing() {
  const [open, setOpen] = useState(false);
  return (<>
    <Card>
      <Label>Licensing</Label>
      <Text style={ETYPE.body}>Open source</Text>
      <Text style={ETYPE.label}>The work Element 26 uses, who made it, and under what terms.</Text>
    </Card>
    <Card>
      <Label>What Element 26 is built on</Label>
      <Text style={ETYPE.bodyStrong}>The anatomy drawings</Text>
      <Text style={ETYPE.label}>MuscleMap by Melih Colpan: the anatomical paths behind the body map, adapted so that each muscle head is its own shape.</Text>
      <Text accessibilityRole="link" style={[ETYPE.label, { textDecorationLine: "underline", marginBottom: SP.xs }]} onPress={link("https://github.com/melihcolpan/MuscleMap")}>github.com/melihcolpan/MuscleMap</Text>
      <Text style={ETYPE.label}>Used under the MIT licence, which has one obligation and this screen is it: its copyright and permission notice travel with the work, carried rather than linked.</Text>
      <Text style={[ETYPE.bodyStrong, { marginTop: SP.lg }]}>Typefaces</Text>
      <Text style={ETYPE.label}>Instrument Sans by Rodrigo Fuenzalida and Jordan Egstad, used under the SIL Open Font License 1.1 and carried with the app.</Text>
      <Text accessibilityRole="link" style={[ETYPE.label, { textDecorationLine: "underline", marginBottom: SP.xs }]} onPress={link("https://github.com/Instrument/instrument-sans")}>github.com/Instrument/instrument-sans</Text>
      <Text style={[ETYPE.bodyStrong, { marginTop: SP.lg }]}>Research papers</Text>
      <Text style={ETYPE.label}>The Research tab lists real papers from PubMed, a service of the US National Library of Medicine, with each publisher's own title, journal, date and link.</Text>
      <Text style={ETYPE.label}>No abstract is republished: the plain-English part of every card is written by Element 26 and checked against the paper, and the paper itself is always one tap away, so you read the original on its publisher's terms rather than ours.</Text>
      <Text style={[ETYPE.bodyStrong, { marginTop: SP.lg }]}>Element 26</Text>
      <Text style={ETYPE.label}>Everything else, the training model, the volume targets and their sources, the plan builder, the grades and the app itself, is Element 26's own work.</Text>
    </Card>
    <Card>
      <Label>The MIT licence in full</Label>
      <Chip testID="mit-toggle" title={open ? "Hide the licence" : "Show the licence"} onPress={() => setOpen(!open)} />
      {open ? <Text testID="mit-text" selectable style={ETYPE.label}>{MIT_MUSCLEMAP}</Text> : null}
    </Card>
  </>);
}

export function Help() {
  return (<>
    <Card>
      <Label>Element 26</Label>
      <Text style={ETYPE.body}>v{String(Constants.expoConfig?.version || "")}</Text>
      <Text style={ETYPE.label}>Ask the Element 26 team for help, or report something that is wrong.</Text>
    </Card>
    <Card>
      <Label>Get help</Label>
      <Text style={ETYPE.bodyStrong}>Contact support</Text>
      <Text style={ETYPE.label}>A question, something broken, or an idea. It goes to the Element 26 team with the version you are on and any errors the app caught. Use "Report a problem" on the Settings page.</Text>
      <Text style={[ETYPE.label, { marginTop: SP.xs, fontWeight: "700" }]}>Never your workouts.</Text>
    </Card>
  </>);
}
