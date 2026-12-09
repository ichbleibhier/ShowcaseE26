/* THE FIRST-RUN TOUR (lane FG): offered once by the web's rule (tourDone / tourGen, synced), five plain cards,
   Next, Back and Skip; any way out marks it done, as the web's endTour(true). */
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TOUR_GEN, TOUR_STEPS, markTourDone, tourGenSeen, tourSeen } from "../src/ui/tour/tour";
import { Tour } from "../src/ui/tour/Tour";
import { readFileSync } from "fs";
const { lint } = new Function(readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "") + "; return { lint };")();

const M = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

test("the web's generations: never seen, seen before the redesign (gen 1), seen now", () => {
  expect(tourGenSeen({} as any)).toBe(0);
  expect(tourSeen({ tourDone: true } as any)).toBe(false);          // the old boolean is generation 1
  expect(tourSeen({ tourDone: true, tourGen: 2 } as any)).toBe(true);
  const s: any = markTourDone({ sessions: [] } as any);
  expect(s).toEqual({ sessions: [], tourDone: true, tourGen: TOUR_GEN });
  expect(tourSeen(s)).toBe(true);
});
test("five cards, in plain words", () => {
  expect(TOUR_STEPS.map((s) => s.key)).toEqual(["cycle", "log", "rest", "start", "tabs"]);
  TOUR_STEPS.forEach((s: any) => { expect(lint(s.title + " " + s.text)).toEqual([]); expect(s.word).toMatch(/^[a-z]+$/); });
});
test("Next walks the cards, Back goes back, the last says Start training and finishes", async () => {
  const done = jest.fn();
  await render(<SafeAreaProvider initialMetrics={M}><Tour visible onDone={done} /></SafeAreaProvider>);
  expect(screen.getByTestId("tour-count").props.accessibilityLabel).toBe("Step 1 of 5");
  expect(screen.queryByTestId("tour-back")).toBeNull();
  for (let i = 1; i < 5; i++) await act(async () => { fireEvent.press(screen.getByTestId("tour-next")); });
  expect(screen.getByTestId("tour-step-tabs")).toBeTruthy();
  expect(screen.queryByTestId("tour-skip")).toBeNull();
  await act(async () => { fireEvent.press(screen.getByTestId("tour-back")); });
  expect(screen.getByTestId("tour-step-start")).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getByTestId("tour-next")); });
  await act(async () => { fireEvent.press(screen.getByTestId("tour-next")); });
  expect(done).toHaveBeenCalledWith(true);
});
test("Skip ends it at once", async () => {
  const done = jest.fn();
  await render(<SafeAreaProvider initialMetrics={M}><Tour visible onDone={done} /></SafeAreaProvider>);
  await act(async () => { fireEvent.press(screen.getByTestId("tour-skip")); });
  expect(done).toHaveBeenCalledWith(false);
});
