/* A SET INPUT (load, reps, RPE): a glass well that lights up with the accent while you type in it. Big enough for a
   thumb with chalk on it (48 tall, never fixed, so Dynamic Type can grow it). Same props as a TextInput. */
import { useState } from "react";
import { TextInput, type TextInputProps } from "react-native";
import { ACCENT, C, ELEV, GLASS, TYPE } from "../theme";
import { BTN_HEIGHT, HIT, R, SP } from "../tokens";

export function Cell({ stacked, style, onFocus, onBlur, ...rest }: TextInputProps & { stacked?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <TextInput {...rest} placeholderTextColor={C.faint} selectionColor={ACCENT.solid}
      onFocus={(e) => { setOn(true); onFocus?.(e); }} onBlur={(e) => { setOn(false); onBlur?.(e); }}
      style={[{ ...TYPE.bodyStrong, backgroundColor: GLASS.trackFill, borderWidth: 1, borderColor: GLASS.trackLine, borderRadius: R.control,
        borderCurve: "continuous", minWidth: HIT, minHeight: BTN_HEIGHT, paddingVertical: SP.sm, paddingHorizontal: SP.xs, textAlign: "center", flex: 1 },
        stacked && { flex: 0, alignSelf: "stretch", textAlign: "left", paddingHorizontal: SP.md },
        on && { borderColor: ACCENT.line, backgroundColor: ACCENT.soft, boxShadow: ELEV.glow("rgba(124,147,255,.22)") }, style]} />
  );
}
