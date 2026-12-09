"""Lane GS: twelve glass shapes for the Body tab's tick ring (G01..G12).

Same renderer, A-bubble material, light and tint as every other piece of glass art
(clear.render_clear_sprite, the native transparent path). No word baked in.

    python3 gs_shapes.py stills OUT [G01 ...]   # transparent 3x stills + masks, alpha box centred
    python3 gs_shapes.py sheets OUT DOCS        # dark preview, ring shots, contact sheet -> DOCS
    python3 gs_shapes.py turn OUT DEST G03 [...] # 3 s seamless turn loop (MP4, #0a0a0a) per shape -> DEST
    python3 gs_shapes.py vibrant OUT DOCS       # G06 in the rainbow rest-drop material: still, ring, turn, compare
    python3 gs_shapes.py vibrant-all OUT DOCS   # GNN-vibrant for all twelve, before-after-1/2.png, all-vibrant.png

Each shape is a function of t in [0, 1): t = 0 is the still and t = 1 lands back on it.
The turn spins the shape about the vertical axis; symmetric shapes also turn the studio
(clear.ENV_ROT) so the light sweeps across them like the shipped sphere turns.
"""
import os
import shutil
import subprocess
import sys
import tempfile
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import glass3d as G  # noqa: E402
import clear as C  # noqa: E402
from shapes import Shape  # noqa: E402

TINT = (0.94, 0.97, 1.0)          # render_all.GLASS_TINT
BG = (10, 10, 10)                 # #0a0a0a
CANVAS = 240                      # CSS px, square; object ~180 inside it
OUT_PX = 600                      # transparent still side (3x of a 200 pt box)
FONT_B = os.path.join(HERE, 'fonts', 'InterDisplay-Bold.otf')
FONT_XB = os.path.join(HERE, 'fonts', 'InterDisplay-ExtraBold.otf')


def ry(d):
    return G.rot(0, d, 0)


def align(v, target):
    """Rotation taking unit v onto unit target (Rodrigues)."""
    v, target = np.array(v, float), np.array(target, float)
    v /= np.linalg.norm(v)
    target /= np.linalg.norm(target)
    k = np.cross(v, target)
    s, c = np.linalg.norm(k), v @ target
    if s < 1e-9:
        return np.eye(3)
    k /= s
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + s * K + (1 - c) * K @ K


def one(kind, size, R, **kw):
    o = Shape(kind, (CANVAS / 2, CANVAS / 2), size, (0, 0, 0), **kw)
    o.R, o.Rinv = R, R.T
    o.c[2] = o.bound * 1.05
    return [o]


def stack(members, R):
    """Several objects turned as one group about the canvas centre.
    members: (kind, (dx, dy, dz) CSS px, size, local rotation, kwargs)."""
    out, lift = [], 130 * G.S
    for kind, off, size, Rl, kw in members:
        p = R @ np.array(off, float)
        o = Shape(kind, (CANVAS / 2 + p[0], CANVAS / 2 + p[1]), size, (0, 0, 0), **kw)
        o.R = R @ Rl
        o.Rinv = o.R.T
        o.c[2] = lift + p[2] * G.S
        out.append(o)
    return out


CAIRN = [('pebble', (4, 34, 0), 176, G.rot(0, 0, -4), dict(radii=(0.5, 0.2, 0.34), lobe=False)),
         ('pebble', (-6, -28, 4), 124, G.rot(0, 0, 7), dict(radii=(0.5, 0.26, 0.38)))]


