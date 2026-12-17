/* THE LIVE GLASS HERO, ON THE PHONE'S GPU.

   The web app's glass shader (glass/glass3d.js, made SkSL by tools/native/extract-glass.mjs)
   drawn by Skia, with the web's own motion (motion.ts): drag it to turn it, flick it, tap it
   and it wobbles, otherwise it turns slowly. It bends the screen's word, which is drawn into
   a texture from the same paragraph that draws the visible figure, so the two line up
   exactly. What the figure is and where it goes is figure.ts.

   WHY IT DOES NOT LAG
   * Every frame is worked out on the UI thread (a Reanimated frame callback) and handed to
     Skia as uniforms: no React render and no JavaScript-thread work per frame, so a busy
     app (a sync, a long list) cannot make the glass stutter.
   * Only the glass is drawn by the shader, on its own transparent layer; the word is drawn
     once, at full sharpness, on another. The shader returns early for every pixel away from
     the shape, so its cost is the shape's area, not the screen's.
   * The governor (motion.ts) watches real frame times. If the phone cannot hold about
     48 frames a second it draws the glass layer with fewer pixels (85%, 70%, 55%: the
     layer is drawn small and scaled up by the compositor, which smooth glass hides well),
     then every second or third frame, then stops the idle turn. It never comes back up
     during a visit.
   * It does no work at all when nothing moves: with Reduce Motion, or once calmed, the
     uniforms only change while a finger is on the shape or a flick is dying out. It stops
     when the screen is not in front.

   With Reduce Motion the shape is still (as on the web) and still turns under a finger. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { PixelRatio, StyleSheet, View } from "react-native";
import { Canvas, Fill, Group, ImageShader, Paragraph, Shader, Skia, useFonts, FontWeight, type SkImage } from "@shopify/react-native-skia";
import { runOnJS, useFrameCallback, useReducedMotion, useSharedValue } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useFocusEffect } from "expo-router";
import { EXTRA, LOOKS, POSE, SCENE_SHAPE, SKSL, TYPES, live3dPlace, live3dSpot, lookFor } from "./glass.generated";
import * as M from "./motion";
import type { Figure } from "./figure";
import { C } from "../theme";

const EFFECT = (() => { try { return Skia.RuntimeEffect.Make(SKSL); } catch { return null; } })();
export const glassAvailable = !!EFFECT;
/* D-020: the live shapes wear the look built to match the original X, except where a
   screen asks for its own (index.html LIVE3D_LOOK; History, 16 Dec). */
const lookOf = (scene: string) => LOOKS[lookFor(scene)] || LOOKS.xmatch;
export const BELOW = 24; // the web lets the glass hang 24 px under the band; here that room is part of the hero

export interface GlassProps { scene: string; figure: Figure; label: string; width: number; height: number }

