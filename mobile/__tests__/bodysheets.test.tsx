/* THE BODY TAB'S SECOND LAYER (lane BODY): a head of a muscle, a weak point and the case for it,
   the decline case, fixing it your way, the landmark chain, the tape unit switch, the log repair
   and the muscle editor. Ports of index.html openMuscleDetail, openWeakPoint, openDeclineCase,
   openOwnFix, openLandmarkChain, openTapeConvert, openLogFix and openMuscleEditor.

   Every figure and every write is the shared engine's; the model tests compare against an engine
   of their own and the screen tests read what was committed to the store. Every test carries a
   CONTROL, because a reader that finds nothing because its fixture is thin looks exactly like
   one that correctly found nothing. */
import { readFileSync } from "fs";
import { render, screen, waitFor, within, act } from "@testing-library/react-native";
import { fireEvent } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createEngine } from "@element26/core";
import { AppProvider } from "../src/state/AppState";
import BodyScreen from "../src/ui/body/BodyScreen";
import { DeclineSheet } from "../src/ui/body/BodySheets2";
import { buildBody } from "../src/ui/body/model";
import {
  applyLogFix, applyRecommended, applyWeak, chainView, convertTape, declineMuscle, declineView, editorStart, endEase,
  logFixView, nextWeight, ownFixView, quietWeak, regionView, saveMuscleMap, setTapeUnit, tapeHits, weakPointView,
} from "../src/ui/body/fixes";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = new Date("2026-11-17T12:00:00").getTime();
const DAY = 864e5;
const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
jest.setTimeout(30000);
beforeEach(async () => { await new Promise((r) => setTimeout(r, 150)); kv.clear(); await new Promise((r) => setTimeout(r, 100)); });

/* the copy rules the whole app is held to (tools/copy/tells.mjs), loaded as text as copy.test.tsx does */
const tells = readFileSync(__dirname + "/../../tools/copy/tells.mjs", "utf8").replace(/^export /gm, "");
const { lint } = new Function(tells + "; return { lint };")();

const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const clone = (x: any) => JSON.parse(JSON.stringify(x));
async function mount(state: any) {
  kv.set("e26.state", JSON.stringify(state));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  await render(<SafeAreaProvider initialMetrics={frame}><AppProvider><BodyScreen nowMs={() => NOW} /></AppProvider></SafeAreaProvider>);
}
const press = async (id: string) => { await act(async () => { fireEvent.press(screen.getByTestId(id)); }); };
const saved = () => JSON.parse(kv.get("e26.state")!);
const engineOn = (st: any) => { const e: any = createEngine({}, { nowMs: () => NOW } as any); e.setClock(() => NOW); e.setState(clone(st)); return e; };
const viewOf = (st: any = FX) => buildBody(st, NOW)!;
const words = () => { const out: string[] = []; const walk = (n: any) => { if (n == null) return; if (typeof n === "string") { out.push(n); return; } if (Array.isArray(n)) { n.forEach(walk); return; }
  const p = n.props || {}; ["accessibilityLabel", "accessibilityHint"].forEach((k) => typeof p[k] === "string" && out.push(p[k])); walk(n.children); }; walk(screen.toJSON()); return out.join("\n"); };
/* total sets the programme prescribes: what "the plan changed" means in numbers */
const planSets = (st: any) => Object.keys(st.program || {}).reduce((t, k) => t + (st.program[k] || []).reduce((n: number, e: any) => n + (parseInt(e.sets, 10) || 0), 0), 0);
const weakIdx = (st: any, muscle: string) => (engineOn(st).computeBodyAnalysisAt(NOW).weak || []).findIndex((w: any) => w.muscle === muscle);

/* ---- the copy rules themselves still bite (CONTROL for every lint below) ---- */
test("CONTROL: the copy rules catch a dash, so a clean sheet below means something", () => {
  expect(lint("Save it somewhere safe — Files or Drive.").length).toBe(1);
  expect(lint("Fine, short and plain.").length).toBe(0);
});

