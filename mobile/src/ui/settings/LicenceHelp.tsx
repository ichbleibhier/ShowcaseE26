/* SETTINGS > LICENSING and HELP (lane H): the web's settingsLicensingHTML and settingsHelpHTML,
   as text. The MIT notice travels with the work, in full, offline. Contact support is the report
   card on the Settings page itself. */
import { versionText } from "../../lib/version";
import { useState } from "react";
import { Linking, Text } from "react-native";
import { Card, Label } from "../kit";
import { T, TYPE } from "../theme";
import { Chip } from "./controls";
import { MIT_MUSCLEMAP } from "./prefs";
import { useApp } from "../../state/AppState";
import { Tour } from "../tour/Tour";
import { markTourDone } from "../tour/tour";
import { WhatsNewSheet } from "../news/WhatsNew";
import { newsFacts, newsSeen, markNewsSeen } from "../news/news";

import { SP } from "../tokens";
const link = (url: string) => () => { Linking.openURL(url).catch(() => {}); };

export function Licensing() {
  const [open, setOpen] = useState(false);
  return (<>
    <Card>
      <Label>Licensing</Label>
      <Text style={T.body}>Open source</Text>
      <Text style={T.small}>The work Element 26 uses, who made it, and under what terms.</Text>
    </Card>
    <Card>
      <Label>What Element 26 is built on</Label>
      <Text style={TYPE.bodyStrong}>The anatomy drawings</Text>
      <Text style={T.small}>MuscleMap by Melih Colpan: the anatomical paths behind the body map, adapted so that each muscle head is its own shape.</Text>
      <Text accessibilityRole="link" style={[T.small, { textDecorationLine: "underline", marginBottom: SP.xs }]} onPress={link("https://github.com/melihcolpan/MuscleMap")}>github.com/melihcolpan/MuscleMap</Text>
      <Text style={T.small}>Used under the MIT licence, which has one obligation and this screen is it: its copyright and permission notice travel with the work, carried rather than linked.</Text>
      <Text style={[TYPE.bodyStrong, { marginTop: SP.lg }]}>Typefaces</Text>
      <Text style={T.small}>Instrument Sans by Rodrigo Fuenzalida and Jordan Egstad, used under the SIL Open Font License 1.1 and carried with the app.</Text>
      <Text accessibilityRole="link" style={[T.small, { textDecorationLine: "underline", marginBottom: SP.xs }]} onPress={link("https://github.com/Instrument/instrument-sans")}>github.com/Instrument/instrument-sans</Text>
      <Text style={[TYPE.bodyStrong, { marginTop: SP.lg }]}>Research papers</Text>
      <Text style={T.small}>The Research tab lists real papers from PubMed, a service of the US National Library of Medicine, with each publisher's own title, journal, date and link.</Text>
      <Text style={T.small}>No abstract is republished: the plain-English part of every card is written by Element 26 and checked against the paper, and the paper itself is always one tap away, so you read the original on its publisher's terms rather than ours.</Text>
      <Text style={[TYPE.bodyStrong, { marginTop: SP.lg }]}>Element 26</Text>
      <Text style={T.small}>Everything else, the training model, the volume targets and their sources, the plan builder, the grades and the app itself, is Element 26's own work.</Text>
    </Card>
    <Card>
      <Label>The MIT licence in full</Label>
      <Chip testID="mit-toggle" title={open ? "Hide the licence" : "Show the licence"} onPress={() => setOpen(!open)} />
      {open ? <Text testID="mit-text" selectable style={T.small}>{MIT_MUSCLEMAP}</Text> : null}
    </Card>
  </>);
}

export function Help() {
  const { state, replaceState } = useApp();
  const [tour, setTour] = useState(false);
  const [news, setNews] = useState(false);
  /* the version the release notes are about, which is not the build number above it */
  const notes = newsFacts();
  const read = newsSeen(state);
  return (<>
    <Card>
      <Label>Element 26</Label>
      <Text style={T.body}>{versionText()}</Text>
      <Text style={T.small}>Ask the Element 26 team for help, or report something that is wrong.</Text>
    </Card>
    <Card>
      <Label>Get help</Label>
      <Text style={TYPE.bodyStrong}>Contact support</Text>
      <Text style={T.small}>A question, something broken, or an idea. It goes to the Element 26 team with the version you are on and any errors the app caught. Use "Report a problem" on the Settings page.</Text>
      <Text style={[T.small, { marginTop: SP.xs, fontWeight: "700" }]}>Never your workouts.</Text>
    </Card>
    {/* the web's "What changed in v..." (openWhatsNew). The release notes live where the version
        already is; closing them marks them seen, which is the same mark the web keeps. */}
    {notes.sections.length ? (
      <Card>
        <Label>What changed</Label>
        <Text style={T.small}>{read ? `You have read the notes for version ${notes.version}.` : `What is new in version ${notes.version}, in order.`}</Text>
        <Chip testID="help-news" title={read ? "Read them again" : "What changed"} onPress={() => setNews(true)} />
      </Card>
    ) : null}
    <WhatsNewSheet visible={news} onClose={() => { setNews(false); void replaceState((st) => markNewsSeen(st)); }} />
    {/* lane FG: the web's "Take the tour" / "Show the tour again" in Help */}
    <Card>
      <Label>The tour</Label>
      <Text style={T.small}>Five short cards on how Element 26 works.</Text>
      <Chip testID="help-tour" title={(state as any)?.tourDone ? "Show the tour again" : "Take the tour"} onPress={() => setTour(true)} />
    </Card>
    <Tour visible={tour} onDone={() => { setTour(false); void replaceState((st) => markTourDone(st)); }} />
  </>);
}
