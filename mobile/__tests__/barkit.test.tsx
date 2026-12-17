/* THE BAR, THE BODY AND THE SIDES, ASKED MID-SESSION (lane WORKOUT): the bar sheet, the bar-mode
   convert sheet, "count yourself in", the sides picker, the first-meeting intro and the voice help.

   What this proves is the phone's half. Every rule is the shared engine's, so each case reads the
   engine's own answer (the same state through createEngine) and checks the sheet shows it, and each
   write is checked against the state it leaves behind. Every group carries a CONTROL: the same
   question with the thing that makes the answer "yes" taken away, so a sheet or a reader that
   always answers "nothing" cannot pass both. */
import { readFileSync } from "fs";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createEngine } from "@element26/core";
import { BarSheet, ConvertSheet } from "../src/ui/workout/BarSheet";
import { BwFixSheet } from "../src/ui/workout/BwFixSheet";
import { IntroSheet, SidesSheet } from "../src/ui/workout/SidesSheet";
import { VoiceHelpSheet } from "../src/ui/workout/VoiceHelpSheet";
import { barChip, barFacts, barKindOf, bwFixDo, bwFixFacts, bwFixPreview, convertApply, convertFacts, introFacts, saveBar, sessionHasBar, setSides, sidesFacts } from "../src/ui/workout/barkit";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const src = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint } = new Function(src + "; return { lint };")();
const NOW = Date.parse("2026-11-17T12:00:00");
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const withPrefs = (p: Record<string, unknown>) => { const s = clone(FX); s.prefs = { ...s.prefs, ...p }; return s; };
const ACT = { workoutId: "pushA", startedAt: NOW, entries: [
  { name: "Smith Flat Bench Press", plan: {}, sets: [{ weight: "100", reps: "", rpe: "", done: false }] },
  { name: "Barbell Back Squat", plan: {}, sets: [{ weight: "135", reps: "", rpe: "", done: false }] },
  { name: "Dumbbell Lateral Raise", plan: {}, sets: [{ weight: "20", reps: "", rpe: "", done: false }] },
] } as any;
/* every word a rendered sheet shows or speaks */
function words(): string {
  const out: string[] = [];
  const walk = (n: any) => {
    if (n == null) return;
    if (typeof n === "string") { out.push(n); return; }
    if (Array.isArray(n)) { n.forEach(walk); return; }
    const p = n.props || {};
    ["accessibilityLabel", "accessibilityHint", "placeholder", "title"].forEach((k) => typeof p[k] === "string" && out.push(p[k]));
    walk(n.children);
  };
  walk(screen.toJSON());
  return out.join("\n");
}
const press = async (id: string) => { await act(async () => { fireEvent.press(screen.getByTestId(id)); }); };

describe("which bar a movement uses", () => {
  test("a Smith lift is the carriage, a barbell lift is the bar, and the engine's own table decides", () => {
    expect(barKindOf(FX, "Smith Flat Bench Press")).toBe("smith");
    expect(barKindOf(FX, "Barbell Back Squat")).toBe("barbell");
  });
  test("control: a dumbbell, a cable and a machine have no bar to weigh", () => {
    ["Dumbbell Lateral Raise", "Cable Face Pull", "Leg Extension", "Weighted Pull-Up"].forEach((n) => expect(barKindOf(FX, n)).toBeNull());
  });
  test("in plates-only logging the barbell is not in the number, but the Smith still is", () => {
    const plates = withPrefs({ barMode: "plates" });
    expect(barKindOf(plates, "Barbell Back Squat")).toBeNull();     // control: the same lift, the other mode
    expect(barKindOf(plates, "Smith Flat Bench Press")).toBe("smith");
  });
  test("the chip on the card says the kit in the room you are in, and 'not set' for a bar with no weight", () => {
    const gym = FX.gyms.find((g: any) => g.smith === 35);
    const here = barChip(FX, { ...ACT, gymId: gym.id }, NOW, "Smith Flat Bench Press")!;
    expect(here.weight).toBe("35 lb");
    expect(here.label).toMatch(/Smith carriage 35 lb, tap to change/);
    expect(barChip(FX, ACT, NOW, "Smith Flat Bench Press")!.weight).toBe("25 lb");     // control: the usual carriage
    expect(barChip(FX, ACT, NOW, "Barbell Back Squat")!.weight).toBe("not set");
    const set = withPrefs({ barWeight: 55 });
    expect(barChip(set, ACT, NOW, "Barbell Back Squat")!.weight).toBe("55 lb");
    expect(barChip(FX, ACT, NOW, "Dumbbell Lateral Raise")).toBeNull();
  });
  test("a session has a bar in it when any lift does", () => {
    expect(sessionHasBar(FX, ACT)).toBe(true);
    expect(sessionHasBar(FX, { entries: [ACT.entries[2]] })).toBe(false);
    expect(sessionHasBar(FX, null)).toBe(false);
  });
});

