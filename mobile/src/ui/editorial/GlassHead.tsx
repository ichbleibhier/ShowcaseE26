/* THE GLASS HEAD (lane RH): a screen's liquid-glass head. The still (poster) is drawn first; the loop plays over it only when
   Reduce Motion is off and the screen is focused, and pauses when the screen is not (a tab behind, a pushed screen). Under
   Reduce Motion the still stays. The head has a fixed height, so nothing jumps when the clip starts.
   The word is baked into the art, so VoiceOver gets it as the header label (heads.ts `word`, or `label` where a screen says more)
   and the art itself is hidden from it. `children` are the screen's own live text for that word (a testID, a grade line):
   they stay in the tree for tests and screen readers' parent label, but are drawn invisible so the word is never doubled. */
import { useEffect, useState, type ReactNode } from "react";
import { Image, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import { useNavigation } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useLowPower, useReduceMotion } from "../anim";
import { HEADS, type HeadKey } from "./heads";

type Nav = { isFocused: () => boolean; addListener: (e: "focus" | "blur", f: () => void) => () => void };
/* The screen's navigator, or null without one (a bare render, as in a test). The hook throws, after reading its contexts, when there is
   no navigator, so the hook count is the same on every render. */
function useSafeNavigation(): Nav | null {
  try { return useNavigation() as unknown as Nav; } catch { return null; }
}

/* The poster, and over it the loop. Positioned by its parent: it fills its own box (the whole canvas at the scale asked for). */
export function GlassArt({ head, width, height }: { head: HeadKey; width: number; height: number }) {
  const art = HEADS[head];
  const reduce = useReduceMotion();
  const lowPower = useLowPower();   // lane FG: Low Power Mode shows the still, as Reduce Motion does
  const [focused, setFocused] = useState(true);
  const [first, setFirst] = useState(false);
  /* focus, read from the screen's navigator if there is one (a bare render, as in a test, is always focused) */
  const nav = useSafeNavigation();
  useEffect(() => {
    if (!nav) return;
    setFocused(nav.isFocused());
    const a = nav.addListener("focus", () => setFocused(true)), b = nav.addListener("blur", () => setFocused(false));
    return () => { a(); b(); };
  }, [nav]);
  const play = !reduce && !lowPower && focused;
  const player = useVideoPlayer(art.video, (p) => { p.loop = true; p.muted = true; });
  useEffect(() => { try { play ? player.play() : player.pause(); } catch { /* the player is gone */ } }, [play, player]);
  const box = { width, height };
  /* a blended clip (the workout plate, on black) replaces its still once it draws; an opaque one just covers it */
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, box]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {art.blend && first && play ? null : <Image testID="glass-head-still" source={art.poster} style={box} resizeMode="cover" accessible={false} />}
      {play ? <VideoView player={player} style={[box, StyleSheet.absoluteFill, art.blend ? ({ mixBlendMode: "screen" } as object) : null]}
        contentFit="cover" nativeControls={false} onFirstFrameRender={() => setFirst(true)} /> : null}
    </View>
  );
}

/* A head band: the art at the window's width, cropped to heads.ts `crop` (top and bottom of the canvas, pt, scaled to the width).
   `testID` goes on the labelled header. */
export function GlassHead({ head, label, children, testID, style, scale }:
  { head: HeadKey; label?: string; children?: ReactNode; testID?: string; style?: StyleProp<ViewStyle>; scale?: number }) {
  const art = HEADS[head];
  const win = useWindowDimensions().width;
  const k = scale ?? win / art.w;
  const [top, bottom] = art.crop;
  const w = Math.round(art.w * k), h = Math.round(art.h * k);
  const bandH = Math.round((bottom - top) * k);
  return (
    <View testID={testID ?? "glass-head"} accessible accessibilityRole="header" accessibilityLabel={label ?? art.say}
      style={[{ height: bandH, overflow: "hidden", width: "100%" }, style]}>
      <View style={{ position: "absolute", left: 0, top: -Math.round(top * k), width: w, height: h }}>
        <GlassArt head={head} width={w} height={h} />
      </View>
      {children ? <View pointerEvents="none" style={styles.live}>{children}</View> : null}
    </View>
  );
}
const styles = StyleSheet.create({ live: { position: "absolute", left: 0, top: 0, opacity: 0 } });
