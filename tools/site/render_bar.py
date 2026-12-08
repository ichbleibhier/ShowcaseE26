"""Bakes one plate sprite per size for the bar section, with the app's glass renderer, in a
3/4 view with the plate's axis lying along the bar. Writes launch/img/bar/<unit>-<weight>.webp and
manifest.json (size, thickness and the plate axis on screen), so the page can stack any load in 2D.
Sizes and thicknesses grow with the weight in a typical way (a stylised scale: real plates differ by maker).
Run: python3 tools/site/render_bar.py launch/img/bar"""
import os, sys, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'glass'))
import glass3d as G  # noqa: E402
import clear as C    # noqa: E402
from rs_heads import CLEAR, BG  # noqa: E402
sys.path.insert(0, HERE)
from render_cfg import Bumper, SETS, HMAX  # noqa: E402

G.S = C.S = 2
W = H = 360
RX, RY = 10, -64

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    R = G.rot(RX, RY, 0)
    man = {'canvas': W, 'axis': [float(R[0, 2]), float(R[1, 2])], 'sprites': {}}
    for unit in SETS:
        for w in SETS[unit]:
            C.set_style('A-bubble')
            rr = .52 + .48 * (w / HMAX[unit]); tf = (.09 + .17 * (w / HMAX[unit])) / .26
            size = 300 * rr
            o = Bumper('plate', (W / 2, H / 2), size, (0, 0, 0)); o.tf = tf; o.R = R; o.Rinv = R.T
            f = f'{out}/{unit}-{"%g" % w}.webp'
            C.render_clear_hero(f, W, H, None, [o], text_fn=lambda: np.full((H * 2, W * 2, 3), BG, np.float64), tint=CLEAR)
            Image.open(f).convert('RGB').save(f, 'WEBP', quality=88, method=6)
            man['sprites'][f'{unit}-{"%g" % w}'] = {'size': size, 'thick': 2 * 0.075 * size * tf}
            print('baked', f, flush=True)
    json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)
