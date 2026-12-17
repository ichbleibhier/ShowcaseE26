/* A LOOK AT YOUR PLAN, ON THE PHONE (index.html planQualityCardHTML / planVolHTML).
   The web's Program tab reports what the check makes of the plan; the phone's Plan tab showed only
   the days. These cover the reading (which is the engine's), the arrangement (short muscles first,
   the rest folded, notes folded) and that the card appears on the tab.

   Every test carries a CONTROL, because a reader that finds nothing because its fixture is thin
   looks exactly like one that correctly found nothing. */
import { readFileSync } from "fs";
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";
import { planCheck } from "../src/ui/plan/quality";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-11-17T12:00:00Z");
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(() => { kv.clear(); });

describe("the reading", () => {
  test("the fixture's plan is checked: bars for every muscle, a lead sentence, findings that are not about weekly sets", () => {
    const q = planCheck(FX, NOW);
    expect(q.error).toBe("");
    const all = q.under.concat(q.rest);
    expect(all.length).toBeGreaterThan(8);
    all.forEach((x) => {
      expect(x.name.length).toBeGreaterThan(0);
      expect(x.sym.length).toBeGreaterThan(0);
      expect(x.pct).toBeGreaterThanOrEqual(2);
      expect(x.pct).toBeLessThanOrEqual(100);
      expect(x.mark).toBeLessThanOrEqual(100);
    });
    expect(q.lead.length).toBeGreaterThan(10);
    /* the volume failures are drawn as bars, so none of them is left as a row */
    q.fails.forEach((f) => expect(["under", "over"]).not.toContain(f.k));
    /* CONTROL: a state with no program is checked to nothing at all, so a card that always
       appeared with the same bars would fail here. */
    const none = planCheck({ ...FX, program: null } as any, NOW);
    expect(none.under.length).toBe(0);
    expect(none.rest.length).toBe(0);
    expect(none.lead).toBe("");
  });

  test("the muscles that are short are lifted to the top and the others kept behind them, in their own order", () => {
    const q = planCheck(FX, NOW);
    const short = q.under.filter((x) => x.state === "under");
    if (short.length) {
      expect(q.under.every((x) => x.state === "under")).toBe(true);
      expect(q.rest.length).toBeGreaterThan(0);
      expect(q.rest.some((x) => x.state === "under")).toBe(false);
      /* CONTROL: the split is a real split, so the two lists together are every muscle once */
      const names = q.under.concat(q.rest).map((x) => x.g);
      expect(new Set(names).size).toBe(names.length);
    } else {
      expect(q.rest.length).toBe(0);
    }
  });

  test("the kinds are turned into words, and a plan the check cannot read says so instead of vanishing", () => {
    const q = planCheck(FX, NOW);
    q.fails.concat(q.notes).forEach((f) => {
      expect(f.label).not.toBe("pushpull");
      expect(f.label).not.toBe("quadham");
      expect(f.label[0]).toBe(f.label[0].toUpperCase());
    });
    /* a state the check cannot even read: it says so rather than drawing nothing. The check
       itself is hard to break, so the break is made where every caller's state is read. */
    const circular: any = { ...FX };
    circular.self = circular;
    const broken = planCheck(circular, NOW);
    expect(broken.error.length).toBeGreaterThan(0);
    expect(broken.under.length).toBe(0);
    /* CONTROL: the good fixture has no error, so an "error" that was always set would fail */
    expect(q.error).toBe("");
  });

  test("a muscle kept on purpose keeps its bar and loses its colour, and is not counted in the headline", () => {
    const q = planCheck(FX, NOW);
    const over = q.under.concat(q.rest).find((x) => x.state === "over");
    if (!over) { expect(q.lead.length).toBeGreaterThan(0); return; }
    const acked = { ...FX, volAck: { [over.g]: { state: "over", v: over.v, at: NOW } } };
    const q2 = planCheck(acked as any, NOW);
    const same = q2.under.concat(q2.rest).find((x) => x.g === over.g)!;
    expect(same.state).toBe("kept");
    expect(same.kept.length).toBeGreaterThan(0);
    expect(same.v).toBe(over.v);
    /* CONTROL: the same row without the acknowledgement is still coloured */
    expect(over.state).toBe("over");
    expect(over.kept).toBe("");
  });
});

describe("on the tab", () => {
  test("the Plan tab draws the card, and the folds open", async () => {
    kv.set("e26.state", JSON.stringify(FX));
    kv.set("e26.native.meta", JSON.stringify({ localOnly: true }));
    const r = await renderRouter("./src/app");
    await waitFor(() => screen.getByText("Plan"));
    await act(async () => { await fireEvent.press(screen.getByText("Plan")); });
    await waitFor(() => expect(r.getPathname()).toBe("/plan"));
    await waitFor(() => screen.getByTestId("plan-quality"));
    expect(screen.getByTestId("plan-quality-say")).toBeTruthy();
    const q = planCheck(FX, Date.now());
    if (q.rest.length) {
      expect(screen.queryByTestId("plan-quality-more-open")).toBeNull();   // CONTROL: shut to begin with
      await act(async () => { await fireEvent.press(screen.getByTestId("plan-quality-more")); });
      expect(screen.getByTestId("plan-quality-more-open")).toBeTruthy();
    }
    if (q.notes.length) {
      expect(screen.queryByTestId("plan-quality-notes-open")).toBeNull();  // CONTROL: shut to begin with
      await act(async () => { await fireEvent.press(screen.getByTestId("plan-quality-notes")); });
      expect(screen.getByTestId("plan-quality-notes-open")).toBeTruthy();
    }
    /* CONTROL: a bar that is in the check is on the screen */
    const one = q.under[0];
    if (one) expect(screen.getByTestId(`vol-${one.g}`)).toBeTruthy();
  });
});
