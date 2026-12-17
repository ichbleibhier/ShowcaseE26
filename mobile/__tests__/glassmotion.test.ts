/* The live glass's motion (src/ui/glass/motion.ts), the web's glass3d.js loop ported. */
import * as M from "../src/ui/glass/motion";
import { EXTRA, LOOKS, POSE, TYPES, live3dPlace, live3dSpot, lookFor } from "../src/ui/glass/glass.generated";

const torus = () => M.makeShape(TYPES.indexOf("torus"), 100, 100, 200, POSE.torus);
const angle = (a: M.Quat, b: M.Quat) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

test("a touch on the shape takes it; one off the shape is left to the screen", () => {
  const sh = [torus()];
  expect(M.dragStart(sh, 100, 100, 0)).not.toBeNull();
  expect(M.dragStart(sh, 100 + 200 * .43, 100, 0)).toBeNull();
  expect(M.dragStart(sh, 5, 5, 0)).toBeNull();
});

test("a 200-point drag on a 200-point shape turns it 2.6 radians, about the axis across the finger", () => {
  const sh = [torus()]; const q0 = sh[0].q;
  const d = M.dragStart(sh, 20, 100, 0)!;
  for (let i = 1; i <= 20; i++) M.dragMove(sh, d, 20 + i * 10, 100, i * 16);
  expect(angle(q0, sh[0].q)).toBeCloseTo(2.6, 5);     // 200 px x 2.6 / 200
  expect(sh[0].vel[1]).toBeGreaterThan(0); expect(sh[0].vel[0]).toBe(0);
});

test("a flick keeps turning and slows to 18% a second; held still before letting go, it stops", () => {
  const sh = [torus()]; sh[0].idle = [0, 0, 0];
  let d = M.dragStart(sh, 60, 100, 0)!;
  M.dragMove(sh, d, 100, 100, 16); M.dragEnd(sh, d, 20);
  const v0 = sh[0].vel[1];
  for (let i = 0; i < 50; i++) M.step(sh, .02, -1, true);
  expect(sh[0].vel[1] / v0).toBeCloseTo(.18, 5);
  d = M.dragStart(sh, 60, 100, 2000)!;
  M.dragMove(sh, d, 100, 100, 2016); M.dragEnd(sh, d, 2200);
  expect(sh[0].vel).toEqual([0, 0, 0]);
});

test("a tap wobbles it, and the wobble dies to 6% a second", () => {
  const sh = [torus()];
  const d = M.dragStart(sh, 100, 100, 0)!; M.dragMove(sh, d, 102, 101, 30); M.dragEnd(sh, d, 40);
  expect(sh[0].wob).toBe(1);
  for (let i = 0; i < 50; i++) M.step(sh, .02, -1, false);
  expect(sh[0].wob).toBeCloseTo(.06, 5);
});

test("left alone it turns at its idle rate, unless still (Reduce Motion), and a long frame cannot jump it", () => {
  const a = [torus()], b = [torus()]; const q0 = a[0].q;
  M.step(a, .016, -1, false); M.step(b, .016, -1, true);
  expect(angle(q0, a[0].q)).toBeCloseTo(Math.hypot(...POSE.torus.idle!) * .016, 6);
  expect(b[0].q).toEqual(q0);
  expect(M.step(b, .016, -1, true)).toBe(false);          // nothing to redraw
  const c = [torus()]; M.step(c, 2, -1, false);            // a 2 s stall counts as 50 ms
  expect(angle(q0, c[0].q)).toBeCloseTo(Math.hypot(...POSE.torus.idle!) * .05, 6);
});

test("uniforms are in device pixels and always three slots, as the shader declares", () => {
  const u = M.uniformsFor([torus()], { a: [1], b: [2], d: [3], k: [4] }, 390, 244, 3, 1.5, true);
  expect(u.uRes).toEqual([1170, 732]); expect(u.uPx).toBe(3); expect(u.uN).toBe(1); expect(u.uTr).toBe(1);
  expect(u.uC.length).toBe(3); expect(u.uM.length).toBe(3); expect(u.uW.length).toBe(3);
  expect(u.uC[0]).toEqual([100, 100, 200, TYPES.indexOf("torus")]);
  const m = u.uM[0];                                        // a rotation: rows of unit length
  for (let r = 0; r < 3; r++) expect(Math.hypot(m[r], m[r + 3], m[r + 6])).toBeCloseTo(1, 9);
});

