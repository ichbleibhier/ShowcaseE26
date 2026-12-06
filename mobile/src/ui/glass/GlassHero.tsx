/* A screen's hero with the LIVE glass shape (D-020: History, Settings, Workout, the move
   notice), drawn on the phone's GPU over the screen's figure (figure.ts). Where the shader
   cannot run (no Skia: the web preview without CanvasKit, tests, a build without it) the
   figure is set in plain text in the same place. */
import { useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { BELOW, GlassCanvas, glassAvailable } from "./GlassCanvas";
import { figureFor, heroBand } from "./figure";
import { C, FONT } from "../theme";
import { useLargeText } from "../a11y";

/* `top`: the web's row over the hero (.dg-top): the screen's name, and a detail on the right. */
export function GlassHero({ scene, text, label, top }: { scene: string; text: string; label: string; top?: { title: string; right?: string } }) {
  /* heroes run edge to edge: the window's width is right from the first frame */
  const win = useWindowDimensions().width;
  const [lw, setW] = useState(0);
  const w = lw || win;
  const h = heroBand(scene, w);
  const f = figureFor(scene, text, w, h);
  const large = useLargeText();
  /* Large text: the glass figure is a picture (fixed pixels, one labelled header for VoiceOver). The
     screen's name row, which is real text, moves into the flow above it and wraps, so the band
     grows with the text instead of overlapping what follows. */
  const topRow = top ? (
    <View pointerEvents="none" style={large
      ? { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 }
      : { position: "absolute", left: 0, right: 0, top: 12, paddingHorizontal: 20, zIndex: 2, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
      <Text accessibilityRole="header" style={{ fontFamily: FONT, fontSize: 17, fontWeight: "600", color: C.text }}>{top.title}</Text>
      {top.right ? <Text testID="hero-top-right" style={{ fontFamily: FONT, fontSize: 14, color: C.dim }}>{top.right}</Text> : null}
    </View>) : null;
  const art = (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: h + BELOW, overflow: "hidden" }}>
      {glassAvailable
        ? <GlassCanvas scene={scene} figure={f} label={label} width={w} height={h} />
        : <View accessible accessibilityRole="header" accessibilityLabel={label} style={{ height: h }}>
            <Text numberOfLines={1} style={{ position: "absolute", left: f.x, top: f.y, fontFamily: FONT, fontWeight: "700", color: C.text,
              fontSize: f.size, lineHeight: f.size * f.lh, letterSpacing: f.track, fontVariant: ["tabular-nums"] }}>{f.text}</Text>
          </View>}
      {large ? null : topRow}
    </View>);
  if (!large) return art;
  return (
    <View>
      {topRow}
      {art}
    </View>
  );
}
