/* The switch sheet shows the web's library shortlist (swapOptionsFor via swapChoices().library)
   with the gear in the web's words and the cue, then "or pick anything else"; a pick asks why. */
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { SwapSheet } from "../src/ui/workout/SwapSheet";

test("library rows: name, gear word and cue; picking one goes to 'Why the switch?'", async () => {
  const onPick = jest.fn();
  await render(<SwapSheet name="Barbell Bench Press" planName="Barbell Bench Press" filled={0} back={null} mine={[]}
    library={[{ name: "Dumbbell Bench Press", gear: "dumbbell", cue: "elbows at 45" }, { name: "Push-Up", gear: "bodyweight" }]}
    onPick={onPick} onClose={() => {}} />);
  expect(screen.getByTestId("swap-lib-Dumbbell Bench Press")).toHaveTextContent(/Dumbbell Bench Press.*dumbbells · elbows at 45/);
  expect(screen.getByTestId("swap-lib-Push-Up")).toHaveTextContent(/no equipment/);
  screen.getByText("or pick anything else");
  await act(async () => { await fireEvent.press(screen.getByTestId("swap-lib-Push-Up")); });
  screen.getByTestId("swap-why");
  await act(async () => { await fireEvent.press(screen.getByTestId("why-skip")); });
  expect(onPick).toHaveBeenCalledWith("Push-Up", null, false);
});

test("no shortlist and no way back: no 'or pick anything else'", async () => {
  await render(<SwapSheet name="Cable Fly" planName="Cable Fly" filled={0} back={null} mine={[]} onPick={() => {}} onClose={() => {}} />);
  expect(screen.queryByText("or pick anything else")).toBeNull();
});