# Each entry: label, size (CSS px at the 240 canvas), kind, base rotation, kwargs, turn mode.
# turn mode: 'spin' = full turn about vertical; 'env' = also turn the studio (symmetric shapes).
CUBE = ry(18) @ align((1, 1, 1), (0, -1, 0))
SPECS = {
    'G01': ('tall raindrop', 205, 'drop', G.rot(4, 0, -6), dict(r1=0.27, tip=0.03), 'env'),
    'G02': ('twisted drop', 200, 'tdrop', G.rot(6, 20, -4), dict(r1=0.3, tip=0.02, lobes=3, twist=0.55, amp=0.17), 'spin'),
    'G03': ('heart double drop', 178, 'heart', G.rot(10, -18, 0), dict(depth=0.7), 'spin'),
    'G04': ('river pebble', 182, 'pebble', G.rot(-36, 10, 0) @ G.rot(0, 0, -14), dict(radii=(0.5, 0.4, 0.27)), 'spin'),
    'G05': ('bean', 200, 'arc', G.rot(-30, 16, 0) @ G.rot(0, 0, 70), dict(frac=0.36, thick=0.2), 'spin'),
    'G06': ('torus knot', 188, 'tknot', G.rot(24, 14, 0), dict(p=2, q=5, thick=0.07), 'spin'),
    'G07': ('moebius band', 190, 'mobius', G.rot(44, 12, -14), dict(twist=1, width=0.18, thin=0.07, lip=0.4), 'spin'),
    'G08': ('lens on edge', 186, 'lens', G.rot(10, 54, -16), dict(thick=0.36), 'spin'),
    'G09': ('soft cube on point', 176, 'scube', CUBE, dict(rr=0.17, bound=0.62), 'spin'),
    'G10': ('two-pebble stack', 0, 'stack', G.rot(-24, 0, 0) @ G.rot(0, 20, 0), dict(members=CAIRN), 'spin'),
    'G11': ('spiral shell', 186, 'shell', G.rot(-30, 22, 0), dict(turns=2.6, grow=0.19, tube=0.46, cone=0.3), 'spin'),
    'G12': ('glass 26', 196, 'glyph', G.rot(-6, 24, 0), dict(text='26', depth=0.11, round=0.07, bound=0.6), 'spin'),
}


def objs(name, t=0.0):
    _, size, kind, R, kw, mode = SPECS[name]
    if kind == 'stack':
        return stack(kw['members'], ry(360 * t) @ R)
    return one(kind, size, ry(360 * t) @ R, **kw)


def render_frame(name, t, out_webp, S=3):
    G.S = C.S = S
    C.set_style('A-bubble')
    C.ST['shadow'] = 0.0               # no contact shadow: the ring adds its own, and the box stays centred
    mode = SPECS[name][5]
    C.ENV_ROT = ry(360 * t) if (mode == 'env' and t) else None
    C.render_clear_sprite(out_webp, CANVAS, CANVAS, objs(name, t), TINT, lossless=True)
    C.ENV_ROT = None


def centre_crop(rgba, mask, side=None, pad=0.06):
    """Crop to the alpha bounding box and pad to a square with the box exactly centred."""
    a = np.asarray(rgba)[..., 3]
    ys, xs = np.where(a > 2)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = x1 - x0, y1 - y0
    n = int(np.ceil(max(w, h) * (1 + 2 * pad)))
    n += (n - w) % 2                     # equal margins left/right
    if (n - h) % 2:
        n += 2 if (n + 1 - w) % 2 else 1
    out, mout = Image.new('RGBA', (n, n)), Image.new('RGBA', (n, n))
    ox, oy = (n - w) // 2, (n - h) // 2
    out.paste(rgba.crop((x0, y0, x1, y1)), (ox, oy))
    mout.paste(mask.crop((x0, y0, x1, y1)), (ox, oy))
    if side:
        out = out.resize((side, side), Image.LANCZOS)
        mout = mout.resize((side, side), Image.LANCZOS)
        # resampling can move the box by a pixel: shift it back (the margin is empty)
        a = np.asarray(out)[..., 3]
        ys, xs = np.where(a > 2)
        dx = round(side / 2 - (xs.min() + xs.max() + 1) / 2)
        dy = round(side / 2 - (ys.min() + ys.max() + 1) / 2)
        out = Image.fromarray(np.roll(np.asarray(out), (dy, dx), (0, 1)), 'RGBA')
        mout = Image.fromarray(np.roll(np.asarray(mout), (dy, dx), (0, 1)), 'RGBA')
    return out, mout


