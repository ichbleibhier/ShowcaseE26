/* THE PHONE'S LIVE GLASS LOOKS LIKE THE WEB'S (native glass, D-020 look "xmatch").

   mobile/src/ui/glass/glass.generated.ts holds the web shader rewritten as SkSL. This spec:
   1. checks the generated file is current (tools/native/extract-glass.mjs --check);
   2. compiles the SkSL with CanvasKit, which is Skia, the engine the phone draws with;
   3. draws every shape type at its screen pose over the same background (a hero word) twice:
      by the web app's own glass3d.js in Chromium's WebGL, and by the SkSL in Skia, with the
      shape's rotation from the phone's motion code (mobile/src/ui/glass/motion.ts). The two
      must agree pixel for pixel within a small tolerance (GPU against CPU arithmetic);
   4. draws it again the way the phone does, transparent over the word, and compares;
   5. writes a side-by-side sheet for a person to look at (tests/.out/nativeglass.png).
   The phone's own GPU is not exercised here. */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { appFile, chromium, shot } from "./_e26.mjs";

let bad = 0;
const ck = (n, c, extra)=>{ console.log((c ? "  ok  " : "  BROKEN  ") + n + (c ? "" : " :: " + (extra || ""))); if(!c) bad++; };

console.log("1 - THE SHADER IS CURRENT AND COMPILES IN SKIA");
let fresh = true;
try{ execFileSync(process.execPath, [appFile("tools/native/extract-glass.mjs"), "--check"], {stdio: "pipe"}); }catch(e){ fresh = false; }
ck("glass.generated.ts matches glass3d.js and index.html (else run node tools/native/extract-glass.mjs)", fresh);
const gen = readFileSync(appFile("mobile/src/ui/glass/glass.generated.ts"), "utf8");
const SKSL = JSON.parse(gen.match(/export const SKSL = (".*");/)[1]);
const LOOKS = JSON.parse(gen.match(/export const LOOKS[^=]*= (\{[\s\S]*?\n\});/)[1]);
const TYPES = JSON.parse(gen.match(/export const TYPES: string\[\] = (\[.*\]);/)[1]);
const POSE = JSON.parse(gen.match(/export const POSE[^=]*= (\{.*\});/)[1]);
const req = createRequire(appFile("mobile/package.json"));
const CK = await req("canvaskit-wasm")();
let err = "";
const effect = CK.RuntimeEffect.Make(SKSL, m=> err = m);
ck("CanvasKit compiles the SkSL", !!effect, err);
if(!effect){ console.log("BROKEN: " + bad); process.exit(1); }
const M = await import(pathToFileURL(appFile("mobile/src/ui/glass/motion.ts")).href);

