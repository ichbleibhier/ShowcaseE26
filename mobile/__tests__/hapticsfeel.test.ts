/* The app's haptic vocabulary (lib/haptics): every pattern plays when Buzz is on and is
   silent when Settings > Buzz is off. Patterns are spaced by timers. */
import * as Haptics from "expo-haptics";
import * as buzz from "../src/lib/haptics";

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());
const spies = () => ({
  imp: jest.spyOn(Haptics, "impactAsync").mockResolvedValue(undefined as any),
  note: jest.spyOn(Haptics, "notificationAsync").mockResolvedValue(undefined as any),
  sel: jest.spyOn(Haptics, "selectionAsync").mockResolvedValue(undefined as any),
});

test("each pattern plays in full when Buzz is on", () => {
  buzz.setHaptics({ haptics: "on" });
  const s = spies();
  buzz.select(); buzz.tap(); buzz.press(); buzz.success(); buzz.warn(); buzz.restUp(); buzz.record(); buzz.finish();
  jest.advanceTimersByTime(1000);
  expect(s.sel).toHaveBeenCalledTimes(1);
  // tap 1 + press 2 + success 2 + restUp 2 + record 3 + finish 5
  expect(s.imp).toHaveBeenCalledTimes(15);
  // warn + restUp's note + record's note + finish's note
  expect(s.note).toHaveBeenCalledTimes(4);
});

test("Buzz off: nothing at all, including steps of a pattern already started", () => {
  buzz.setHaptics({ haptics: "on" });
  const s = spies();
  buzz.finish();
  buzz.setHaptics({ haptics: "off" });
  buzz.select(); buzz.tap(); buzz.press(); buzz.success(); buzz.warn(); buzz.restUp(); buzz.record();
  jest.advanceTimersByTime(1000);
  expect(s.imp).toHaveBeenCalledTimes(1); // only finish's first step, before the switch
  expect(s.sel).not.toHaveBeenCalled(); expect(s.note).not.toHaveBeenCalled();
  buzz.setHaptics(undefined);
});

test("withSelect ticks, then runs the handler with its arguments", () => {
  buzz.setHaptics({});
  const s = spies(); const fn = jest.fn((x: number) => x * 2);
  expect(buzz.withSelect(fn)(21)).toBe(42);
  expect(s.sel).toHaveBeenCalledTimes(1); expect(fn).toHaveBeenCalledWith(21);
});
