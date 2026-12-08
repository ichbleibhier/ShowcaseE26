"""Bakes the "make it yours" plates with the app's glass renderer: one small loop per unit, weight
and glass tint (clear, amber, cool). Plate sizes and thicknesses grow with the weight in a typical
way (a stylised scale: real plates differ by maker). 12 frames, a rock like the app's workout plate.
Run: python3 tools/site/render_cfg.py OUT_DIR [lb-45-clear ...]   (writes OUT_DIR/<name>.mp4)"""
import os, sys, subprocess, tempfile, shutil
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'glass'))
import glass3d as G  # noqa: E402
import clear as C    # noqa: E402
from rs_heads import CLEAR, AMBER, COOL, CREAM, BG, FONTS  # noqa: E402
from shapes import Shape, box2  # noqa: E402

G.S = C.S = 2
W = H = 360
FRAMES = 12
TINTS = {'clear': CLEAR, 'amber': AMBER, 'cool': COOL}
SETS = {'lb': [45, 35, 25, 10, 5, 2.5], 'kg': [25, 20, 15, 10, 5, 2.5]}
HMAX = {'lb': 45, 'kg': 25}


class Bumper(Shape):
    """Thick rim, thin web, raised hub, 50 mm bore in a 450 mm plate; `tf` scales the thickness."""
    tf = 1.0
    def _plate(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2); z = q[:, 2]; tf = self.tf
        R, hole = s * 0.5, s * 0.0556
        web = box2(rho, z, (R * 0.9 + hole) / 2, (R * 0.9 - hole) / 2, s * 0.026 * tf, s * 0.018)
        rim = box2(rho, z, R - s * 0.07, s * 0.07, s * 0.072 * tf, s * 0.04 * min(tf, 1.0))
        hub = box2(rho, z, hole + s * 0.05, s * 0.05, s * 0.062 * tf, s * 0.025)
        return G.smin(G.smin(web, rim, s * 0.03), hub, s * 0.025)


def word(txt, px):
    S = G.S
    img = Image.new('RGB', (W * S, H * S), BG); d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONTS['xb'], int(px * S)); tr = -0.065 * px * S
    width = f.getlength(txt) + tr * (len(txt) - 1); x = (W * S - width) / 2
    for i, ch in enumerate(txt):
        d.text((x + f.getlength(txt[:i]) + i * tr, (H / 2 + px * .35) * S), ch, font=f, fill=CREAM, anchor='ls')
    return np.asarray(img).astype(np.float64)


def job(a):
    unit, w, tint, i, out = a
    C.set_style('A-bubble')
    rr = .52 + .48 * (w / HMAX[unit]); th = (.09 + .17 * (w / HMAX[unit])) / .26
    t = 2 * np.pi * i / FRAMES
    size = 300 * rr
    o = Bumper('plate', (W / 2, H / 2), size, (0, 0, 0)); o.tf = th
    R = G.rot(28 + 7 * np.sin(t), -34 + 9 * np.cos(t), 0); o.R = R; o.Rinv = R.T
    label = ('%g' % w)
    C.render_clear_hero(out, W, H, None, [o], text_fn=lambda: word(label, 150 * max(rr, .6)), tint=TINTS[tint])


def encode(dir_, dest):
    tmp = tempfile.mkdtemp(); names = sorted(os.listdir(dir_))
    for i, f in enumerate(names + names[:2]):
        Image.open(f'{dir_}/{f}').convert('RGB').save(f'{tmp}/{i:03d}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '6', '-i', f'{tmp}/%03d.png', '-vf',
                    'minterpolate=fps=30:mi_mode=blend,scale=300:-2,format=yuv420p', '-frames:v', str(FRAMES * 5), '-c:v', 'libx264',
                    '-preset', 'slow', '-crf', '27', '-profile:v', 'high', '-movflags', '+faststart', '-an', dest], check=True)
    shutil.rmtree(tmp)


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    only = set(sys.argv[2:])
    combos = [(u, w, t) for u in SETS for w in SETS[u] for t in TINTS if not only or f'{u}-{"%g" % w}-{t}' in only]
    jobs = []
    for u, w, t in combos:
        d = f'{out}/{u}-{"%g" % w}-{t}'; os.makedirs(d, exist_ok=True)
        jobs += [(u, w, t, i, f'{d}/{i:02d}.webp') for i in range(FRAMES) if not os.path.exists(f'{d}/{i:02d}.webp')]
    with Pool(int(os.environ.get('JOBS', 3))) as p:
        p.map(job, jobs, chunksize=1)
    for u, w, t in combos:
        n = f'{u}-{"%g" % w}-{t}'; encode(f'{out}/{n}', f'{out}/{n}.mp4')
    print('wrote', len(combos), 'loops to', out)
