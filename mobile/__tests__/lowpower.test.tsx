/* LOW POWER MODE (lane FG): a glass head shows its still and does not play its loop while iOS Low Power Mode is
   on, as with Reduce Motion; it plays again when Low Power Mode goes off. */
import { act, render, screen, waitFor } from "@testing-library/react-native";

let mockLow = false;
let mockListener: ((e: { lowPowerMode: boolean }) => void) | null = null;
jest.mock("expo-battery", () => ({
  isLowPowerModeEnabledAsync: async () => mockLow,
  addLowPowerModeListener: (fn: any) => { mockListener = fn; return { remove: () => { mockListener = null; } }; },
}));
import { GlassHead } from "../src/ui/editorial/GlassHead";

test("off: the loop plays over the still", async () => {
  mockLow = false;
  await render(<GlassHead head="body" />);
  await waitFor(() => expect(screen.queryByTestId("hero-video", { hidden: true })).toBeTruthy());
});
test("on: the still only; off again: the loop comes back", async () => {
  mockLow = true;
  await render(<GlassHead head="body" />);
  await waitFor(() => expect(screen.queryByTestId("hero-video", { hidden: true })).toBeNull());
  expect(screen.getByTestId("glass-head-still", { hidden: true })).toBeTruthy();
  await act(async () => { mockListener?.({ lowPowerMode: false }); });
  await waitFor(() => expect(screen.queryByTestId("hero-video", { hidden: true })).toBeTruthy());
});
