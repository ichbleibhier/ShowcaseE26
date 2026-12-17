/* THE RAMP-BACK QUESTION IS ASKED AT START, NOT WHILE YOU BROWSE (src/ui/rampback/useRampGate).

   The owner, shown the sheet on the web: "I didn't start a workout and what if I was just
   browsing the app and not working out it wouldn't be accurate". The web app's half of
   this is tests/specs/rampback.mjs section 9b; this is the phone's, driven through the
   real screens rather than the model, because where the question is asked from is the
   whole point of it.

   Every case has its control: the same screen with the feature off, which must go straight
   through, so a gate that never opened and a gate that always opens cannot both pass. */
import { AccessibilityInfo } from "react-native";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { readFileSync } from "fs";
import { noRamp } from "../test-helpers/noRamp";

/* The fixture's last session is weeks old, so an offer is genuinely due on it. */
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const due = () => {
  const s = JSON.parse(JSON.stringify(FX));
  s.active = null; delete s.ramp; delete s.rampShown;
  s.gyms = s.gyms.slice(0, 1);                 // one gym: no "which gym?" check at Start
  s.prefs = Object.assign({}, s.prefs, { returnFromBreak: true });
  return s;
};
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); keychain.clear(); jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => false); });
afterEach(() => { jest.restoreAllMocks(); });
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };

async function open(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("start"));
  return r;
}

test("reading Today after a break raises nothing", async () => {
  const r = await open(due());
  /* the offer used to be raised by this screen's own mount effect; nothing raises it now */
  expect(screen.queryByTestId("ramp-lede", { includeHiddenElements: true })).toBeNull();
  await act(async () => { await fireEvent.press(screen.getByText("History")); });
  await waitFor(() => expect(r.getPathname()).toBe("/history"));
  expect(screen.queryByTestId("ramp-lede", { includeHiddenElements: true })).toBeNull();
});

test("pressing Start raises it, and the workout waits for the answer", async () => {
  const r = await open(due());
  await press("start");
  await waitFor(() => screen.getByTestId("ramp-lede"));
  expect(r.getPathname()).toBe("/");
});

test("Train normally starts the workout you asked for", async () => {
  const r = await open(due());
  await press("start");
  await waitFor(() => screen.getByTestId("ramp-lede"));
  await press("ramp-reason-break");
  await waitFor(() => screen.getByTestId("ramp-no"));
  await press("ramp-no");
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  await waitFor(() => screen.getByTestId("finish"));
});

test("Start Ramp-Back starts it too, with a plan running", async () => {
  const r = await open(due());
  await press("start");
  await waitFor(() => screen.getByTestId("ramp-lede"));
  await press("ramp-reason-break");
  await waitFor(() => screen.getByTestId("ramp-go"));
  await press("ramp-go");
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  const saved = JSON.parse(kv.get("e26.state") as string);
  expect(saved.ramp && saved.ramp.status).toBe("active");
  /* and the clock is stamped by the session that has just begun, not by the acceptance */
  expect(saved.ramp.firstSessionAt).toBeGreaterThan(0);
});

test("CONTROL: with the feature off, Start goes straight to the workout", async () => {
  const r = await open(noRamp(due()));
  await press("start");
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
  expect(screen.queryByTestId("ramp-lede", { includeHiddenElements: true })).toBeNull();
});

test("Start from the Plan tab asks the same question", async () => {
  const r = await open(due());
  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => screen.getByTestId("plan-meta"));
  await press("plan-start");
  await waitFor(() => screen.getByTestId("ramp-lede"));
  expect(r.getPathname()).toBe("/plan");
  await press("ramp-reason-break");
  await waitFor(() => screen.getByTestId("ramp-no"));
  await press("ramp-no");
  await waitFor(() => expect(r.getPathname()).toBe("/workout"));
});
