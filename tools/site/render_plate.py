"""Bakes the launch site's plate with the app's own glass renderer (tools/glass, style A-bubble):
a bumper plate rocking on its rim, refracting a big cream "45", on the app's #0a0a0a, in the same
material and light as every hero. 30 frames that loop with no seam, written as webp frames and an
mp4 (ffmpeg). Run: python3 tools/site/render_plate.py OUT_DIR
Needs numpy, scipy, pillow, ffmpeg (the same as tools/glass)."""
import os, sys, shutil, subprocess, tempfile
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'glass'))
import glass3d as G  # noqa: E402
import clear as C    # noqa: E402
from rs_heads import CLEAR, CREAM, BG, FONTS  # noqa: E402
from shapes import Shape, box2  # noqa: E402

G.S = C.S = 2


class Bumper(Shape):
    """A bumper plate's real proportions: a thick rim, a thin web, a raised hub, and a 50 mm bore
    in a 450 mm plate (hole radius = 50/450 of the plate's radius). Same glass, same renderer."""
    def _plate(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        z = q[:, 2]
        R, hole = s * 0.5, s * 0.0556
        web = box2(rho, z, (R * 0.9 + hole) / 2, (R * 0.9 - hole) / 2, s * 0.026, s * 0.018)
        rim = box2(rho, z, R - s * 0.07, s * 0.07, s * 0.072, s * 0.04)
        hub = box2(rho, z, hole + s * 0.05, s * 0.05, s * 0.062, s * 0.025)
        return G.smin(G.smin(web, rim, s * 0.03), hub, s * 0.025)

W = H = 420
FRAMES = 30


def word(t):
    S = G.S
    img = Image.new('RGB', (W * S, H * S), BG)
    d = ImageDraw.Draw(img)
    px = 150
    f = ImageFont.truetype(FONTS['xb'], px * S)
    tr = -0.065 * px * S
    txt = '45'
    width = f.getlength(txt) + tr * (len(txt) - 1)
    x = (W * S - width) / 2
    for i, ch in enumerate(txt):
        d.text((x + f.getlength(txt[:i]) + i * tr, 262 * S), ch, font=f, fill=CREAM, anchor='ls')
    return np.asarray(img).astype(np.float64)


def job(a):
    i, out = a
    C.set_style('A-bubble')
    w = 2 * np.pi * i / FRAMES
    o = Bumper('plate', (210, 205), 300, (0, 0, 0))
    R = G.rot(28 + 7 * np.sin(w), -34 + 9 * np.cos(w), 0)
    o.R = R; o.Rinv = R.T
    C.render_clear_hero(out, W, H, None, [o], text_fn=lambda: word(0), tint=CLEAR)


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    with Pool(4) as p:
        p.map(job, [(i, f'{out}/{i:03d}.webp') for i in range(FRAMES)])
    tmp = tempfile.mkdtemp()
    names = [f'{out}/{i:03d}.webp' for i in range(FRAMES)]
    for i, f in enumerate(names + names[:3]):
        Image.open(f).convert('RGB').save(f'{tmp}/{i:03d}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '6', '-i', f'{tmp}/%03d.png', '-vf',
                    'minterpolate=fps=60:mi_mode=blend,format=yuv420p', '-frames:v', str(FRAMES * 10), '-c:v', 'libx264',
                    '-preset', 'slow', '-crf', '24', '-profile:v', 'high', '-movflags', '+faststart', '-an', f'{out}/plate.mp4'], check=True)
    shutil.rmtree(tmp)
    print('wrote', f'{out}/plate.mp4', os.path.getsize(f'{out}/plate.mp4') // 1024, 'KB')