def still_job(args):
    name, out = args
    dst = f'{out}/{name}.png'
    if os.path.exists(dst):
        return None
    try:
        tmp = f'{out}/.{name}.webp'
        render_frame(name, 0.0, tmp)
        img = Image.open(tmp).convert('RGBA')
        mk = Image.open(tmp.replace('.webp', '-mask.png')).convert('RGBA')
        img, mk = centre_crop(img, mk, OUT_PX)
        img.save(dst, optimize=True)
        mk.save(f'{out}/{name}-mask.png', optimize=True)
        os.remove(tmp)
        os.remove(tmp.replace('.webp', '-mask.png'))
    except Exception as e:  # report, keep the pool alive
        import traceback
        return f'{name}: {e!r}\n{traceback.format_exc()}'
    return None


# ------------------------------------------------------------------ sheets
def band(w, label, h, px):
    b = Image.new('RGB', (w, h), (255, 214, 10))
    ImageDraw.Draw(b).text((w / 2, h / 2), label, font=ImageFont.truetype(FONT_XB, px), fill=(0, 0, 0), anchor='mm')
    return b


def on_dark(img, side):
    bg = Image.new('RGBA', img.size, BG + (255,))
    return Image.alpha_composite(bg, img).convert('RGB').resize((side, side), Image.LANCZOS)


def ring_shot(img):
    """The 9c tick ring from the r3 mockup (o1/index.html), 393 x 500 pt at 2x."""
    k = 2
    W, H = 393 * k, 500 * k
    cx, cy = 196.5 * k, 190 * k
    base = Image.new('RGBA', (W, H), BG + (255,))
    # soft glow behind the object (radial gradient, 260 pt across)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot(xx - cx, yy - cy) / (130 * k)
    glow = np.clip(1 - r, 0, 1) * 0.16
    g = np.zeros((H, W, 4), np.uint8)
    g[..., :3] = (233, 230, 225)
    g[..., 3] = (glow * 255).astype(np.uint8)
    base = Image.alpha_composite(base, Image.fromarray(g, 'RGBA'))
    d = ImageDraw.Draw(base)
    lit = round(60 * 0.63)
    for i in range(60):
        a = np.radians(-90 + 6 * i)
        major = i % 5 == 0
        r0, r1 = 150, (174 if major else 164)
        if i % 15 == 0:
            r1 = 174
        p0 = (cx + r0 * k * np.cos(a), cy + r0 * k * np.sin(a))
        p1 = (cx + r1 * k * np.cos(a), cy + r1 * k * np.sin(a))
        on = i < lit
        col = (244, 241, 234, 255) if on else (233, 230, 225, 41)
        wd = 3 * k if on else round(2.4 * k)
        lay = Image.new('RGBA', (W, H))
        ld = ImageDraw.Draw(lay)
        ld.line([p0, p1], fill=col, width=wd)
        for p in (p0, p1):
            ld.ellipse([p[0] - wd / 2, p[1] - wd / 2, p[0] + wd / 2, p[1] + wd / 2], fill=col)
        base = Image.alpha_composite(base, lay)
    # object: alpha box ~60% of the 300 pt ring, centred on the ring centre
    box = round(180 * k)
    a = np.asarray(img)[..., 3]
    ys, xs = np.where(a > 2)
    extent = max(xs.max() + 1 - xs.min(), ys.max() + 1 - ys.min())
    sc = box / extent
    n = round(img.size[0] * sc)
    o = img.resize((n, n), Image.LANCZOS)
    base.alpha_composite(o, (round(cx - n / 2), round(cy - n / 2)))
    d = ImageDraw.Draw(base)
    d.text((W / 2, (392 + 30) * k), '63%', font=ImageFont.truetype(FONT_B, 60 * k), fill=(233, 230, 225), anchor='mm')
    d.text((W / 2, (392 + 72) * k), 'go lighter today', font=ImageFont.truetype(FONT_B, 15 * k),
           fill=(150, 148, 144), anchor='mm')
    return base.convert('RGB')