test("the governor: a phone that keeps up is left alone; one that cannot steps down, never back up", () => {
  const g = M.newGovernor();
  for (let i = 0; i < 600; i++) M.govern(g, 16.7, 1000 / 60);
  expect(g.level).toBe(0);
  const seen: number[] = [];
  for (let i = 0; i < 2000; i++) if (M.govern(g, 40, 1000 / 60)) seen.push(g.level);
  expect(seen).toEqual([1, 2, 3, 4, 5, 6]);
  expect(M.renderScale(g)).toBe(.55); expect(M.frameStride(g)).toBe(3); expect(M.calm(g)).toBe(true);
  for (let i = 0; i < 600; i++) M.govern(g, 5, 1000 / 60);
  expect(g.level).toBe(6);
  // 120 Hz frames are well inside the budget
  const p = M.newGovernor(); for (let i = 0; i < 600; i++) M.govern(p, 8.3, 1000 / 60); expect(p.level).toBe(0);
});

/* The owner asked for a bigger shape on History ("very bland and empty add a bigger liquid
   shape to it"), and then for a quieter version of it ("i like d but i dont like the star").
   So the web's history placement moved [.84, .86, .5] -> [.88, .72, 1.0] -> [.84, .70, .95],
   and the lone torus became a blob with one ring above it. Old expectations, for the record:
   x = 390 * .84 with size 195 (half the width), then x = 390 * .88 with the full width.
   Neither was wrong; each described a composition this screen no longer has. */
test("the shape sits where the web puts it: History's blob low and right, off the figure", () => {
  const p = live3dPlace("history", { left: 0, top: 0, width: 390, height: 220, bottom: 220 });
  expect(p.x).toBeCloseTo(390 * .84);
  expect(p.size).toBeCloseTo(Math.min(390 * .95, 220 * 1.02));   // nearly the width, capped by the band
  expect(p.size).toBeGreaterThan(195);                           // bigger than it was: the control
  expect(p.y).toBeLessThanOrEqual(220 - p.size * .3 + 1e-9);
});

test("the one accent lands off the count and inside the band", () => {
  const hr = { left: 0, top: 0, width: 390, height: 440, bottom: 440 };
  const extra = EXTRA.history;
  expect(extra.map((x) => x.type)).toEqual(["links"]);
  for (const a of extra) {
    const s = live3dSpot(hr, a.at);
    expect(s.size).toBeLessThan(live3dPlace("history", hr).size);   // an accent, not a rival
    expect(s.y - s.size / 2).toBeGreaterThan(70);                   // clear of the title row
    expect(s.y + s.size / 2).toBeLessThanOrEqual(440);
  }
});

/* The shading is the screen's own (index.html LIVE3D_LOOK), and only History asks for one. */
test("History wears its own shade and every other screen wears the original X", () => {
  expect(lookFor("history")).toBe("steel");
  expect(LOOKS.steel).toBeTruthy();
  expect(LOOKS.steel.a[2]).toBe(0);                     // no glazing bars: what made it look dirty
  expect(LOOKS.steel.a[3]).toBeLessThan(.05);           // and almost no colour split: steel has none
  for (const s of ["today", "rest", "body", "program", "research", "settings", "workout", "move"]) {
    expect(lookFor(s)).toBe("xmatch");
  }
});

/* The History work above touched GlassCanvas and the generated glass, which the Today hero
   lock covers, so this pins what must NOT have moved: Today still draws one shape, in the
   same spot, and gains no accents. */
test("Today's hero is untouched by History's composition", () => {
  const hr = { left: 0, top: 0, width: 390, height: 340, bottom: 340 };
  const p = live3dPlace("today", hr);
  expect(p.x).toBeCloseTo(390 * .74);
  expect(p.size).toBeCloseTo(Math.min(390 * .82, 340 * 1.02));
  expect(p.y).toBeCloseTo(Math.min(340 * .42, 340 - p.size * .3));
  expect(EXTRA.today).toBeUndefined();
  expect(EXTRA.history).toHaveLength(1);   // the control: the map is not simply empty
});
