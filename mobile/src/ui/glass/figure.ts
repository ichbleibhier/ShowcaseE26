/* WHAT THE LIVE GLASS SITS ON, AND WHERE: each screen's hero band and the figure set in it,
   as the web sets them (index.html, the .dg-ghero / .dg-num rules near "THE NUMBER THE
   GLASS WAS DRAWN TO SIT ON", and glass/layout.js for the band heights). The glass's own
   place comes from the web's live3dPlace (glass.generated.ts), which was tuned to these
   figures: "a number is never under the glass" on History and Workout, it only crosses
   the corner of the last digit.

   All in points, for a hero as wide as the screen (w). The web's 100vw is that width.

   * History: the session count, huge (the design sizes it at 300 px; per digit so three
     figures still fit), 96 down and 10 off the left edge. Its caption is for screen
     readers only, as on the web.
   * Workout: the elapsed clock, centred in the band; h:mm:ss is set smaller.
   * Settings: the phone's word "settings." where the plain hero puts it. (The web's
     Settings says "you." at a size made for four letters; the phone's tab is Settings.)

   One difference, on purpose: on the web the Workout glass floats over the first card
   and lets every touch through. A layer over a card on the phone would take that card's
   taps, so here the glass stays in its band. */
export interface Figure { text: string; size: number; lh: number; track: number; x: number; y: number }

const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(hi, v));

/* glass/layout.js: screens.history.hero 390 x 440, workout 390 x 340; the band keeps that
   shape at any width (aspect-ratio: 390 / h). */
export function heroBand(scene: string, w: number): number {
  if (scene === "history") return Math.round(w * 440 / 390);
  if (scene === "workout") return Math.round(w * 340 / 390);
  return 340;
}

export function figureFor(scene: string, text: string, w: number, h: number): Figure {
  if (scene === "history") {
    const size = Math.min(300, (w - 20) / Math.max(1, text.length) * 1.55);
    return { text, size, lh: .9, track: -.03 * size, x: -10, y: 96 };
  }
  if (scene === "workout") {
    /* index.html: data-long when the clock is over five characters (1:00:00 and on) */
    const size = text.length > 5 ? clamp(45, w * .2, 120) : clamp(92, w * .375, 220);
    const box = size * .86;
    return { text, size, lh: .86, track: -.07 * size, x: 0, y: (h - box) / 2 + box * .01 };
  }
  return { text, size: 64, lh: 62 / 64, track: -4, x: 20, y: h - 18 - 62 };
}

/* index.html workoutElapsed(): m:ss under an hour, then h:mm:ss */
export function elapsed(startedAt: number, now: number): string {
  const t = Math.max(0, Math.floor((now - (startedAt || now)) / 1000));
  const s = String(t % 60).padStart(2, "0"), m = Math.floor(t / 60);
  return m < 60 ? m + ":" + s : Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") + ":" + s;
}
