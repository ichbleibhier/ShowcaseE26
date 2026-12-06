/* The web app's own tokens (index.html :root), so the native app reads as the same product. */
export const C = {
  bg: "#0A0A0A", card: "#141416", card2: "#1C1C1F", line: "#2A2A2F", rule: "rgba(233,230,225,.13)",
  text: "#E9E6E1", dim: "#A9A9A9", faint: "#8E8E8E", ok: "#4a9358", warn: "#E8C547", bad: "#db6259",
  prism: ["#ff4f4f", "#ffb13b", "#ffe86b", "#5fe0ff", "#6f7dff", "#c86bff"] as const,
};
export const FONT = "InstrumentSans";
export const T = {
  hero: { fontFamily: FONT, fontSize: 64, fontWeight: "700" as const, letterSpacing: -4, color: C.text, lineHeight: 62 },
  h2: { fontFamily: FONT, fontSize: 22, fontWeight: "700" as const, letterSpacing: -0.6, color: C.text },
  body: { fontFamily: FONT, fontSize: 16, color: C.text, lineHeight: 22 },
  small: { fontFamily: FONT, fontSize: 13, color: C.dim, lineHeight: 18 },
  label: { fontFamily: FONT, fontSize: 12, fontWeight: "600" as const, color: C.faint, letterSpacing: 0.6, textTransform: "uppercase" as const },
};
