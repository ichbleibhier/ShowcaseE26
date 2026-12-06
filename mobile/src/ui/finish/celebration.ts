/* THE WEB'S FINISH CELEBRATION, AS NUMBERS (index.html celebrate() and quietFinish()).

   Kept apart from the drawing so the timing and the words can be tested without a screen.

   * A workout ends QUIETLY: the room goes dark, the day and date, the score counting up out
     of 0 as a percentage (holds 420 ms, then 1500 ms in-out cubic), and under it the one
     thing the session produced (the web's own sessionHeadline(), from the engine), or the
     volume moved, or "Logged.". Tap or 4.8 s, then a 420 ms fade, then the grade card.
   * A finished CYCLE keeps everything: the plate ("6/6") drops at 550 ms for 620 ms,
     "FULL CYCLE COMPLETE" at 950 ms, confetti (130 pieces) at 1220 ms when the plate
     lands, the volume counting up from 1250 ms for 1400 ms. Tap or 6 s, then 540 ms fade.
   * Reduce Motion: no celebration at all; straight to the grade card (as the web). */
export type CeleKind = "workout" | "cycle";

export const QUIET = { hold: 420, dur: 1500, auto: 4800, fade: 420 } as const;
export const CYCLE = { plateAt: 550, plateDur: 620, textAt: 950, confettiAt: 1220, confetti: 130,
  volAt: 1250, volDur: 1400, auto: 6000, fade: 540 } as const;

/* quietFinish's count: in-out cubic */
export const inOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/* the volume roll's: out cubic */
export const outCubic = (p: number) => 1 - Math.pow(1 - p, 3);

/* What the score reads t ms after the overlay went up. */
export function quietCount(to: number, t: number): number {
  const p = Math.min(1, Math.max(0, (t - QUIET.hold) / QUIET.dur));
  return p >= 1 ? to : Math.round(to * inOutCubic(p));
}
/* What the volume reads t ms after the cycle overlay went up. */
export function cycleVolume(volume: number, t: number): number {
  const p = Math.min(1, Math.max(0, (t - CYCLE.volAt) / CYCLE.volDur));
  return Math.round(volume * outCubic(p));
}

export interface CeleContent {
  kind: CeleKind;
  kicker: string;            // "Push A · Tue, Dec 6" (workout)
  pct: number | null;        // the score as a whole percentage; null shows a tick
  head: { title: string; sub: string } | null;
  plainLine: string;         // under the score when there is no headline
  plate: string;             // "6/6" (cycle)
  volume: number;            // rounded, in the unit logged
  unit: string;
  color: string;             // the score's colour (the web's gradeColor, from the engine)
}
export function celeContent(o: {
  cycle: boolean; dayName: string; date: string; quality: { pct?: number } | null;
  head: { title: string; sub?: string } | null; volume: number; unit: string; rotation: number;
  color?: string;
}): CeleContent {
  const pct = o.quality && o.quality.pct != null ? Math.round(o.quality.pct * 100) : null;
  const vol = Math.round(o.volume || 0);
  return {
    kind: o.cycle ? "cycle" : "workout",
    kicker: o.dayName + " · " + o.date,
    pct,
    head: o.head ? { title: o.head.title, sub: o.head.sub || "" } : null,
    plainLine: vol > 0 ? vol.toLocaleString() + " " + o.unit + " moved" : "Logged.",
    plate: o.rotation + "/" + o.rotation,
    volume: vol,
    unit: o.unit,
    color: o.color || "#E9E6E1",
  };
}

/* The confetti's colours: index.html palette(), Object.values(DAY_HEX) with its var()s
   resolved, repeats kept (they weight the draw the same way). */
export const CONFETTI = ["#db6259", "#4f7cc9", "#ddd8cc", "#e07aa0", "#54aabd", "#9aa681",
  "#db6259", "#4f7cc9", "#E8C547", "#4a9358", "#ddd8cc"];