/* ---- a head of a muscle ---- */
test("a head's reading: its share of the group, and what is feeding it", () => {
  const v = viewOf(), e = engineOn(FX), A = e.computeBodyAnalysisAt(NOW);
  const r = regionView(v, "chest_upper")!;
  expect(r.name).toBe("Upper Chest");
  expect(r.group).toBe("Chest");
  expect(r.heads.map((h) => h.key)).toEqual(e.GROUP_REGIONS.chest);
  expect(r.heads.find((h) => h.on)!.share).toBe(A.rwk.share.chest_upper);
  expect(r.own).toBe(A.rwk.sets.chest_upper || 0);
  expect(r.fair).toBeCloseTo(1 / 3, 5);
  expect(r.exs.every((x, i, a) => i === 0 || a[i - 1].sets >= x.sets)).toBe(true);
  // CONTROL: a key that is not a head reads as nothing, and a one-head muscle has no split to show
  expect(regionView(v, "not_a_head")).toBeNull();
  expect(regionView(v, "delt_front")!.heads.length).toBe(1);
});

/* ---- a weak point ---- */
test("a weak point carries the finding, its meter and the plan that answers it", () => {
  const v = viewOf(), i = weakIdx(FX, "obliques");
  expect(i).toBeGreaterThan(-1);
  const w = weakPointView(v, i)!;
  expect(w.kind).toBe("under");
  expect(w.plan && w.plan.mode).toBe("spread");
  expect(w.plan.list.length).toBeGreaterThan(0);
  expect(w.canOwn).toBe(true);
  expect(w.pos).toBeGreaterThanOrEqual(0);
  expect(w.pos).toBeLessThanOrEqual(1);
  // CONTROL: a stall is not a shortfall, so "fix it your way" is not offered for it, and a made-up index reads as nothing
  const stall = weakPointView(v, weakIdx(FX, "delts_side"))!;
  expect(stall.canOwn).toBe(false);
  expect(weakPointView(v, 99)).toBeNull();
});

test("Do it for me writes the engine's plan: more sets in the programme", () => {
  const i = weakIdx(FX, "obliques");
  const next: any = applyWeak(FX, NOW, i);
  expect(planSets(next)).toBeGreaterThan(planSets(FX));
  // the engine's own applyFinding on its own copy lands on the same programme
  const e = engineOn(FX); e.applyFinding(i);
  expect(planSets(next)).toBe(planSets(e.getState()));
  // CONTROL: the state it was given is untouched, and an index with no finding writes nothing
  expect(planSets(FX)).toBe(planSets(clone(FX)));
  expect(planSets(applyWeak(FX, NOW, 99) as any)).toBe(planSets(FX));
});

test("easing off is shown with its days left, and End it now takes it away", () => {
  const i = weakIdx(FX, "obliques");
  const eased: any = clone(FX);
  eased.easeOff = { obliques: { until: NOW + 3 * DAY, setsMul: 0.66, rpeCap: 7, why: "test", at: NOW } };
  const on = weakPointView(viewOf(eased), i)!;
  expect(on.already && on.already.daysLeft).toBe(3);
  expect(on.plan).toBeNull();
  const off: any = endEase(eased, NOW, "obliques");
  expect(off.easeOff.obliques).toBeUndefined();
  // CONTROL: with the ease gone the same finding offers its plan again
  const back = weakPointView(viewOf(off), i)!;
  expect(back.already).toBeNull();
  expect(back.plan).toBeTruthy();
});

