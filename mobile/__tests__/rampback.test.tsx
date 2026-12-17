/* COMING BACK FROM A BREAK, ON THE PHONE. The rules are the shared engine's and are proved in
   tests/specs/rampback.mjs against the web; what this proves is the phone's half: that it reads
   the engine rather than deciding anything itself, that the offer only appears after a real break,
   that "Train normally" changes nothing at all, that accepting is the only thing that starts a
   plan, and that the paragraphs under "Why?" are still word for word the web's.

   Every case has its control: the same screen with the break removed, or the same answer given the
   other way, so a screen that always shows (or never shows) the offer cannot pass both. */
import { readFileSync } from "fs";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { todayStr } from "@element26/core";
import { RampBand, RampOfferSheet, WHY, WHY_PAPERS } from "../src/ui/rampback/RampBack";
import { rampAccept, rampCovers, rampFirstSession, rampDecline, rampEntryLine, rampNow, rampOffer, rampPreview } from "../src/ui/rampback/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-12-16T12:00:00");
const day = (back: number) => todayStr(new Date(NOW.getTime() - back * 864e5));

/* Eight sessions of one push day, the last of them `gap` days ago: a clean history to come
   back to, so the baselines are the engine's own median and not an accident of the fixture. */
const seeded = (gap: number) => {
  const s = JSON.parse(JSON.stringify(FX));
  s.sessions = [];
  for (let i = 7; i >= 0; i--) {
    s.sessions.push({
      id: "s" + i, workoutId: "pushA", date: day(gap + i * 3),
      startedAt: 0, finishedAt: 0,
      entries: [
        { name: "Smith Flat Bench Press", reps: "9-13", sets: [1, 2, 3].map(() => ({ weight: "200", reps: "10", rpe: "8", done: true })) },
        { name: "Incline Dumbbell Bench Press", reps: "11-13", sets: [1, 2, 3].map(() => ({ weight: "60", reps: "12", rpe: "8", done: true })) },
      ],
    });
  }
  s.active = null; delete s.ramp; delete s.rampShown; delete s.deload;
  s.prefs = Object.assign({}, s.prefs, { returnFromBreak: true });
  return s;
};
const commitTo = (box: { s: any }) => (fn: (x: any) => any) => { box.s = fn(box.s); };

describe("the offer", () => {
  it("arrives after a long break, and says how long it was", () => {
    const { offer } = rampOffer(seeded(30), NOW);
    expect(offer).toBeTruthy();
    expect(offer!.days).toBe(30);
    expect(offer!.tier).toBe(3);
    expect(offer!.lede).toMatch(/30 days since your last workout/);
    expect(offer!.pitch.length).toBeGreaterThan(20);
  });
  it("control: six days off is not a break, and a break already answered is not asked twice", () => {
    expect(rampOffer(seeded(6), NOW).offer).toBeNull();
    const twice = seeded(30);
    const first = rampOffer(twice, NOW).offer!;
    twice.rampShown = first.key;
    expect(rampOffer(twice, NOW).offer).toBeNull();
  });
  it("control: it stays quiet when the setting is off", async () => {
    const off = seeded(30);
    off.prefs.returnFromBreak = false;
    expect(rampOffer(off, NOW).offer).toBeNull();
  });
});

describe("the sheet", () => {
  const openIt = async (gap = 30) => {
    const box = { s: seeded(gap) };
    const offer = rampOffer(box.s, NOW).offer!;
    await render(<RampOfferSheet state={box.s} offer={offer} commit={commitTo(box) as any} now={NOW} onClose={() => {}} />);
    return { box, offer };
  };

  it("asks what kept you away, then shows what accepting would commit you to", async () => {
    await openIt();
    expect(screen.getByTestId("ramp-lede")).toBeTruthy();
    expect(screen.getByTestId("ramp-reason-break")).toBeTruthy();
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-reason-break")); });
    expect(screen.getByTestId("ramp-preview").props.children).toMatch(/week/i);
    expect(screen.getByTestId("ramp-go")).toBeTruthy();
    expect(screen.getByTestId("ramp-no")).toBeTruthy();
  });

  it("the word deload appears nowhere on it", async () => {
    await openIt();
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-reason-break")); });
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/deload/i);
  });

  it("illness takes one more step carefully and says so", async () => {
    const { box } = await openIt();
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-reason-sick")); });
    expect(screen.getByTestId("ramp-care")).toBeTruthy();
    /* One tier more careful, which is what there is to be more careful about: at a short
       break (tier 1) illness earns the lighter tier 2 plan. A long break is already ramping,
       so the engine leaves the plan alone and only the sentence above changes. */
    const short = seeded(10);
    expect(rampPreview(short, NOW, "sick", [])).not.toBe(rampPreview(short, NOW, "break", []));
    expect(rampPreview(box.s, NOW, "sick", [])).toBe(rampPreview(box.s, NOW, "break", []));
  });
  it("control: a plain break gets no care line", async () => {
    await openIt();
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-reason-break")); });
    expect(screen.queryByTestId("ramp-care")).toBeNull();
  });

  it("an injury asks what to leave alone, and picking a group leaves it out", async () => {
    const { box } = await openIt();
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-reason-injured")); });
    const chest = screen.getByTestId("ramp-group-chest");
    await act(async () => { fireEvent.press(chest); });
    expect(screen.getByTestId("ramp-group-chest").props.accessibilityState.selected).toBe(true);
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-groups-on")); });
    expect(screen.getByTestId("ramp-left-out")).toBeTruthy();
    /* and it reaches the plan, not only the screen */
    const withOut = rampAccept(box.s, NOW, "injured", ["chest"]).state as any;
    expect(withOut.ramp.excluded).toEqual(["chest"]);
    /* and it is the targets that change, not only the record of what you picked */
    expect(rampCovers(withOut, NOW, "Smith Flat Bench Press")).toBe(false);
    expect(rampCovers(rampAccept(box.s, NOW, "injured", []).state, NOW, "Smith Flat Bench Press")).toBe(true);
  });
  it("control: no group picked leaves nothing out", () => {
    const box = { s: seeded(30) };
    const plain = rampAccept(box.s, NOW, "injured", []).state as any;
    expect(plain.ramp.excluded).toEqual([]);
  });

  it("NOTHING CHANGES UNLESS YOU OPT IN: Train normally leaves every target where it was", () => {
    const before = seeded(30);
    const after = rampDecline(JSON.parse(JSON.stringify(before)), NOW, rampOffer(before, NOW).offer!.key) as any;
    expect(after.ramp).toBeUndefined();
    expect(after.program).toEqual(before.program);
    expect(after.sessions).toEqual(before.sessions);
    expect(after.rampShown).toBeTruthy();   // the only thing it writes: do not ask again for this break
  });
  it("control: saying yes does start one, and still does not touch the program or the log", () => {
    const before = seeded(30);
    const { state, started } = rampAccept(JSON.parse(JSON.stringify(before)), NOW, "break", []);
    expect(started).toBe(true);
    expect((state as any).ramp.status).toBe("active");
    expect((state as any).program).toEqual(before.program);
    expect((state as any).sessions).toEqual(before.sessions);
  });
});

