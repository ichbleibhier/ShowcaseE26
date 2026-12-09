/* TODAY'S QUIET CHECKS (lane FG): the rest-day soreness check and the weigh-in line, from the shared engine
   (index.html soreDueHTML / weighDueHTML and their handlers). The rules are the web's; this proves the phone
   asks them, at the hour, writes what the web writes, and shows one quiet row under Start. */
import { readFileSync } from "fs";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { todayStr, type State } from "@element26/core";
import { SORE_WORDS, answerSore, skipSore, todayDue } from "../src/ui/today/due";
import { DueRows, SoreSheet } from "../src/ui/today/DueRows";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const EVE = new Date(2026, 11, 9, 18, 30);   // Wednesday evening, after the default hour (18:00)
const MORN = new Date(2026, 11, 9, 9, 0);
const ago = (n: number, from = EVE) => todayStr(new Date(from.getTime() - n * 864e5));
/* the fixture's newest session, moved to two days ago: its muscles' windows (most are 48 hours) end today */
function trained(extra: any = {}): State {
  const s = JSON.parse(JSON.stringify(FX));
  const last = JSON.parse(JSON.stringify(s.sessions[s.sessions.length - 1]));
  last.id = "fg-test"; last.date = ago(2); last.startedAt = last.finishedAt = EVE.getTime() - 2 * 864e5;
  s.sessions.push(last); s.active = null; delete s.sore; delete s.soreSkip; delete s.soreBy; delete s.domsCheckTime;
  return Object.assign(s, extra);
}

describe("the soreness check", () => {
  it("is due in the evening for the muscles trained two days ago, and not before the hour", () => {
    const d = todayDue(trained(), EVE);
    expect(d.sore.length).toBeGreaterThan(0);
    expect(d.soreFirst).toBe(true);
    d.sore.forEach((x) => { expect(typeof x.name).toBe("string"); expect(x.name.length).toBeGreaterThan(0); });
    expect(todayDue(trained(), MORN).sore).toEqual([]);
  });
  it("an answer is written as the web writes it, sets the hour once, and that muscle is no longer asked", () => {
    const s0 = trained(); const before = JSON.stringify(s0);
    const g = todayDue(s0, EVE).sore[0].g;
    const r = answerSore(s0, EVE, g, 2);
    expect(JSON.stringify(s0)).toBe(before);                 // the given state is never edited
    const st: any = r.state;
    expect(st.sore[todayStr(EVE)][g]).toBe(2);
    expect(st.soreBy[todayStr(EVE)][g]).toBe("rest-day-peak");
    expect(st.domsCheckTime).toBe("18:30");
    expect(r.learned).toBe("18:30");
    expect(r.say).toMatch(/6:30 pm/);
    expect(todayDue(st, EVE).sore.map((x) => x.g)).not.toContain(g);
    const again = answerSore(st, EVE, todayDue(st, EVE).sore[0]?.g || g, 0);
    expect(again.learned).toBeNull();
    expect(again.say).toMatch(/: none$/);
  });
  it("Not now marks every due muscle as waved away for today", () => {
    const s0 = trained();
    const due = todayDue(s0, EVE).sore.map((x) => x.g);
    const s1: any = skipSore(s0, EVE);
    due.forEach((g) => expect(s1.soreSkip[todayStr(EVE)][g]).toBe(true));
    expect(todayDue(s1, EVE).sore).toEqual([]);
  });
  it("the four words are the web's", () => {
    expect(SORE_WORDS).toEqual(["none", "a little", "sore", "very sore"]);
  });
});

describe("the weigh-in line", () => {
  it("shows when a weigh-in is overdue, in the web's words; never for the very first one, nor when weight is not tracked", () => {
    const d = todayDue(trained(), EVE);                       // the fixture's last weigh-in is 17 Oct, every ~11 days
    expect(d.weigh).toEqual(expect.objectContaining({ kind: "weight", when: "6 weeks overdue" }));
    expect(d.weigh!.line).toMatch(/^Your last weigh-in was/);
    expect(todayDue(trained({ bodyLog: {} }), EVE).weigh).toBeNull();
    expect(todayDue(trained({ prefs: { ...FX.prefs, trackWeight: false } }), EVE).weigh).toBeNull();
  });
  it("a weigh-in today clears the line", () => {
    const s = trained(); (s as any).bodyLog = { ...(s as any).bodyLog, [todayStr(EVE)]: { w: 181 } };
    expect(todayDue(s, EVE).weigh).toBeNull();
  });
});

describe("on Today", () => {
  it("one quiet row; it opens the sheet; a tap answers; Not now waves it away", async () => {
    const commits: any[] = [];
    const st = trained();
    await render(<DueRows state={st} commit={(fn, m) => commits.push([fn(st), m])} now={EVE} />);
    expect(screen.getByTestId("due-weigh").props.accessibilityLabel).toMatch(/^Weigh-in, 6 weeks overdue/);
    const row = screen.getByTestId("due-sore");
    expect(row.props.accessibilityLabel).toMatch(/^How did that land\?/);
    await act(async () => { fireEvent.press(row); });
    const g = todayDue(st, EVE).sore[0].g;
    await act(async () => { fireEvent.press(screen.getByTestId("sore-" + g + "-1")); });
    expect(commits.length).toBe(1);
    expect((commits[0][0] as any).sore[todayStr(EVE)][g]).toBe(1);
    expect(commits[0][1]).toMatch(/Saved/);
    await act(async () => { fireEvent.press(screen.getByTestId("sore-skip")); });
    expect((commits[1][0] as any).soreSkip[todayStr(EVE)]).toBeTruthy();
  });
  it("renders nothing in the morning", async () => {
    await render(<DueRows state={trained({ bodyLog: {} })} commit={() => {}} now={MORN} />);
    expect(screen.queryByTestId("today-due")).toBeNull();
  });
  it("the sheet explains the hour only on the first answer", async () => {
    const rows = [{ g: "chest", name: "Chest" }];
    const { rerender } = await render(<SoreSheet open first rows={rows} onAnswer={() => {}} onSkip={() => {}} onClose={() => {}} />);
    expect(screen.getByTestId("sore-why").props.children.join("")).toMatch(/first one/);
    await rerender(<SoreSheet open first={false} rows={rows} onAnswer={() => {}} onSkip={() => {}} onClose={() => {}} />);
    expect(screen.getByTestId("sore-why").props.children.join("")).not.toMatch(/first one/);
  });
});
