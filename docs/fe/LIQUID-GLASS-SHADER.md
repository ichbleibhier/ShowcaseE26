# The Element 26 liquid-glass shader

How the app's glass shapes are shaded — the Today tab's **X** in particular — and
how to reproduce that shading exactly on a new 3D model (Fe).

This is a transcription of working code, not a description of an intention.
Every constant below is copied from the files named. If a number here and a
number in those files disagree, the files are right.

---

## 1. Where the shader actually lives

There are two implementations and they are the same shader.

| File | Role |
|---|---|
| `tools/glass/clear.py` | **The original.** Offline NumPy ray-marcher that baked `assets/shapes/*.webp` and the hero images, Today's X among them. `clear_shade()` is the material; `_env()` is the lighting. |
| `tools/glass/glass3d.py` | The SDF scene, camera, `march()`, `refract()`, `rot()`, `seg()`, `smin()` used by the above. `S = 2` is the supersample factor; all "px" below are CSS px times `S`. |
| `glass/glass3d.js` | **The live port.** The same formulas in GLSL, selected by `uO = 1`. The look key is `xmatch`, commented in the file as *"the owner, 6 Dec: the shading is off, the original X should be the shading for all shapes"*. |

The shipped style is **`A-bubble`** (`tools/glass/render_all.py`, `STYLE = 'A-bubble'`),
and the shipped tint is **`GLASS_TINT = (0.94, 0.97, 1.0)`**.

**Read this before anything else:** this is *not* a physically based glass BSDF.
It is an art-directed shader: an analytic HDR studio, a Schlick Fresnel, a faked
focused caustic, a wavelength-split rim, an analytic back-wall reflection and a
filmic roll-off, each with its own gain. Dropping a Principled BSDF with
`Transmission = 1` into a renderer will **not** reproduce it, no matter how the
roughness and IOR are tuned. The look comes from the environment and the gains.

---

## 2. The thing being shaded (Today's X)

From `tools/glass/render_all.py`:

```python
'today': dict(canvas=(390, 640), text=dict(px=178, top=132, left=-8), motion='spin',
              objs=[('x', (258, 330), 470, (-22, 38, 10), {})], spin=('z', 90)),
```

* kind `x`, centre `(258, 330)` CSS px, size `470` CSS px, tilt `(-22°, 38°, 10°)`,
  spinning about Z.
* `Obj.__init__` for kind `x`: `r = size*S*0.125`, `L = size*S*0.5 - r`,
  `bound = size*S*0.5 + 4S`, and the object sits at `z = 2.2 * r`.
* Its SDF (`glass3d.py`) is two capsules on the page diagonals, smooth-unioned:

```python
a = (1, 1, 0)/√2 ; b = (1, -1, 0)/√2
sdf = smin(seg(q, a, L, r), seg(q, b, L, r), r * 0.45)

seg(q,u,L,r)  = |q - clamp(q·u, -L, L)·u| - r          # capsule
smin(a,b,k)   = h = clamp(0.5 + 0.5*(b-a)/k, 0, 1); b*(1-h) + a*h - k*h*(1-h)
```

The live `jack` in `glass3d.js` is the three-axis version of the same idea
(`L = .6, r = .27`, smooth-union `k = .18`, with the Z arm at `L*.85, r*.96`).

**The geometry matters to the look.** `smin` blends are what give the shader
large smooth regions of slowly changing normal, which is where the window
reflection sits. A model with hard creases will read as faceted crystal in this
shader, not as liquid glass.

---

## 3. The studio (`_env`)

All the light is one analytic function of a **direction** `R` — no HDRI, no lamps,
no geometry. Reproduce this exactly or nothing else will match.

> **Axis convention:** image space, **+Y points DOWN the page**, +Z toward the
> viewer. `glass3d.js` converts with `fl(v) = vec3(v.x, -v.y, v.z)` precisely
> because of this. If your renderer has +Y up, flip Y on every direction before
> evaluating `_env`, and on nothing else.

Two helpers:

```
lobe(v, w)                 = exp(-(1 - clamp(R·û(v), -1, 1)) / w)
rect(c, e1, a, b, soft, bars):
    c  = û(c); e1 = û(e1 - (e1·c)c); e2 = c × e1
    u  = R·e1 ; v = R·e2
    m  = sigmoid(-(|u| - a)/soft) * sigmoid(-(|v| - b)/soft)
    if bars: m *= 1 - 0.92*clamp(exp(-(u/bars)²) + exp(-(v/bars)²), 0, 1)
    return m if R·c > 0 else 0
```

and the studio itself:

```
box    = 12.0 * rect((-0.50, -0.68,  0.53), e1=(1, 0, 0.4), a=0.30, b=0.18, soft=0.03, bars=0.022)
       +  5.0 * lobe((-0.50, -0.70,  0.50), 0.02)
strip  =  8.0 * rect(( 0.88, -0.05,  0.47), e1=(0, 1, 0),   a=0.32, b=0.05, soft=0.02)
       +  3.0 * rect((-0.10,  0.80,  0.60), e1=(1, 0, 0),   a=0.25, b=0.04, soft=0.02)
top    =  3.0 * lobe(( 0.05, -0.98,  0.20), 0.05)
bounce =  1.8 * lobe(( 0.25,  0.88,  0.42), 0.14)
hz     = exp(-(R.y / 0.35)²)

env(R) = box    * (1.00, 0.98, 0.95)     # paned window, high and to the left
       + strip  * (0.85, 0.93, 1.00)     # tall cool strip on the right, small bar top
       + top    * (0.80, 0.90, 1.00)     # cool sky directly overhead
       + bounce * (0.92, 0.94, 1.00)     # warm-ish bounce from below
       + (0.05 + 0.08*hz) * (0.85, 0.90, 1.00)   # faint horizon band
```

Notes that matter:

* **It is HDR.** `box` peaks at 12 and `strip` at 8, against an ambient of ~0.05.
  A 4 % Fresnel still reads strongly because the source is that bright. Clamp
  this to LDR and the glass turns into grey plastic.
* **The window has glazing bars** (`bars = 0.022`), and they are the single most
  recognisable feature of the X's reflection.
* `ENV_ROT` rotates the *environment* rather than the object for turntables,
  because a rotating sphere under a fixed environment renders an identical
  frame (measured: 0.8/255 difference over a full turn).

---

## 4. The material (`clear_shade`, style `A-bubble`)

Inputs: `d` the view direction (unit, pointing *into* the surface), `n1` the
outward surface normal at the first hit, `tint = (0.94, 0.97, 1.0)`, and `back`
from §5.

Style constants, `A-bubble`:

```
fill_k = 0.0     sheen_k = 0.15   rim_k = 0.85   rim_pow = 3.0
film_k = 2.2     film_body = 0.10 band_a = 0.06  absorb = 0.03
band_dark = 0.05 cau_k = 0.7      shadow = 0.28  shade = 0.0
```

The shader, in order:

```
cosi  = clamp(-(d·n1), 0, 1)
fres  = 0.04 + 0.96 * (1 - cosi)^5                    # Schlick, F0 = 4 %
R     = d + 2*cosi*n1                                 # reflected
T     = refract(d, n1, 1/1.45)                        # for the caustic only

# 1. the bright crescent where light focuses through the body
cau   = cau_k * ( 4.2 * lobe_T(( 0.45,  0.72, -0.50), 0.035)
                + 0.9 * lobe_T((-0.70, -0.20, -0.68), 0.025) )

# 2. the reflection, with a wavelength shift
refl  = env(R) * fres * 3.4
film  = 0.5 + 0.5*cos(2π * ([0, 0.33, 0.67] + 2.2*(1 - cosi) + 0.1))
col   = refl * (0.85 + 0.15*film) + cau * (1 - fres) * tint * 0.55

# 3. the pale rim, brighter where it faces the window
side  = exp(-(1 - clamp(R·û(-0.50, -0.68, 0.53), -1, 1)) / 0.5)
rl    = (1 - cosi)^rim_pow * (0.5 + 1.2*side) * rim_k

# 4. a soft sheen and a lambert term off the key direction
lam   = clamp(n1·û(-0.45, -0.65, 0.62), 0, 1)
sheen = sheen_k * ( 0.2*exp(-(1 - clamp(R·û(-0.45, -0.60, 0.65), -1, 1))/0.38)
                  + 0.07*lam )
fill  = (0.03 + 0.05*lam) * fill_k                     # 0 in A-bubble
vol   = 1 - shade*(1 - lam)^1.2 * (0.55 + 0.45*(1 - cosi))    # 1 in A-bubble

col   = col*vol + (sheen + fill)*tint
      + rl*(0.75 + 0.25*film)                          # rim carries the rainbow
      + (1 - cosi)^3 * film * 0.3 * film_k             # thin spectral fringe
      + film * film_body * (1 - cosi)^1.3              # whole-body iridescence

# 5. tight specular glints
hv    = û( û(-0.50, -0.70, 0.50) - d )
col  += clamp(n1·hv, 0, 1)^500 * 2.2

# 6. the second window, seen off the inside of the back wall
col  += back

# 7. filmic roll-off, to 0..255
col   = 255 * (1 - exp(-col * 1.1))
```

