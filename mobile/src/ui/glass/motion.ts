/* HOW A LIVE GLASS SHAPE MOVES: a port of glass/glass3d.js's loop, line for line, with no
   React and no Skia in it, so it runs on the UI thread as a worklet and in tests as plain
   code. Every function is marked "worklet" for Reanimated and works the same without it.

   * Drag turns the shape about the axis across your finger; a drag the width of the
     shape turns it 2.6 radians. Let go while moving and it keeps turning, slowing to 18%
     of its speed each second. Hold still before letting go and it stops.
   * A tap (under 6 px of travel) sets it wobbling like jelly; the wobble dies to 6% per second.
   * Otherwise it turns slowly about its idle axis.
   * The governor: if frames average a quarter slower than 60 a second, it steps down
     (fewer pixels, then skipped frames, then no idle turn), as the web does, so a slow
     phone shows a calmer shape instead of a stuttering one. */

export type Quat = [number, number, number, number];
export interface ShapeState {
  type: number; x: number; y: number; size: number;
  q: Quat; idle: [number, number, number]; vel: [number, number, number]; wob: number; wph: number;
}
export interface Pose { tiltX?: number; tiltY?: number; tiltZ?: number; idle?: number[] }

export function qmul(a: Quat, b: Quat): Quat {
  "worklet";
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
export function qaxis(x: number, y: number, z: number, ang: number): Quat {
  "worklet";
  const l = Math.hypot(x, y, z) || 1, s = Math.sin(ang / 2);
  return [x / l * s, y / l * s, z / l * s, Math.cos(ang / 2)];
}
export function qnorm(q: Quat): Quat {
  "worklet";
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
/* object -> world, returned as world -> object (transpose) for the shader, column-major */
export function qmat(q: Quat): number[] {
  "worklet";
  const [x, y, z, w] = q;
  const m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z),
    2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}
export function makeShape(type: number, x: number, y: number, size: number, pose: Pose): ShapeState {
  "worklet";
  const q = qnorm(qmul(qaxis(1, 0, 0, pose.tiltX ?? .5), qmul(qaxis(0, 1, 0, pose.tiltY ?? -.6), qaxis(0, 0, 1, pose.tiltZ || 0))));
  const idle = (pose.idle || [0, .25, 0]) as number[];
  return { type, x, y, size, q, idle: [idle[0], idle[1], idle[2]], vel: [0, 0, 0], wob: 0, wph: 0 };
}

/* Touch, in the canvas's points. */
export interface Drag { i: number; moved: number; lx: number; ly: number; lt: number }
export function pick(shapes: ShapeState[], x: number, y: number): number {
  "worklet";
  for (let i = 0; i < shapes.length; i++) if (Math.hypot(x - shapes[i].x, y - shapes[i].y) < shapes[i].size * .42) return i;
  return -1;
}
export function dragStart(shapes: ShapeState[], x: number, y: number, now: number): Drag | null {
  "worklet";
  const i = pick(shapes, x, y);
  if (i < 0) return null;
  shapes[i].vel = [0, 0, 0];
  return { i, moved: 0, lx: x, ly: y, lt: now };
}
export function dragMove(shapes: ShapeState[], d: Drag, x: number, y: number, now: number) {
  "worklet";
  const s = shapes[d.i];
  const dx = x - d.lx, dy = y - d.ly, dt = Math.max(8, now - d.lt) / 1000;
  d.moved += Math.hypot(dx, dy);
  const k = 2.6 / s.size;
  if (Math.hypot(dx, dy) > 0) s.q = qnorm(qmul(qaxis(dy, dx, 0, Math.hypot(dx, dy) * k), s.q));
  s.vel = [dy * k / dt, dx * k / dt, 0];
  d.lx = x; d.ly = y; d.lt = now;
}
export function dragEnd(shapes: ShapeState[], d: Drag, now: number) {
  "worklet";
  const s = shapes[d.i];
  if (d.moved < 6) { s.wob = 1; s.vel = [0, 0, 0]; }
  if (now - d.lt > 80) s.vel = [0, 0, 0];
}

/* One step of time for every shape not held. `still`: no idle turn (Reduce Motion, or the
   governor's last step). Returns whether anything is still moving on its own. */
export function step(shapes: ShapeState[], dt: number, held: number, still: boolean): boolean {
  "worklet";
  dt = Math.min(.05, Math.max(0, dt));
  let moving = held >= 0;
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    if (i !== held) {
      const sp = Math.hypot(s.vel[0], s.vel[1], s.vel[2]);
      if (sp > .001) {
        s.q = qnorm(qmul(qaxis(s.vel[0], s.vel[1], s.vel[2], sp * dt), s.q));
        const f = Math.pow(.18, dt); s.vel = [s.vel[0] * f, s.vel[1] * f, s.vel[2] * f];
      }
      if (!still) { const ia = Math.hypot(s.idle[0], s.idle[1], s.idle[2]); s.q = qnorm(qmul(qaxis(s.idle[0], s.idle[1], s.idle[2], ia * dt), s.q)); }
    }
    s.wob *= Math.pow(.06, dt); s.wph += dt * 22;
    if (s.wob > .01 || Math.hypot(s.vel[0], s.vel[1], s.vel[2]) > .001) moving = true;
  }
  return moving;
}

