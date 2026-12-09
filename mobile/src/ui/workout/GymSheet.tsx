/* LANE FW 4: THE START CHECK, WHERE YOU ARE TRAINING (index.html openPreflight's gym step). Asked
   once, at the top of a fresh workout, and only when you have more than one gym. The plates,
   the bar and the swaps that gym taught the app are then that room's (lib/workout.ts atGym).
   A place you have not set up goes to "Somewhere else", the travel sheet. */
import { Button } from "../kit";
import type { GymChoice } from "../../lib/workout";
import { Choice, Sheet } from "./Sheet";

export function GymSheet({ gyms, bits, onPick, onElsewhere, onSkip }: {
  gyms: GymChoice[]; bits: (id: string) => string; onPick: (g: GymChoice) => void; onElsewhere: () => void; onSkip: () => void;
}) {
  return (
    <Sheet testID="gym-sheet" title="Where are you training?" sub="So the plates and the kit are the ones in that room. Asked once per workout." onClose={onSkip}>
      {gyms.map((g) => <Choice key={g.id} testID={`gym-${g.id}`} title={g.name} sub={bits(g.id) || undefined} onPress={() => onPick(g)} />)}
      <Choice testID="gym-elsewhere" title="Somewhere else" sub="Say what the place has, and the movements it lacks are switched for today" onPress={onElsewhere} />
      <Button testID="gym-skip" kind="quiet" title="Skip" onPress={onSkip} />
    </Sheet>
  );
}