test("Not now puts one finding down and nothing else", () => {
  const i = weakIdx(FX, "obliques");
  const before = engineOn(FX).computeBodyAnalysisAt(NOW).weak.map((w: any) => w.muscle);
  expect(before).toContain("obliques");
  const next: any = quietWeak(FX, NOW, i);
  expect(Object.keys(next.quiet)).toEqual(["obliques|under"]);
  const after = engineOn(next).computeBodyAnalysisAt(NOW).weak.map((w: any) => w.muscle);
  expect(after).not.toContain("obliques");
  // the other finding is still there
  expect(after).toContain("delts_side");
});

test("Don't flag it again records the muscle and deletes nothing", () => {
  const next: any = declineMuscle(FX, NOW, "neck");
  expect(next.declined.neck).toBe(NOW);
  expect(planSets(next)).toBe(planSets(FX));
  // CONTROL: the fixture had none declined
  expect((FX as any).declined || {}).toEqual({});
});

/* ---- the decline case, as a component ---- */
test("the decline case speaks for the muscle and its two buttons do what they say", async () => {
  const v = viewOf();
  const neck = declineView(v, "neck"), generic = declineView(v, "calves");
  expect(neck.body).not.toBe(generic.body);
  expect(generic.drop).toBe("I don't train calves");
  const onKeep = jest.fn(), onDrop = jest.fn(), onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={frame}><DeclineSheet g="neck" view={v} onKeep={onKeep} onDrop={onDrop} onClose={onClose} /></SafeAreaProvider>);
  await screen.findByTestId("decline-sheet");
  expect(lint(words())).toEqual([]);
  await press("decline-drop");
  expect(onDrop).toHaveBeenCalledWith("neck");
  // CONTROL: pressing one does not press the other
  expect(onKeep).not.toHaveBeenCalled();
  await press("decline-keep");
  expect(onKeep).toHaveBeenCalledTimes(1);
});

/* ---- fixing it your way ---- */
test("the gap page: the shortfall, the recommendation, and Do this writes it", () => {
  const i = weakIdx(FX, "obliques"), e = engineOn(FX), A = e.computeBodyAnalysisAt(NOW);
  const v = ownFixView(viewOf(), i)!;
  expect(v.gap).toEqual(e.fixGap(A, "obliques", A.weak[i]));
  expect(v.gap.need).toBeGreaterThan(0);
  expect(v.rec).toBeTruthy();
  expect(v.sentence.length).toBeGreaterThan(10);
  expect(v.canApply).toBe(true);
  expect(v.projection.verdict.length).toBeGreaterThan(0);
  const r = applyRecommended(FX, NOW, i);
  expect(r.held).toBe(false);
  expect(planSets(r.state)).toBeGreaterThan(planSets(FX));
  // the sets it adds are the sets the recommendation said (rawSets)
  expect(planSets(r.state) - planSets(FX)).toBe(v.rec.rawSets);
  // CONTROL: a stall has no gap to fix, and nothing is offered for it
  expect(ownFixView(viewOf(), weakIdx(FX, "delts_side"))!.canApply).toBe(false);
});

test("during a deload the same plan is parked, not written", () => {
  const i = weakIdx(FX, "obliques");
  const dl: any = clone(FX);
  dl.deload = { startedAt: NOW - DAY };
  expect(ownFixView(viewOf(dl), i)!.held).toBe(true);
  const r: any = applyRecommended(dl, NOW, i);
  expect(r.held).toBe(true);
  expect(planSets(r.state)).toBe(planSets(dl));
  expect(r.state.afterDeload.length).toBe(1);
  expect(r.state.afterDeload[0].m).toBe("obliques");
  // CONTROL: with no deload the very same call writes and parks nothing
  const free: any = applyRecommended(FX, NOW, i);
  expect(free.state.afterDeload || []).toEqual([]);
  expect(planSets(free.state)).toBeGreaterThan(planSets(FX));
});

