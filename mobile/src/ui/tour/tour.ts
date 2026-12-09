/* THE FIRST-RUN TOUR'S RULES (lane FG): the web's own (index.html "THE TOUR"). It is offered once, after
   onboarding, to anybody who has not finished this generation of it; finishing or skipping it writes the
   same two fields the web writes (tourDone, tourGen), which sync, so somebody who took it on the web is not
   shown it again on the phone, and the other way round. The web shows the whole tour as a spotlight over
   the real screens; the phone shows five plain cards (owner, 8 Dec: simple, no complicated animation). */
import type { State } from "@element26/core";

export const TOUR_GEN = 2;   // index.html TOUR_GEN
export function tourGenSeen(st: State | null): number {
  const s: any = st || {};
  if (typeof s.tourGen === "number") return s.tourGen;
  return s.tourDone ? 1 : 0;
}
export const tourSeen = (st: State | null) => tourGenSeen(st) >= TOUR_GEN;
/* the web's endTour(done): finishing marks it; Skip is a finish too (the web's Skip calls endTour(true)) */
export function markTourDone(st: State): State {
  return { ...(st as any), tourDone: true, tourGen: TOUR_GEN } as State;
}

export interface TourStep { key: string; word: string; title: string; text: string }
/* The web's TOUR_STEPS in the phone's words: the cycle, logging and the tick (two web steps, one card),
   the rest clock, Start, and where everything else lives. */
export const TOUR_STEPS: TourStep[] = [
  { key: "cycle", word: "cycle", title: "Your week is a cycle",
    text: "One pill per day of your rotation, at the top of Today. It moves forward when you train, not when the date changes. Miss a Tuesday and nothing is lost; the cycle just takes longer to come round." },
  { key: "log", word: "log", title: "This is how you log",
    text: "During a session every set is a row. Type the weight and reps as you finish the set, then tick it. The tick saves the set, and the reps you got are what next week's target is built from." },
  { key: "rest", word: "rest", title: "Then it rests you",
    text: "Ticking the last set of a round starts your rest clock, at the rest your plan asks for. It runs on the clock, so it stays right with your phone in your pocket." },
  { key: "start", word: "start", title: "One way in",
    text: "Start workout is the whole of Today. The session takes over the screen until you finish it." },
  { key: "tabs", word: "more", title: "Everything else",
    text: "History has every session you have logged and your records. Body reads your own sets: how tired each muscle is and whether anything is overdone. Plan is your rotation, a day a row. Research is the science, in plain English. The gear at the top of Today opens Settings." },
];
