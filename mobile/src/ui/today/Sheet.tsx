/* A bottom sheet for Today's questions (rest, sleep, energy): the shared glass sheet (rb1/GlassSheet). The close reads as
   "Skip" in each caller's own words. */
import type { ReactNode } from "react";
import { GlassSheet } from "../rb1/GlassSheet";

export function Sheet({ open, onClose, children, testID }: { open: boolean; onClose: () => void; children: ReactNode; testID?: string }) {
  return <GlassSheet open={open} onClose={onClose} testID={testID}>{children}</GlassSheet>;
}
