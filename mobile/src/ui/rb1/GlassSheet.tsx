/* The keyboard-aware glass sheet is the kit Sheet with `keyboard` (Phase C). Old import path and `open` prop kept. */
import type { ReactNode } from "react";
import { Sheet } from "../kit";

export function GlassSheet({ open, onClose, testID, title, sub, children }:
  { open: boolean; onClose: () => void; testID?: string; title?: string; sub?: string; children?: ReactNode }) {
  return <Sheet keyboard visible={open} onClose={onClose} testID={testID} title={title} sub={sub}>{children}</Sheet>;
}
