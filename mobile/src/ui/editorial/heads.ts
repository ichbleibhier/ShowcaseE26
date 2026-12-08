/* THE GLASS HEADS (lane RH): which pre-rendered liquid-glass clip each phone screen plays in its head, and the word that is
   baked into it. Rendered by lane RS (handoff/lanes/RS.md): every head is a 390 x 420 pt canvas (the paper head 390 x 300)
   drawn at 3x, with the word refracted by the glass. The word is given to screen readers as the label instead of being
   drawn a second time. `crop` is the part of the canvas worth showing (pt, from the top): the shapes never leave it,
   so the head is a band of its own height rather than 420 pt of mostly empty ground.
   Today, Plan and the Today hero files (ui/heroes.ts) are not touched: History keeps its shipped capsule. */
import { GLASS_DAY } from "../heroes";

type Head = { video: number; poster: number; word: string; w: number; h: number; crop: readonly [number, number]; blend?: boolean; say: string };
const mk = (video: number, poster: number, word: string, crop: readonly [number, number], h = 420, blend = false): Head => ({ video, poster, word, w: 390, h, crop, blend,
  /* what a screen reader says: the baked word without its full stop, and a split word ("re / search.") joined, except where it is two words */
  say: word === "day / one." ? "day one" : word.replace(/\./g, "").replace(/\s*\/\s*/g, "") });

export const HEADS = {
  /* the text-free plate: the live clock is drawn under it; the clip is blended with `screen` so its black adds nothing */
  workout: mk(require("../../../assets/hero/hero-workout-plate-glass.mp4"), require("../../../assets/hero/hero-workout-plate-glass.webp"), "", [62, 358], 420, true),
  rest: mk(require("../../../assets/hero/hero-rest-drop.mp4"), require("../../../assets/hero/hero-rest-drop.webp"), "rest.", [58, 385]),
  cycle: mk(require("../../../assets/hero/hero-cycle.mp4"), require("../../../assets/hero/hero-cycle.webp"), "cycle.", [91, 420]),
  body: mk(require("../../../assets/hero/hero-body.mp4"), require("../../../assets/hero/hero-body.webp"), "body.", [93, 382]),
  research: mk(require("../../../assets/hero/hero-research.mp4"), require("../../../assets/hero/hero-research.webp"), "re / search.", [99, 388]),
  paper: mk(require("../../../assets/hero/hero-research-paper.mp4"), require("../../../assets/hero/hero-research-paper.webp"), "paper.", [36, 257], 300),
  settings: mk(require("../../../assets/hero/hero-settings-band.mp4"), require("../../../assets/hero/hero-settings-band.webp"), "set / tings.", [63, 403]),
  records: mk(require("../../../assets/hero/hero-records.mp4"), require("../../../assets/hero/hero-records.webp"), "rec / ords.", [65, 373]),
  welcome: mk(require("../../../assets/hero/hero-welcome.mp4"), require("../../../assets/hero/hero-welcome.webp"), "hello.", [51, 411]),
  welcome26: mk(require("../../../assets/hero/hero-welcome-26.mp4"), require("../../../assets/hero/hero-welcome-26.webp"), "26.", [16, 420]),
  historyEmpty: mk(require("../../../assets/hero/hero-history-empty.mp4"), require("../../../assets/hero/hero-history-empty.webp"), "day / one.", [77, 384]),
  "finished-a": mk(require("../../../assets/hero/hero-finished-a.mp4"), require("../../../assets/hero/hero-finished-a.webp"), "a.", [66, 374]),
  "finished-b": mk(require("../../../assets/hero/hero-finished-b.mp4"), require("../../../assets/hero/hero-finished-b.webp"), "b.", [66, 374]),
  "finished-c": mk(require("../../../assets/hero/hero-finished-c.mp4"), require("../../../assets/hero/hero-finished-c.webp"), "c.", [66, 374]),
  "finished-d": mk(require("../../../assets/hero/hero-finished-d.mp4"), require("../../../assets/hero/hero-finished-d.webp"), "d.", [66, 374]),
  "finished-f": mk(require("../../../assets/hero/hero-finished-f.mp4"), require("../../../assets/hero/hero-finished-f.webp"), "f.", [66, 374]),
  "session-push-a": mk(require("../../../assets/hero/hero-session-push-a.mp4"), require("../../../assets/hero/hero-session-push-a.webp"), "push a.", [66, 368]),
  "session-push-b": mk(require("../../../assets/hero/hero-session-push-b.mp4"), require("../../../assets/hero/hero-session-push-b.webp"), "push b.", [66, 368]),
  "session-pull-a": mk(require("../../../assets/hero/hero-session-pull-a.mp4"), require("../../../assets/hero/hero-session-pull-a.webp"), "pull a.", [66, 368]),
  "session-pull-b": mk(require("../../../assets/hero/hero-session-pull-b.mp4"), require("../../../assets/hero/hero-session-pull-b.webp"), "pull b.", [66, 368]),
  "session-legs-a": mk(require("../../../assets/hero/hero-session-legs-a.mp4"), require("../../../assets/hero/hero-session-legs-a.webp"), "legs a.", [66, 368]),
  "session-legs-b": mk(require("../../../assets/hero/hero-session-legs-b.mp4"), require("../../../assets/hero/hero-session-legs-b.webp"), "legs b.", [66, 368]),
} as const;
export type HeadKey = keyof typeof HEADS;
export type HeadArt = Head;

/* The workout head is the live clock with the plate over it. The plate canvas is drawn at WORKOUT.scale (right edge on the screen's right edge, as its plate bleeds off the canvas there) so the
   142 pt clock of the canvas becomes a 99 pt live clock; `top`/`bottom` are the canvas rows shown (the plate's extent), `baseline` and `left` where the canvas puts the clock. */
export const WORKOUT = { scale: 0.7, fontSize: 99, lineHeight: 83, baseline: 250, left: -4, top: 92, bottom: 335 } as const;

/* Finished: one head per grade letter (a, b, c, d, f). A plus or minus is not baked: the live grade line shows the exact grade. */
export function finishedHead(grade: string | null | undefined): HeadKey | null {
  const l = String(grade || "").trim().charAt(0).toLowerCase();
  return l === "a" || l === "b" || l === "c" || l === "d" || l === "f" ? (`finished-${l}` as HeadKey) : null;
}
/* Session detail: the six days with art (GLASS_DAY, as Today). Any other day: no head, the live display word. */
export function sessionHead(workoutId: string | null | undefined): HeadKey | null {
  const k = workoutId ? GLASS_DAY[workoutId] : undefined;
  return k ? (`session-${k}` as HeadKey) : null;
}
