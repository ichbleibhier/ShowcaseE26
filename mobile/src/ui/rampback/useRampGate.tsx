/* THE RAMP-BACK QUESTION IS ASKED BEFORE A WORKOUT, NOT WHILE YOU BROWSE.

   It used to arrive by itself the moment Today mounted. The owner asked for it to move:
   "I didn't start a workout and what if I was just browsing the app and not working out
   it wouldn't be accurate". Opening the app to read your History is not a declaration
   that you are about to train, and the answer has nowhere to go until a session is being
   built. The web app asks it in startWorkout() (index.html); this is the same gate for
   the two screens here that begin a workout, Today and Plan.

   start() answers "has the workout begun?". False means the sheet is up instead and the
   workout is waiting for an answer; whichever button closes it, close() starts it. */
import { useCallback, useRef, useState } from "react";
import type { State } from "@element26/core";
import { rampOffer, rampTick, type RampOffer } from "./model";

export interface RampGate {
  offer: RampOffer | null;
  /* true when the workout has begun, false when the sheet went up instead */
  start: () => Promise<boolean>;
  /* RampOfferSheet's onClose: starts the workout the question interrupted */
  close: () => void;
}

export function useRampGate(
  state: State,
  now: Date,
  replaceState: (fn: (s: State) => State) => Promise<void>,
  begin: () => Promise<void>,
): RampGate {
  const [offer, setOffer] = useState<RampOffer | null>(null);
  const asked = useRef(false);
  const start = useCallback(async () => {
    if (!asked.current) {
      asked.current = true;
      await replaceState((s) => rampTick(s, new Date()) || s);
      const r = rampOffer(state, now);
      if (r.offer) {
        /* a break found mid-plan has already ended that plan on the copy, so that copy is
           written back whether or not the offer is taken up */
        if (r.offer.fresh) await replaceState(() => r.state);
        setOffer(r.offer);
        return false;
      }
    }
    /* The clock on an accepted plan is stamped by AppState.begin, which is the one place
       every start path goes through (engine rmpWeek / rmpFirstSession). */
    await begin();
    return true;
  }, [state, now, replaceState, begin]);
  const close = useCallback(() => { setOffer(null); void start(); }, [start]);
  return { offer, start, close };
}
