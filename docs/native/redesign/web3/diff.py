"""Changed-pixel share between before-<s>.png and after-<s>.png (greyscale |diff| > 24, first 844 px).
Run from the repo root: python3 docs/native/redesign/web3/diff.py [screen ...]
The second figure is the same share measured only below the hero band, on the screens that
keep the liquid-shape hero (the band's top edge is the .dg-body top, measured in the app at
390x844; the hero itself is the kept theme and is not redrawn)."""
import sys, glob, os
from PIL import Image, ImageChops
D = os.path.dirname(os.path.abspath(__file__))
HERO = {'history': 440, 'session': 440, 'body': 380, 'plan': 440, 'research': 440, 'settings': 420, 'workout': 290, 'workout-rest': 290}
def inked(A, B, y0, y1):
    """W3: the same changed pixels as a share of the INKED area only: pixels that are not
    near-black in either picture. On a near-black screen most of the frame is empty in both
    builds and can never change, so the plain share understates a redesign."""
    w = min(A.width, B.width)
    a = A.crop((0, y0, w, y1)); b = B.crop((0, y0, w, y1))
    d = ImageChops.difference(a, b).point(lambda v: 255 if v > 24 else 0)
    ink = ImageChops.lighter(a, b).point(lambda v: 255 if v > 40 else 0)
    both = ImageChops.multiply(d, ink)
    n = ink.histogram()[255]
    return both.histogram()[255] / float(n) if n else 0.0
def share(A, B, y0, y1):
    w = min(A.width, B.width)
    a = A.crop((0, y0, w, y1)); b = B.crop((0, y0, w, y1))
    d = ImageChops.difference(a, b).point(lambda v: 255 if v > 24 else 0)
    return d.histogram()[255] / float(w * (y1 - y0))
names = sys.argv[1:] or sorted(os.path.basename(p)[7:-4] for p in glob.glob(os.path.join(D, 'before-*.png')))
for n in names:
    a, b = os.path.join(D, 'before-%s.png' % n), os.path.join(D, 'after-%s.png' % n)
    if not (os.path.exists(a) and os.path.exists(b)): print('%-16s missing' % n); continue
    A = Image.open(a).convert('L'); B = Image.open(b).convert('L')
    h = min(844, A.height, B.height)
    line = '%-16s %5.1f%%   of the inked area: %5.1f%%' % (n, share(A, B, 0, h) * 100, inked(A, B, 0, h) * 100)
    if n in HERO: line += '   below the hero: %5.1f%%' % (share(A, B, HERO[n], h) * 100)
    print(line)
