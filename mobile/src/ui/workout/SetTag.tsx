/* WHAT THIS SET ASKS FOR, above its row (index.html setTagHTML): a technique, "Stop at 8" for
   the side being matched, or the reason a set is different (an as-many-as-you-can set). Then
   the load a waved or percentage set wants, and "of 12" when a rebuild restarts low. */
import { Text } from "react-native";
import { C, SEM, TYPE } from "../theme";
import type { SetRx } from "../../lib/coach";

import { SP } from "../tokens";
export function SetTag({ rx, ei, si, unit, typedLoad }: { rx?: SetRx; ei: number; si: number; unit: string; typedLoad?: string }) {
  if (!rx) return null;
  const bits: string[] = [];
  if (rx.tag) bits.push(rx.tag);
  /* the week's own load, said only when the box does not already hold it */
  if (rx.load != null && String(rx.load) !== String(typedLoad ?? "")) bits.push(`Plan ${rx.load} ${unit}`);
  if (rx.of != null && rx.reps != null) bits.push(`${rx.reps} of ${rx.of} reps`);
  if (!bits.length) return null;
  return <Text testID={`tag-${ei}-${si}`} style={[TYPE.caption, { color: rx.match != null ? SEM.warn.ink : C.dim, marginBottom: SP.xs }]}>{bits.join(" · ")}</Text>;
}
