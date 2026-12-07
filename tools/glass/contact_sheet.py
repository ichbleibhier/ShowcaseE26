"""Phase-1 contact sheets for the per-screen heads (lane RS).

    python3 rs_heads.py OUT && python3 contact_sheet.py OUT ../../docs/native/redesign/shapes
"""
import os
import shutil
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
F_B = os.path.join(HERE, 'fonts', 'InterDisplay-Bold.otf')
BG, PANEL, CREAM, MUTED = (10, 10, 10), (22, 21, 20), (235, 230, 220), (140, 135, 126)
TW, TH, GAP, LAB = 390, 420, 28, 64

# screen, option: what it is (also the one-liners in handoff/lanes/RS.md)
OPTIONS = {
    'workout-a': ('Workout', 'A', 'a clear weight plate leaning on the 42'),
    'workout-b': ('Workout', 'B', 'a cool glass dumbbell across the clock'),
    'rest-a': ('Rest', 'A', 'one heavy droplet hanging off the t.'),
    'rest-b': ('Rest', 'B', 'an amber hourglass leaning on the word'),
    'finished-a': ('Finished', 'A', 'a ring that closes as the grade rises'),
    'finished-b': ('Finished', 'B', 'a stack of glass discs, one per grade step'),
    'body-a': ('Body', 'A', 'an amber blob of five merged lobes'),
    'body-b': ('Body', 'B', 'two clear cells pulling apart'),
    'research-a': ('Research', 'A', 'a lens magnifying "search"'),
    'research-b': ('Research', 'B', 'a cool trefoil knot'),
    'settings-a': ('Settings', 'A', 'three nested rings at right angles'),
    'settings-b': ('Settings', 'B', 'a cool twisted band (three half-turns)'),
    'records-a': ('Records', 'A', 'a puffy amber five-point star'),
    'records-b': ('Records', 'B', 'two cut crystals, big and small'),
    'session-a': ('Session', 'A', 'a coiled glass spring on the day word'),
    'session-b': ('Session', 'B', 'an amber cairn of three pebbles'),
    'welcome-a': ('Welcome', 'A', 'the whole family meeting on "hello."'),
    'welcome-b': ('Welcome', 'B', 'element 26 as an atom: core, 3 orbits'),
    'history-a': ('History', 'A', 'keep the shipped capsule (no change)'),
    'history-b': ('History', 'B', 'a glass jack, three crossed bars'),
    'plan-a': ('Plan', 'A', 'keep the shipped three capsules'),
    'plan-b': ('Plan', 'B', 'a cool chain of three rings: push, pull, legs'),
}
KEEP = {'history-a': 'assets/heroes/hero-history.webp', 'plan-a': 'assets/heroes/hero-program.webp'}
SHEETS = {
    'contact-1.png': ['workout', 'rest', 'finished', 'body', 'research', 'settings'],
    'contact-2.png': ['records', 'session', 'welcome', 'history', 'plan'],
}


def tile(src, name):
    if name in KEEP:
        im = Image.open(os.path.join(ROOT, KEEP[name])).convert('RGB')
        im = im.resize((TW * 2, round(im.height * TW * 2 / im.width)), Image.LANCZOS).crop((0, 0, TW * 2, TH * 2))
    else:
        im = Image.open(os.path.join(src, name + '.webp')).convert('RGB')
    return im


def font(px):
    return ImageFont.truetype(F_B, px)


def sheet(cells, title, out, cols=4, scale=1):
    rows = (len(cells) + cols - 1) // cols
    tw, th = TW * scale, TH * scale
    W = cols * tw + (cols + 1) * GAP
    H = 110 + rows * (th + LAB + GAP) + GAP
    S = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(S)
    d.text((GAP, 40), title, font=font(40), fill=CREAM, anchor='ls')
    d.text((GAP, 78), 'Lane RS, phase 1. Same clear glass and light as the Today hero; each shape is rendered '
           'in front of the word and refracts it. Pick one per screen (or ask for changes).',
           font=font(20), fill=MUTED, anchor='ls')
    for i, (im, head, sub) in enumerate(cells):
        x = GAP + (i % cols) * (tw + GAP)
        y = 110 + (i // cols) * (th + LAB + GAP)
        d.text((x, y + 26), head, font=font(26), fill=CREAM, anchor='ls')
        d.text((x, y + 52), sub, font=font(19), fill=MUTED, anchor='ls')
        S.paste(im.resize((tw, th), Image.LANCZOS), (x, y + LAB))
    S.save(out, optimize=True)
    print(out, S.size)


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(os.path.join(dst, 'stills'), exist_ok=True)
    for name in OPTIONS:
        if name not in KEEP:
            shutil.copy(os.path.join(src, name + '.webp'), os.path.join(dst, 'stills', name + '.webp'))
    for g in 'bcd':
        for o in 'ab':
            shutil.copy(os.path.join(src, f'finished-{o}-{g}.webp'), os.path.join(dst, 'stills', f'finished-{o}-{g}.webp'))
    for fn, screens in SHEETS.items():
        cells = []
        for sc in screens:
            for o in 'ab':
                n = f'{sc}-{o}'
                scr, opt, what = OPTIONS[n]
                cells.append((tile(src, n), f'{scr} · {opt}', what))
        sheet(cells, 'Glass heads: ' + ', '.join(s for s in screens).replace('-', ' '), os.path.join(dst, fn))
    cells = []
    for o, what in (('a', 'ring closes with the grade'), ('b', 'one disc per grade step')):
        for g in 'abcd':
            n = f'finished-{o}' + ('' if g == 'a' else f'-{g}')
            cells.append((tile(src, n), f'Finished · {o.upper()} · grade {g}', what))
    sheet(cells, 'Finished: how each option changes with the grade', os.path.join(dst, 'contact-3-finished-grades.png'))
