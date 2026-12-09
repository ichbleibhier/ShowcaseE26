/* A FAILED REQUEST IN ONE PLAIN SENTENCE. React Native's own words for "no network" are
   "Network request failed" (and "Failed to fetch" on the web build); neither says the log is
   safe. The service's own sentences (ApiError messages) pass through untouched. */
export function plainFail(e: unknown, fallback = "Something went wrong. Nothing was lost; try again in a moment."): string {
  const m = String((e as any)?.message ?? e ?? "").trim();
  if (!m) return fallback;
  if (/network request failed|failed to fetch|load failed|network error|networkerror/i.test(m))
    return "No connection. Your log is safe on this phone; try again when you are online.";
  return m;
}