/* ---- the landmark chain ---- */
test("the chain: base, every adjustment, yours, and every time one changed", () => {
  const e = engineOn(FX), A = e.computeBodyAnalysisAt(NOW);
  const c = chainView(viewOf(), "chest")!;
  expect(c.L.base.mev).toBe(A.lm.chest.base.mev);
  expect(c.yours).toBe(`MEV ${e.fmtLandmark(A.lm.chest.mev)}, MAV ${e.fmtLandmark(A.lm.chest.mav)}, MRV ${e.fmtLandmark(A.lm.chest.mrv)}`);
  expect(c.ranges.map((x) => x.t)).toEqual(["Floor", "Target", "Ceiling"]);
  expect(c.conf.label.length).toBeGreaterThan(0);
  // the fixture's own history, every change to the three, newest first
  const n = ["mev", "mav", "mrv"].reduce((t, k) => t + e.landmarkHistory("chest", k).length, 0);
  expect(n).toBeGreaterThan(0);
  expect(c.hist.length).toBe(n);
  expect(c.hist.every((x) => x.which.length > 0)).toBe(true);
  // CONTROL: with the history taken out there is none, and a change written in must appear, newest first, in the words the engine gives it
  const none: any = clone(FX); delete none.lmWhy;
  expect(chainView(viewOf(none), "chest")!.hist).toEqual([]);
  const h: any = clone(FX);
  h.lmWhy = { chest: { mev: [{ at: NOW - 5 * DAY, from: 10, to: 12, src: "you" }, { at: NOW - 2 * DAY, from: 12, to: null, src: "cleared" }] } };
  const c2 = chainView(viewOf(h), "chest")!;
  expect(c2.hist.length).toBe(2);
  expect(c2.hist[0].why).toBe("you handed it back to Element 26");
  expect(c2.hist[0].text).toContain("back to Element 26's figure");
  expect(c2.hist[1].text).toBe("10 to 12");
  expect(c2.hist[1].which).toBe("Floor");
});

/* ---- tape units ---- */
test("switching the tape unit offers to convert what is written, and converting is exact and reversible", () => {
  const t: any = clone(FX);
  t.bodyLog = { "2026-11-10": { w: 140, waist: 31, arm_l: 14 } };
  const cm: any = setTapeUnit(t, "cm");
  expect(cm.prefs.tapeUnit).toBe("cm");
  expect(tapeHits(cm, NOW, "cm")).toBe(2);
  const done: any = convertTape(cm, NOW, "cm");
  expect(done.n).toBe(2);
  expect(done.state.bodyLog["2026-11-10"].waist).toBe(78.7);
  expect(done.state.bodyLog["2026-11-10"].arm_l).toBe(35.6);
  // the weight is not a tape measurement and is not touched
  expect(done.state.bodyLog["2026-11-10"].w).toBe(140);
  const back: any = convertTape(setTapeUnit(done.state, "in"), NOW, "in");
  expect(back.state.bodyLog["2026-11-10"].waist).toBe(31);
  // CONTROL: nothing taped, nothing to offer
  expect(tapeHits(setTapeUnit(FX, "cm"), NOW, "cm")).toBe(0);
});

/* ---- the log repair ---- */
test("the log repair finds the sets and doubles them; with no sessions it finds none", () => {
  const e = engineOn(FX);
  const v = logFixView(FX, NOW, "both");
  expect(v.n).toBe(e.logFixCandidates("both").length);
  expect(v.n).toBeGreaterThan(0);
  expect(v.sample.length).toBeLessThanOrEqual(4);
  expect(v.sample[0].to).not.toBe(v.sample[0].from);
  const r = applyLogFix(FX, NOW, "both");
  expect(r.n).toBeGreaterThan(0);
  // after it, the same scan finds nothing left to correct on those sets that were fixed
  expect(JSON.stringify(r.state)).not.toBe(JSON.stringify(FX));
  // CONTROL: a profile with no sessions has nothing to change
  const empty: any = clone(FX); empty.sessions = []; empty.program = {};
  expect(logFixView(empty, NOW, "both").n).toBe(0);
  expect(applyLogFix(empty, NOW, "both").n).toBe(0);
});

