/* LANE G: THE FIRST RUN ON THE PHONE, END TO END UNDER JEST.

   The router here is the app's own screens with the two lines the lead adds to
   app/_layout.tsx (handoff/lanes/G.md): an "onboarding" route that is the only screen while
   AppState.onboarding is true, and the tabs etc. only once it is false. Everything else is
   the real code: AppState, storage, the welcome screen, Today, the engine. fetch is mocked;
   no real account is made. Not a device test.

   The plan's equality with the web's is tests/specs/onboardparity.mjs (the real web app
   against flow.ts); here: the screens drive flow.ts and store exactly what it builds. */
import { readFileSync } from "fs";
import { Stack } from "expo-router";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { AppProvider, useApp } from "../src/state/AppState";
import Welcome from "../src/app/welcome";
import TabsLayout from "../src/app/(tabs)/_layout";
import Today from "../src/app/(tabs)/index";
import History from "../src/app/(tabs)/history";
import Plan from "../src/app/(tabs)/plan";
import Research from "../src/app/(tabs)/research";
import Settings from "../src/app/(tabs)/settings";
import Onboarding from "../src/ui/onboarding/Onboarding";
import { build, freshAnswers, setUnits, workState } from "../src/ui/onboarding/flow";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint, around } = new Function(src + "; return { lint, around };")();
const NEW = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef", name: "Sam" };
jest.setTimeout(30000);

let remote: any = null;
beforeEach(() => {
  kv.clear(); keychain.clear(); remote = null;
  global.fetch = jest.fn(async (url: any, init: any = {}) => {
    const u = String(url);
    const ok = (j: any) => ({ ok: true, status: 200, json: async () => j });
    if (u.endsWith("/account") && init.method === "POST") return ok(NEW);
    if (u.endsWith("/session")) return ok({ name: "Sam" });
    if (u.endsWith("/data") && !init.method) return ok({ savedAt: remote ? 99 : 0, data: remote });
    return ok({ ok: true });
  }) as any;
});