and two by-products used by the compositing:

```
band  = exp(-(((1 - cosi) - 0.62) / 0.13)²)            # dark TIR band inside the rim
alpha = clamp(0.03 + 1.1*luma + band_a*band + 0.25*(1 - cosi)^3, 0, 1)
```

The `^500` exponent on the glint is not a typo. It is what keeps the specular
hits to a few pixels instead of a blown patch.

---

## 5. The back wall (`back_reflection`)

A real bubble shows a second, inverted window on its far side. That is a
separate trace, not a trick:

```
d_in  = refract(d, n1, 1/1.4)                  # NOTE: 1.4 inside, not 1.45
march the SDF from the inside until it exits   # glass3d.march(..., inside=True)
n2    = -normal(exit point)                    # points inward
c2    = clamp(-(d_in·n2), 0, 1)
f2    = 0.04 + 0.96*(1 - c2)^5
back  = env(d_in + 2*c2*n2) * f2 * 3.6         # k = 3.6
```

The live port keeps the box's flat back wall at `0.45 ×` this, because a flat
wall mirrors the whole studio at once and reads as a sticker.

---

## 6. What you see *through* it (`render_clear_hero`)

For the heroes, the body refracts the word behind it with real RGB dispersion:

```
bg_blurred = gaussian(background, 1.4 * S)             # the word is soft through glass
thick      = clamp(t2 / (2*r_max), 0, 1.6)

for ior in (1.325, 1.35, 1.375):                       # R bends least, B most
    inside = refract(d, n1, 1/ior)
    exit   = p1 + inside*(t2 + bias)
    out    = refract(inside, n2, ior)
    land   = exit + out * (-exit.z / out.z)            # onto the page plane, z = 0
    sample bg_blurred at land → that channel

trans = sampled * exp(-absorb * thick) * tint          # absorb = 0.03
trans = trans * (1 - band_dark * band)                 # band_dark = 0.05
col   = trans * (1 - fres) + col_r                     # col_r is §4
```

The live shader measures the landing point **relative to where the ray would
have landed with no glass in the way**, so where the surface bends nothing,
nothing moves — flat faces show the page straight through. Reproduce that or
flat areas will slide.

Camera, for both: `F = 1500 * S`, eye at `(W/2, H*0.45, F)` — a long lens,
nearly orthographic. The live port uses `cz = clamp(1500/size * 2, 4, 24)` shape
radii for the same reason: the faces have to meet the studio at the angles they
met it in the original render.

Finishing, in `render_clear_hero`:

* contact shadow: `gaussian(mask, 22*S)` shifted by `(26*S, 14*S)`, darkening the
  page by `0.42`;
* `gaussian(mask, 0.7)` for coverage, and edge pixels replaced with a `0.8`-blur
  of the image — a 1-pixel antialias, nothing more.

For sprites (`render_clear_sprite`), alpha comes from §4, the contact shadow gain
is `shadow = 0.28`, and the `-mask.png` beside each `.webp` is that coverage mask.

---

## 7. Recreating it on Fe

Three routes. They are listed in order of how exactly they match.

### Route A — give Fe an SDF and use the shader unchanged *(exact)*

This is the only route that is exact, because it runs the same code.

1. **Write Fe as a signed distance field.** Fe's development geometry is already
   built from a skeleton of spheres along curves (`tools/fe/fe_sculpt.py`,
   `skeleton()`), which is an SDF in all but name:

   ```
   sdf(p) = smin over all skeleton elements of (|p - centre_i| - radius_i), k
   ```

   with the same `smin` as §2. Use the skeleton's `(centre, radius)` list
   directly — do not try to fit an SDF to the exported mesh.

2. **Offline stills:** add the kind to `glass3d.Obj.sdf()`, set
   `z = 2.2 * r`, and call `clear.render_clear_sprite()` or
   `render_clear_hero()` with `set_style('A-bubble')` and
   `tint = (0.94, 0.97, 1.0)`.

3. **Live in the app:** add a branch to `shape(vec3 p)` in `glass/glass3d.js`
   next to `TY==0` (the X) and register it in `TYPES`. Select the look
   `xmatch`, which is `uO = 1` — everything in §4–§6 then runs for Fe with no
   further work. Note `uO = 1` ignores the `uA/uB/uD/uK` knobs entirely.

   Cost: the marcher is 72 steps outside and 48 inside, per pixel, inside the
   bounding circle only. Fe's skeleton has ~150 elements; evaluating all of
   them per step will not hold a frame rate. Reduce to **20–30 elements** for
   the live SDF, or use a bounding hierarchy. The silhouette tolerates this
   much more than the shading does.