def sheets(src, docs):
    names = list(SPECS)
    os.makedirs(f'{docs}/ring', exist_ok=True)
    stills = {n: Image.open(f'{src}/{n}.png').convert('RGBA') for n in names}
    for n in names:
        shutil.copy(f'{src}/{n}.png', f'{docs}/{n}.png')
        shutil.copy(f'{src}/{n}-mask.png', f'{docs}/{n}-mask.png')
    # dark preview of the plain stills, 4 x 3
    t, bh = 300, 64
    pv = Image.new('RGB', (4 * t, 3 * (t + bh)), BG)
    for i, n in enumerate(names):
        x, y = (i % 4) * t, (i // 4) * (t + bh)
        pv.paste(band(t, n, bh, 46), (x, y))
        pv.paste(on_dark(stills[n], t), (x, y + bh))
    pv.save(f'{docs}/preview.png', optimize=True)
    # ring shots (2x) with a burned-in label, and the contact sheet of all twelve
    tw, bh2 = 393, 96
    sheet = Image.new("RGB", (4 * tw, 3 * (500 + bh2)), BG)
    for i, n in enumerate(names):
        shot = ring_shot(stills[n])
        lab = band(shot.size[0], n, 2 * bh2, 140)
        full = Image.new('RGB', (shot.size[0], shot.size[1] + lab.size[1]))
        full.paste(lab, (0, 0))
        full.paste(shot, (0, lab.size[1]))
        full.save(f'{docs}/ring/{n}.png', optimize=True)
        x, y = (i % 4) * tw, (i // 4) * (500 + bh2)
        sheet.paste(full.resize((tw, 500 + bh2), Image.LANCZOS), (x, y))
    d = ImageDraw.Draw(sheet)
    for i in range(1, 4):
        d.line([(i * tw, 0), (i * tw, sheet.size[1])], fill=(0, 0, 0), width=3)
    for j in range(1, 3):
        d.line([(0, j * (500 + bh2)), (sheet.size[0], j * (500 + bh2))], fill=(0, 0, 0), width=3)
    sheet.save(f'{docs}/all.png', optimize=True)


# ------------------------------------------------------------------ turn loops
FPS, SECONDS = 30, 3


def turn_job(args):
    name, i, d = args
    out = f'{d}/{i:03}.png'
    if os.path.exists(out):
        return None
    tmp = f'{d}/.{i:03}.webp'
    render_frame(name, i / (FPS * SECONDS), tmp, S=2)
    img = Image.open(tmp).convert('RGBA')
    bg = Image.new('RGBA', img.size, BG + (255,))
    Image.alpha_composite(bg, img).convert('RGB').save(out)
    os.remove(tmp)
    os.remove(tmp.replace('.webp', '-mask.png'))
    return None


def turns(out, names, dest):
    os.makedirs(dest, exist_ok=True)
    for n in names:
        d = f'{out}/turn-{n}'
        os.makedirs(d, exist_ok=True)
        jobs = [(n, i, d) for i in range(FPS * SECONDS)]
        with Pool(os.cpu_count() or 1) as p:
            for e in p.imap_unordered(turn_job, jobs):
                if e:
                    print(e)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{d}/%03d.png',
                        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-movflags', '+faststart',
                        f'{dest}/{n}-turn.mp4'], check=True)
        print(n, 'turn done', flush=True)


def vib_turn_job(args):
    name, i, d = args
    out = f'{d}/{i:03}.png'
    if os.path.exists(out):
        return None
    tmp = f'{d}/.{i:03}.png'
    render_vibrant(tmp, name, i / (FPS * SECONDS), S=2)
    img = Image.open(tmp).convert('RGBA')
    bg = Image.new('RGBA', img.size, BG + (255,))
    Image.alpha_composite(bg, img).convert('RGB').save(out)
    os.remove(tmp)
    os.remove(tmp.replace('.png', '-mask.png'))
    return None


