/* LANE RM: reminders on the phone, the logic and the notifications (expo-notifications mocked as an
   in-memory list of pending notifications). On and off, permission refused, rescheduling when the
   state changes, the 64 pending limit, and the rest alarm's notification left alone. The rules
   themselves are proved against the web in tests/specs/reminderparity.mjs. */
import { readFileSync } from "fs";

jest.mock("expo-notifications", () => {
  const pending = new Map<string, any>();
  const st = { perm: { granted: false, status: "undetermined", canAskAgain: true } as any, answer: { granted: true, status: "granted" } as any, n: 0 };
  return {
    __pending: pending, __st: st,
    getPermissionsAsync: jest.fn(async () => st.perm),
    requestPermissionsAsync: jest.fn(async () => { st.perm = st.answer; return st.answer; }),
    scheduleNotificationAsync: jest.fn(async (req: any) => { const id = req.identifier || "os-" + (++st.n); pending.set(id, { identifier: id, content: req.content, trigger: req.trigger }); return id; }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => { pending.delete(id); }),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...pending.values()]),
    cancelAllScheduledNotificationsAsync: jest.fn(async () => { pending.clear(); }),
    SchedulableTriggerInputTypes: { DATE: "date", TIME_INTERVAL: "timeInterval" },
  };
});
import { applyReminders, isOn, remindersFor, setHour, shiftHour, sleepSwitchRefusal, turnOff, turnOn, withDefaults } from "../src/ui/reminders/control";
import { resetNotifyMemo, ID_PREFIX } from "../src/ui/reminders/notify";
import { capToLimit, plannedReminders, IOS_PENDING_LIMIT } from "../src/ui/reminders/schedule";
import { scheduleRestNotice } from "../src/ui/workout/restAlarm";

const N = require("expo-notifications");
const pending: Map<string, any> = N.__pending;
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const NOW = new Date(2026, 10, 18, 7, 5).getTime();   // 07:05 local, the morning after the fixture
const ours = () => [...pending.values()].filter((n) => n.identifier.startsWith(ID_PREFIX));
const allow = () => { N.__st.perm = { granted: true, status: "granted" }; };

/* replaceState as AppState gives it: fn of the live state, stored */
function store(initial: any) {
  const box = { s: initial };
  return { box, replaceState: async (fn: (s: any) => any) => { box.s = fn(box.s); } };
}

beforeEach(() => {
  pending.clear(); kv.clear(); resetNotifyMemo();
  N.__st.perm = { granted: false, status: "undetermined", canAskAgain: true };
  N.__st.answer = { granted: true, status: "granted" };
  jest.clearAllMocks();
});

test("off by default: nothing scheduled, and nothing asked", async () => {
  expect(await isOn()).toBe(false);
  const r = await applyReminders(withDefaults(clone(FX)), NOW);
  expect(r).toEqual({ status: "off", count: 0 });
  expect(pending.size).toBe(0);
  expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
});

test("turning on asks iOS once, fills in the web's defaults and schedules what the web would", async () => {
  const { box, replaceState } = store(clone(FX));
  const r = await turnOn(replaceState, box.s, NOW);
  expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(r.status).toBe("granted");
  expect([box.s.remindAt, box.s.remindBed, box.s.remindWake]).toEqual(["18:00", true, true]);
  expect(await isOn()).toBe(true);
  const want = remindersFor(box.s, NOW).filter((x) => x.at > NOW);
  expect(want.map((x) => x.kind)).toEqual(expect.arrayContaining(["train", "bed"]));
  expect(r.count).toBe(want.length);
  const got = ours().map((n) => ({ kind: n.content.data.kind, at: n.trigger.date.getTime(), title: n.content.title, body: n.content.body }));
  expect(got).toEqual(want.slice().sort((a, b) => a.at - b.at).map((x) => ({ kind: x.kind, at: x.at, title: x.title, body: x.body })));
  ours().forEach((n) => { expect(n.trigger.type).toBe("date"); expect(n.content.data.e26).toBe("reminder"); expect(n.identifier).toBe(ID_PREFIX + n.content.data.kind); });
  /* the training one says which session is up, at 18:00 today */
  const train = ours().find((n) => n.content.data.kind === "train");
  expect(new Date(train.trigger.date).getHours()).toBe(18);
  expect(train.content.title.length).toBeGreaterThan(3);
});