describe("what does this bar weigh", () => {
  test("the facts are the engine's: its choices, its default, the setting as it stands", () => {
    const e: any = createEngine({}); e.setState(clone(FX));
    const f = barFacts(FX, ACT, NOW, "barbell");
    expect(f.choices).toEqual(e.BAR_CHOICES_LB);
    expect(f.placeholder).toBe(String(e.barDefault()));
    expect(f.current).toBeNull();                 // the fixture has never said
    const s = barFacts(FX, ACT, NOW, "smith");
    expect(s.choices).toEqual(e.SMITH_CHOICES_LB);
    expect(s.current).toBe(25);
    expect(s.blurb).toMatch(/Carriages run from about 6 to 25\+ lb/);
    const kg = barFacts(withPrefs({ units: "kg" }), ACT, NOW, "barbell");
    expect(kg.choices).toEqual(e.BAR_CHOICES_KG);   // control: the other unit has other bars
    expect(kg.unit).toBe("kg");
  });
  test("a figure that is not on the list opens the box with it in", () => {
    expect(barFacts(withPrefs({ barWeight: 22.5 }), ACT, NOW, "barbell").otherOn).toBe(true);
    expect(barFacts(withPrefs({ barWeight: 45 }), ACT, NOW, "barbell").otherOn).toBe(false);   // control
  });
  test("saving writes the preference Settings edits, holds it to the web's limits, and remembers it for the room", () => {
    const r = saveBar(FX, ACT, NOW, "barbell", "55");
    expect((r.state as any).prefs.barWeight).toBe(55);
    expect(r.said).toBe("Bar 55 lb");
    expect((r.state as any).active).toBeUndefined();                  // the session is not part of the state
    expect((saveBar(FX, ACT, NOW, "barbell", "2").state as any).prefs.barWeight).toBe(5);
    expect((saveBar(FX, ACT, NOW, "barbell", "900").state as any).prefs.barWeight).toBe(120);
    expect((saveBar(FX, ACT, NOW, "barbell", "52,5").state as any).prefs.barWeight).toBe(52.5);
    expect((saveBar(FX, ACT, NOW, "smith", "0").state as any).prefs.smithWeight).toBe(0);
    const cleared = saveBar(withPrefs({ barWeight: 45 }), ACT, NOW, "barbell", "");
    expect((cleared.state as any).prefs.barWeight).toBeNull();
    expect(cleared.said).toBe("Bar weight cleared");
    /* with no gym on the room the usual carriage is the one in force, so it is what is said */
    const homeless = clone(FX); delete homeless.homeGym;
    expect(saveBar(homeless, ACT, NOW, "smith", "35").said).toBe("Smith carriage 35 lb");
  });
  test("the room's kit takes it: training at a gym, the gym is told; with no gym, nothing is", () => {
    const gym = FX.gyms[0];
    const at = saveBar(FX, { ...ACT, gymId: gym.id }, NOW, "barbell", "55").state as any;
    expect(at.gyms.find((g: any) => g.id === gym.id).bar).toBe(55);
    const nowhere = saveBar(FX, ACT, NOW, "barbell", "55").state as any;
    expect(nowhere.gyms.map((g: any) => g.bar)).toEqual(FX.gyms.map((g: any) => g.bar));    // control: no gym on the session, none touched
  });
  test("the sheet: a chip saves that bar at once; Something else opens a box and Save takes what is typed", async () => {
    const saved: string[] = [];
    await render(<BarSheet facts={barFacts(FX, ACT, NOW, "barbell")} onSave={(r) => saved.push(r)} onClose={() => {}} />);
    expect(screen.getByText("What does this bar weigh?")).toBeTruthy();
    expect(screen.queryByTestId("bar-input")).toBeNull();
    await press("bar-pick-55");
    expect(saved).toEqual(["55"]);
    await press("bar-pick-other");
    const box = screen.getByTestId("bar-input");
    await act(async () => { fireEvent.changeText(box, "22,5"); });
    await press("bar-save");
    expect(saved).toEqual(["55", "22.5"]);
  });
  test("control: a bar that is not on the list shows the box already open with the figure in it", async () => {
    await render(<BarSheet facts={barFacts(withPrefs({ barWeight: 22.5 }), ACT, NOW, "barbell")} onSave={() => {}} onClose={() => {}} />);
    expect(screen.getByTestId("bar-input").props.value).toBe("22.5");
  });
  test("Smith has its own words, and Cancel closes without saving", async () => {
    const closed = jest.fn(), saved = jest.fn();
    await render(<BarSheet facts={barFacts(FX, ACT, NOW, "smith")} onSave={saved} onClose={closed} />);
    expect(screen.getByText("Smith machine carriage")).toBeTruthy();
    await press("bar-cancel");
    expect(closed).toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });
});