### Route B — port the shader into Blender *(close, with named gaps)*

Do this only if Fe must be rendered in Cycles with the app's look.

* **World.** Rebuild `_env()` as the world shader from
  `Geometry → Incoming`, not from an HDRI and not from area lights. The `lobe`
  and `rect` helpers are `Vector Math → Dot Product`, `Math → Power/Exponent`
  and `Map Range`. Keep the HDR magnitudes (12, 8, 5, 3, 1.8) — do not
  normalise them.
* **Y axis.** Flip Y on the direction before evaluating the environment.
* **View transform.** Set it to **Standard**, and apply
  `1 - exp(-1.1 * x)` yourself in the compositor. AgX or Filmic will apply a
  *second* roll-off on top of §4 step 7 and the glass will go flat and grey.
* **Fresnel.** `0.04 + 0.96*(1-cosi)^5` is a dielectric at IOR ≈ 1.5; a
  `Layer Weight → Fresnel` of 1.5 is the same curve. The `× 3.4` gain is not,
  and has to be an explicit multiply.
* **Dispersion.** Three IORs (1.325 / 1.35 / 1.375) into the R, G and B
  channels. Cycles will not do this inside one shader: render three passes at
  the three IORs and combine channels, or accept a single IOR of 1.35 and lose
  the rainbow.
* **What will not port.** The focused caustic (§4 step 1) is a lobe on the
  refracted direction, not a light-transport result; keep it as the same
  analytic term rather than hoping Cycles finds it. The back-wall reflection
  (§5) needs the inside-trace distance, which nodes cannot do — approximate
  with `n2 ≈ -n1` for a thin body, or bake a thickness map into an attribute.

### Route C — pre-render Fe as sprites, as the app already does for shapes

`tools/glass/render_all.py` already produces `assets/shapes/<name>.webp` plus a
`-mask.png` for every shape. Adding Fe to `SHAPES` with his SDF gives a sprite
shaded identically to the X, at the cost of being a still. This is how
`glass-x-s.webp` and the rest were made, and it is the cheapest exact match if
Fe does not have to deform.

---

## 8. The numbers, in one place

| | value | where |
|---|---|---|
| style | `A-bubble` | `render_all.py: STYLE` |
| tint | `(0.94, 0.97, 1.0)` | `render_all.py: GLASS_TINT` |
| Fresnel F0 | `0.04`, exponent `5` | `clear_shade` |
| reflection gain | `× 3.4` | `clear_shade` |
| back-wall gain | `× 3.6` (flat faces `× 0.45`) | `back_reflection` |
| interior IOR | `1.4` | `trace_glass_interior` |
| caustic IOR | `1.45` | `clear_shade` |
| dispersion IORs | `1.325 / 1.35 / 1.375` | `transmission_points` |
| film phase | `2.2*(1-cosi) + 0.1`, offsets `0, .33, .67` | `clear_shade` |
| rim | `(1-cosi)^3.0 × 0.85`, window boost `0.5 + 1.2·side` | `rim_pow, rim_k` |
| sheen | `0.15 × (0.2·lobe + 0.07·lam)` | `sheen_k` |
| glint | `(n·h)^500 × 2.2` | `clear_shade` |
| TIR band | centre `0.62`, width `0.13`, darkening `0.05` | `band`, `band_dark` |
| absorption | `exp(-0.03 · thickness)` | `absorb` |
| tone map | `1 - exp(-1.1·x)` | `clear_shade` |
| alpha | `0.03 + 1.1·luma + 0.06·band + 0.25·(1-cosi)^3` | `band_a` |
| camera | `F = 1500·S`, eye `(W/2, 0.45H, F)` | `render_clear_*` |
| supersample | `S = 2` | `glass3d.py` |
| page colour | `#0A0A0A` | `glass3d.BG`, `tokens.css` |

---

## 9. Three things that will go wrong

1. **Using a physical glass BSDF.** The result is a grey ornament. The look is
   the environment's dynamic range and the `3.4` / `3.6` gains, not the BSDF.
2. **Letting the renderer tone-map twice.** §4 already ends in
   `1 - exp(-1.1x)`. Any filmic view transform on top of that flattens it.
3. **Getting the Y axis wrong.** Everything still renders; the window simply
   moves to the bottom-right and the glass stops looking lit from above. The
   live port's `fl()` exists for exactly this reason — follow it.