def vibrant(out, docs, name='G06', drop=None):
    """G06-vibrant still + mask, ring shot, turn loop, and raindrop | now | vibrant comparison."""
    tag = f'{name}-vibrant'
    raw = f'{out}/.{tag}.png'
    if not os.path.exists(f'{out}/{tag}.png'):
        render_vibrant(raw, name)
        img, mk = centre_crop(Image.open(raw).convert('RGBA'), Image.open(raw.replace('.png', '-mask.png')).convert('RGBA'), OUT_PX)
        img.save(f'{out}/{tag}.png', optimize=True)
        mk.save(f'{out}/{tag}-mask.png', optimize=True)
    for f in (f'{tag}.png', f'{tag}-mask.png'):
        shutil.copy(f'{out}/{f}', f'{docs}/{f}')
    img = Image.open(f'{out}/{tag}.png').convert('RGBA')
    shot = ring_shot(img)
    lab = band(shot.size[0], tag, 192, 120)
    full = Image.new('RGB', (shot.size[0], shot.size[1] + lab.size[1]))
    full.paste(lab, (0, 0))
    full.paste(shot, (0, lab.size[1]))
    os.makedirs(f'{docs}/ring', exist_ok=True)
    full.save(f'{docs}/ring/{tag}.png', optimize=True)
    # side by side: the raindrop hero (cropped to the drop) | G06 now | G06 vibrant
    t, bh = 600, 110
    tiles = []
    if drop:
        dimg = Image.open(drop).convert('RGB')
        w, h = dimg.size
        c = dimg.crop((w - 600, 200, w, 1110))                     # the drop, right of the word
        tiles.append(('raindrop', c.resize((round(t * c.size[0] / c.size[1]), t), Image.LANCZOS)))
    now = Image.open(f'{docs}/{name}.png').convert('RGBA')
    tiles.append((f'{name} now', on_dark(now, t)))
    tiles.append((f'{name} vibrant', on_dark(img, t)))
    W = sum(im.size[0] for _, im in tiles)
    cmp_ = Image.new('RGB', (W, t + bh), BG)
    x = 0
    for lab_, im in tiles:
        cmp_.paste(band(im.size[0], lab_, bh, 52), (x, 0))
        cmp_.paste(im, (x, bh))
        x += im.size[0]
    d = ImageDraw.Draw(cmp_)
    x = 0
    for _, im in tiles[:-1]:
        x += im.size[0]
        d.line([(x, 0), (x, cmp_.size[1])], fill=(0, 0, 0), width=4)
    cmp_.save(f'{docs}/{name}-compare.png', optimize=True)
    # 3 s turn on #0a0a0a
    dd = f'{out}/turn-{tag}'
    os.makedirs(dd, exist_ok=True)
    with Pool(os.cpu_count() or 1) as p:
        list(p.imap_unordered(vib_turn_job, [(name, i, dd) for i in range(FPS * SECONDS)]))
    os.makedirs(f'{docs}/turns', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{dd}/%03d.png',
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-movflags', '+faststart',
                    f'{docs}/turns/{tag}-turn.mp4'], check=True)


# ------------------------------------------------------------------ vibrant (rest-drop look)
# The rainbow raindrop gets its colour from refraction, not from the surface: the glass bends
# the bright cream word behind it and splits red, green and blue (transmission_points), so
# every bright edge seen through it turns into red/yellow and cyan/blue fringes. With no
# word allowed, the vibrant render puts a hidden bright backdrop behind the glass, keeps
# only the glass pixels (the backdrop never reaches the output) and widens the split.
CREAM = np.array([235, 230, 220], float)
SPECTRAL = 7                     # wavelengths traced for dispersion
VIVID = dict(ior=(1.24, 1.35, 1.46), backdrop='blocks')
VIB_BACKDROP = {'G07': 'bars', 'G08': 'bars'}   # thin flat shapes catch more light from the bars   # chosen from bars / disc / blocks trials