/* The background the glass bends: the hero word on the app's ground, drawn once, used by both. */
const W = 320, H = 320;
const browser = await chromium.launch();
const results = [];
try{
  const page = await browser.newPage({viewport: {width: 1000, height: 800}, deviceScaleFactor: 1});
  await page.emulateMedia({reducedMotion: "reduce"});        // one still frame, no idle turn
  await page.setContent(`<body style="margin:0;background:#000"><canvas id=c width=${W} height=${H} style="width:${W}px;height:${H}px;display:block"></canvas></body>`);
  await page.addScriptTag({content: readFileSync(appFile("glass/glass3d.js"), "utf8")});
  const bgPng = await page.evaluate(([W, H])=>{
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    x.fillStyle = "#0A0A0A"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#E9E6E1"; x.font = "700 96px sans-serif"; x.fillText("glass", 8, 150);
    x.fillStyle = "#ff4f4f"; x.fillRect(20, 200, 90, 14); x.fillStyle = "#5fe0ff"; x.fillRect(120, 200, 90, 14); x.fillStyle = "#ffe86b"; x.fillRect(220, 200, 90, 14);
    for(let i = 0; i < 9; i++){ x.fillStyle = i % 2 ? "#2a2a2f" : "#8e8e8e"; x.fillRect(i * 36, 260, 18, 40); }
    return c.toDataURL("image/png");
  }, [W, H]);
  const bgImg = CK.MakeImageFromEncoded(Buffer.from(bgPng.split(",")[1], "base64"));
  /* Every shape in the app's own shade, and History's two in the shade History wears
     (index.html LIVE3D_LOOK, 16 Dec). The second one matters because it runs the OTHER
     half of the shader: xmatch takes the ported clear.py path (o:1), deepsplit takes the
     knob path, and a port that got only one of them right would have passed before. */
  const RUNS = [{look: "xmatch", types: TYPES}, {look: "deepsplit", types: ["blob", "torus"]}];
  for(const run of RUNS){
  const look = LOOKS[run.look];
  if(!look) throw new Error("glass.generated.ts has no look " + run.look);
  for(const type of run.types){
    const pose = POSE[type] || {};
    const place = {x: W * .5, y: H * .5, size: W * .78};
    /* web: the real glass3d.js, opaque, the word drawn as its background */
    const webPng = await page.evaluate(async ([type, pose, place, bgPng, lookName])=>{
      const img = new Image(); img.src = bgPng; await img.decode();
      /* ONE FRAME AT TIME ZERO. The shader's clock (uT) feeds the rainbow rim and the blob's
         breathing, so both sides must draw at the same instant: the web's clock is frozen and
         its frame loop is not started, leaving only the frame it draws when given shapes. */
      performance.now = ()=> 1000;
      const raf = window.__raf || (window.__raf = requestAnimationFrame.bind(window));
      window.requestAnimationFrame = ()=> 0;
      const cv = document.getElementById("c"); const fresh = cv.cloneNode(); cv.replaceWith(fresh);
      const g = Glass3D.create(fresh, {transparent: false, look: lookName, ground: "#0A0A0A", bg: (ctx, w, h)=> ctx.drawImage(img, 0, 0, w, h),
        shapes: [{type, ...place, ...pose}]});
      await new Promise(r=> raf(()=> raf(r)));
      const r = fresh.getBoundingClientRect();
      window.__g = g; return {x: r.x, y: r.y};
    }, [type, pose, place, bgPng, run.look]);
    const shotBuf = await page.screenshot({clip: {x: webPng.x, y: webPng.y, width: W, height: H}});
    const webImg = CK.MakeImageFromEncoded(shotBuf);
    /* phone: the SkSL in Skia, uniforms from motion.ts */
    const s = M.makeShape(TYPES.indexOf(type), place.x, place.y, place.size, pose);
    const U = M.uniformsFor([s], look, W, H, 1, 0, false);
    const flat = [];
    const order = [];
    for(let i = 0; i < effect.getUniformCount(); i++) order.push(effect.getUniformName(i));
    for(const n of order){ const v = U[n]; if(Array.isArray(v)) v.flat().forEach(x=> flat.push(x)); else flat.push(v); }
    const child = bgImg.makeShaderOptions(CK.TileMode.Clamp, CK.TileMode.Clamp, CK.FilterMode.Linear, CK.MipmapMode.None);
    const shader = effect.makeShaderWithChildren(flat, [child]);
    const surf = CK.MakeSurface(W, H);
    const paint = new CK.Paint(); paint.setShader(shader);
    surf.getCanvas().drawPaint(paint); surf.flush();
    const skImg = surf.makeImageSnapshot();
    const info = {width: W, height: H, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB};
    const a = webImg.readPixels(0, 0, info), b = skImg.readPixels(0, 0, info);
    /* only where the glass is: inside the shape's bounding circle */
    let n = 0, sum = 0, far = 0;
    for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
      if(Math.hypot(x + .5 - place.x, y + .5 - place.y) > place.size * .5 * 1.3) continue;
      const i = (y * W + x) * 4; let m = 0;
      for(let c = 0; c < 3; c++){ const d = Math.abs(a[i + c] - b[i + c]); sum += d; m = Math.max(m, d); }
      n++; if(m > 40) far++;
    }
    /* THE PHONE'S WAY: the glass on its own transparent layer over the word, drawn apart
       (GlassCanvas.tsx). Laid over the same background it must give the same picture. */
    const U2 = M.uniformsFor([s], look, W, H, 1, 0, true);
    const flat2 = []; for(const n of order){ const v = U2[n]; if(Array.isArray(v)) v.flat().forEach(x=> flat2.push(x)); else flat2.push(v); }
    const surf2 = CK.MakeSurface(W, H);
    surf2.getCanvas().drawImage(bgImg, 0, 0);
    const paint2 = new CK.Paint(); paint2.setShader(effect.makeShaderWithChildren(flat2, [child]));
    surf2.getCanvas().drawPaint(paint2); surf2.flush();
    const c = surf2.makeImageSnapshot().readPixels(0, 0, info);
    let sum2 = 0, far2 = 0;
    for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
      if(Math.hypot(x + .5 - place.x, y + .5 - place.y) > place.size * .5 * 1.3) continue;
      const i = (y * W + x) * 4; let m = 0;
      for(let k = 0; k < 3; k++){ const d = Math.abs(c[i + k] - b[i + k]); sum2 += d; m = Math.max(m, d); }
      if(m > 40) far2++;
    }
    results.push({type: run.look === "xmatch" ? type : type + " (" + run.look + ")",
      mae: sum / (n * 3), far: far / n, webImg, skImg, mae2: sum2 / (n * 3), far2: far2 / n});
  }
  }
}finally{ await browser.close(); }

console.log("\n2 - SAME GLASS ON THE WEB (WebGL) AND THE PHONE'S ENGINE (Skia), EVERY SHAPE");
for(const r of results){
  ck(`${r.type.padEnd(20)} mean difference ${r.mae.toFixed(2)}/255, pixels off by more than 40: ${(r.far * 100).toFixed(2)}%`,
     r.mae < 3 && r.far < .01, "too far apart");
}
console.log("\n3 - THE PHONE'S LAYERS (transparent glass over the word) GIVE THE SAME PICTURE");
for(const r of results){
  ck(`${r.type.padEnd(20)} mean difference ${r.mae2.toFixed(2)}/255, pixels off by more than 40: ${(r.far2 * 100).toFixed(2)}%`,
     r.mae2 < 3 && r.far2 < .01, "the layered glass differs from the whole");
}
/* the sheet: web on the left, Skia on the right, one row per shape */
{
  const sheet = CK.MakeSurface(W * 2 + 12, results.length * (H + 12));
  const cv = sheet.getCanvas(); cv.clear(CK.BLACK);
  results.forEach((r, i)=>{ cv.drawImage(r.webImg, 0, i * (H + 12)); cv.drawImage(r.skImg, W + 12, i * (H + 12)); });
  sheet.flush();
  const out = shot("nativeglass.png");
  writeFileSync(out, Buffer.from(sheet.makeImageSnapshot().encodeToBytes()));
  console.log("  sheet: " + out + " (left: web, right: phone shader)");
}
console.log(bad ? ("BROKEN: " + bad) : "all good");
process.exit(bad ? 1 : 0);
