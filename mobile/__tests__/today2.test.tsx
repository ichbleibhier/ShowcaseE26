/* TODAY, REST AND CHECK-INS (lane B): the rest-day, skip, sleep and energy rules run through the
   shared engine on a copy of the state; the sheets and the rest-day screen show the web's words.
   Parity of the rules themselves is tests/specs/restparity.mjs. Nothing ran on an iPhone. */
import { readFileSync } from "fs";
import { Alert } from "react-native";
import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { todayStr } from "@element26/core";
import {
  cancelSleep, dontAskAtNight, energyDue, energyWord, goodNight, logEnergy, morningDue, nightOf, notYet, releaseRest, releaseSkip,
  restToday, saveMorning, sleepNow, takeRest, takeSkip, trainInstead, wokeFromHm,
} from "../src/ui/today/rest";
import { EnergySheet, MorningSheet, SleepRunningSheet, SleepSheet } from "../src/ui/today/CheckIns";
import { RestDay, TakeRest } from "../src/ui/today/RestDay";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date(2026, 11, 7, 9, 30);   // Monday, 09:30
const D = todayStr(NOW);
const base = (extra: any = {}) => {
  const s = JSON.parse(JSON.stringify(FX));
  s.sessions = []; s.active = null; s.restDays = []; s.restLog = []; s.skipLog = []; s.checkins = {};
  s.cycleStart = NOW.getTime() - 3 * 864e5;
  s.prefs = Object.assign({}, s.prefs, { restMode: "floating" }, extra.prefs || {});
  return Object.assign(s, extra, { prefs: s.prefs });
};

describe("rest rules", () => {
  it("takes a rest, refuses a second, and gives the credit back", () => {
    const s0 = base();
    const v0 = restToday(s0, NOW);
    expect(v0.floats).toBe(true);
    expect(v0.restToday).toBe(false);
    const s1 = takeRest(s0, NOW)!;
    expect(s1).toBeTruthy();
    expect((s1 as any).restDays).toContain(D);
    expect(restToday(s1, NOW).restToday).toBe(true);
    expect(restToday(s1, NOW).takenToday).toBe(true);
    expect(takeRest(s1, NOW)).toBeNull();
    const s2: any = releaseRest(s1, NOW, true);
    expect(s2.restDays).not.toContain(D);
    expect(s2.restLog).not.toContain(D);
    expect(s2.restDeleted).toContain(D);
    expect(restToday(s2, NOW).restToday).toBe(false);
  });
  it("never edits the state it was given", () => {
    const s0 = base(); const before = JSON.stringify(s0);
    takeRest(s0, NOW); releaseRest(s0, NOW); restToday(s0, NOW); takeSkip(s0, NOW, D);
    expect(JSON.stringify(s0)).toBe(before);
  });
  it("can free a credit and keep the day in the log", () => {
    const s1 = takeRest(base(), NOW)!;
    const s2: any = releaseRest(s1, NOW, false);
    expect(s2.restDays).not.toContain(D);
    expect(s2.restLog).toContain(D);
  });
  it("skips a day and takes the skip back", () => {
    const y = todayStr(new Date(NOW.getTime() - 864e5));
    const s1: any = takeSkip(base(), NOW, y)!;
    expect(s1.skipLog).toEqual([y]);
    expect(takeSkip(s1, NOW, y)).toBeNull();
    expect(restToday(s1, NOW).missed).toEqual([y]);
    const s2: any = releaseSkip(s1, NOW, y);
    expect(s2.skipLog).toEqual([]);
    expect(s2.restDeleted).toContain(y);
  });
  it("train instead puts today on the tombstone list", () => {
    expect((trainInstead(base(), NOW) as any).restDeleted).toContain(D);
  });
});