test("permission refused: stays off, nothing stored or scheduled; asking again does not re-prompt", async () => {
  N.__st.answer = { granted: false, status: "denied", canAskAgain: false };
  const { box, replaceState } = store(clone(FX));
  const before = JSON.stringify(box.s);
  const r = await turnOn(replaceState, box.s, NOW);
  expect(r.status).toBe("denied");
  expect(await isOn()).toBe(false);
  expect(JSON.stringify(box.s)).toBe(before);
  expect(pending.size).toBe(0);
  const again = await turnOn(replaceState, box.s, NOW);
  expect(again.status).toBe("denied");
  expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test("permission taken away in Settings later: ours are cancelled at the next check", async () => {
  const { box, replaceState } = store(clone(FX));
  await turnOn(replaceState, box.s, NOW);
  expect(ours().length).toBeGreaterThan(0);
  N.__st.perm = { granted: false, status: "denied", canAskAgain: false };
  const r = await applyReminders(box.s, NOW + 60000);
  expect(r.status).toBe("denied");
  expect(ours().length).toBe(0);
});

test("a change to the state reschedules; the same state again changes nothing", async () => {
  const { box, replaceState } = store(clone(FX));
  await turnOn(replaceState, box.s, NOW);
  const calls = N.scheduleNotificationAsync.mock.calls.length;
  await applyReminders(box.s, NOW + 1000);
  expect(N.scheduleNotificationAsync.mock.calls.length).toBe(calls);   // identical set: left alone
  await replaceState(setHour("19:30"));
  await applyReminders(box.s, NOW + 2000);
  const train = ours().find((n) => n.content.data.kind === "train");
  expect([new Date(train.trigger.date).getHours(), new Date(train.trigger.date).getMinutes()]).toEqual([19, 30]);
  expect(ours().filter((n) => n.content.data.kind === "train").length).toBe(1);
  /* a session logged today moves it to tomorrow */
  await replaceState((s: any) => ({ ...s, sessions: s.sessions.concat([{ ...s.sessions[s.sessions.length - 1], id: "t", date: "2026-11-18" }]) }));
  await applyReminders(box.s, NOW + 3000);
  const t2 = ours().find((n) => n.content.data.kind === "train");
  expect(new Date(t2.trigger.date).getDate()).toBe(19);
  /* the training switch off: that one goes, the others stay */
  await replaceState((s: any) => ({ ...s, remindAt: null }));
  await applyReminders(box.s, NOW + 4000);
  expect(ours().some((n) => n.content.data.kind === "train")).toBe(false);
  expect(ours().some((n) => n.content.data.kind === "bed")).toBe(true);
});

test("turning off cancels every reminder and leaves the rest alarm's notification", async () => {
  allow();
  const restId = await scheduleRestNotice(90, "Bench Press");
  expect(restId).toBeTruthy();
  const { box, replaceState } = store(clone(FX));
  await turnOn(replaceState, box.s, NOW);
  expect(ours().length).toBeGreaterThan(0);
  await turnOff();
  expect(await isOn()).toBe(false);
  expect(ours().length).toBe(0);
  expect(pending.has(restId as string)).toBe(true);
  expect(N.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  /* and rescheduling never touches it either */
  await turnOn(replaceState, box.s, NOW);
  await applyReminders({ ...box.s, remindAt: "20:00" }, NOW);
  expect(pending.has(restId as string)).toBe(true);
});

test("the 64 pending limit: what else is pending counts, ours take the room left, soonest first", async () => {
  const { box, replaceState } = store(clone(FX));
  await turnOn(replaceState, box.s, NOW);
  const mine = ours().length;
  expect(mine).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < IOS_PENDING_LIMIT - 1; i++) pending.set("other-" + i, { identifier: "other-" + i, content: { data: {} }, trigger: {} });
  resetNotifyMemo();
  await applyReminders(box.s, NOW);
  expect(ours().length).toBe(1);
  expect(pending.size).toBe(IOS_PENDING_LIMIT);
  const soonest = remindersFor(box.s, NOW).filter((x) => x.at > NOW).sort((a, b) => a.at - b.at)[0];
  expect(ours()[0].content.data.kind).toBe(soonest.kind);
  for (let i = 0; i < 10; i++) pending.set("more-" + i, { identifier: "more-" + i, content: { data: {} }, trigger: {} });
  await applyReminders(box.s, NOW);
  expect(ours().length).toBe(0);
  expect(capToLimit(Array.from({ length: 80 }, (_, i) => ({ kind: "train" as const, at: 80 - i, title: "", body: "" })), 0).length).toBe(64);
});

test("nothing in the past is scheduled; sleep tracking off drops bedtime and morning", async () => {
  const { box, replaceState } = store(clone(FX));
  await turnOn(replaceState, box.s, NOW);
  ours().forEach((n) => expect(n.trigger.date.getTime()).toBeGreaterThan(NOW));
  await replaceState((s: any) => ({ ...s, prefs: { ...s.prefs, sleepPrompt: false } }));
  await applyReminders(box.s, NOW);
  expect(ours().map((n) => n.content.data.kind)).toEqual(["train", "sore", "sore2"]);
  expect(sleepSwitchRefusal(box.s, "bed")).toMatch(/Sleep tracking is off/);
});

test("the pure schedule: the switches, the hour, and the phone never plans the rest clock", () => {
  const st: any = withDefaults(clone(FX));
  st.active = { restTimer: { start: NOW, e: 0 } };
  st.prefs.restAlert = "notify";
  const facts = { trainedToday: false, trainText: { today: { title: "A", body: "a" }, tomorrow: { title: "B", body: "b" } },
    sessionName: { today: "Push A", tomorrow: "Pull A" }, doms: { checkMin: 18 * 60, today: ["chest"], tomorrow: [] } };
  const l = plannedReminders(st, { remindAt: "18:00", remindBed: true, remindWake: true }, facts, NOW);
  expect(l.some((r: any) => r.kind === "rest")).toBe(false);
  expect(l.find((r) => r.kind === "train")!.title).toBe("A");
  expect(l.find((r) => r.kind === "sore")!.title).toBe("How sore is your chest?");
  expect(l.find((r) => r.kind === "sore2")!.at - l.find((r) => r.kind === "sore")!.at).toBe(3600e3);
  expect(plannedReminders(st, { remindAt: null, remindBed: false, remindWake: false }, { ...facts, doms: { checkMin: 0, today: [], tomorrow: [] } }, NOW)).toEqual([]);
  expect([shiftHour("23:50", 15), shiftHour("00:05", -15), shiftHour(null, 0)]).toEqual(["00:05", "23:50", "18:00"]);
});