def backdrop(W, H, kind):
    """Bright cream shapes on #0a0a0a, behind the glass only (never output)."""
    S = G.S
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64) / S
    m = np.zeros((H, W))
    if kind == 'bars':
        # three bold diagonal bars, like heavy display type seen through the glass
        u = (xx * 0.8 + yy * 0.6)
        m = (np.sin(2 * np.pi * u / 70) > 0.15).astype(float)
        m *= ((yy > 30) & (yy < CANVAS - 30)).astype(float)
    elif kind == 'blocks':
        # two heavy rounded blocks, left and lower-right, like big type behind the glass
        def rbox(cx, cy, hw, hh, r):
            dx = np.maximum(np.abs(xx - cx) - hw + r, 0)
            dy = np.maximum(np.abs(yy - cy) - hh + r, 0)
            return (np.hypot(dx, dy) < r).astype(float)
        m = np.maximum(rbox(CANVAS * 0.22, CANVAS * 0.58, 52, 70, 24), rbox(CANVAS * 0.74, CANVAS * 0.70, 40, 34, 18))
    elif kind == 'disc':
        m = (np.hypot(xx - CANVAS * 0.62, yy - CANVAS * 0.42) < CANVAS * 0.26).astype(float)
    from scipy import ndimage
    m = ndimage.gaussian_filter(m, 0.6 * S)
    img = np.array(BG, float)[None, None] * (1 - m[..., None]) + CREAM[None, None] * m[..., None]
    return img


