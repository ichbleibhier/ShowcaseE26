/* The units line's sentence, as the web's Units page words it: the heaviest logged set, and
   what it would read after a switch. Uses the shared engine's convertLoadValue and LB_KG; it
   changes nothing and stores nothing. */
import { convertLoadValue, LB_KG, type State } from "@element26/core";

export function heaviestLogged(st: State): number {
  let best = 0;
  (st.sessions || []).forEach((x) => (x.entries || []).forEach((e) => (e.sets || []).forEach((set: any) => {
    const w = parseFloat(set && (set.weight != null ? set.weight : set.w));
    if (isFinite(w) && w > best) best = w;
  })));
  return best;
}
export function unitsLine(st: State, units: "lb" | "kg"): { heading: string; says: string } {
  const kg = units === "kg", h = heaviestLogged(st);
  const heading = "Shown and entered in " + (kg ? "kilos" : "pounds") + ".";
  if (h <= 0) return { heading, says: "Switching changes how every weight is written, here and on every screen." };
  const other = Math.round(convertLoadValue(h, kg ? 1 / LB_KG : LB_KG) * 10) / 10;
  return { heading, says: "Your heaviest logged set reads " + h + " " + units + ". After a switch it would read " + other + " " + (kg ? "lb" : "kg") + ", and every other weight the same way." };
}
