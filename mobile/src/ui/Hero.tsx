/* The liquid hero: the pre-rendered glass clip, looping, muted, behind nothing. With
   Reduce Motion on it shows the still poster instead, as the web does. Where a screen has
   no art, the word is set in type on the dark ground. */
import { useEffect, useState } from "react";
import { AccessibilityInfo, Image, StyleSheet, Text, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { HERO, type HeroKey } from "./heroes";
import { C, T } from "./theme";

import { SP } from "./tokens";
function useReduceMotion(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setR);
    return () => sub.remove();
  }, []);
  return r;
}
function Clip({ k, label, height }: { k: HeroKey; label: string; height: number }) {
  const reduce = useReduceMotion();
  const player = useVideoPlayer(HERO[k].video, (p) => { p.loop = true; p.muted = true; if (!reduce) p.play(); });
  useEffect(() => { reduce ? player.pause() : player.play(); }, [reduce, player]);
  return (
    <View style={{ height, overflow: "hidden" }} accessible accessibilityRole="header" accessibilityLabel={label}>
      {/* the art is decorative: only the parent header is reachable, so VoiceOver says the word once */}
      <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {reduce
          ? <Image source={HERO[k].poster} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} resizeMode="cover" accessible={false} />
          : <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />}
      </View>
    </View>
  );
}
export function Hero({ art, word, height = 440 }: { art?: HeroKey | null; word: string; height?: number }) {
  if (art) return <Clip k={art} label={word} height={height} />;
  return (
    <View style={[s.plain, { minHeight: Math.min(height, 260) }]} accessible accessibilityRole="header" accessibilityLabel={word}>
      <Text style={T.hero}>{word}</Text>
    </View>
  );
}
const s = StyleSheet.create({ plain: { justifyContent: "flex-end", paddingHorizontal: SP.xl, paddingBottom: 18, backgroundColor: C.bg } });