def render_vibrant(out_png, name, t=0.0, S=3, ior=VIVID['ior'], kind=None):
    """Transparent RGBA of the glass alone, shaded like clear.render_clear_hero."""
    kind = kind or VIB_BACKDROP.get(name, VIVID['backdrop'])
    from scipy import ndimage
    G.S = C.S = S
    C.set_style('A-bubble')
    mode = SPECS[name][5]
    C.ENV_ROT = ry(360 * t) if (mode == 'env' and t) else None
    objs_ = objs(name, t)
    W = H = CANVAS * S
    bg = backdrop(W, H, kind)
    bgb = np.dstack([ndimage.gaussian_filter(bg[..., i], 1.4 * S) for i in range(3)])
    sc = G.Scene(objs_)
    eye = np.array([W / 2, H * 0.45, 1500.0 * S])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    P = np.stack([xx.ravel(), yy.ravel(), np.zeros(W * H)], 1)
    D = P - eye
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    cm = np.zeros(W * H, bool)
    tin, tout = np.full(W * H, np.inf), np.zeros(W * H)
    for o in objs_:
        oc = eye - o.c
        b = D @ oc
        disc = b * b - (float(oc @ oc) - o.bound ** 2)
        m = disc > 0
        sq = np.sqrt(np.where(m, disc, 0))
        tin = np.where(m, np.minimum(tin, np.clip(-b - sq, 0, None)), tin)
        tout = np.where(m, np.maximum(tout, -b + sq), tout)
        cm |= m
    cand = np.where(cm)[0]
    o_, d_ = np.repeat(eye[None], len(cand), 0), D[cand]
    tt, hit = G.march(sc, o_, d_, tin[cand], tout[cand])
    hidx = cand[hit]
    o_, d, tt = o_[hit], d_[hit], tt[hit]
    p1 = o_ + d * tt[:, None]
    n1 = sc.normal(p1)
    cosi = np.clip(-(d * n1).sum(1), 0, 1)
    fres = 0.04 + 0.96 * (1 - cosi) ** 5
    rmax = max(ob.r for ob in objs_)
    d_in, n2, t2 = C.trace_glass_interior(sc, p1, d, n1, rmax, S)
    thick = np.clip(t2 / (2 * rmax), 0, 1.6)
    # Each colour bends by its own index, so each is traced on its own path through the
    # glass to its own exit point and exit normal (sharing one path put red and blue exits
    # off the surface on long runs inside the tube and gave lone green or blue specks).
    # Dispersion with a smooth spectrum: SPECTRAL wavelengths from ior[0] (red end) to
    # ior[2] (blue end), each traced on its own path through the glass to its own exit
    # point and normal, then mixed into R, G and B with overlapping weights (white stays
    # white). Three samples alone left solid green or blue specks wherever red and blue
    # landed either side of a backdrop edge; real glass blends those into yellow and cyan.
    ks = np.linspace(0, 1, SPECTRAL)
    wts = np.stack([np.exp(-((ks - c) / 0.24) ** 2) for c in (0.0, 0.5, 1.0)], 1)
    wts /= wts.sum(0, keepdims=True)
    trans = np.zeros((len(p1), 3))
    for k, index in enumerate(np.linspace(ior[0], ior[2], SPECTRAL)):
        inside = G.refract(d, n1, 1 / index)
        dist, _ = G.march(sc, p1 + inside * S, inside, np.zeros(len(p1)), np.full(len(p1), 8 * rmax),
                          steps=80, inside=True)
        ex = p1 + inside * (dist[:, None] + S)
        og = G.refract(inside, -sc.normal(ex), index)
        down = og[:, 2] < -1e-3
        reach = np.where(down, -ex[:, 2] / np.minimum(og[:, 2], -1e-3), 0)
        ph = ex + og * reach[:, None]
        for ci in range(3):
            trans[:, ci] += wts[k, ci] * ndimage.map_coordinates(
                bgb[..., ci], [np.clip(ph[:, 1], 0, H - 1), np.clip(ph[:, 0], 0, W - 1)], order=1)
    trans = trans * np.exp(-C.ST['absorb'] * thick)[:, None] * np.array(TINT)
    col_r, _, band = C.clear_shade(d, n1, TINT, 1.0, C.back_reflection(d_in, n2))
    trans = trans * (1 - C.ST['band_dark'] * band)[:, None]
    col = np.clip(trans * (1 - fres[:, None]) + col_r, 0, 255)
    C.ENV_ROT = None
    rgb = np.zeros((W * H, 3))
    rgb[hidx] = col
    mask = np.zeros(W * H)
    mask[hidx] = 1
    m2 = mask.reshape(H, W)
    soft = np.clip(ndimage.gaussian_filter(m2, 0.7) * 1.4, 0, 1)
    rgb = rgb.reshape(H, W, 3)
    # spread edge colour outward so the soft alpha edge never pulls in black
    near = ndimage.distance_transform_edt(m2 == 0, return_distances=False, return_indices=True)
    rgb = rgb[near[0], near[1]]
    img = np.dstack([rgb, soft * 255]).astype(np.uint8)
    mk = (soft * 255).astype(np.uint8)
    Image.fromarray(img, 'RGBA').save(out_png)
    Image.fromarray(np.dstack([np.zeros_like(mk)] * 3 + [mk]), 'RGBA').save(out_png.replace('.png', '-mask.png'))


def vib_still_job(args):
    name, out = args
    tag = f'{name}-vibrant'
    if os.path.exists(f'{out}/{tag}.png'):
        return None
    try:
        raw = f'{out}/.{tag}.png'
        render_vibrant(raw, name)
        img, mk = centre_crop(Image.open(raw).convert('RGBA'), Image.open(raw.replace('.png', '-mask.png')).convert('RGBA'), OUT_PX)
        img.save(f'{out}/{tag}.png', optimize=True)
        mk.save(f'{out}/{tag}-mask.png', optimize=True)
    except Exception as e:
        import traceback
        return f'{name}: {e!r}\n{traceback.format_exc()}'
    return None


