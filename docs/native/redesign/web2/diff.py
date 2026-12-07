"""Changed-pixel share between before-<s>.png and after-<s>.png (greyscale |diff| > 24, first 844 px).
Run from the repo root: python3 docs/native/redesign/web2/diff.py [screen ...]"""
import sys, glob, os
from PIL import Image, ImageChops
D = os.path.dirname(os.path.abspath(__file__))
names = sys.argv[1:] or sorted(os.path.basename(p)[7:-4] for p in glob.glob(os.path.join(D, 'before-*.png')))
for n in names:
    a, b = os.path.join(D, 'before-%s.png' % n), os.path.join(D, 'after-%s.png' % n)
    if not (os.path.exists(a) and os.path.exists(b)): print('%-16s missing' % n); continue
    A = Image.open(a).convert('L'); B = Image.open(b).convert('L')
    w = min(A.width, B.width); h = min(844, A.height, B.height)
    A = A.crop((0, 0, w, h)); B = B.crop((0, 0, w, h))
    d = ImageChops.difference(A, B).point(lambda v: 255 if v > 24 else 0)
    share = sum(d.histogram()[255:]) / float(w * h)
    print('%-16s %5.1f%%' % (n, share * 100))
