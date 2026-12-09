/* A SMALL LIVE GLASS SHAPE for a card (the Body deck): the same shader, look and motion as the screen heads (GlassCanvas), with
   nothing behind it to bend. It draws only while `active` (the card is on screen or next to it), is still under Reduce Motion, and
   turns a little as the deck is swiped (`scrollX`, the deck's offset). Without Skia it draws a quiet ring, as the web does without
   WebGL. It never takes a touch: the card under it is the button. */
import { useCallback, useEffect, useMemo } from "react";
import { PixelRatio, View } from "react-native";
import { Canvas, Fill, Group, ImageShader, Shader, Skia, type SkImage } from "@shopify/react-native-skia";
import { useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { LOOKS, POSE, SKSL, TYPES } from "./glass.generated";
import * as M from "./motion";
import { glassAvailable } from "./GlassCanvas";
import { E } from "../theme";

const EFFECT = (() => { try { return Skia.RuntimeEffect.Make(SKSL); } catch { return null; } })();
const LOOK = LOOKS.xmatch;

/* the deck's scroll offset, as the UI thread reads it (kept here so only this file loads Reanimated; Jest cannot) */
export function useDeckScroll(): SharedValue<number> { return useSharedValue(0); }

export function GlassShape({ type, size = 104, active = true, scrollX }: { type: string; size?: number; active?: boolean; scrollX?: SharedValue<number> }) {
  const pd = PixelRatio.get();
  const reduce = useReducedMotion();
  const box = size;
  const ring = (
    <View pointerEvents="none" style={{ width: box * .62, height: box * .62, borderRadius: box * .31, borderWidth: 1.5, borderColor: E.glassEdge, position: "absolute", left: box * .19, top: box * .19 }} />);
  const bg = useMemo<SkImage | null>(() => {
    if (!glassAvailable || !EFFECT) return null;
    const surf = Skia.Surface.MakeOffscreen(4, 4) || Skia.Surface.Make(4, 4);
    if (!surf) return null;
    surf.getCanvas().drawColor(Skia.Color(E.raise));
    surf.flush();
    const img = surf.makeImageSnapshot();
    return img.makeNonTextureImage() || img;
  }, []);
  const shapes = useSharedValue<M.ShapeState[]>([]);
  useEffect(() => { shapes.value = [M.makeShape(TYPES.indexOf(type), box / 2, box / 2, box * .86, POSE[type] || {})]; }, [type, box, shapes]);
  const uniforms = useSharedValue(M.uniformsFor([], LOOK, box, box, pd, 0, true));
  const drawn = useSharedValue(false);
  const clock = useSharedValue(0);
  const lastX = useSharedValue(0);
  const frame = useFrameCallback((info) => {
    "worklet";
    const sh = shapes.value;
    if (!sh.length) return;
    const ms = info.timeSincePreviousFrame ?? 16.7;
    const x = scrollX ? scrollX.value : 0;
    const dx = x - lastX.value; lastX.value = x;
    if (dx && !reduce) sh[0].vel[1] += dx * 0.012;
    const moving = M.step(sh, ms / 1000, -1, reduce);
    clock.value = clock.value + Math.min(ms, 50);
    if (reduce && !moving && drawn.value) return;
    uniforms.value = M.uniformsFor(sh, LOOK, box, box, pd, clock.value / 1000, true);
    drawn.value = true;
  }, false);
  useFocusEffect(useCallback(() => { frame.setActive(active); return () => frame.setActive(false); }, [frame, active]));
  useEffect(() => { frame.setActive(active); drawn.value = false; }, [active, frame, drawn, reduce]);
  if (!glassAvailable || !EFFECT || !bg) return <View pointerEvents="none" style={{ width: box, height: box }}>{ring}</View>;
  return (
    <View pointerEvents="none" style={{ width: box, height: box }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Canvas style={{ width: box, height: box }}>
        <Group transform={[{ scale: 1 / pd }]}>
          <Fill>
            <Shader source={EFFECT} uniforms={uniforms}>
              <ImageShader image={bg} fit="fill" rect={{ x: 0, y: 0, width: box * pd, height: box * pd }} />
            </Shader>
          </Fill>
        </Group>
      </Canvas>
    </View>
  );
}
