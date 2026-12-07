"""Lane RS phase 2: the chosen per-screen heads as 3x stills and seamless loops.

    python3 rs_final.py OUT                    # every head: still + 30 loop frames
    python3 rs_final.py OUT rest-drop body     # only these
    python3 rs_final.py OUT --stills           # stills only (fast)
    python3 rs_final.py OUT --encode PHONE WEB [names]   # build the mp4s (PHONE) and copy stills (both)

Same renderer, material and light as the Today hero (clear.render_clear_hero, A-bubble).
Every head is a function of t in [0, 1): t = 0 is the still, and t = 1 lands exactly back
on t = 0, so the loop has no seam. Motions are either a turn by the shape's own symmetry
(star 72 degrees, knot and twisted band 120, jack 90, coil 360) or a sine rock, never a
nudge of a flat picture. Loops: 30 frames, blended up to 60 fps, 5 s, H.264 (the shipped
hero mp4s are 60 fps, 300 frames, 5 s).
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile
from multiprocessing import Pool

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import glass3d as G  # noqa: E402
import clear as C  # noqa: E402
from rs_heads import text_fn, obj, AMBER, CLEAR, COOL  # noqa: E402

G.S = C.S = 3          # 3x: a 390 pt head is 1170 px, like the shipped heroes
FRAMES = 30
FPS_IN, FPS_OUT = 6, 60
TAU = 2 * np.pi


def rx(d):
    return G.rot(d, 0, 0)


def ry(d):
    return G.rot(0, d, 0)


def rz(d):
    return G.rot(0, 0, d)


def setR(o, R):
    o.R = R
    o.Rinv = R.T
    return o


def tilted(o, tilt, spin=None):
    """Base tilt, then a turn in the shape's own space (spin = rotation matrix)."""
    R = G.rot(*tilt)
    return setR(o, R @ spin if spin is not None else R)


# ------------------------------------------------------------------ heads
def workout(t):
    # a weight plate that rocks on its rim like a plate set down on the floor
    w = TAU * t
    o = obj('plate', (300, 205), 250)
    return [setR(o, G.rot(28 + 7 * np.sin(w), -34 + 9 * np.cos(w), 0))]


def rest(t):
    w = TAU * t
    o = obj('drop', (296, 214 + 4 * np.sin(2 * w)), 250)
    return [setR(o, rz(-10 + 7 * np.sin(w)) @ rx(8 + 6 * np.cos(w)))]


FRAC = {'a': 1.0, 'b': 0.78, 'c': 0.55, 'd': 0.3, 'f': 0.12}


def finished(g):
    def f(t):
        w = TAU * t
        o = obj('arc', (262, 222), 250, frac=FRAC[g], thick=0.13)
        # the ring rocks and its gap swings back and forth around the rim
        return [setR(o, G.rot(32 + 6 * np.sin(w), 28 + 8 * np.cos(w), -55) @ rz(28 * np.sin(w)))]
    return f


def cycle(t):
    w = TAU * t
    jig = [(0, 0), (14, -6), (-8, 4), (18, -2)]
    out = []
    for i in range(4):
        o = obj('lens', (318 + jig[i][0], 322 - i * 50 + 3 * np.sin(w + i * 0.9)), 156, z=120 + i * 6, thick=0.42)
        setR(o, rz(-8 + 5 * i + 6 * np.sin(w + i * 1.3)) @ rx(52 + 7 * np.cos(w + i * 1.3)))
        out.append(o)
    return out


def body(t):
    w = TAU * t
    sep = 0.04 * np.sin(w)            # the cells pull apart and fall back together
    o = obj('meta', (226, 226), 320, k=0.2,
            pts=[(-0.23 - sep, 0, 0, 0.24), (0.24 + sep, 0, 0, 0.21)])
    return [setR(o, rz(-28 + 4 * np.sin(w)) @ ry(22 * np.sin(w + 1.0)))]


def research(t):
    w = TAU * t
    o = obj('lens', (196 + 10 * np.sin(w), 236 + 4 * np.sin(2 * w)), 236, z=120, thick=0.3)
    return [setR(o, G.rot(14 + 8 * np.cos(w), -22 + 10 * np.sin(w), 0))]


def paper(t):
    o = obj('knot', (284, 150), 200, z=90, thick=0.08)
    return [tilted(o, (28, 22, 10), rz(120 * t))]


