/* Settings' Buzz switch (prefs.haptics, lane H) silences the workout's haptics. */
import * as Haptics from "expo-haptics";
import { hapticsAllowed, light, setHaptics, success } from "../src/lib/haptics";

test("haptics follow prefs.haptics: on by default, silent when off", () => {
  jest.clearAllMocks(); jest.useFakeTimers();
  const imp = jest.spyOn(Haptics, "impactAsync").mockResolvedValue(undefined as any);
  const note = jest.spyOn(Haptics, "notificationAsync").mockResolvedValue(undefined as any);
  expect(hapticsAllowed(undefined)).toBe(true);
  expect(hapticsAllowed({})).toBe(true);
  setHaptics({ haptics: "off" }); light(); success();
  expect(imp).not.toHaveBeenCalled(); expect(note).not.toHaveBeenCalled();
  setHaptics({ haptics: "on" }); light(); success(); jest.advanceTimersByTime(500);
  /* light: one tap; success: the two-tap click-clack (lib/haptics) */
  expect(imp).toHaveBeenCalledTimes(3); expect(note).not.toHaveBeenCalled();
  jest.useRealTimers();
});
