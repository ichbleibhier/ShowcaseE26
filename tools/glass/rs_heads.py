"""Per-screen glass heads (lane RS). Same clear glass, light and #0a0a0a as the Today hero
(clear.render_clear_hero, style A-bubble); the word is drawn first and the glass refracts it.

    python3 rs_heads.py OUT                 # every option still (phase 1)
    python3 rs_heads.py OUT rest-a body-b   # only these
    python3 rs_heads.py OUT --sheet         # also build the contact sheets from OUT

Each head is a function returning (lines, text options, objects, tint). Objects are
shapes.Shape, so the old kinds and the new ones (shapes.py) mix freely.
"""
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import glass3d as G  # noqa: E402
import clear as C  # noqa: E402
from shapes import Shape  # noqa: E402

CANVAS = (390, 420)
CREAM = (235, 230, 220)          # #ebe6dc
BG = (10, 10, 10)
FONTS = {'xb': os.path.join(HERE, 'fonts', 'InterDisplay-ExtraBold.otf'),
         'b': os.path.join(HERE, 'fonts', 'InterDisplay-Bold.otf')}
CLEAR = (0.94, 0.97, 1.0)        # render_all.GLASS_TINT
AMBER = (1.0, 0.80, 0.52)
COOL = (0.72, 0.86, 1.0)


def text_fn(W, H, lines, px, base, left=-6, lh=0.84, track=-0.065, font='xb'):
    """Lines of display type. `base` is the first line's baseline in CSS px."""
    def f():
        S = G.S
        img = Image.new('RGB', (W * S, H * S), BG)
        d = ImageDraw.Draw(img)
        fnt = ImageFont.truetype(FONTS[font], round(px * S))
        tr = track * px * S
        for li, line in enumerate(lines):
            y = (base + li * lh * px) * S
            for i, ch in enumerate(line):
                x = left * S + fnt.getlength(line[:i]) + i * tr
                d.text((x, y), ch, font=fnt, fill=CREAM, anchor='ls')
        return np.asarray(img).astype(np.float64)
    return f


def obj(kind, at, size, tilt=(0, 0, 0), z=None, **kw):
    o = Shape(kind, at, size, tilt, **kw)
    if z is not None:
        o.c[2] = z * G.S
    return o


def group(at, z, gtilt, members):
    """members: (kind, (dx, dy, dz), size, local tilt, kw). Rotates the whole group."""
    Gm = G.rot(*gtilt)
    out = []
    for kind, off, size, tilt, kw in members:
        p = Gm @ np.array(off, float)
        o = obj(kind, (at[0] + p[0], at[1] + p[1]), size, tilt, z=z + p[2], **kw)
        o.R = Gm @ o.R
        o.Rinv = o.R.T
        out.append(o)
    return out


# ------------------------------------------------------------------ the heads
# Every head: dict(text=dict(lines, px, base, ...), objs=lambda: [...], tint=...)
GRADE_FRAC = {'a': 1.0, 'b': 0.78, 'c': 0.55, 'd': 0.3}
GRADE_COINS = {'a': 4, 'b': 3, 'c': 2, 'd': 1}


def finished_ring(g):
    return dict(text=dict(lines=[f'{g}.'], px=330, base=330, left=-14),
                objs=lambda: [obj('arc', (262, 222), 250, (32, 28, -55), frac=GRADE_FRAC[g], thick=0.13)],
                tint=CLEAR)


def finished_coins(g):
    def objs():
        n = GRADE_COINS[g]
        jig = [(0, 0), (14, -6), (-8, 4), (18, -2)]
        return [obj('lens', (250 + jig[i][0], 318 - i * 52), 170, (52, 0, -8 + 5 * i), z=120 + i * 6,
                    thick=0.42) for i in range(n)]
    return dict(text=dict(lines=[f'{g}.'], px=330, base=330, left=-14), objs=objs, tint=CLEAR)


