/* Shared accessibility helpers (lane L4a; L4b reuses them).
   Checked against React Native 0.88's AccessibilityInfo source: `setAccessibilityFocus` is
   deprecated, the replacement is `sendAccessibilityEvent(hostInstance, "focus")`, which takes
   the component ref itself (no findNodeHandle). iOS only supports the "focus" event type.
   `announceForAccessibility` posts a string to VoiceOver; the *WithOptions form adds
   queue/priority on iOS and falls back to the plain one. Everything here is a no-op when it
   cannot run (tests, web preview), so callers never need a guard. */
import { useCallback, useEffect, useRef } from "react";
import { AccessibilityInfo, useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { C } from "./theme";

/** One label from parts, skipping empty ones: join(["Units", "Kilograms", ""]) -> "Units, Kilograms". */
export function joinLabel(parts: (string | number | false | null | undefined)[], sep = ", "): string {
  return parts.filter((p) => p !== false && p !== null && p !== undefined && String(p).trim() !== "").map(String).join(sep);
}

/** "5" -> "5 reps", "6-8" -> "6 to 8 reps", "AMRAP" -> "AMRAP" (anything not a number or range is read as written). */
export function repsSpoken(reps: unknown): string {
  const r = String(reps ?? "").trim();
  if (!r) return "";
  const m = r.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (m) return `${m[1]} to ${m[2]} reps`;
  return /^\d+$/.test(r) ? `${r} ${r === "1" ? "rep" : "reps"}` : r;
}

/** Say something once. `queue` waits behind speech already in progress (iOS). */
export function announce(message: string, opts?: { queue?: boolean; priority?: "low" | "default" | "high" }): void {
  if (!message) return;
  try {
    if (opts) AccessibilityInfo.announceForAccessibilityWithOptions(message, opts);
    else AccessibilityInfo.announceForAccessibility(message);
  } catch { /* no screen reader bridge */ }
}

/** Move the screen reader's cursor to a mounted element. Deferred one tick so the element
    exists after the state change that revealed it. */
export function focusElement(el: unknown, delay = 120): () => void {
  const t = setTimeout(() => {
    try { if (el) AccessibilityInfo.sendAccessibilityEvent(el as never, "focus"); } catch { /* ignore */ }
  }, delay);
  return () => clearTimeout(t);
}

/** `const ref = useFocusOnChange(step)`: put `ref` on a heading (or error); whenever `key`
    changes AFTER the first render, VoiceOver focus moves there. Optionally announces too. */
export function useFocusOnChange(key: unknown, say?: string) {
  const ref = useRef<any>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const stop = focusElement(ref.current);
    if (say) announce(say, { queue: true });
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ref;
}

/** Focus a ref on demand (an error that just appeared). */
export function useFocusNow() {
  const ref = useRef<any>(null);
  return { ref, focus: useCallback(() => focusElement(ref.current), []) };
}

/** When the screen comes back into focus and `status` differs from when it last had focus, say `say(status)` once. */
export function useAnnounceOnReturn(status: string, say: string) {
  const seen = useRef<string | null>(null);
  useFocusEffect(useCallback(() => {
    if (seen.current !== null && seen.current !== status) announce(say, { queue: true });
    seen.current = status;
  }, [status, say]));
}

/** True when Dynamic Type is at about the first accessibility size or larger (iOS Large is 1.0;
    xxxLarge ~1.35; the AX sizes go to 3.1). Layouts stack and let bands grow past this. */
export const LARGE_TEXT = 1.3;
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale >= LARGE_TEXT;
}

/* WCAG 2.x contrast, for the design tokens and for tests. */
function lin(c: number) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function luminance(hex: string): number { const [r, g, b] = rgb(hex); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
export function contrast(fg: string, bg: string): number {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export const TOKENS = C;