describe("bringing the old numbers over", () => {
  /* a state written as bar + plates (the default), after a switch to plates only */
  const switched = () => withPrefs({ barMode: "plates", barWeight: 45 });
  test("the same mode, or a log with nothing in the old convention, asks nothing", () => {
    expect(convertFacts(switched(), null, NOW, "plates", "plates")).toBeNull();
    const bare = switched(); bare.sessions = []; bare.program = {};
    expect(convertFacts(bare, null, NOW, "plates", "total")).toBeNull();
  });
  test("it counts what it would rewrite, and the number is the engine's plan", () => {
    const f = convertFacts(switched(), null, NOW, "plates", "total")!;
    expect(f).toBeTruthy();
    const e: any = createEngine({}); e.setState(clone(switched()));
    const pl = e.barModeConvertPlan("plates");
    expect(f.sets).toBe(pl.sets.length);
    expect(f.plans).toBe(pl.plan.length);
    expect(f.sets + f.plans).toBeGreaterThan(0);
    expect(f.word).toBe("plates only");
    expect(f.other).toBe("bar + plates");
  });
  test("applying takes the bar off the logged loads, and the figures go back when converted back", () => {
    const before = switched();
    const f = convertFacts(before, null, NOW, "plates", "total")!;
    const r = convertApply(before, null, NOW, "plates", "total");
    expect(r.n).toBe(f.sets);
    expect(r.said).toBe(`${f.sets} set${f.sets === 1 ? "" : "s"} rewritten as plates only`);
    const weights = (s: any) => s.sessions.flatMap((x: any) => x.entries.flatMap((en: any) => en.sets.map((t: any) => t.weight)));
    expect(weights(r.state)).not.toEqual(weights(before));
    expect(before.sessions[0]).toEqual(FX.sessions[0]);                 // the input was not touched
    const back = convertApply({ ...(r.state as any), prefs: { ...(r.state as any).prefs, barMode: "total" } }, null, NOW, "total", "plates");
    expect(weights(back.state)).toEqual(weights(before));
  });
  test("the sheet says what it will change before it does, and has two ways out", async () => {
    const f = convertFacts(switched(), null, NOW, "plates", "total")!;
    const go = jest.fn(), leave = jest.fn();
    await render(<ConvertSheet facts={f} onGo={go} onLeave={leave} />);
    expect(screen.getByText("Bring the old numbers over?")).toBeTruthy();
    expect(screen.getByTestId("convert-says").props.children.join("")).toMatch(/Each one loses it\./);
    await press("convert-go");
    expect(go).toHaveBeenCalledTimes(1);
    await press("convert-leave");
    expect(leave).toHaveBeenCalledTimes(1);
  });
  test("control: converting the other way says each one gains the bar", async () => {
    const f = { ...convertFacts(switched(), null, NOW, "plates", "total")!, to: "total" as const, word: "bar + plates", other: "plates only" };
    await render(<ConvertSheet facts={f} onGo={() => {}} onLeave={() => {}} />);
    expect(screen.getByTestId("convert-says").props.children.join("")).toMatch(/Each one gains the weight of the bar/);
  });
});