describe("sleep and energy rules", () => {
  it("the night window runs from the sleep time to 04:00, unless turned off", () => {
    expect(sleepNow(base(), new Date(2026, 11, 7, 23, 0))).toBe(true);
    expect(sleepNow(base(), new Date(2026, 11, 7, 3, 0))).toBe(true);
    expect(sleepNow(base(), new Date(2026, 11, 7, 12, 0))).toBe(false);
    expect(sleepNow(base({ prefs: { sleepPrompt: false } }), new Date(2026, 11, 7, 23, 0))).toBe(false);
  });
  it("good night starts the clock; not yet and off are remembered; cancel drops it", () => {
    const s1: any = goodNight(base(), NOW);
    expect(s1.sleepPend).toEqual({ startedAt: NOW.getTime(), date: D });
    expect((cancelSleep(s1) as any).sleepPend).toBeUndefined();
    expect((notYet(base(), NOW) as any).sleepAsked).toBe(D);
    expect((dontAskAtNight(base()) as any).prefs.sleepPrompt).toBe(false);
  });
  it("the morning sheet is due after a real night, or on a first open before noon", () => {
    const night = goodNight(base(), new Date(NOW.getTime() - 8 * 3600e3));
    expect(morningDue(night, NOW).kind).toBe("clock");
    expect(morningDue(goodNight(base(), new Date(NOW.getTime() - 3600e3)), NOW).kind).toBe("none");
    expect(morningDue(goodNight(base(), new Date(NOW.getTime() - 20 * 3600e3)), NOW).kind).toBe("drop");
    expect(morningDue(base(), NOW).kind).toBe("open");
    expect(morningDue(base(), new Date(2026, 11, 7, 15)).kind).toBe("none");
    expect(morningDue(base({ ciAsked: D }), NOW).kind).toBe("none");
  });
  it("saves the night as the web does, and refuses a wake before bed", () => {
    const bed = NOW.getTime() - 8 * 3600e3;
    const r = saveMorning(goodNight(base(), new Date(bed)), NOW, NOW.getTime(), bed, "")!;
    const rec = (r.state as any).checkins[D];
    expect(rec).toEqual({ wokeAt: NOW.getTime(), bedAt: bed, sleep: "8" });
    expect((r.state as any).sleepPend).toBeUndefined();
    expect(saveMorning(base(), NOW, bed - 1000, bed, "")).toBeNull();
    expect(nightOf(null, "23:00", NOW.getTime()).hours).toBeCloseTo(10.5);
    expect(wokeFromHm("23:00", NOW)).toBe(NOW.getTime());
  });
  it("energy is due until it is answered, stored on the web's scale", () => {
    expect(energyDue(base(), NOW)).toBe(true);
    const s: any = logEnergy(base(), NOW, 8);
    expect(s.checkins[D].energy).toBe("8");
    expect(energyDue(s, NOW)).toBe(false);
    expect(energyWord(8)).toBe("Good");
    expect(energyWord(2)).toBe("Running on empty");
  });
});

