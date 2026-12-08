import sys
from PIL import Image
import numpy as np
f, x, y, w, h, name = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
im = np.asarray(Image.open(f).convert('RGB')).astype(int)
H, W = im.shape[:2]
def ring(inset):
    x0, y0, x1, y1 = x + inset, y + inset, x + w - 1 - inset, y + h - 1 - inset
    pts = []
    for t in range(max(x0, 0), min(x1, W - 1) + 1): pts += [(t, y0), (t, y1)]
    for t in range(max(y0, 0), min(y1, H - 1) + 1): pts += [(x0, t), (x1, t)]
    pts = [(a, b) for a, b in pts if 0 <= a < W and 0 <= b < H]
    worst = max(pts, key=lambda q: int(abs(im[q[1], q[0]] - 10).max()))
    ring.at = worst
    return int(abs(im[worst[1], worst[0]] - 10).max())
res = {k: ring(k) for k in (-3, 0, 3)}
print('worst pixel on the ring at', ring.at, 'box', (x, y, w, h))
ok = res[-3] <= 3 and res[0] <= 3  # the fade runs inside the box; its outer edge must be page black
print(('ok   ' if ok else 'EDGE ') + name, 'max deviation from #0a0a0a at ring offsets (outside, on the edge, 3px in):', res)
sys.exit(0 if ok else 1)
