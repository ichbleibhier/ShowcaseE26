/* One way every Settings page writes: a copy of the state through AppState.replaceState, then the
   result said once to VoiceOver (the web shows it as a toast). */
import { useCallback } from "react";
import type { State } from "@element26/core";
import { useApp } from "../../state/AppState";
import { announce } from "../a11y";

export function useEdit() {
  const app = useApp();
  return useCallback((fn: (s: State) => State, say?: string) => {
    const p = app.replaceState(fn);
    if (say) announce(say, { queue: true });
    return p;
  }, [app]);
}