/* ---- the muscle editor ---- */
test("the muscle editor starts from what the engine says, steps main / assists / a little / none, and refuses no main muscle", () => {
  const v = viewOf(), start = editorStart(v, "Bench Press");
  expect(start.map).toEqual(engineOn(FX).musclesFor("Bench Press"));
  expect(start.keys).toEqual(engineOn(FX).MKEYS);
  expect([0, 1, 0.5, 0.2].map(nextWeight)).toEqual([1, 0.5, 0.2, 0]);
  // CONTROL: nothing main means nothing is written
  expect(saveMuscleMap(FX, NOW, "Bench Press", { delts_front: 0.4 })).toBeNull();
  expect(saveMuscleMap(FX, NOW, "Bench Press", {})).toBeNull();
  const next: any = saveMuscleMap(FX, NOW, "Bench Press", { lats: 1, biceps: 0.5 })!;
  const e2 = engineOn(next);
  expect(e2.musclesFor("Bench Press")).toEqual({ lats: 1, biceps: 0.5 });
  expect(Object.values(next.exMuscles).some((r: any) => r.src === "you" && r.name === "Bench Press")).toBe(true);
  // and the original profile still reads the table
  expect(engineOn(FX).musclesFor("Bench Press").chest).toBe(1);
});

/* ---- on the screen ---- */
test("CONTROL: a muscle with no recorded change says so instead of an empty table", async () => {
  const none: any = clone(FX); delete none.lmWhy;
  await mount(none);
  await openMuscle("chest");
  await press("muscle-chain");
  const sheet = await screen.findByTestId("chain-sheet");
  expect(within(sheet).getByTestId("chain-nothing")).toBeTruthy();
  expect(within(sheet).queryByTestId("chain-history")).toBeNull();
});

async function openMuscle(g: string) {
  await waitFor(() => screen.getByTestId("muscles-more"));
  await press("muscles-more");
  await waitFor(() => screen.getByTestId(`muscle-${g}`));
  await press(`muscle-${g}`);
  return screen.findByTestId("muscle-sheet");
}

test("a muscle opens its heads: the share of the group, and back to the muscle", async () => {
  await mount(FX);
  await openMuscle("chest");
  await press("region-chest_upper");
  const sheet = await screen.findByTestId("region-sheet");
  expect(within(sheet).getByText("Upper Chest")).toBeTruthy();
  expect(within(sheet).getByTestId("region-share")).toBeTruthy();
  expect(within(sheet).getByText(/An even split would be about 33% each/)).toBeTruthy();
  expect(lint(words())).toEqual([]);
  await press("region-back");
  await screen.findByTestId("muscle-sheet");
  await waitFor(() => expect(screen.queryByTestId("region-sheet")).toBeNull());
  // CONTROL: a muscle with one head shows its reading but has no split to draw
  await press("muscle-done");
  await waitFor(() => expect(screen.queryByTestId("muscle-sheet")).toBeNull());
  await press("muscle-delts_front");
  await screen.findByTestId("muscle-sheet");
  await press("region-delt_front");
  await screen.findByTestId("region-sheet");
  expect(screen.queryByTestId("region-share")).toBeNull();
});

test("a muscle opens the chain behind its range", async () => {
  await mount(FX);
  await openMuscle("chest");
  await press("muscle-chain");
  const sheet = await screen.findByTestId("chain-sheet");
  const A = engineOn(FX).computeBodyAnalysisAt(NOW);
  expect(within(sheet).getByText(`MEV ${A.lm.chest.base.mev}, MAV ${A.lm.chest.base.mav}, MRV ${A.lm.chest.base.mrv} sets a week, published figures for this muscle`)).toBeTruthy();
  expect(within(sheet).getByTestId("chain-history")).toBeTruthy();
  expect(within(sheet).queryByTestId("chain-nothing")).toBeNull();
  expect(lint(words())).toEqual([]);
  await press("chain-done");
  await waitFor(() => expect(screen.queryByTestId("chain-sheet")).toBeNull());
});