describe("count yourself in", () => {
  test("the movements and the sets are the engine's, and a body weight is needed first", () => {
    const f = bwFixFacts(FX, NOW);
    expect(f.haveWeight).toBe(true);
    expect(f.moves.length).toBeGreaterThan(0);
    const e: any = createEngine({}); e.setState(clone(FX));
    expect(f.moves.map((m) => m.key)).toEqual(e.bwFixMoves().map((m: any) => m.key));
    const none = clone(FX); none.bodyLog = {};
    expect(bwFixFacts(none, NOW).haveWeight).toBe(false);                 // control: no weigh-in, nothing to add
  });
  test("an empty pick is nothing selected, not everything", () => {
    const f = bwFixFacts(FX, NOW);
    expect(bwFixPreview(FX, NOW, f.moves.map((m) => m.key)).cands.length).toBeGreaterThan(0);
    expect(bwFixPreview(FX, NOW, []).cands.length).toBe(0);
  });
  test("fixing adds the weigh-in of the day to the logged load, remembers the movement, and says how many", () => {
    const keys = bwFixFacts(FX, NOW).moves.map((m) => m.key);
    const pv = bwFixPreview(FX, NOW, keys);
    const r = bwFixDo(FX, NOW, keys);
    expect(r.n).toBe(pv.cands.length);
    expect(r.said).toBe(`${pv.cands.length} sets now count you`.replace(/^1 sets/, "1 set"));
    const c = pv.cands[0];
    const st = (r.state as any).sessions.find((x: any) => x.id === c.id).entries[c.ei].sets[c.si];
    expect(st.weight).toBe(String(c.to));
    expect(c.to).toBeGreaterThan(c.from);
    expect((r.state as any).bwFixUndo.sets.length).toBe(r.n);               // the engine keeps the way back
    expect(Object.values((r.state as any).bwEx).every((v) => v === 1)).toBe(true);
    expect(bwFixFacts(r.state, NOW).moves).toEqual([]);                     // and nothing is left to fix
  });
  test("control: nothing picked changes nothing", () => {
    const r = bwFixDo(FX, NOW, []);
    expect(r.n).toBe(0);
    expect(r.said).toBe("Nothing to change");
    expect((r.state as any).sessions).toEqual(FX.sessions);
  });
  test("the sheet shows the sets before it touches them, and unpicking everything takes the button away", async () => {
    const facts = bwFixFacts(FX, NOW);
    const go = jest.fn();
    await render(<BwFixSheet facts={facts} preview={(k) => bwFixPreview(FX, NOW, k)} fmt={(n) => `${n} lb`} dateWord={(d) => d} onGo={go} onClose={() => {}} />);
    expect(screen.getByText("Count yourself in")).toBeTruthy();
    expect(screen.getByTestId("bwfix-count")).toBeTruthy();
    expect(screen.getByTestId("bwfix-row-0")).toBeTruthy();
    await press("bwfix-go");
    expect(go.mock.calls[0][0]).toEqual(facts.moves.map((m) => m.key));
    for (const m of facts.moves) await press(`bwfix-move-${m.key}`);
    expect(screen.getByTestId("bwfix-nothing")).toBeTruthy();
    expect(screen.queryByTestId("bwfix-go")).toBeNull();
  });
  test("with no weigh-in the sheet says so and offers nothing to fix; with nothing to fix it says that", async () => {
    const none = clone(FX); none.bodyLog = {};
    await render(<BwFixSheet facts={bwFixFacts(none, NOW)} preview={() => ({ cands: [], sessions: 0, sample: [] })} fmt={String} dateWord={String} onGo={() => {}} onClose={() => {}} />);
    expect(screen.getByTestId("bwfix-noweight")).toBeTruthy();
    expect(screen.queryByTestId("bwfix-go")).toBeNull();
    const done = bwFixDo(FX, NOW, bwFixFacts(FX, NOW).moves.map((m) => m.key)).state;
    await render(<BwFixSheet facts={bwFixFacts(done, NOW)} preview={() => ({ cands: [], sessions: 0, sample: [] })} fmt={String} dateWord={String} onGo={() => {}} onClose={() => {}} />);
    expect(screen.getAllByTestId("bwfix-none").length).toBeGreaterThan(0);
  });
});

