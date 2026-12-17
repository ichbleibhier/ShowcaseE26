/* PRIORITY BLOCKS (index.html openSpecPage and the spec* family). A block of weeks spent pushing one
   or two muscles while everything else trains at a level you choose. It was the largest thing the web
   app had and the phone did not: none of its roughly 100 functions were even extracted.

   Every test carries a CONTROL, because a step that drew nothing and a step with nothing to say look
   the same from outside, and that is exactly the failure this flow is prone to. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import {
  defaultSetting, eligibleGaps, endBlock, loadDraft, pauseBlock, planFor, preChecks, resumeBlock, running,
  saveDraft, settingRows, specView, startBlock, visibleSteps, weekBounds,
} from "../src/ui/spec/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-11-17T12:00:00Z");
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const clone = (x: any) => JSON.parse(JSON.stringify(x));
jest.setTimeout(40000);
beforeEach(() => { kv.clear(); keychain.clear(); });

describe("the six steps, as numbers", () => {
  test("which muscles: every allowed one, with its weekly sets and its systemic cost", () => {
    const v = specView(FX, NOW, []);
    expect(v.rows.length).toBeGreaterThan(10);
    v.rows.forEach((r) => {
      expect(r.name.length).toBeGreaterThan(1);
      expect(r.say.length).toBeGreaterThan(5);
      expect(r.cost).toBeGreaterThanOrEqual(1);
    });
    /* the pair check only speaks once something is picked */
    expect(v.pair).toBeNull();
    expect(specView(FX, NOW, ["chest"]).pair).toBeTruthy();
    /* CONTROL: the muscles the web forbids are not on the list at all, so a reader that returned
       every muscle it could find would fail here. */
    expect(v.rows.map((r) => r.m)).not.toContain("lower_back");
    expect(v.rows.map((r) => r.m)).not.toContain("forearms");
  });

  test("the step counter counts the steps you will see, not the ones in the source", () => {
    const all = visibleSteps(FX, NOW, ["chest"]);
    expect(all).toContain("pick");
    expect(all).toContain("confirm");
    /* chest has earned a block on this fixture, so the "not quite yet" step is skipped */
    expect(all).not.toContain("eligible");
    expect(eligibleGaps(FX, NOW, ["chest"])).toEqual([]);
    /* CONTROL: a state with no history at all cannot have earned one, so the step appears and the
       gaps are named. Without this the "skipped" above could mean the function always skips it. */
    const bare = { ...clone(FX), sessions: [], lastCycle: null, cycles: [] };
    expect(visibleSteps(bare as any, NOW, ["chest"])).toContain("eligible");
    const gaps = eligibleGaps(bare as any, NOW, ["chest"]);
    expect(gaps.length).toBe(1);
    expect(gaps[0].miss.length).toBeGreaterThan(0);
    expect(gaps[0].miss[0].say.length).toBeGreaterThan(5);
  });

  test("before you start: what the body says, in the web's own words", () => {
    const pre = preChecks(FX, NOW, ["chest"]);
    expect(pre.length).toBeGreaterThan(0);          // this fixture's recovery is poor
    pre.forEach((x) => { expect(x.k.length).toBeGreaterThan(0); expect(x.say.length).toBeGreaterThan(20); });
    /* CONTROL: the check reads the state, so a state whose sleep and stress are not logged at all
       says something different. Equality here would mean the sentences are a constant. */
    const quiet = { ...clone(FX), checkins: [], sleepLog: [] };
    expect(JSON.stringify(preChecks(quiet as any, NOW, ["chest"]))).not.toBe(JSON.stringify(pre));
  });

  test("and everything else: three settings, each with what it does to the week", () => {
    const rows = settingRows(FX, NOW, ["chest"]);
    expect(rows.length).toBe(3);
    expect(rows.map((r) => r.setting)).toEqual(["FOCUS", "BALANCED", "KEEP_ALL"]);
    rows.forEach((r) => {
      expect(r.label[0]).toBe(r.label[0].toUpperCase());
      expect(r.from).toBeGreaterThan(0);
      expect(r.to).toBeGreaterThan(0);
      if (!r.ok) expect(r.why.length).toBeGreaterThan(0);
    });
    /* Focus takes the most off the rest of the week, Keep all the least: the ordering is the point
       of the screen, and it is the engine's. */
    expect(rows[0].pct).toBeLessThan(rows[2].pct);
    expect(["FOCUS", "BALANCED", "KEEP_ALL"]).toContain(defaultSetting(FX, NOW, ["chest"]));
    /* CONTROL: the block length is bounded, and the default sits inside it */
    const b = weekBounds(FX, NOW);
    expect(b.min).toBeLessThan(b.max);
    expect(b.def).toBeGreaterThanOrEqual(b.min);
    expect(b.def).toBeLessThanOrEqual(b.max);
  });

  test("the plan: where the muscle starts, how many sessions, and what it costs the others", () => {
    const p = planFor(FX, NOW, ["chest"], "BALANCED", 8)!;
    expect(p).toBeTruthy();
    expect(p.setting).toBe("BALANCED");
    expect(p.weeks).toBe(8);
    expect(p.rows.length).toBe(1);
    const r = p.rows[0];
    expect(r.start).toBeGreaterThanOrEqual(r.baseline);     // a block starts above where you are
    expect(r.sessions).toBeGreaterThan(0);
    expect(r.mrv).toBeGreaterThan(0);
    expect(p.othersDown).toBeGreaterThan(0);                // the room comes from somewhere
    /* Focus takes more off the others than Balanced does, so the cost is read from the setting and
       not written once. */
    const focus = planFor(FX, NOW, ["chest"], "FOCUS", 8)!;
    const left = (x: any) => Object.keys(x.plan.other).reduce((t: number, m: string) => t + (x.plan.other[m] || 0), 0);
    expect(left(focus)).toBeLessThan(left(p));
    /* A SETTING THE BODY CANNOT TAKE IS NOT A SETTING. This fixture's recovery rules Keep all out,
       and asking for it anyway falls back to the one the app would have chosen, rather than running
       a block nobody could recover from. */
    const keep = planFor(FX, NOW, ["chest"], "KEEP_ALL", 8)!;
    expect(keep.setting).not.toBe("KEEP_ALL");
    expect(settingRows(FX, NOW, ["chest"]).find((x) => x.setting === "KEEP_ALL")!.ok).toBe(false);
    /* CONTROL: no muscles, no plan */
    expect(planFor(FX, NOW, [], "BALANCED", 8)).toBeNull();
  });
});