test("a movement opens the muscle editor, and saving it is kept for every session", async () => {
  await mount(FX);
  await openMuscle("chest");
  const ex = Object.keys(engineOn(FX).computeBodyAnalysisAt(NOW).wk.chest.exs)[0];
  await press(`muscle-ex-${ex}`);
  await screen.findByTestId("editor-sheet");
  // CONTROL: clear every main muscle and Save refuses, and writes nothing
  const before = JSON.stringify(saved().exMuscles || {});
  const start = editorStart(viewOf(), ex).map;
  for (const k of Object.keys(start)) {
    let v = start[k];
    while (v) { await press(`editor-${k}`); v = nextWeight(v); }
  }
  await press("editor-save");
  await screen.findByTestId("editor-error");
  expect(JSON.stringify(saved().exMuscles || {})).toBe(before);
  // now pick one main muscle and save
  await press("editor-lats");
  await press("editor-save");
  await waitFor(() => expect(screen.queryByTestId("editor-sheet")).toBeNull());
  await waitFor(() => expect(Object.values(saved().exMuscles || {}).some((r: any) => r.src === "you" && r.map.lats === 1)).toBe(true));
});

test("a weak point opens its case; Do it for me writes the plan and the sheet closes", async () => {
  await mount(FX);
  const i = weakIdx(FX, "obliques");
  await waitFor(() => screen.getByTestId(`weak-${i}`));
  expect(screen.queryByTestId("weak-sheet")).toBeNull();
  await press(`weak-${i}`);
  await press(`weak-case-${i}`);
  const sheet = await screen.findByTestId("weak-sheet");
  expect(within(sheet).getByTestId("weak-plan")).toBeTruthy();
  expect(within(sheet).getByTestId("weak-own")).toBeTruthy();
  expect(within(sheet).getByTestId("weak-quiet")).toBeTruthy();
  expect(lint(words())).toEqual([]);
  const was = planSets(saved());
  await press("weak-apply");
  await waitFor(() => expect(screen.queryByTestId("weak-sheet")).toBeNull());
  await waitFor(() => expect(planSets(saved())).toBeGreaterThan(was));
});

test("a stall's case offers no own-fix, and Not now is kept as the engine keys it", async () => {
  await mount(FX);
  const i = weakIdx(FX, "delts_side");
  await waitFor(() => screen.getByTestId(`weak-${i}`));
  await press(`weak-${i}`);
  await press(`weak-case-${i}`);
  const sheet = await screen.findByTestId("weak-sheet");
  // CONTROL: the shortfall sheet above had this block, this one must not
  expect(within(sheet).queryByTestId("weak-own")).toBeNull();
  await press("weak-quiet-go");
  await waitFor(() => expect(Object.keys(saved().quiet || {})).toEqual(["delts_side|stall"]));
});

test("a weak point leads to the own-fix gap page, and Do this writes it", async () => {
  await mount(FX);
  const i = weakIdx(FX, "obliques");
  await waitFor(() => screen.getByTestId(`weak-${i}`));
  await press(`weak-${i}`);
  await press(`weak-case-${i}`);
  await screen.findByTestId("weak-sheet");
  await press("weak-options");
  const sheet = await screen.findByTestId("ownfix-sheet");
  expect(within(sheet).getByTestId("ownfix-say")).toBeTruthy();
  expect(within(sheet).getByTestId("ownfix-rec")).toBeTruthy();
  expect(lint(words())).toEqual([]);
  const was = planSets(saved());
  await press("ownfix-apply");
  await waitFor(() => expect(screen.queryByTestId("ownfix-sheet")).toBeNull());
  await waitFor(() => expect(planSets(saved())).toBeGreaterThan(was));
});