def settings(t):
    o = obj('mobius', (264, 224), 280, z=140, twist=3, thin=0.05, width=0.15)
    return [tilted(o, (30, 18, -18), rz(120 * t))]


def records(t):
    o = obj('star5', (272, 222), 260, z=110)
    return [tilted(o, (16, -26, 10), rz(72 * t))]


def session(t):
    # lies above the word and bends only the tops of its letters, so the day letter stays readable
    o = obj('coil', (262, 186), 200, z=130, turns=5, pitch=0.15)
    return [tilted(o, (72, 0, -28), rz(360 * t))]


def welcome(t):
    w = TAU * t
    base = [('x', (300, 150), 150, (-22, 38, 10), {}, None),
            ('star5', (96, 128), 96, (10, -20, 14), {}, 70),
            ('torus', (208, 296), 132, (58, 22, 0), dict(thick=0.14), None),
            ('capsule', (334, 318), 120, (10, -30, 64), dict(thick=0.22), None),
            ('drop', (128, 318), 92, (0, 0, 16), {}, 70),
            ('sphere', (214, 176), 70, (0, 0, 0), {}, None)]
    out = []
    for j, (k, at, sz, tilt, kw, z) in enumerate(base):
        ph = w + j * 2.1
        o = obj(k, (at[0] + 3 * np.sin(ph), at[1] + 4 * np.cos(ph)), sz, z=z, **kw)
        setR(o, G.rot(*tilt) @ rz(12 * np.sin(ph)) @ ry(9 * np.cos(ph)))
        out.append(o)
    return out


def welcome26(t):
    at, z = (236, 222), 170
    out = [obj('sphere', at, 96, z=z)]
    Rt = 165 - 330 * 0.03
    for a, ph in ((-20, 40), (40, 200), (100, 320)):
        R = rz(a) @ rx(72)
        out.append(setR(obj('torus', at, 330, z=z, thick=0.03), R))
        phi = np.radians(ph) + TAU * t        # each electron runs one lap per loop
        p = R @ np.array([Rt * np.cos(phi), Rt * np.sin(phi), 0])
        out.append(obj('sphere', (at[0] + p[0], at[1] + p[1]), 34, z=z + p[2]))
    return out


def day_one(t):
    o = obj('jack', (270, 236), 250, thick=0.115)
    return [tilted(o, (-25, 35, 15), rz(90 * t))]


W, H = 390, 420
DAYS = ['push a.', 'push b.', 'pull a.', 'pull b.', 'legs a.', 'legs b.']
# name: (canvas, text, objs(t), tint, kind)  kind 'baked' = word drawn in; 'glass' = also a text-free set
FINAL = {
    'workout-plate': ((W, H), dict(lines=['18:42'], px=142, base=250, left=-4, font='b'), workout, CLEAR, 'glass'),
    'rest-drop': ((W, H), dict(lines=['rest.'], px=196, base=290, left=-8), rest, CLEAR, 'baked'),
    'cycle': ((W, H), dict(lines=['cycle.'], px=150, base=270, left=-6), cycle, CLEAR, 'baked'),
    'body': ((W, H), dict(lines=['body.'], px=188, base=290, left=-8), body, CLEAR, 'baked'),
    'research': ((W, H), dict(lines=['re', 'search.'], px=124, base=190, left=-6, lh=0.86), research, CLEAR, 'baked'),
    'research-paper': ((W, 300), dict(lines=['paper.'], px=140, base=200, left=-6), paper, COOL, 'baked'),
    'settings-band': ((W, H), dict(lines=['set', 'tings.'], px=150, base=210, left=-6), settings, COOL, 'baked'),
    'records': ((W, H), dict(lines=['rec', 'ords.'], px=150, base=210, left=-6), records, AMBER, 'baked'),
    'welcome': ((W, H), dict(lines=['hello.'], px=170, base=270, left=-6), welcome, CLEAR, 'baked'),
    'welcome-26': ((W, H), dict(lines=['26.'], px=300, base=320, left=-12), welcome26, CLEAR, 'baked'),
    'history-empty': ((W, H), dict(lines=['day', 'one.'], px=150, base=210, left=-6), day_one, CLEAR, 'baked'),
}
for g in 'abcdf':
    FINAL[f'finished-{g}'] = ((W, H), dict(lines=[f'{g}.'], px=330, base=330, left=-14), finished(g), CLEAR, 'baked')
