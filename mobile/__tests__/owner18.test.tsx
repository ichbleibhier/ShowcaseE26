/* Owner, 18 Dec 2026: the privacy policy, What's New in the new theme, Check your records,
   the priority block (plan builder) and voice logging, on the phone. The words and the rules
   are the web's (through the engine); these check the phone's screens and wiring. Nothing ran
   on an iPhone: the voice module is native and is absent here, as it is in Expo Go. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { createEngine } from "@element26/core";
import { actFor, startOptions, voiceAvailable, ctxFor } from "../src/ui/workout/voice";
import { privacyContent, PRIVACY_URL } from "../src/ui/settings/Privacy";
import { newsContent } from "../src/ui/settings/WhatsNew";
import { pickRows, specView, stepsFor } from "../src/ui/spec/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
jest.setTimeout(60000);
beforeEach(() => { kv.clear(); keychain.clear(); });

describe("voice", () => {
  const e: any = createEngine({});
  const bb = { unit: "lb" as const, bar: 45, barbell: true };
  const t = { ei: 0, si: 1, name: "Barbell Bench Press", bwOn: 0, paired: false };
  test("the mic opens without stopping the music, with echo cancelling on", () => {
    const o: any = startOptions(true);
    expect(o.iosCategory.category).toBe("playAndRecord");
    expect(o.iosCategory.categoryOptions).toContain("mixWithOthers");
    expect(o.iosVoiceProcessingEnabled).toBe(true);
    expect(o.requiresOnDeviceRecognition).toBe(true);
    expect(o.maxAlternatives).toBeGreaterThan(1);
    expect(o.contextualStrings).toEqual(expect.arrayContaining(["reps", "RPE", "plates"]));
  });
  test("a spoken set becomes the next set, ticked", () => {
    const a = actFor(e.parseVoiceCommand("two plates and a ten for five at eight", bb), t, "lb");
    expect(a).toMatchObject({ k: "set", patch: { weight: "245", reps: "5", rpe: "8", done: true } });
  });
  test("the belt adds to bodyweight on a bodyweight lift", () => {
    const a = actFor(e.parseVoiceCommand("plus twenty for eight", { unit: "lb" }), { ...t, bwOn: 180 }, "lb");
    expect(a).toMatchObject({ k: "set", patch: { weight: "200", reps: "8" } });
  });
  test("commands and corrections", () => {
    expect(actFor(e.parseVoiceCommand("scratch that", bb), t, "lb").k).toBe("undo");
    expect(actFor(e.parseVoiceCommand("skip", bb), t, "lb").k).toBe("skip");
    expect(actFor(e.parseVoiceCommand("no, nine reps", bb), t, "lb")).toMatchObject({ k: "fix", patch: { reps: "9" } });
  });
  test("a phrase with no reps is refused with the shape that works", () => {
    const a = actFor(e.parseVoiceCommand("hello there", bb), t, "lb");
    expect(a.k).toBe("none");
    expect(a.say).toMatch(/one twenty for eight/);
  });
  test("plates only on a barbell", () => {
    expect(ctxFor(e, "Barbell Bench Press", "lb", 45).barbell).toBe(true);
    expect(ctxFor(e, "Dumbbell Curl", "lb", 45).barbell).toBe(false);
  });
  test("without the native module (Expo Go) it says so rather than crashing", () => {
    expect(voiceAvailable()).toBe(false);
  });
});

describe("words from the web", () => {
  test("the privacy policy is the web's, with no placeholder left", () => {
    const { policy, sections } = privacyContent();
    expect(sections.length).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(sections)).not.toMatch(/CONTACT\b|OWNER TO FILL/);
    expect(policy.updated).toMatch(/2026/);
    expect(PRIVACY_URL).toMatch(/privacy\.html$/);
  });
  test("What's New is the web's list", () => {
    const { news, version } = newsContent();
    expect(news.length).toBeGreaterThan(5);
    expect(version).toMatch(/^\d{4}\.\d{2}\.\d{2}\.\d+$/);
  });
});

describe("the priority block", () => {
  test("every muscle offered says why it can or cannot be picked", () => {
    const { e, A } = specView(FX);
    const rows = pickRows(e, A);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.why.length).toBeGreaterThan(3);
    expect(stepsFor(e, A, [rows[0].m])).toEqual(expect.arrayContaining(["pick", "goal", "rest", "plan", "confirm"]));
  });
});

async function boot(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("open-settings"));
  await act(async () => { await fireEvent.press(screen.getByTestId("open-settings")); });
  await waitFor(() => expect(r.getPathname()).toBe("/settings"));
  return r;
}
const press = async (id: string) => { await act(async () => { await fireEvent.press(screen.getByTestId(id)); }); };

describe("the screens", () => {
  test("Settings opens the privacy policy, What changed and Check your records", async () => {
    const st = JSON.parse(JSON.stringify(FX));
    const s0 = st.sessions.find((s: any) => s.entries && s.entries.length && s.entries[0].sets && s.entries[0].sets.length);
    s0.entries[0].sets[0].rpe = "85";
    await boot(st);
    await press("open-privacy");
    await waitFor(() => screen.getByTestId("privacy-policy"));
    expect(screen.getByText(/no tracking/i)).toBeTruthy();
    await press("page-back");
    await press("open-news");
    await waitFor(() => screen.getByTestId("whats-new"));
    expect(screen.getByText("what changed.")).toBeTruthy();
    await press("page-back");
    await press("open-records");
    await waitFor(() => screen.getByTestId("record-check"));
    await waitFor(() => screen.getAllByTestId("rc-rpe"));
    const n = screen.getAllByTestId(/^rc-(weight|reps|rpe|noreps|future|dupe)$/).length;
    await act(async () => { await fireEvent.press(screen.getAllByTestId("rc-keep")[0]); });
    await waitFor(() => expect(screen.getAllByTestId(/^rc-(weight|reps|rpe|noreps|future|dupe)$/).length).toBe(n - 1));
    expect(screen.getByTestId("rc-said")).toBeTruthy();
  });
});

describe("the priority block screen", () => {
  test("pick a muscle, walk the steps, start the block", async () => {
    kv.set("e26.state", JSON.stringify(FX));
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    await waitFor(() => screen.getByTestId("open-settings"));
    await act(async () => { require("expo-router").router.push("/priority"); });
    await waitFor(() => screen.getByTestId("spec-pick"));
    const first = screen.getAllByTestId(/^spec-pick-/)[0];
    await act(async () => { await fireEvent.press(first); });
    for (let i = 0; i < 6 && !screen.queryByTestId("spec-start"); i++) {
      await act(async () => { await fireEvent.press(screen.getByTestId("spec-next")); });
    }
    expect(screen.getByTestId("spec-start")).toBeTruthy();
    await act(async () => { await fireEvent.press(screen.getByTestId("spec-start")); });
    await waitFor(() => screen.getByTestId("spec-dash"));
    const saved = JSON.parse(kv.get("e26.state")!);
    expect(saved.spec && saved.spec.startedAt > 0 && saved.spec.muscles.length).toBe(1);
    void r;
  });
});
