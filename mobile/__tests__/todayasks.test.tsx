/* TODAY'S FOUR QUESTIONS, ON THE PHONE (lane TODAY): "was this a normal session?", "how long had you been training?",
   a week of the streak, and "want a nudge?". The rules are the shared engine's; what this proves is the phone's half:
   that each question is asked only when the engine says it is due, that each answer writes what the web's handler
   writes (and nothing else), that the web's words are still the web's, and that none of it touches the hero.

   Every case has its control: the same screen or state with the one cause removed, so a reader that always asks
   (or never asks) cannot pass both. */
import { readFileSync } from "fs";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { fireEvent as rfire, renderRouter, screen as rscreen } from "expo-router/testing-library";
import { todayStr } from "@element26/core";
import { InjuryAskSheet, PriorAskSheet, PushSheet, StreakRow } from "../src/ui/notice/Asks";
import { readPushFlags } from "../src/ui/notice/flags";
import {
  answerInjury, answerPrior, declinePrior, injuryAsk, markWeek, priorAskDue, PUSH_BODY, pushAskDue, streakChipText, streakView,
} from "../src/ui/notice/model";

jest.mock("expo-notifications", () => {
  const st = { perm: { granted: false, status: "undetermined", canAskAgain: true } as any, answer: { granted: true, status: "granted" } as any };
  return {
    __st: st,
    getPermissionsAsync: jest.fn(async () => st.perm),
    requestPermissionsAsync: jest.fn(async () => { st.perm = st.answer; return st.answer; }),
    scheduleNotificationAsync: jest.fn(async (req: any) => req.identifier),
    cancelScheduledNotificationAsync: jest.fn(async () => {}),
    getAllScheduledNotificationsAsync: jest.fn(async () => []),
    SchedulableTriggerInputTypes: { DATE: "date" },
  };
});

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const clone = () => JSON.parse(JSON.stringify(FX));
const NOW = new Date("2026-11-18T09:00:00");
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const press = async (id: string) => { await act(async () => { fireEvent.press(screen.getByTestId(id)); }); };
const box = (s: any) => { const b = { s }; return { b, commit: (fn: (x: any) => any) => { b.s = fn(b.s); } }; };
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); (require("expo-notifications") as any).__st.perm = { granted: false, status: "undetermined", canAskAgain: true }; });

describe("was this a normal session?", () => {
  it("the engine finds the session whose note mentions an injury, and the sheet says what the web says", async () => {
    const ask = injuryAsk(FX, NOW)!;
    expect(ask).toBeTruthy();
    expect(ask.date).toBe("2026-11-09");
    expect(ask.say).toBe("I had a toe injury");
    const { commit } = box(clone());
    await render(<InjuryAskSheet ask={ask} state={FX} commit={commit as any} now={NOW} onClose={() => {}} />);
    expect(screen.getByText("Was this a normal session?")).toBeTruthy();
    expect(screen.getByTestId("injury-says").props.children.join("")).toMatch(/Your note says \u201cI had a toe injury\u201d\. Element 26 has already stopped using this session to lower any of your loads/);
    expect(screen.getByText("Mark it as a session not to learn from?")).toBeTruthy();
  });
  it("yes marks the session and the day; no only records that it was asked", async () => {
    const ask = injuryAsk(FX, NOW)!;
    const yes = box(clone());
    await render(<InjuryAskSheet ask={ask} state={FX} commit={yes.commit as any} now={NOW} onClose={() => {}} />);
    await press("injury-yes");
    const s = yes.b.s.sessions.find((x: any) => x.date === "2026-11-09");
    expect(s.notRepresentative).toBe(true);
    expect(s.injuryAsked).toBe(true);
    expect(yes.b.s.dayFlags["2026-11-09"]).toMatchObject({ notRep: true, hurtAsked: true });
    expect(injuryAsk(yes.b.s, NOW)).toBeNull();            // answered, so not asked again
    const no = answerInjury(clone(), NOW, ask, false) as any;
    expect(no.dayFlags["2026-11-09"].hurtAsked).toBe(true);
    expect(no.dayFlags["2026-11-09"].notRep).toBeUndefined();
    expect(no.sessions.find((x: any) => x.date === "2026-11-09").notRepresentative).toBeFalsy();
    expect(injuryAsk(no, NOW)).toBeNull();
  });
  it("control: a note that denies an injury is not asked about, and no ask draws no sheet", async () => {
    const s = clone();
    s.sessions[s.sessions.length - 1].note = "Felt great, no pain at all";
    s.sessions.forEach((x: any) => { if (/injur/.test(x.note || "")) x.note = ""; });
    expect(injuryAsk(s, NOW)).toBeNull();
    await render(<InjuryAskSheet ask={null} state={s} commit={(() => {}) as any} now={NOW} onClose={() => {}} />);
    expect(screen.queryByTestId("injury-sheet")).toBeNull();
  });
});