def vibrant_all(out, docs):
    """GNN-vibrant for all twelve, before-after sheets and the vibrant ring contact sheet."""
    names = list(SPECS)
    with Pool(os.cpu_count() or 1) as p:
        for e in p.imap_unordered(vib_still_job, [(n, out) for n in names]):
            if e:
                print(e)
    for n in names:
        for f in (f'{n}-vibrant.png', f'{n}-vibrant-mask.png'):
            shutil.copy(f'{out}/{f}', f'{docs}/{f}')
    # before | vibrant, one row per shape, split in two sheets of six
    t, lw, hb = 420, 200, 110
    for part, chunk in ((1, names[:6]), (2, names[6:])):
        sheet = Image.new('RGB', (lw + 2 * t, hb + len(chunk) * t), BG)
        sheet.paste(band(lw, '', hb, 10), (0, 0))
        sheet.paste(band(t, 'before', hb, 64), (lw, 0))
        sheet.paste(band(t, 'vibrant', hb, 64), (lw + t, 0))
        for r, n in enumerate(chunk):
            y = hb + r * t
            lab = Image.new('RGB', (lw, t), (255, 214, 10))
            ImageDraw.Draw(lab).text((lw / 2, t / 2), n, font=ImageFont.truetype(FONT_XB, 84), fill=(0, 0, 0), anchor='mm')
            sheet.paste(lab, (0, y))
            sheet.paste(on_dark(Image.open(f'{docs}/{n}.png').convert('RGBA'), t), (lw, y))
            sheet.paste(on_dark(Image.open(f'{docs}/{n}-vibrant.png').convert('RGBA'), t), (lw + t, y))
        d = ImageDraw.Draw(sheet)
        for r in range(1, len(chunk)):
            d.line([(0, hb + r * t), (sheet.size[0], hb + r * t)], fill=(40, 40, 40), width=2)
        d.line([(lw + t, 0), (lw + t, sheet.size[1])], fill=(40, 40, 40), width=2)
        sheet.save(f'{docs}/before-after-{part}.png', optimize=True)
    # vibrant ring contact sheet
    tw, bh2 = 393, 96
    sheet = Image.new('RGB', (4 * tw, 3 * (500 + bh2)), BG)
    for i, n in enumerate(names):
        shot = ring_shot(Image.open(f'{docs}/{n}-vibrant.png').convert('RGBA'))
        lab = band(shot.size[0], n, 2 * bh2, 140)
        full = Image.new('RGB', (shot.size[0], shot.size[1] + lab.size[1]))
        full.paste(lab, (0, 0))
        full.paste(shot, (0, lab.size[1]))
        full.save(f'{docs}/ring/{n}-vibrant.png', optimize=True)
        sheet.paste(full.resize((tw, 500 + bh2), Image.LANCZOS), ((i % 4) * tw, (i // 4) * (500 + bh2)))
    d = ImageDraw.Draw(sheet)
    for i in range(1, 4):
        d.line([(i * tw, 0), (i * tw, sheet.size[1])], fill=(0, 0, 0), width=3)
    for j in range(1, 3):
        d.line([(0, j * (500 + bh2)), (sheet.size[0], j * (500 + bh2))], fill=(0, 0, 0), width=3)
    sheet.save(f'{docs}/all-vibrant.png', optimize=True)


if __name__ == '__main__':
    cmd, out = sys.argv[1], os.path.abspath(sys.argv[2])
    os.makedirs(out, exist_ok=True)
    if cmd == 'stills':
        names = sys.argv[3:] or list(SPECS)
        with Pool(min(len(names), os.cpu_count() or 1)) as p:
            for e in p.imap_unordered(still_job, [(n, out) for n in names]):
                print(e or '.', end='' if not e else '\n', flush=True)
        print()
    elif cmd == 'sheets':
        sheets(out, os.path.abspath(sys.argv[3]))
    elif cmd == 'vibrant-all':
        vibrant_all(out, os.path.abspath(sys.argv[3]))
    elif cmd == 'vibrant':
        vibrant(out, os.path.abspath(sys.argv[3]), drop=os.path.join(HERE, '..', '..', 'assets', 'heroes', 'hero-rest-drop.webp'))
    elif cmd == 'turn':
        turns(out, sys.argv[4:], os.path.abspath(sys.argv[3]))