def atom():
    at, z = (236, 222), 170
    out = group(at, z, (0, 0, 0), [('sphere', (0, 0, 0), 96, (0, 0, 0), {})])
    Rt = 165 - 330 * 0.03
    for a, ph in ((-20, 40), (40, 200), (100, 320)):
        # each orbit: a ring laid back 72 degrees, then turned about the view axis
        gt = (0, 0, a)
        out += group(at, z, gt, [('torus', (0, 0, 0), 330, (72, 0, 0), dict(thick=0.03))])
        R = G.rot(0, 0, a) @ G.rot(72, 0, 0)
        p = R @ np.array([Rt * np.cos(np.radians(ph)), Rt * np.sin(np.radians(ph)), 0])
        out.append(obj('sphere', (at[0] + p[0], at[1] + p[1]), 34, z=z + p[2]))
    return out


HEADS = {
    # Workout: the running clock. A: a weight plate leaning on the 42. B: a dumbbell across it.
    'workout-a': dict(text=dict(lines=['18:42'], px=142, base=250, left=-4, font='b'),
                      objs=lambda: [obj('plate', (300, 205), 250, (28, -34, 0))], tint=CLEAR),
    'workout-b': dict(text=dict(lines=['18:42'], px=142, base=250, left=-4, font='b'),
                      objs=lambda: [obj('dumbbell', (236, 214), 330, (24, 28, -24), z=150)], tint=COOL),
    # Rest: A: one heavy droplet hanging off the full stop. B: an hourglass leaning on the t.
    'rest-a': dict(text=dict(lines=['rest.'], px=196, base=290, left=-8),
                   objs=lambda: [obj('drop', (296, 214), 250, (8, 0, -10))], tint=CLEAR),
    'rest-b': dict(text=dict(lines=['rest.'], px=196, base=290, left=-8),
                   objs=lambda: [obj('hourglass', (286, 214), 300, (14, 0, 22), z=170)], tint=AMBER),
    # Finished: the shape follows the grade (sheet 2 shows a, b, c, d).
    # A: a ring that closes as the grade rises. B: a stack of amber coins, one per grade step.
    'finished-a': finished_ring('a'),
    'finished-b': finished_coins('a'),
    # Body: A: an organic amber blob of five merged lobes. B: two cells pulling apart.
    'body-a': dict(text=dict(lines=['body.'], px=188, base=290, left=-8),
                   objs=lambda: [obj('meta', (238, 220), 300, (0, 20, 0), k=0.13,
                                     pts=[(-0.24, 0.04, 0, 0.25), (0.12, -0.16, 0.05, 0.22),
                                          (0.2, 0.18, -0.05, 0.19), (-0.06, 0.3, 0.1, 0.12),
                                          (0.34, -0.02, 0.0, 0.11)])], tint=AMBER),
    'body-b': dict(text=dict(lines=['body.'], px=188, base=290, left=-8),
                   objs=lambda: [obj('meta', (226, 226), 320, (0, 0, -28), k=0.2,
                                     pts=[(-0.23, 0, 0, 0.24), (0.24, 0, 0, 0.21)])], tint=CLEAR),
    # Research: A: a magnifying lens over "search". B: a cool trefoil knot, a tangle being undone.
    'research-a': dict(text=dict(lines=['re', 'search.'], px=124, base=190, left=-6, lh=0.86),
                         objs=lambda: [obj('lens', (196, 236), 236, (14, -22, 0), z=120, thick=0.3)], tint=CLEAR),
    'research-b': dict(text=dict(lines=['re', 'search.'], px=124, base=190, left=-6, lh=0.86),
                       objs=lambda: [obj('knot', (276, 214), 250, (28, 22, 10), z=110, thick=0.075)], tint=COOL),
    # Settings: A: three nested rings at right angles, a gyroscope. B: a Möbius band.
    'settings-a': dict(text=dict(lines=['set', 'tings.'], px=150, base=210, left=-6),
                       objs=lambda: group((272, 214), 150, (24, 30, 10), [
                           ('torus', (0, 0, 0), 250, (0, 0, 0), dict(thick=0.06)),
                           ('torus', (0, 0, 0), 212, (90, 0, 0), dict(thick=0.06)),
                           ('torus', (0, 0, 0), 174, (0, 90, 0), dict(thick=0.065))]), tint=CLEAR),
    'settings-b': dict(text=dict(lines=['set', 'tings.'], px=150, base=210, left=-6),
                       objs=lambda: [obj('mobius', (264, 224), 280, (30, 18, -18), z=140, twist=3, thin=0.05, width=0.15)], tint=COOL),
    # Records: A: a puffy amber five-point star. B: two cut crystals.
    'records-a': dict(text=dict(lines=['rec', 'ords.'], px=150, base=210, left=-6),
                      objs=lambda: [obj('star5', (272, 222), 260, (16, -26, 10), z=110)], tint=AMBER),
    'records-b': dict(text=dict(lines=['rec', 'ords.'], px=150, base=210, left=-6),
                      objs=lambda: [obj('crystal', (290, 208), 270, (8, 30, -16), z=140),
                                    obj('crystal', (148, 330), 130, (-12, 40, 28), z=80)], tint=CLEAR),
    # Session detail (its day word): A: a coiled spring. B: a cairn of three glass pebbles.
    'session-a': dict(text=dict(lines=['mon.'], px=214, base=290, left=-8),
                      objs=lambda: [obj('coil', (280, 214), 240, (72, 0, -28), z=130, turns=5, pitch=0.15)],
                      tint=CLEAR),
    'session-b': dict(text=dict(lines=['mon.'], px=214, base=290, left=-8),
                      objs=lambda: [obj('sphere', (276, 336), 190, (0, 0, -4), z=120, form=(1, 0.5, 1)),
                                    obj('sphere', (268, 266), 146, (0, 0, 6), z=120, form=(1, 0.52, 1)),
                                    obj('sphere', (280, 212), 100, (0, 0, -8), z=120, form=(1, 0.56, 1))],
                      tint=AMBER),
    # Welcome: A: the whole family meeting on "hello." B: element 26, iron, as an atom.
    'welcome-a': dict(text=dict(lines=['hello.'], px=170, base=270, left=-6),
                      objs=lambda: [obj('x', (300, 150), 150, (-22, 38, 10)),
                                    obj('star5', (96, 128), 96, (10, -20, 14), z=70),
                                    obj('torus', (208, 296), 132, (58, 22, 0), thick=0.14),
                                    obj('capsule', (334, 318), 120, (10, -30, 64), thick=0.22),
                                    obj('drop', (128, 318), 92, (0, 0, 16), z=70),
                                    obj('sphere', (214, 176), 70)], tint=CLEAR),
    'welcome-b': dict(text=dict(lines=['26.'], px=300, base=320, left=-12),
                      objs=atom, tint=CLEAR),
    # History "41": A keeps the shipped render. B: a glass jack (three crossed bars).
    'history-b': dict(text=dict(lines=['41'], px=300, base=320, left=-10, font='b'),
                      objs=lambda: [obj('jack', (246, 230), 270, (-25, 35, 15), thick=0.115)], tint=CLEAR),
    # Plan "ppl.": A keeps the shipped render. B: a chain of three rings, push-pull-legs.
    'plan-b': dict(text=dict(lines=['ppl.'], px=220, base=270, left=-8),
                   objs=lambda: group((204, 226), 130, (0, 38, -16), [
                       ('torus', (-88, 0, 0), 150, (18, 0, 0), dict(thick=0.12)),
                       ('torus', (0, 0, 0), 150, (90, 0, 0), dict(thick=0.12)),
                       ('torus', (88, 0, 0), 150, (-18, 0, 0), dict(thick=0.12))]), tint=COOL),
}
for g in 'bcd':
    HEADS[f'finished-a-{g}'] = finished_ring(g)
    HEADS[f'finished-b-{g}'] = finished_coins(g)

KEEP = {'history-a': 'assets/heroes/hero-history.webp', 'plan-a': 'assets/heroes/hero-program.webp'}


def render(args):
    name, out = args
    if os.path.exists(out):
        return None
    try:
        C.set_style('A-bubble')
        h = HEADS[name]
        W, H = CANVAS
        C.render_clear_hero(out, W, H, None, h['objs'](), text_fn=text_fn(W, H, **h['text']), tint=h['tint'])
    except Exception as e:  # report, keep the pool alive
        import traceback
        return f'{name}: {e!r}\n{traceback.format_exc()}'
    return None


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    names = [a for a in sys.argv[2:] if not a.startswith('--')] or list(HEADS)
    os.makedirs(out, exist_ok=True)
    jobs = [(n, f'{out}/{n}.webp') for n in names]
    with Pool(min(len(jobs), os.cpu_count() or 1)) as p:
        for e in p.imap_unordered(render, jobs):
            print(e or '.', end='' if not e else '\n', flush=True)
    print()
