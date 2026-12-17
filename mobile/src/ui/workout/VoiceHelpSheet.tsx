/* HOW TO SAY IT, IN FIVE LINES (index.html openVoiceHelp). The first version of the web's sheet was a
   page of examples and nobody read it: somebody standing between sets wants to know what to say, not
   how the parser works. So it is one instruction, two examples and the one rule that decides whether
   a phrase lands.

   This is the help only. Dictation itself needs the device's speech recogniser and the microphone, so
   "Start listening" appears only where the app hands the sheet something to start; without it the
   sheet is a plain reference with a single way out. */
import { Text } from "react-native";
import { Button } from "../kit";
import { E, ETYPE } from "../theme";
import { SP } from "../tokens";
import { Sheet } from "./Sheet";

export const VOICE_LINES = [
  "Weight, reps, then how hard it felt. It fills the next set and ticks it.",
  "Say numbers how you normally would: \u201Cone twenty\u201D is 120.",
  "Or spell it out: \u201Cten pounds, five reps, five RPE\u201D.",
  "Nothing on the bar? Say \u201Cbodyweight\u201D and the weight stays empty.",
  "It listens between sets and goes quiet while you rest.",
  "Playing music? The mic pauses it while it's open. With tap to talk it only opens for the second you're speaking.",
];
export function VoiceHelpSheet({ onStart, onClose }: { onStart?: () => void; onClose: () => void }) {
  return (
    <Sheet testID="voice-sheet" title="Say the set" onClose={onClose}>
      <Text testID="voice-say" accessibilityRole="header" style={[ETYPE.numXS, { color: E.ink, marginBottom: SP.md }]}>{"\u201Cone twenty for eight at eight\u201D"}</Text>
      {VOICE_LINES.map((t, i) => <Text key={i} testID={`voice-line-${i}`} style={[ETYPE.callout, { marginBottom: SP.sm }]}>{t}</Text>)}
      {onStart ? <Button testID="voice-go" title="Start listening" onPress={() => { onClose(); onStart(); }} /> : null}
      <Button testID="voice-close" kind={onStart ? "quiet" : "primary"} title={onStart ? "Not now" : "Got it"} onPress={onClose} />
    </Sheet>
  );
}
