/* The rest clock follows Settings > The rest clock (prefs.restClock), as the web's restClockNow:
   "down" counts from the target into signed overtime, "up" is a stopwatch. */
import { render, screen } from "@testing-library/react-native";
import { RestBar, restClockText } from "../src/app/workout";

test("restClockText: down counts to zero then into overtime with a minus; up is a stopwatch", () => {
  expect(restClockText(0, 90, true)).toEqual({ text: "1:30", over: false });
  expect(restClockText(75, 90, true)).toEqual({ text: "0:15", over: false });
  expect(restClockText(102, 90, true)).toEqual({ text: "\u22120:12", over: true });
  expect(restClockText(102, 90, false)).toEqual({ text: "1:42", over: true });
  expect(restClockText(30, 90, false)).toEqual({ text: "0:30", over: false });
});

const W = { lo: 120, hi: 180, why: "", band: "" } as any;
test("RestBar down: target is the hand override if set, else the window's low end", async () => {
  const since = Date.now() - 10_000;
  const r = await render(<RestBar since={since} w={W} name="Bench Press" down target={null} />);
  expect(screen.getByTestId("rest-clock")).toHaveTextContent(/^1:5\d$/);
  expect(screen.getByTestId("rest")).toHaveTextContent(/left, rest after Bench Press/);
  await r.rerender(<RestBar since={since} w={W} name="Bench Press" down target={150} />);
  expect(screen.getByTestId("rest-clock")).toHaveTextContent(/^2:[12]\d$/);
});

test("RestBar up: a stopwatch, no 'left'", async () => {
  await render(<RestBar since={Date.now() - 5_000} w={W} name="Row" />);
  expect(screen.getByTestId("rest-clock")).toHaveTextContent(/^0:0\d$/);
  expect(screen.getByTestId("rest")).not.toHaveTextContent(/left,/);
});
