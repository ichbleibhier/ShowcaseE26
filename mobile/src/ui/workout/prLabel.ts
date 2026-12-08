/* The engine says "WEIGHT PR", "REP PR", "STRENGTH PR" (lib/coach.ts detectPR, shared with the web). On screen it is a sentence-case
   "New best, weight" in the green (design rules: no uppercase labels). The engine's words and the stored data are untouched. */
export function prLabel(pr: string): string {
  const k = String(pr).trim().toUpperCase().replace(/\s*PR$/, "");
  const word = k === "WEIGHT" ? "weight" : k === "REP" ? "reps" : k === "STRENGTH" ? "strength" : k.toLowerCase();
  return `New best, ${word}`;
}