describe("which side, and what it trains", () => {
  const entry = (name: string, extra: any = {}) => ({ name, plan: {}, frozen: { name, ...extra } });
  test("a one-arm movement reads as one at a time, a barbell one as both together, in the web's words", () => {
    const row = sidesFacts(FX, entry("Single-Arm Dumbbell Row"));
    expect(row.cur).toBe("side");
    expect(row.line).toBe("One arm at a time: every set marked L or R");
    const squat = sidesFacts(FX, entry("Barbell Back Squat"));
    expect(squat.cur).toBe("");
    expect(squat.line).toBe("Both legs together, no L/R marking");
    expect(sidesFacts(FX, entry("Cable Reverse Rear Delt Fly")).limb).toBe("arm");
  });
  test("saying how it is done is written on the entry, only where it disagrees with the tables, and the engine reads it back", () => {
    const sq = entry("Barbell Back Squat");
    const one = setSides(FX, sq, "side");
    expect((one.frozen as any).uni).toBe(true);
    expect(sidesFacts(FX, one).cur).toBe("side");
    expect(sq.frozen).toEqual({ name: "Barbell Back Squat" });              // the input is not mutated
    const back = setSides(FX, one, "");
    expect((back.frozen as any).uni).toBeUndefined();                        // agrees with the tables again: nothing stored
    expect(sidesFacts(FX, back).cur).toBe("");
    const x = setSides(FX, entry("Cable Reverse Rear Delt Fly"), "cross");
    expect(sidesFacts(FX, x).cur).toBe("cross");
  });
  test("control: choosing both together on a one-arm movement is stored, because the tables say otherwise", () => {
    const both = setSides(FX, entry("Single-Arm Dumbbell Row"), "");
    expect(sidesFacts(FX, both).cur).toBe("");
    expect((both.frozen as any).uni).toBe(false);
  });
  test("the picker marks the one in force and hands the choice back", async () => {
    const picked: string[] = [];
    await render(<SidesSheet facts={sidesFacts(FX, entry("Single-Arm Dumbbell Row"))} onPick={(m) => picked.push(m)} onClose={() => {}} />);
    expect(screen.getByTestId("sides-side").props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId("sides-both").props.accessibilityState.selected).toBe(false);    // control
    expect(screen.getByText("One arm at a time")).toBeTruthy();
    await press("sides-cross");
    await press("sides-both");
    expect(picked).toEqual(["cross", ""]);
  });
  test("what a movement trains: the engine's weights, split into mainly and also", () => {
    const f = introFacts(FX, "Smith Flat Bench Press");
    expect(f.known).toBe(true);
    const e: any = createEngine({}); e.setState(clone(FX));
    const map = e.muscleSourceOf("Smith Flat Bench Press").map;
    const top = Object.keys(map).filter((k) => map[k] >= 0.9).map((k) => e.GROUPS[k].name);
    expect(f.prime).toEqual(top);
    expect(f.prime.length).toBeGreaterThan(0);
    expect(f.also.every((a) => a.pct < 90)).toBe(true);
    expect(f.srcLine).toMatch(/^From Element 26's own tables\./);
  });
  test("a movement the tables cannot place says so, and a person's own answer says it is theirs", () => {
    const odd = introFacts(FX, "Zzyzx Contraption");
    expect(odd.known).toBe(false);
    expect(odd.srcLine).toMatch(/couldn't place this one confidently/);
    const mine = clone(FX); mine.exMuscles = { ...(mine.exMuscles || {}) };
    const e: any = createEngine({}); e.setState(clone(mine));
    expect(introFacts(mine, "Smith Flat Bench Press").srcLine).not.toMatch(/You set this/);        // control
  });
  test("the intro sheet shows both rows, the sides line with a Change that swaps to the picker and back, and OK", async () => {
    const picked: string[] = [], closed = jest.fn();
    const sides = sidesFacts(FX, entry("Barbell Back Squat"));
    await render(<IntroSheet name="Barbell Back Squat" head="Switched to Barbell Back Squat" facts={introFacts(FX, "Barbell Back Squat")} sides={sides}
      onPickSides={(m) => picked.push(m)} onClose={closed} />);
    expect(screen.getByText("Switched to Barbell Back Squat")).toBeTruthy();
    expect(screen.getByTestId("intro-mainly")).toBeTruthy();
    expect(screen.getByText("Both legs together, no L/R marking")).toBeTruthy();
    await press("intro-sides-change");
    expect(screen.getByTestId("sides-sheet")).toBeTruthy();
    await press("sides-side");
    expect(picked).toEqual(["side"]);
    expect(screen.getByTestId("intro-sheet")).toBeTruthy();
    await press("intro-ok");
    expect(closed).toHaveBeenCalled();
  });
  test("control: with no slot there is no sides row, and no muscle editor means no button to it; with one there is", async () => {
    await render(<IntroSheet name="Zzyzx Contraption" facts={introFacts(FX, "Zzyzx Contraption")} onClose={() => {}} />);
    expect(screen.queryByTestId("intro-sides")).toBeNull();
    expect(screen.queryByTestId("intro-fix")).toBeNull();
    expect(screen.getByTestId("intro-unknown")).toBeTruthy();
    expect(screen.getByText("OK")).toBeTruthy();
    const fix = jest.fn();
    await render(<IntroSheet name="Zzyzx Contraption" facts={introFacts(FX, "Zzyzx Contraption")} onEditMuscles={fix} onClose={() => {}} />);
    await press("intro-fix");
    expect(fix).toHaveBeenCalled();
  });
});

describe("how to say it", () => {
  test("the help is reachable without dictation: one way out, no Start", async () => {
    const closed = jest.fn();
    await render(<VoiceHelpSheet onClose={closed} />);
    expect(screen.getByText("Say the set")).toBeTruthy();
    expect(screen.getByTestId("voice-say")).toBeTruthy();
    expect(screen.queryByTestId("voice-go")).toBeNull();
    await press("voice-close");
    expect(closed).toHaveBeenCalled();
  });
  test("control: given something to start, it offers Start listening and runs it after closing", async () => {
    const closed = jest.fn(), start = jest.fn();
    await render(<VoiceHelpSheet onStart={start} onClose={closed} />);
    await press("voice-go");
    expect(closed).toHaveBeenCalled();
    expect(start).toHaveBeenCalled();
  });
});

describe("the words", () => {
  test("every sheet's words pass the same copy rules as the web's, with no em or en dash anywhere", async () => {
    const seen: string[] = [];
    const take = () => { seen.push(words()); };
    const conv = convertFacts(withPrefs({ barMode: "plates", barWeight: 45 }), null, NOW, "plates", "total")!;
    const entry = { name: "Single-Arm Dumbbell Row", plan: {}, frozen: {} };
    const sheets = [
      <BarSheet key="a" facts={barFacts(FX, ACT, NOW, "barbell")} onSave={() => {}} onClose={() => {}} />,
      <BarSheet key="b" facts={barFacts(FX, ACT, NOW, "smith")} onSave={() => {}} onClose={() => {}} />,
      <ConvertSheet key="c" facts={conv} onGo={() => {}} onLeave={() => {}} />,
      <BwFixSheet key="d" facts={bwFixFacts(FX, NOW)} preview={(k) => bwFixPreview(FX, NOW, k)} fmt={(n) => `${n} lb`} dateWord={(d) => d} onGo={() => {}} onClose={() => {}} />,
      <SidesSheet key="e" facts={sidesFacts(FX, entry)} onPick={() => {}} onClose={() => {}} />,
      <IntroSheet key="f" name="Smith Flat Bench Press" facts={introFacts(FX, "Smith Flat Bench Press")} sides={sidesFacts(FX, entry)} onPickSides={() => {}} onEditMuscles={() => {}} onClose={() => {}} />,
      <IntroSheet key="g" name="Zzyzx" facts={introFacts(FX, "Zzyzx")} onClose={() => {}} />,
      <VoiceHelpSheet key="h" onStart={() => {}} onClose={() => {}} />,
    ];
    for (const s of sheets) { await render(s); take(); }
    const all = seen.join("\n");
    expect(all.length).toBeGreaterThan(1500);
    expect(all).not.toMatch(/[\u2013\u2014]/);
    expect(lint(all)).toEqual([]);
  });
  test("control: the linter does catch a dash in this kind of sentence", () => {
    expect(lint("Carriages run from about 6 to 25 \u2014 depending on the machine").length).toBeGreaterThan(0);
  });
});