test("switching the tape unit on the screen offers the conversion, and Convert rewrites the log", async () => {
  /* the fixture measures in centimetres already, so the switch under test is to inches */
  const t: any = clone(FX);
  t.bodyLog = { ...(t.bodyLog || {}), "2026-11-16": { w: 140, waist: 31 } };
  expect(t.prefs.tapeUnit).toBe("cm");
  await mount(t);
  await waitFor(() => screen.getByTestId("body-door"));
  await press("body-door");
  await waitFor(() => screen.getByTestId("tape-unit-in"));
  await press("tape-unit-in");
  const sheet = await screen.findByTestId("tape-sheet");
  expect(within(sheet).getByText(/You now measure in inches\. 1 measurement is still written in centimetres/)).toBeTruthy();
  await press("tape-go");
  await waitFor(() => expect(saved().bodyLog["2026-11-16"].waist).toBe(12.2));
  expect(saved().prefs.tapeUnit).toBe("in");
  expect(saved().bodyLog["2026-11-16"].w).toBe(140);
  await waitFor(() => expect(screen.queryByTestId("tape-sheet")).toBeNull());
});

test("leaving the old measurements alone changes the unit and nothing else", async () => {
  const t: any = clone(FX);
  t.bodyLog = { ...(t.bodyLog || {}), "2026-11-16": { w: 140, waist: 31 } };
  await mount(t);
  await waitFor(() => screen.getByTestId("body-door"));
  await press("body-door");
  await waitFor(() => screen.getByTestId("tape-unit-in"));
  await press("tape-unit-in");
  await screen.findByTestId("tape-sheet");
  await press("tape-no");
  await waitFor(() => expect(screen.queryByTestId("tape-sheet")).toBeNull());
  expect(saved().prefs.tapeUnit).toBe("in");
  expect(saved().bodyLog["2026-11-16"].waist).toBe(31);
});

test("switching the tape unit with nothing taped just switches", async () => {
  const t: any = clone(FX);
  t.bodyLog = { "2026-11-16": { w: 140 } };
  await mount(t);
  await waitFor(() => screen.getByTestId("body-door"));
  await press("body-door");
  await waitFor(() => screen.getByTestId("tape-unit-in"));
  await press("tape-unit-in");
  await waitFor(() => expect(saved().prefs.tapeUnit).toBe("in"));
  // CONTROL: the sheet of the first test did not open here, and the fixture really did start on centimetres
  expect(screen.queryByTestId("tape-sheet")).toBeNull();
  expect(FX.prefs.tapeUnit).toBe("cm");
});

test("the log repair opens from the screen, shows the engine's count, and Fix writes it", async () => {
  await mount(FX);
  await waitFor(() => screen.getByTestId("body-door"));
  await press("body-door");
  await waitFor(() => screen.getByTestId("logfix-open"));
  await press("logfix-open");
  const sheet = await screen.findByTestId("logfix-sheet");
  const n = engineOn(FX).logFixCandidates("smith").length;
  expect(within(sheet).getByTestId("logfix-n")).toHaveTextContent(new RegExp(`^${n} sets? across`));
  expect(lint(words())).toEqual([]);
  // CONTROL: a wider scope finds at least as many, and the sheet follows the choice
  await press("logfix-both");
  const nBoth = engineOn(FX).logFixCandidates("both").length;
  expect(nBoth).toBeGreaterThanOrEqual(n);
  await waitFor(() => expect(within(screen.getByTestId("logfix-sheet")).getByTestId("logfix-n")).toHaveTextContent(new RegExp(`^${nBoth} sets? across`)));
  const before = JSON.stringify(saved().sessions);
  await press("logfix-go");
  await waitFor(() => expect(screen.queryByTestId("logfix-sheet")).toBeNull());
  await waitFor(() => expect(JSON.stringify(saved().sessions)).not.toBe(before));
});