export function GlassCanvas({ scene, figure: f, label, width: w, height: h }: GlassProps) {
  const H = h + BELOW;
  const pd = PixelRatio.get();
  const reduce = useReducedMotion();
  const fonts = useFonts({ InstrumentSans: [require("../../../assets/fonts/InstrumentSans.ttf")] });
  /* the figure, set as the web sets it (figure.ts): Instrument Sans bold, tracked in, with
     the line box the CSS gives it (line-height as a fixed strut, leading split evenly) */
  const para = useMemo(() => {
    if (!fonts) return null;
    const p = Skia.ParagraphBuilder.Make({
      strutStyle: { strutEnabled: true, forceStrutHeight: true, fontFamilies: ["InstrumentSans"], fontSize: f.size, heightMultiplier: f.lh, halfLeading: true },
    }, fonts)
      .pushStyle({ color: Skia.Color(C.text), fontFamilies: ["InstrumentSans"], fontSize: f.size, fontStyle: { weight: FontWeight.Bold },
        letterSpacing: f.track, fontFeatures: [{ name: "tnum", value: 1 }] })
      .addText(f.text).build();
    p.layout(4096);                                // one line, never wrapped (nowrap on the web)
    return p;
  }, [fonts, f.text, f.size, f.lh, f.track]);
  /* what the glass bends: the ground and the figure, at the screen's full density. A
     clock redraws this once a second; it is one small picture. */
  const bg = useMemo<SkImage | null>(() => {
    if (!para) return null;
    const W = Math.ceil(w * pd), HH = Math.ceil(H * pd);
    const surf = Skia.Surface.MakeOffscreen(W, HH) || Skia.Surface.Make(W, HH);
    if (!surf) return null;
    const c = surf.getCanvas();
    c.scale(pd, pd); c.drawColor(Skia.Color(C.bg)); para.paint(c, f.x, f.y);
    surf.flush();
    const img = surf.makeImageSnapshot();
    return img.makeNonTextureImage() || img;
  }, [para, w, H, pd, f.x, f.y]);

  /* the shape and its place: the web's table for this screen */
  const type = SCENE_SHAPE[scene] || "blob";
  /* The main shape, and the accents a screen asks for beside it (the web's LIVE3D_EXTRA:
     History's hero is a composition rather than one shape). The main one is first, which
     is the one a drag turns. */
  const place = useMemo(() => {
    const hr = { left: 0, top: 0, width: w, height: h, bottom: h };
    const main = live3dPlace(scene, hr);
    const rest = (EXTRA[scene] || []).map((x) => ({ ...live3dSpot(hr, x.at), type: x.type, pose: x }));
    return [{ ...main, type, pose: POSE[type] || {} }, ...rest].slice(0, 3);
  }, [scene, type, w, h]);
  const shapes = useSharedValue<M.ShapeState[]>([]);
  useEffect(() => {
    shapes.value = place.map((s0) => M.makeShape(TYPES.indexOf(s0.type), s0.x, s0.y, s0.size,
      { ...(POSE[s0.type] || {}), ...(s0.pose || {}) }));
  }, [place, shapes]);
  const drag = useSharedValue<M.Drag | null>(null);
  const gov = useSharedValue<M.Governor>(M.newGovernor());
  const [level, setLevel] = useState(0);
  const s = M.SCALES[Math.min(3, level)];
  const R = s * pd;                         // render pixels per point at this level
  const LOOK = useMemo(() => lookOf(scene), [scene]);
  const uniforms = useSharedValue(M.uniformsFor([], lookOf(scene), w, H, R, 0, true));
  const tick = useSharedValue(0);
  const drawn = useSharedValue(false);
  /* the shader's own clock (rim shimmer, the blob's breathing). Kept here, not taken from the
     frame callback, which starts again from zero whenever React hands it a new closure. */
  const clock = useSharedValue(0);

  const frame = useFrameCallback((info) => {
    "worklet";
    const sh = shapes.value;
    if (!sh.length) return;
    const ms = info.timeSincePreviousFrame ?? 16.7;
    const g = gov.value;
    if (!reduce && M.govern(g, ms, 1000 / 60)) runOnJS(setLevel)(g.level);
    const d = drag.value;
    const still = reduce || M.calm(g);
    const moving = M.step(sh, ms / 1000, d ? d.i : -1, still);
    tick.value = tick.value + 1;
    clock.value = clock.value + Math.min(ms, 50);
    if (still && !moving && drawn.value) return;                     // nothing to redraw
    if (tick.value % M.frameStride(g) !== 0 && !d) return;            // a finger always gets every frame
    uniforms.value = M.uniformsFor(sh, LOOK, w, H, M.SCALES[Math.min(3, g.level)] * pd, clock.value / 1000, true);
    drawn.value = true;
  }, false);
  useFocusEffect(useCallback(() => { frame.setActive(true); return () => frame.setActive(false); }, [frame]));
  /* a change of size, level or shading must redraw even when still */
  useEffect(() => { drawn.value = false; }, [w, h, level, reduce, drawn, LOOK]);

  /* Only a touch that lands on the glass is the glass's; anything else (a scroll) passes. */
  const pan = Gesture.Pan().manualActivation(true)
    .onTouchesDown((e, mgr) => {
      "worklet";
      const t = e.allTouches[0];
      const d = t ? M.dragStart(shapes.value, t.x, t.y, Date.now()) : null;
      if (!d) { mgr.fail(); return; }
      drag.value = d; mgr.activate();
    })
    .onUpdate((e) => { "worklet"; const d = drag.value; if (d) { M.dragMove(shapes.value, d, e.x, e.y, Date.now()); drag.value = { ...d }; } })
    .onFinalize(() => { "worklet"; const d = drag.value; if (d) { M.dragEnd(shapes.value, d, Date.now()); drag.value = null; } });

  if (!para || !bg) return <View style={{ height: H }} />;
  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: w, height: H }} collapsable={false}
        accessible accessibilityRole="header" accessibilityLabel={label}>
        {/* the figure, sharp, on its own layer */}
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Paragraph paragraph={para} x={f.x} y={f.y} width={4096} />
        </Canvas>
        {/* the glass, at the governor's scale, scaled back up by the compositor */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w * s, height: H * s,
          transform: [{ scale: 1 / s }], transformOrigin: "top left" }}>
          <Canvas style={{ width: w * s, height: H * s }}>
            <Group transform={[{ scale: 1 / pd }]}>
              <Fill>
                <Shader source={EFFECT!} uniforms={uniforms}>
                  <ImageShader image={bg} fit="fill" rect={{ x: 0, y: 0, width: w * R, height: H * R }} />
                </Shader>
              </Fill>
            </Group>
          </Canvas>
        </View>
      </View>
    </GestureDetector>
  );
}
