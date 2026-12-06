/* A screen's hero with the LIVE glass shape (D-020: History, Settings, Workout, the move
   notice), drawn on the phone's GPU. Where the shader cannot run (no Skia: the web preview,
   tests, a build without it) it is the plain word, exactly as before. */
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Hero } from "../Hero";
import { BELOW, GlassCanvas, glassAvailable } from "./GlassCanvas";

export function GlassHero({ scene, word, height }: { scene: string; word: string; height: number }) {
  /* heroes run edge to edge: the window's width is right from the first frame */
  const win = useWindowDimensions().width;
  const [w, setW] = useState(0);
  if (!glassAvailable) return <Hero word={word} height={height} />;
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: height + BELOW }}>
      <GlassCanvas scene={scene} word={word} width={w || win} height={height} />
    </View>
  );
}