describe("while a plan is running", () => {
  const running = () => rampAccept(seeded(30), NOW, "break", []).state;

  it("the band says which week it is and what the week asks for", async () => {
    const box = { s: running() };
    const plan = rampNow(box.s, NOW)!;
    expect(plan.week).toBe(1);
    expect(plan.of).toBeGreaterThan(1);
    await render(<RampBand state={box.s} commit={commitTo(box) as any} now={NOW} />);
    expect(screen.getByTestId("ramp-band-say").props.children).toBe(plan.preview);
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/deload/i);
  });
  it("control: no plan, no band", async () => {
    const box = { s: seeded(6) };
    await render(<RampBand state={box.s} commit={commitTo(box) as any} now={NOW} />);
    expect(screen.queryByTestId("ramp-band")).toBeNull();
  });

  it("the way out is one tap, and it puts the usual targets back", async () => {
    const box = { s: running() };
    await render(<RampBand state={box.s} commit={commitTo(box) as any} now={NOW} />);
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-band-options")); });
    await act(async () => { fireEvent.press(screen.getByTestId("ramp-stop")); });
    expect(rampNow(box.s, NOW)).toBeNull();
  });

  it("an exercise says what it is asking for and what it usually asks", () => {
    const st = running();
    const line = rampEntryLine(st, NOW, { name: "Smith Flat Bench Press", planWeight: 120, rampBack: { usual: 200, week: 1, of: 6 } });
    expect(line).toBeTruthy();
    expect(line!.head).toMatch(/^Ramp-Back · week 1 of 6$/);
    expect(line!.say).toMatch(/usual/);
  });
  it("control: an exercise the plan is not ramping says nothing", () => {
    expect(rampEntryLine(running(), NOW, { name: "Smith Flat Bench Press", planWeight: 200 })).toBeNull();
  });
});

describe("why ease back in", () => {
  it("the paragraphs are word for word the web's", () => {
    const html = readFileSync(__dirname + "/../../index.html", "utf8").replace(/\s+/g, " ");
    for (const p of WHY) expect(html).toContain(p.replace(/\s+/g, " "));
    expect(html.replace(/&auml;/g, "\u00e4")).toContain(WHY_PAPERS.replace(/\s+/g, " "));
  });
  it("control: a sentence the web does not have is not found", () => {
    const html = readFileSync(__dirname + "/../../index.html", "utf8").replace(/\s+/g, " ");
    expect(html).not.toContain("A break of one to three weeks costs a great deal of strength.");
  });
});

/* THE CLOCK RUNS ON SESSIONS, NOT ON THE CALENDAR (engine rmpWeek / rmpFirstSession).
   The phone stamps the first session run under a plan in AppState.begin; without that
   stamp the engine holds the plan on week one for ever, so this is the half that has to
   be proved here rather than in the web spec. */
describe("the clock", () => {
  const started = (gap: number) => {
    const s = seeded(gap);
    return rampAccept(s, NOW, "break", []).state as any;
  };
  test("a plan opens on week one and stays there until a session is run under it", () => {
    const s = started(40);
    expect(rampNow(s, NOW)!.week).toBe(1);
    /* three weeks later, with nothing logged */
    const later = new Date(NOW.getTime() + 21 * 864e5);
    expect(s.ramp.firstSessionAt).toBeUndefined();
    expect(rampNow(s, later)!.week).toBe(1);
  });
  test("the first session under it starts the clock", () => {
    const s = started(40);
    const stamped = rampFirstSession(s, NOW) as any;
    expect(stamped).not.toBeNull();
    expect(stamped.ramp.firstSessionAt).toBeGreaterThan(0);
    const later = new Date(NOW.getTime() + 14 * 864e5);
    expect(rampNow(stamped, later)!.week).toBe(3);
  });
  test("CONTROL: it is stamped once, and never without a plan", () => {
    const s = started(40);
    const first = rampFirstSession(s, NOW) as any;
    expect(rampFirstSession(first, NOW)).toBeNull();
    expect(rampFirstSession(seeded(40), NOW)).toBeNull();
  });
});
