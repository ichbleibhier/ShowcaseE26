/* THE ENGINE, FOR A SCREEN THAT READS OR CHANGES THE WHOLE STATE.

   createEngine().setState() takes the state object itself and the web's code writes into it,
   so a screen never hands it the live state: reads get a copy, and a change is made on a copy
   that then replaces the state through AppState.replaceState (saved and synced like any
   other change). One place, so every screen does it the same way. */
import { createEngine, type Engine, type State } from "@element26/core";

export const copyOf = <T,>(x: T): T => JSON.parse(JSON.stringify(x ?? {}));

export function readEngine(st: State): Engine {
  const e = createEngine({});
  e.setState(copyOf(st));
  return e;
}

/* Run fn against a copy of st; returns the changed copy and whatever fn returned. */
export function changeWith<R>(st: State, fn: (e: Engine) => R): { state: State; out: R } {
  const e = createEngine({});
  e.setState(copyOf(st));
  const out = fn(e);
  return { state: e.getState() as State, out };
}