/* app/_layout.tsx's Gate with the lead's two changes (marked) */
function Gate() {
  const { mode, onboarding } = useApp();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={mode !== "ready"}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      {/* LEAD ADDS: the first run, while it is due */}
      <Stack.Protected guard={mode === "ready" && onboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      {/* LEAD CHANGES: `&& !onboarding` */}
      <Stack.Protected guard={mode === "ready" && !onboarding}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}
const Root = () => <AppProvider><Gate /></AppProvider>;
const tree = () => renderRouter({
  _layout: Root, welcome: Welcome, onboarding: () => <Onboarding />,
  "(tabs)/_layout": TabsLayout, "(tabs)/index": Today, "(tabs)/history": History, "(tabs)/plan": Plan,
  "(tabs)/research": Research, "(tabs)/settings": Settings,
});
const stored = () => JSON.parse(kv.get("e26.state") || "{}");
const words = (): string => {
  const out: string[] = [];
  const walk = (n: any) => {
    if (n == null) return;
    if (typeof n === "string") { out.push(n); return; }
    if (Array.isArray(n)) { n.forEach(walk); return; }
    const p = n.props || {};
    ["accessibilityLabel", "accessibilityHint", "placeholder"].forEach((k) => typeof p[k] === "string" && out.push(p[k]));
    walk(n.children);
  };
  walk(screen.toJSON());
  return out.join("\n");
};
const clean = (name: string) => {
  const t = words();
  expect({ screen: name, found: lint(t).map((f: any) => `[${f.rule}] ${around(t, f.at, 40)}`) }).toEqual({ screen: name, found: [] });
};
const press = async (el: any) => { await act(async () => { await fireEvent.press(el); }); };

test("phone only: pounds or kilos, Build me a plan, eight questions, the preview, Use this plan, then Today", async () => {
  const r = await tree();
  await waitFor(() => screen.getByText("Use on this phone only"));
  await press(screen.getByText("Use on this phone only"));
  /* the first run, not the tabs */
  await waitFor(() => screen.getByText("Pounds or kilos?"));
  expect(r.getPathname()).toBe("/onboarding");
  expect(screen.queryByTestId("today-day")).toBeNull();
  clean("units");
  expect(screen.getByTestId("ob-units-lb").props.accessibilityState).toEqual({ selected: true });
  await press(screen.getByTestId("ob-units-kg"));
  await waitFor(() => expect(screen.getByTestId("ob-units-kg").props.accessibilityState).toEqual({ selected: true }));
  expect(stored().prefs.units).toBe("kg");
  await press(screen.getByTestId("ob-units-go"));
  await waitFor(() => screen.getByText("Bring in your plan"));
  clean("bring in your plan");
  await press(screen.getByTestId("ob-build"));
  await waitFor(() => screen.getByText("Question 1 of 8"));
  const heads: string[] = [];
  for (let i = 0; i < 8; i++) {
    await waitFor(() => screen.getByText(`Question ${i + 1} of 8`));
    heads.push(screen.getByRole("header").props.children);
    clean("question " + (i + 1));
    await press(screen.getByTestId("bld-next"));
  }
  expect(heads[0]).toBe("What are you training for?");
  expect(heads[7]).toBe("Starting loads, if you want them");
  /* the preview: nothing saved yet */
  await waitFor(() => screen.getByText("Upper / Lower, 4 days a week"));
  clean("preview");
  expect(screen.getByText("Sets a week, against your targets")).toBeTruthy();
  expect(stored().setup).toBeFalsy();
  expect(stored().program).toBeUndefined();
  await press(screen.getByTestId("bld-adopt"));
  /* the plan is in, the cycle starts today at day one, and Today is on screen */
  await waitFor(() => screen.getByTestId("today-day"));
  expect(r.getPathname()).toBe("/");
  const s = stored();
  expect(s.setup).toMatchObject({ name: "Me", goal: "muscle", gear: "full", level: "intermediate" });
  expect(s.builtPlan.report.splitId).toBe("ul4");
  expect(s.pointer).toBe(0);
  expect(s.cycleDone).toEqual([]);
  expect(Math.abs(s.cycleStart - Date.now())).toBeLessThan(60000);
  expect(s.prefs.units).toBe("kg");
  expect(s.planLog.slice(-1)[0].kind).toBe("built");
  /* what flow.ts builds for the same answers (the web's, by onboardparity) */
  const want = build(workState(setUnits({}, "kg"), Date.now()), freshAnswers(), Date.now()).built;
  expect(s.program).toEqual(want.program);
  expect(s.customSplit).toEqual(want.split);
  expect(screen.getByTestId("today-day")).toHaveTextContent("Upper A");
});

test("creating an account: the ID and key first, then pounds or kilos", async () => {
  const r = await tree();
  await waitFor(() => screen.getByText("Create an account"));
  await press(screen.getByText("Create an account"));
  await act(async () => { await fireEvent.changeText(screen.getByLabelText("Name"), "Sam"); });
  await press(screen.getByText("Create"));
  await waitFor(() => screen.getByText(NEW.key));
  expect(r.getPathname()).toBe("/welcome");
  await press(screen.getByTestId("made-continue"));
  await waitFor(() => screen.getByText("Pounds or kilos?"));
  expect(screen.queryByText(NEW.key)).toBeNull();
  expect(r.getPathname()).toBe("/onboarding");
  /* signed in, and the account line on the plan step says where importing is */
  await press(screen.getByTestId("ob-units-go"));
  await waitFor(() => screen.getByText(/signed in to this account/));
  expect(stored().prefs).toEqual({ units: "lb" });
});

test("signing in to an empty account goes to the plan step (no units, as on the web); one with a plan goes to Today", async () => {
  const r = await tree();
  await waitFor(() => screen.getByTestId("go-signin"));
  await press(screen.getByTestId("go-signin"));
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-id"), NEW.id); });
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-key"), NEW.key); });
  await press(screen.getByTestId("do-signin"));
  await waitFor(() => screen.getByText("Bring in your plan"));
  expect(screen.queryByText("Pounds or kilos?")).toBeNull();
  expect(r.getPathname()).toBe("/onboarding");
});

test("an account with a plan and history skips the first run", async () => {
  remote = FX;
  const r = await tree();
  await waitFor(() => screen.getByTestId("go-signin"));
  await press(screen.getByTestId("go-signin"));
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-id"), NEW.id); });
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-key"), NEW.key); });
  await press(screen.getByTestId("do-signin"));
  await waitFor(() => screen.getByTestId("today-day"));
  expect(r.getPathname()).toBe("/");
  expect(screen.queryByText("Bring in your plan")).toBeNull();
});

test("reopening part way through comes back to the first run, at the plan step", async () => {
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  kv.set("e26.state", JSON.stringify({ prefs: { units: "kg" } }));
  const r = await tree();
  await waitFor(() => screen.getByText("Bring in your plan"));
  expect(r.getPathname()).toBe("/onboarding");
  expect(screen.queryByText("Pounds or kilos?")).toBeNull();
});

describe("the builder's taps behave as the web's", () => {
  const open = async () => {
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await tree();
    await waitFor(() => screen.getByTestId("ob-build"));
    await press(screen.getByTestId("ob-build"));
    await waitFor(() => screen.getByText("Question 1 of 8"));
    return r;
  };
  const toQuestion = async (n: number) => { for (let i = 1; i < n; i++) await press(screen.getByTestId("bld-next")); await waitFor(() => screen.getByText(`Question ${n} of 8`)); };

  it("options are radios with their state; Skip keeps what is selected; Back goes back", async () => {
    await open();
    const strength = screen.getByTestId("opt-goal-strength");
    expect(strength.props.accessibilityRole).toBe("radio");
    expect(screen.getByTestId("opt-goal-muscle").props.accessibilityState).toEqual({ selected: true });
    await press(strength);
    expect(screen.getByTestId("opt-goal-strength").props.accessibilityState).toEqual({ selected: true });
    await press(screen.getByText("Skip: build it for muscle"));
    await waitFor(() => screen.getByText("Question 2 of 8"));
    await press(screen.getByTestId("bld-back"));
    await waitFor(() => screen.getByText("Question 1 of 8"));
    /* the web's Skip does not clear the answer: it is still "Get stronger" */
    expect(screen.getByTestId("opt-goal-strength").props.accessibilityState).toEqual({ selected: true });
    expect(screen.queryByTestId("bld-back")).toBeNull();
  });

  it("two muscles at most, with the web's words; protect areas are checkboxes", async () => {
    await open();
    await toQuestion(7);
    await press(screen.getByTestId("opt-priority-chest"));
    await press(screen.getByTestId("opt-priority-lats"));
    await press(screen.getByTestId("opt-priority-quads"));
    expect(screen.getByRole("alert")).toHaveTextContent("Two is the limit. Pushing everything at once means nothing gets extra");
    expect(screen.getByTestId("opt-priority-quads").props.accessibilityState).toEqual({ checked: false });
    expect(screen.getByTestId("opt-priority-chest").props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId("opt-priority-chest").props.accessibilityLabel).toBe("Chest, Chosen");
    expect(screen.getByTestId("opt-protect-knee").props.accessibilityRole).toBe("checkbox");
  });

  it("the bodyweight box is read on Build it, in the unit chosen; ✕ goes back with nothing saved", async () => {
    await open();
    await toQuestion(8);
    expect(screen.getByText("Bodyweight (lb)")).toBeTruthy();
    await act(async () => { await fireEvent.changeText(screen.getByTestId("bld-bw"), "180"); });
    await press(screen.getByText("Build it"));
    await waitFor(() => screen.getByText("Upper / Lower, 4 days a week"));
    await press(screen.getByTestId("bld-change"));
    await waitFor(() => screen.getByText("Question 8 of 8"));
    /* drawn again from the answers: it was read */
    expect(screen.getByTestId("bld-bw").props.value).toBe("180");
    await press(screen.getByTestId("bld-close"));
    await waitFor(() => screen.getByText("Bring in your plan"));
    expect(stored().setup).toBeFalsy();
    expect(stored().builtPlan).toBeUndefined();
  });

  it("a tight budget asks its question; answering it rebuilds the plan shown", async () => {
    await open();
    await toQuestion(4);
    await press(screen.getByTestId("opt-days-5"));
    await press(screen.getByTestId("bld-next"));
    await press(screen.getByTestId("opt-minutes-30"));
    for (let i = 5; i <= 8; i++) await press(screen.getByTestId("bld-next"));
    await waitFor(() => screen.getByText("This plan needs a decision from you"));
    clean("preview with the choice");
    const keep = screen.getByText("Keep 30 minutes");
    expect(keep).toBeTruthy();
    const title0 = screen.getByRole("header", { name: /days a week/ }).props.children;
    await press(screen.getByText("Add a training day"));
    await waitFor(() => expect(screen.getByRole("header", { name: /days a week/ }).props.children).not.toBe(title0));
    expect(screen.getByText("Push / Pull / Legs ×2, 6 days a week")).toBeTruthy();
    /* the question stays, with the new answer on */
    expect(screen.getByText("Keep 30 minutes")).toBeTruthy();
    await press(screen.getByTestId("bld-adopt"));
    await waitFor(() => screen.getByTestId("today-day"));
    expect(stored().builtPlan.report.splitId).toBe("ppl6");
  });
});

