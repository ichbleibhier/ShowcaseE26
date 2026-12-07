/* A bottom sheet for Today's questions (rest, sleep, energy): the kit Sheet with the keyboard lift. The close reads as
   "Skip" in each caller's own words. */
import type { ReactNode } from "react";
import { Sheet as KitSheet } from "../kit";

export function Sheet({ open, onClose, children, testID }: { open: boolean; onClose: () => void; children: ReactNode; testID?: string }) {
  return <KitSheet keyboard visible={open} onClose={onClose} testID={testID}>{children}</KitSheet>;
}
