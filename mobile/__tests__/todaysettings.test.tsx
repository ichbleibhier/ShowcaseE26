import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { cycleOf, plateLabel } from "../src/ui/today/cycle";
import { CycleStrip } from "../src/ui/today/CycleStrip";
import { unitsLine } from "../src/ui/settings/units";
import { ReportProblem } from "../src/ui/settings/ReportProblem";

const NOW = new Date(2026, 11, 7, 12);   // a Monday
const st: any = { splitId: undefined, pointer: 1, cycleDone: [0], cycleStart: NOW.getTime() - 864e5,
  sessions: [{ id: "a", date: "2026-12-06", startedAt: NOW.getTime() - 864e5, workoutId: undefined, entries: [{ sets: [{ weight: "100" }, { weight: 225 }] }] }] };

describe("cycle strip", () => {
  it("lays out the split with ticks and a footer", () => {
    const c = cycleOf(st, NOW)!;
    expect(c.plates.length).toBeGreaterThan(2);
    expect(c.line).toMatch(/^1 of \d+ done · /);
    expect(c.plates.filter((p) => p.current).length).toBe(1);
    expect(c.plates[0].done).toBe(true);
    expect(plateLabel(c.plates[0])).toMatch(/done/);
  });
  it("renders accessible plates", async () => {
    await renderRouter({ index: () => <CycleStrip state={st} now={NOW} /> });
    expect(screen.getByTestId("cycle-strip")).toBeTruthy();
    expect(screen.getByTestId("plate-0").props.accessibilityLabel).toMatch(/done/);
    expect(screen.getByTestId("cycle-line")).toBeTruthy();
  });
});
describe("units line", () => {
  it("states the unit and the converted heaviest set", () => {
    expect(unitsLine(st, "lb").says).toBe("Your heaviest logged set reads 225 lb. After a switch it would read 102.1 kg, and every other weight the same way.");
    expect(unitsLine({ sessions: [] }, "kg").heading).toBe("Shown and entered in kilos.");
    expect(unitsLine({}, "lb").says).toMatch(/^Switching changes/);
  });
  it("does not change the state", () => {
    const before = JSON.stringify(st); unitsLine(st, "lb"); expect(JSON.stringify(st)).toBe(before);
  });
});
describe("report a problem", () => {
  it("is inert without a sender: nothing is sent, text is kept", async () => {
    await renderRouter({ index: () => <ReportProblem /> });
    await fireEvent.press(screen.getByTestId("report-open"));
    await fireEvent.changeText(screen.getByTestId("report-text"), "the grade screen is blank");
    await fireEvent.press(screen.getByTestId("report-send"));
    await waitFor(() => expect(screen.getByTestId("report-msg").props.children).toMatch(/Nothing was sent/));
    expect(screen.getByTestId("report-text").props.value).toBe("the grade screen is blank");
  });
  it("asks for more text first and sends the chosen kind through a given sender", async () => {
    const onSend = jest.fn().mockResolvedValue({ ok: true });
    await renderRouter({ index: () => <ReportProblem onSend={onSend} /> });
    await fireEvent.press(screen.getByTestId("report-open"));
    await fireEvent.press(screen.getByTestId("report-send"));
    expect(onSend).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("kind-bug"));
    await fireEvent.changeText(screen.getByTestId("report-text"), "it broke here");
    await fireEvent.press(screen.getByTestId("report-send"));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith({ kind: "bug", text: "it broke here" }));
  });
});