/* The shader's uniforms for these shapes, in the shader's own units (device pixels). */
export function uniformsFor(shapes: ShapeState[], look: { a: number[]; b: number[]; d: number[]; k: number[]; o?: number },
  w: number, h: number, px: number, t: number, transparent: boolean) {
  "worklet";
  const uC: number[][] = [], uM: number[][] = [], uW: number[][] = [];
  for (let i = 0; i < 3; i++) {
    const s = shapes[i];
    uC.push(s ? [s.x, s.y, s.size, s.type] : [0, 0, 0, 0]);
    const m = s ? qmat(s.q) : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    uM.push(m);
    uW.push(s ? [s.wob * .045, s.wph, 0, 0] : [0, 0, 0, 0]);
  }
  return { uRes: [w * px, h * px], uT: t, uN: Math.min(3, shapes.length), uC, uM, uW, uPx: px, uTr: transparent ? 1 : 0,
    uA: look.a, uB: look.b, uD: look.d, uK: look.k, uO: look.o || 0 };
}

/* THE GOVERNOR. Frame times are averaged; past the budget it steps down. Levels:
   0 full, 1-3 fewer pixels (render scale 0.85, 0.7, 0.55 of the screen's), 4 every second
   frame, 5 every third, 6 calm (no idle turn; touch still turns it). It never steps back
   up during a visit: a phone that was hot a moment ago will be again. */
export const SCALES = [1, .85, .7, .55];
export interface Governor { avg: number; seen: number; level: number }
export const newGovernor = (): Governor => ({ avg: 0, seen: 0, level: 0 });
export function govern(g: Governor, frameMs: number, budgetMs: number): boolean {
  "worklet";
  /* frameMs is the time between screen refreshes, skipped draws or not (the phone's frame
     callback runs every refresh; the web's loop only ran on drawn frames, hence its
     allowance for skipping, which is not wanted here). */
  g.avg = g.seen === 0 ? frameMs : g.avg * .9 + frameMs * .1; g.seen++;
  if (g.seen > 40 && g.avg > budgetMs * 1.25 && g.level < 6) { g.level++; g.avg = 0; g.seen = 0; return true; }
  return false;
}
export const renderScale = (g: Governor) => { "worklet"; return SCALES[Math.min(3, g.level)]; };
export const frameStride = (g: Governor) => { "worklet"; return g.level >= 5 ? 3 : g.level >= 4 ? 2 : 1; };
export const calm = (g: Governor) => { "worklet"; return g.level >= 6; };
