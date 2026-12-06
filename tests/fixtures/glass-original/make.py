"""THE ORIGINAL RENDERER'S REFERENCE GLASS, for tests/specs/glassoriginal.mjs.
Run from anywhere with numpy, scipy and pillow:  E26_FONT=mobile/assets/fonts/InstrumentSans.ttf python3 tests/fixtures/glass-original/make.py
It draws a ring, a capsule and a rounded box over the same word with tools/glass (render_clear_hero, style A-bubble),
the renderer that made Today's X, and saves the word layer the live shader is given."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'tools', 'glass'))
import numpy as np
from PIL import Image
import glass3d as G, clear as C
C.set_style('A-bubble')
D = HERE + '/'
text = dict(lines=['glass', 'x.'], px=130, top=40, left=-4)
W, H = 320, 320
for name, kind, tilt, kw, size in [('torus', 'torus', (50, 0, 0), dict(thick=0.155), 250), ('capsule', 'capsule', (0, 30, 25), dict(thick=0.207), 250), ('rbox', 'rbox', (-28, 36, 18), {}, 180)]:
    o = G.Obj(kind, (160, 160), size, tilt, **kw)
    C.render_clear_hero(D + f'ref-{name}.webp', W, H, text, [o], tint=(0.94, 0.97, 1.0))
bg = G.text_layer(W * G.S, H * G.S, **text)
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(D + 'ref-bg.png')
print('S', G.S)
