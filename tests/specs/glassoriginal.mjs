/* THE LIVE GLASS IS SHADED LIKE THE ORIGINAL X (owner, 6 Dec 2026: "the shading is off, look
   at the original X, that should be the shading for all shapes").

   The original X and the other pre-rendered heroes came from tools/glass (clear.py,
   render_clear_hero, style A-bubble). The live shader's "xmatch" look ports that shading
   (glass/glass3d.js, uO = 1). tests/fixtures/glass-original holds three shapes drawn by the
   original renderer over a word (make.py there redraws them). This spec draws the same
   shapes, same size, proportions and tilt, over the same word layer with the live shader
   (the phone's SkSL in CanvasKit, which nativeglass.mjs shows is the web's to the pixel)
   and holds it to the original on three counts, inside the shape:
   * the average difference, which is mostly where refracted letters land (the two
     renderers march differently), so it is held near today's figures, not at zero;
   * how colourful it is: the old look was twice as colourful as the original;
   * how bright it is: the old look was a third darker.
   The box is the one place it departs from the original on purpose (owner, 6 Dec 2026: "fix
   the box shaders, do whatever is recommended, I like the shader"). The original's box
   washes each flat face in one film colour (purple, olive), since the film's colour comes
   from the viewing angle alone and a flat face has one angle. The live box keeps the film
   on its rounded edges and corners and leaves the faces clear, like the X's arms. So for
   the box the colourfulness must sit BELOW the original's (0.25-0.6x): that holds the fix
   in place, and still fails a box gone grey or one tinted like before.
   It also draws the OLD look the same way and requires it to fail, so the spec can tell. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { appFile } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };
const gen = readFileSync(appFile("mobile/src/ui/glass/glass.generated.ts"), "utf8");
const SKSL = JSON.parse(gen.match(/export const SKSL = (".*");/)[1]);
const LOOKS = JSON.parse(gen.match(/export const LOOKS[^=]*= (\{[\s\S]*?\n\});/)[1]);
const TYPES = JSON.parse(gen.match(/export const TYPES: string\[\] = (\[.*\]);/)[1]);
const CK = await createRequire(appFile("mobile/package.json"))("canvaskit-wasm")();
const M = await import(pathToFileURL(appFile("mobile/src/ui/glass/motion.ts")).href);
const effect = CK.RuntimeEffect.Make(SKSL);
const FX = (f)=> readFileSync(appFile("tests/fixtures/glass-original/" + f));
const bg = CK.MakeImageFromEncoded(FX("ref-bg.png"));
const rad = (d)=> d * Math.PI / 180;
const info = {width: 640, height: 640, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB};

/* [type, live size (css px: the shader's size is 2 shape units), the original's tilt (deg, its
   y axis points down, so x and z turn the other way here), limits: mean difference,
   colourfulness as a share of the original's] */
const CASES = [["torus", 287.4, [50, 0, 0], 40, [.5, 1.4]], ["capsule", 284, [0, 30, 25], 30, [.5, 1.4]], ["rbox", 272.7, [-28, 36, 18], 52, [.25, .6]]];

function draw(type, size, tilt, look){
  const s = M.makeShape(TYPES.indexOf(type), 160, 160, size, {tiltX: rad(-tilt[0]), tiltY: rad(tilt[1]), tiltZ: rad(-tilt[2]), idle: [0, 0, 0]});
  const U = M.uniformsFor([s], look, 320, 320, 2, 0, false);
  const flat = [];
  for(let i = 0; i < effect.getUniformCount(); i++){ const v = U[effect.getUniformName(i)]; Array.isArray(v) ? v.flat().forEach(x=> flat.push(x)) : flat.push(v); }
  const sh = effect.makeShaderWithChildren(flat, [bg.makeShaderOptions(CK.TileMode.Clamp, CK.TileMode.Clamp, CK.FilterMode.Linear, CK.MipmapMode.None)]);
  const surf = CK.MakeSurface(640, 640); const p = new CK.Paint(); p.setShader(sh); surf.getCanvas().drawPaint(p); surf.flush();
  return surf.makeImageSnapshot().readPixels(0, 0, info);
}
function measure(ref, live){
  let n = 0, diff = 0, cr = 0, cl = 0, br = 0, bl = 0;
  for(let y = 0; y < 640; y++) for(let x = 0; x < 640; x++){
    if(Math.hypot(x - 320, y - 320) >= 260) continue;
    const i = (y * 640 + x) * 4; n++;
    const a = [ref[i], ref[i + 1], ref[i + 2]], b = [live[i], live[i + 1], live[i + 2]];
    for(let c = 0; c < 3; c++){ diff += Math.abs(a[c] - b[c]); br += a[c]; bl += b[c]; }
    cr += Math.max(...a) - Math.min(...a); cl += Math.max(...b) - Math.min(...b);
  }
  return {diff: diff / n / 3, colRef: cr / n, colLive: cl / n, brRef: br / n / 3, brLive: bl / n / 3};
}
const within = (m, lim, col)=> m.diff < lim && m.colLive < m.colRef * col[1] && m.colLive > m.colRef * col[0] && Math.abs(m.brLive - m.brRef) < m.brRef * .15;
const say = (m)=> `difference ${m.diff.toFixed(1)}/255, colourfulness ${m.colLive.toFixed(1)} (original ${m.colRef.toFixed(1)}), brightness ${m.brLive.toFixed(1)} (original ${m.brRef.toFixed(1)})`;

console.log("1 - THE LIVE LOOK AGAINST THE ORIGINAL RENDERER");
let oldFails = 0;
for(const [type, size, tilt, lim, col] of CASES){
  const ref = CK.MakeImageFromEncoded(FX(`ref-${type}.webp`)).readPixels(0, 0, info);
  const m = measure(ref, draw(type, size, tilt, LOOKS.xmatch));
  ck(`${type.padEnd(8)} ${say(m)}`, within(m, lim, col), `limits: difference under ${lim}, colourfulness ${col[0]}-${col[1]}x, brightness within 15%`);
  const o = measure(ref, draw(type, size, tilt, {...LOOKS.xmatch, o: 0}));
  if(!within(o, lim, col)) oldFails++;
  console.log(`        (the old look: ${say(o)})`);
}
console.log("\n2 - THE CHECK CAN FAIL");
ck(`the old look fails on ${oldFails} of ${CASES.length} shapes`, oldFails === CASES.length, "the limits are too loose to tell the old look from the original");
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