describe("starting, pausing and ending", () => {
  test("a block is started, is live, pauses, resumes and ends, and the input is untouched", () => {
    const before = JSON.stringify(FX);
    expect(running(FX, NOW)).toBeNull();               // CONTROL: nothing is running to begin with
    const r = startBlock(FX, NOW, ["chest"], "BALANCED", 8);
    expect(r.ok).toBe(true);
    const live = running(r.state, NOW)!;
    expect(live.muscles).toEqual(["chest"]);
    expect(live.names).toEqual(["Chest"]);
    expect(live.weeks).toBe(8);
    expect(live.cyclesPlanned).toBeGreaterThan(0);
    expect(live.paused).toBe(false);
    expect(live.summary).toBeTruthy();

    const paused = pauseBlock(r.state, NOW, "paused by hand");
    expect(running(paused, NOW)!.paused).toBe(true);
    const back = resumeBlock(paused, NOW);
    expect(running(back, NOW)!.paused).toBe(false);
    const done = endBlock(back, NOW, "ended by hand");
    expect(running(done, NOW)).toBeNull();

    /* CONTROL: none of that touched the state it was given */
    expect(JSON.stringify(FX)).toBe(before);
  });

  test("three muscles cannot be a block, and the state is left alone when one is refused", () => {
    const r = startBlock(FX, NOW, ["chest", "lats", "quads"], "BALANCED", 8);
    expect(r.ok).toBe(false);
    expect(running(r.state, NOW)).toBeNull();
    /* CONTROL: the same call with one muscle does start, so the refusal is about the three and not
       about the function refusing everything. */
    expect(startBlock(FX, NOW, ["chest"], "BALANCED", 8).ok).toBe(true);
  });
});

describe("the draft", () => {
  test("a draft is written, read back, and restarts when the numbers behind it move", () => {
    const d = saveDraft(FX, NOW, { step: 3, pick: ["chest"], setting: "FOCUS", weeks: 9, touched: true });
    const got = loadDraft(d, NOW)!;
    expect(got.step).toBe(3);
    expect(got.pick).toEqual(["chest"]);
    expect(got.setting).toBe("FOCUS");
    expect(got.weeks).toBe(9);
    expect(got.restarted).toBeUndefined();
    /* over a week later it has expired: the step goes back to the start, the muscles are kept */
    const later = loadDraft(d, NOW + 8 * 24 * 3600 * 1000)!;
    expect(later.step).toBe(0);
    expect(later.pick).toEqual(["chest"]);
    expect(later.restarted).toBe("expired");
    /* a cycle closing underneath it does the same, because the numbers it was built on have moved */
    const moved = loadDraft({ ...clone(d), lastCycle: { end: NOW - 1000 } } as any, NOW)!;
    expect(moved.step).toBe(0);
    expect(moved.restarted).toBe("moved");
    /* CONTROL: a state with no draft reads back nothing, so the three above are the draft and not
       a default this function invents. */
    expect(loadDraft(FX, NOW)).toBeNull();
  });
});

test("on the Plan tab: the row opens the flow, a muscle can be picked and the steps advance", async () => {
  kv.set("e26.state", JSON.stringify(clone(FX)));
  kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Plan"));
  await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
  await waitFor(() => expect(r.getPathname()).toBe("/plan"));
  expect(screen.queryByTestId("spec-setup")).toBeNull();          // CONTROL: shut to begin with
  await act(async () => { await fireEvent.press(screen.getByTestId("plan-spec")); });
  await waitFor(() => screen.getByTestId("spec-setup"));
  expect(screen.getByTestId("spec-step")).toHaveTextContent(/Step 1 of \d/);
  /* Next is refused until something is picked, which is the one rule of the first step */
  expect(screen.getByTestId("spec-next").props.accessibilityState.disabled).toBe(true);
  await act(async () => { await fireEvent.press(screen.getByTestId("spec-pick-chest")); });
  expect(screen.getByTestId("spec-next").props.accessibilityState.disabled).toBe(false);
  await act(async () => { await fireEvent.press(screen.getByTestId("spec-next")); });
  await waitFor(() => expect(screen.getByTestId("spec-step")).toHaveTextContent(/Step 2 of \d/));
  /* CONTROL: Back goes back, so the counter above is following the flow and not counting presses */
  await act(async () => { await fireEvent.press(screen.getByTestId("spec-back")); });
  await waitFor(() => expect(screen.getByTestId("spec-step")).toHaveTextContent(/Step 1 of \d/));
});