describe("how long had you been training?", () => {
  const unasked = () => { const s = clone(); delete s.priorAsked; delete s.priorTrainingWeeks; return s; };
  it("is due only for someone with a log who was never asked", () => {
    expect(priorAskDue(unasked())).toBe(true);
    expect(priorAskDue(clone())).toBe(false);                                   // control: asked already
    expect(priorAskDue({ ...unasked(), sessions: [] })).toBe(false);            // control: brand new users meet it in onboarding
  });
  it("a choice stores that many weeks, records that it was asked, and says the level in the web's words", async () => {
    const { b, commit } = box(unasked());
    await render(<PriorAskSheet open state={b.s} commit={commit as any} now={NOW} onClose={() => {}} />);
    expect(screen.getByText("Before this app, how long had you been training?")).toBeTruthy();
    ["I'm new to lifting", "A year or two", "A few years", "Longer than that"].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    await press("prior-208");
    expect(b.s.priorTrainingWeeks).toBe(208);
    expect(b.s.priorAsked).toBeTruthy();
    expect(priorAskDue(b.s)).toBe(false);
    expect(answerPrior(unasked(), NOW, 0).state).toMatchObject({ priorTrainingWeeks: 0 });
    expect(answerPrior(unasked(), NOW, 416).level).not.toBe(answerPrior(unasked(), NOW, 0).level);   // the level really moves
  });
  it("rather not say is an answer, and is the engine's middle one, not zero", async () => {
    const { b, commit } = box(unasked());
    await render(<PriorAskSheet open state={b.s} commit={commit as any} now={NOW} onClose={() => {}} />);
    await press("prior-skip");
    expect(b.s.priorAsked).toBeTruthy();
    expect(b.s.priorTrainingWeeks).toBe((declinePrior(unasked(), NOW) as any).priorTrainingWeeks);
    expect(b.s.priorTrainingWeeks).toBeGreaterThan(0);
    expect(priorAskDue(b.s)).toBe(false);
  });
});

describe("a week of the streak", () => {
  const ON = new Date("2026-10-09T12:00:00");     // four weeks on target behind it
  it("the chip appears only when there is something to say, never a zero", async () => {
    const v = streakView(clone(), ON)!;
    expect(v.chip).toBe(true);
    expect(streakChipText(v)).toBe("4 weeks on target");
    await render(<StreakRow view={v} commit={(() => {}) as any} now={ON} />);
    expect(screen.getByTestId("streak-chip")).toBeTruthy();
  });
  it("control: with no run on the board there is no chip", async () => {
    const v = streakView(clone(), NOW)!;               // the weeks since are misses, so current is 0
    expect(v.current).toBe(0);
    expect(v.chip).toBe(false);
    await render(<StreakRow view={v} commit={(() => {}) as any} now={NOW} />);
    expect(screen.queryByTestId("streak-chip")).toBeNull();
  });
  it("the chip opens the strip, a week opens its reasons, and I was ill pauses that week", async () => {
    const { b, commit } = box(clone());
    await render(<StreakRow view={streakView(b.s, ON)} commit={commit as any} now={ON} />);
    await press("streak-chip");
    expect(screen.getByText("Weeks on target")).toBeTruthy();
    expect(screen.getByTestId("streak-summary").props.children).toMatch(/^4 weeks on target, your longest run yet\./);
    await press("streak-week-2026-09-07");
    expect(screen.getByText("Week of Sep 7")).toBeTruthy();
    expect(screen.getByTestId("streak-week-say").props.children).toMatch(/^Under target\. \d+ sessions? logged against \d+ the plan asks for/);
    expect(screen.queryByTestId("streak-clear")).toBeNull();              // nothing marked yet, nothing to clear
    await press("streak-ill");
    expect(b.s.streakMarks["2026-09-07"]).toBe("ill");
    expect(streakView(b.s, ON)!.weeks.find((w) => w.key === "2026-09-07")!.state).toBe("frozen");
  });
  it("marking again clears it, and a marked week offers Neither, actually", async () => {
    const marked = markWeek(clone(), ON, "2026-09-07", "away");
    const { b, commit } = box(marked);
    await render(<StreakRow view={streakView(b.s, ON)} commit={commit as any} now={ON} />);
    await press("streak-chip");
    await press("streak-week-2026-09-07");
    expect(screen.getByTestId("streak-clear")).toBeTruthy();
    await press("streak-away");                                           // the same mark again is a toggle
    expect(b.s.streakMarks["2026-09-07"]).toBeUndefined();
  });
});