for d in DAYS:
    FINAL['session-' + d.replace(' ', '-').rstrip('.')] = (
        (W, H), dict(lines=[d], px=124, base=318, left=-6), session, CLEAR, 'baked')


def job(args):
    name, i, out, mode = args
    if os.path.exists(out):
        return None
    try:
        C.set_style('A-bubble')
        cv, text, fn, tint, _ = FINAL[name]
        t = i / FRAMES
        if mode == 'sprite':          # transparent glass, no word (RGBA webp + mask png)
            C.render_clear_sprite(out, cv[0], cv[1], fn(t), tint)
            return None
        txt = dict(text, lines=[]) if mode == 'bare' else text
        C.render_clear_hero(out, cv[0], cv[1], None, fn(t), text_fn=text_fn(cv[0], cv[1], **txt), tint=tint)
    except Exception as e:
        import traceback
        return f'{name} {i} {mode}: {e!r}\n{traceback.format_exc()}'
    return None


def jobs_for(out, names, stills_only):
    js = []
    for n in names:
        modes = ['baked'] + (['bare', 'sprite'] if FINAL[n][4] == 'glass' else [])
        for m in modes:
            d = f'{out}/{n}' + ('' if m == 'baked' else f'-{m}')
            os.makedirs(d, exist_ok=True)
            frames = [0] if (stills_only or m == 'sprite') else range(FRAMES)
            js += [(n, i, f'{d}/{i:03d}.webp', m) for i in frames]
    return js


def encode(src_dir, dest, crf):
    frames = sorted(glob.glob(f'{src_dir}/[0-9][0-9][0-9].webp'))
    n = len(frames)
    tmp = tempfile.mkdtemp()
    for i, f in enumerate(frames + frames[:3]):      # extra frames so the seam blends
        Image.open(f).convert('RGB').save(f'{tmp}/{i:03d}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS_IN), '-i', f'{tmp}/%03d.png',
                    '-vf', f'minterpolate=fps={FPS_OUT}:mi_mode=blend,format=yuv420p',
                    '-frames:v', str(n * FPS_OUT // FPS_IN), '-c:v', 'libx264', '-preset', 'slow',
                    '-crf', str(crf), '-profile:v', 'high', '-movflags', '+faststart', '-an', dest], check=True)
    shutil.rmtree(tmp)
    return os.path.getsize(dest)


def still(src, dest):
    Image.open(src).save(dest, 'WEBP', quality=90, method=6)


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    args = sys.argv[2:]
    if '--encode' in args:
        rest_args = args[args.index('--encode') + 1:]
        phone, web = os.path.abspath(rest_args[0]), os.path.abspath(rest_args[1])
        only = rest_args[2:] or list(FINAL)
        for n in only:
            if not os.path.exists(f'{out}/{n}/000.webp'):
                continue
            for d in (phone, web):
                still(f'{out}/{n}/000.webp', f'{d}/hero-{n}.webp')
            if FINAL[n][4] == 'glass':
                for d in (phone, web):
                    still(f'{out}/{n}-sprite/000.webp', f'{d}/hero-{n}-glass.webp')
                    shutil.copy(f'{out}/{n}-sprite/000-mask.png', f'{d}/hero-{n}-glass-mask.png')
            loops = [(n, f'{out}/{n}')] + ([(n + '-glass', f'{out}/{n}-bare')] if FINAL[n][4] == 'glass' else [])
            for ln, sd in loops:
                if len(glob.glob(f'{sd}/[0-9][0-9][0-9].webp')) < FRAMES:
                    continue
                crf = 23
                size = encode(sd, f'{phone}/hero-{ln}.mp4', crf)
                while size > 1_450_000 and crf < 30:
                    crf += 2
                    size = encode(sd, f'{phone}/hero-{ln}.mp4', crf)
                print(f'hero-{ln}.mp4 crf {crf} {size / 1e6:.2f} MB', flush=True)
        sys.exit()
    names = [a for a in args if not a.startswith('--')] or list(FINAL)
    js = jobs_for(out, names, '--stills' in args)
    print(len(js), 'frames', flush=True)
    with Pool(os.cpu_count() or 1) as p:
        for k, e in enumerate(p.imap_unordered(job, js, chunksize=1), 1):
            if e:
                print(e, flush=True)
            if k % 20 == 0:
                print(f'{k}/{len(js)}', flush=True)
    print('done', flush=True)