describe("sheets and the rest screen", () => {
  const commit = jest.fn();
  beforeEach(() => commit.mockClear());
  it("the night sheet has the web's three answers", async () => {
    let open = true;
    await renderRouter({ index: () => <SleepSheet open={open} onClose={() => { open = false; }} commit={commit} now={NOW} /> });
    expect(screen.getByText("turning in?")).toBeTruthy();
    expect(screen.getByText(/times the night for you/)).toBeTruthy();
    expect(screen.getByLabelText("Not yet")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("sleep-go"));
    expect(commit).toHaveBeenCalledTimes(1);
    const next: any = commit.mock.calls[0][0]({});
    expect(next.sleepPend.startedAt).toBe(NOW.getTime());
  });
  it("the running sheet can cancel the clock", async () => {
    await renderRouter({ index: () => <SleepRunningSheet open onClose={() => {}} commit={commit} startedAt={NOW.getTime() - 3 * 3600e3} now={NOW} /> });
    expect(screen.getByText("asleep since")).toBeTruthy();
    expect(screen.getByText(/3h so far/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("I'm not asleep, cancel it"));
    expect((commit.mock.calls[0][0]({ sleepPend: { startedAt: 1 } }) as any).sleepPend).toBeUndefined();
  });
  it("the morning sheet saves the night from the clock", async () => {
    const bed = NOW.getTime() - 8 * 3600e3;
    await renderRouter({ index: () => <MorningSheet open onClose={() => {}} commit={commit} pend={bed} now={NOW} /> });
    expect(screen.getByText("you woke up at")).toBeTruthy();
    expect(screen.getByTestId("morning-say").props.children).toMatch(/8h 00m of sleep/);
    await fireEvent.press(screen.getByTestId("morning-save"));
    const next: any = commit.mock.calls[0][0](goodNight({}, new Date(bed)));
    expect(next.checkins[D].sleep).toBe("8");
  });
  it("the energy sheet offers five words and Skip", async () => {
    const done = jest.fn();
    await renderRouter({ index: () => <EnergySheet open onDone={done} commit={commit} now={NOW} /> });
    for (const w of ["Empty", "Low", "OK", "Good", "Great"]) expect(screen.getByLabelText(w)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Good"));
    expect((commit.mock.calls[0][0]({}) as any).checkins[D].energy).toBe("8");
    expect(done).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText("Skip"));
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("a taken rest day shows the rest screen and can be cancelled after a confirm", async () => {
    const s = takeRest(base(), NOW)!;
    const v = restToday(s, NOW);
    jest.spyOn(Alert, "alert").mockImplementation((_t, _m, b) => { (b || [])[(b || []).length - 1].onPress!(); });
    await renderRouter({ index: () => <RestDay state={s} view={v} commit={commit} now={NOW} onTrain={() => {}} dismissed={false} onKeep={() => {}} /> });
    expect(screen.getByTestId("rest-title")).toBeTruthy();
    expect(screen.getByTestId("rest-say").props.children).toMatch(/Nothing to do today\.$/);
    expect(screen.getByTestId("rest-body").props.children).toMatch(/Recovery is where the growth happens\./);
    await fireEvent.press(screen.getByTestId("rest-cancel"));
    expect((commit.mock.calls[0][0](s) as any).restDays).not.toContain(D);
  });
  it("offers a rest only where rests float, with the web's confirm", async () => {
    const s = base(); const v = restToday(s, NOW);
    const seen: string[] = [];
    jest.spyOn(Alert, "alert").mockImplementation((t, m, b) => { seen.push(t + "|" + m); (b || [])[(b || []).length - 1].onPress!(); });
    await renderRouter({ index: () => <TakeRest view={v} commit={commit} now={NOW} blocked={false} /> });
    await fireEvent.press(screen.getByTestId("rest-take"));
    expect(seen[0]).toMatch(/^Take today as a rest day\?\|You get \d per cycle, and this would be 1 of \d\.$/);
    expect((commit.mock.calls[0][0](s) as any).restDays).toContain(D);
    const fixed = restToday(base({ prefs: { restMode: "fixed" } }), NOW);
    await renderRouter({ index: () => <TakeRest view={fixed} commit={commit} now={NOW} blocked={false} /> });
    expect(screen.queryByTestId("rest-take")).toBeNull();
  });
});

describe("the Today tab", () => {
  const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
  const REAL = new Date();
  const D2 = todayStr(REAL);
  const mk = (extra: any) => { const s = base(extra); s.cycleStart = REAL.getTime() - 3 * 864e5; return s; };
  beforeEach(() => { kv.clear(); kv.set("e26.native.meta", JSON.stringify({ localOnly: true })); jest.setTimeout(30000); });
  it("shows the rest-day screen when a rest is taken today, and no Start button", async () => {
    const s: any = takeRest(mk({ ciAsked: D2, sleepAsked: D2 }), REAL)!;
    kv.set("e26.state", JSON.stringify(s));
    await renderRouter("./src/app");
    expect(await screen.findByTestId("rest-title")).toBeTruthy();
    expect(screen.queryByTestId("start")).toBeNull();
  });
  it("asks about energy on the card, never in the way of Start, and logs it", async () => {
    kv.set("e26.state", JSON.stringify(mk({ ciAsked: D2, sleepAsked: D2 })));
    await renderRouter("./src/app");
    expect(await screen.findByTestId("start")).toBeTruthy();
    await fireEvent.press(await screen.findByLabelText("Good"));
    await waitFor(() => expect(JSON.parse(kv.get("e26.state")!).checkins[D2].energy).toBe("8"));
    expect(screen.queryByLabelText("Good")).toBeNull();
  });
});