describe("want a nudge?", () => {
  const base = { hasPlan: true, on: false, never: false, asked: null as string | null, blocked: false };
  it("is asked once a day, until it is turned on or refused for good", () => {
    expect(pushAskDue(base, NOW)).toBe(true);
    expect(pushAskDue({ ...base, asked: todayStr(NOW) }, NOW)).toBe(false);   // "Not today" lasts a day
    expect(pushAskDue({ ...base, asked: "2026-11-17" }, NOW)).toBe(true);
    expect(pushAskDue({ ...base, on: true }, NOW)).toBe(false);
    expect(pushAskDue({ ...base, never: true }, NOW)).toBe(false);
    expect(pushAskDue({ ...base, blocked: true }, NOW)).toBe(false);          // cannot work here, so do not ask here
    expect(pushAskDue({ ...base, hasPlan: false }, NOW)).toBe(false);
  });
  it("turn on reminders asks iOS and writes the web's defaults; the words are the web's", async () => {
    const { b, commit } = box(clone()); delete b.s.remindAt;
    const said: string[] = [];
    await render(<PushSheet open state={b.s} replaceState={async (fn) => { commit(fn); }} now={NOW} onClose={() => {}} onSay={(m) => said.push(m)} />);
    expect(screen.getByText("Want a nudge?")).toBeTruthy();
    expect(screen.getByTestId("push-says").props.children).toBe(PUSH_BODY);
    expect(PUSH_BODY).toMatch(/^Element 26 can tell you which session is up, remind you to start the sleep clock at night/);
    await press("push-yes");
    expect(b.s.remindAt).toBe("18:00");
    expect(said).toEqual(["Reminders on"]);
  });
  it("control: when iOS says no, nothing is written and the sheet says so", async () => {
    (require("expo-notifications") as any).__st.answer = { granted: false, status: "denied", canAskAgain: false };
    const { b, commit } = box(clone()); delete b.s.remindAt;
    const said: string[] = [];
    await render(<PushSheet open state={b.s} replaceState={async (fn) => { commit(fn); }} now={NOW} onClose={() => {}} onSay={(m) => said.push(m)} />);
    await press("push-yes");
    expect(b.s.remindAt).toBeUndefined();
    expect(said).toEqual(["Couldn't turn those on. Try Settings"]);
    (require("expo-notifications") as any).__st.answer = { granted: true, status: "granted" };
  });
  it("don't ask again is remembered on this phone; not today is not", async () => {
    const later = jest.fn();
    await render(<PushSheet open state={clone()} replaceState={async () => {}} now={NOW} onClose={later} onSay={() => {}} />);
    await press("push-later");
    expect(later).toHaveBeenCalled();
    expect((await readPushFlags()).never).toBe(false);
    await press("push-never");
    expect((await readPushFlags()).never).toBe(true);
  });
});

describe("the words", () => {
  it("no em dash or en dash in anything these sheets say", () => {
    for (const f of ["Asks.tsx", "model.ts"]) {
      const src = readFileSync(__dirname + "/../src/ui/notice/" + f, "utf8");
      const strings = src.split("\n").filter((l) => !/^\s*(\/\*|\*)/.test(l) && !/\/\*.*\*\/\s*$/.test(l));
      expect(strings.join("\n")).not.toMatch(/[\u2013\u2014]/);
    }
    expect(PUSH_BODY).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("on Today", () => {
  /* a quiet day: nothing else to ask first, so the question under test is the only thing that can open */
  const quiet = (extra: any = {}) => {
    const s = clone();
    const d = todayStr(new Date());
    s.active = null; s.ciAsked = d; s.sleepAsked = d; s.sleepGuard = "off"; delete s.sleepPend; delete s.deload;
    s.tourDone = true; s.tourGen = 99; s.prefs = Object.assign({}, s.prefs, { sleepPrompt: false, returnFromBreak: false });   // the fixture is a month old: no break offer either
    return Object.assign(s, extra);
  };
  const noInjury = (s: any) => { s.sessions.forEach((x: any) => { if (/injur/i.test(x.note || "")) x.note = ""; }); return s; };
  it("the injury question opens by itself, below the hero, and answering it ends the asking", async () => {
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    kv.set("e26.state", JSON.stringify(quiet()));
    await renderRouter("./src/app");
    expect(await rscreen.findByTestId("start")).toBeTruthy();
    expect(await rscreen.findByTestId("injury-sheet")).toBeTruthy();
    await act(async () => { rfire.press(rscreen.getByTestId("injury-no")); });
    expect(rscreen.queryByTestId("injury-sheet")).toBeNull();
    expect(JSON.parse(kv.get("e26.state") as string).dayFlags["2026-11-09"].hurtAsked).toBe(true);
  });
  it("control: the same day with nothing to ask opens no sheet at all", async () => {
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    kv.set("e26.native.pushask", JSON.stringify({ never: true }));
    kv.set("e26.state", JSON.stringify(noInjury(quiet())));
    await renderRouter("./src/app");
    expect(await rscreen.findByTestId("start")).toBeTruthy();
    /* wait past the 400 ms the screen holds back before asking, so "nothing opened" is a finding and not a race */
    await expect(rscreen.findByTestId("injury-sheet", {}, { timeout: 1500 })).rejects.toThrow();
    expect(rscreen.queryByTestId("injury-sheet")).toBeNull();
    expect(rscreen.queryByTestId("prior-sheet")).toBeNull();
    expect(rscreen.queryByTestId("push-sheet")).toBeNull();
  });
  it("the training age is asked when nothing else is", async () => {
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const s = noInjury(quiet()); delete s.priorAsked; delete s.priorTrainingWeeks;
    kv.set("e26.state", JSON.stringify(s));
    await renderRouter("./src/app");
    expect(await rscreen.findByTestId("prior-sheet")).toBeTruthy();
  });
});
