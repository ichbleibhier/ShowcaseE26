"""Silhouette overlays: each candidate against the original reference.

Supporting evidence, not a target. The brief is explicit that three
dimensional sculptural quality outranks silhouette overlap, so this exists to
show where a candidate departs from the reference, not to be minimised.
"""
import os, sys, subprocess
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
REF = "/tmp/claude-0/s/030347271639/scratchpad/fe-refs/01_Primary_Labeled_Reference.png"
OUT = os.path.join(BUILD, "overlay")


def mask_from(img, bg_sample=(2, 2), fuzz=26):
    """Flood the background away and keep what is left.

    A brightness threshold drops the dim parts of a glass body - that is how
    the reference width came out 0.895 instead of 1.011 the first time - so
    the background is removed by colour distance from its own corner instead.
    """
    im = img.convert("RGB")
    w, h = im.size
    px = im.load()
    bg = px[bg_sample]
    seen = [[False] * h for _ in range(w)]
    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= w or y >= h or seen[x][y]:
            continue
        p = px[x, y]
        if max(abs(p[i] - bg[i]) for i in range(3)) > fuzz:
            continue
        seen[x][y] = True
        stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    m = Image.new("L", (w, h), 255)
    mp = m.load()
    for x in range(w):
        for y in range(h):
            if seen[x][y]:
                mp[x, y] = 0
    return m


def bbox_of(m):
    return m.point(lambda v: 255 if v > 127 else 0).getbbox()


def fit(m, box=560):
    """Crop to the silhouette and scale to a common height."""
    b = bbox_of(m)
    m = m.crop(b)
    k = box / m.size[1]
    return m.resize((max(1, int(m.size[0] * k)), box), Image.LANCZOS)


def outline(m, colour):
    e = m.filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v > 60 else 0)
    e = e.filter(ImageFilter.MaxFilter(5))
    rgba = Image.new("RGBA", m.size, colour + (0,))
    rgba.putalpha(e)
    return rgba


def place(canvas, img, cx):
    canvas.alpha_composite(img, (cx - img.size[0] // 2,
                                 (canvas.size[1] - img.size[1]) // 2))


def main(tags):
    os.makedirs(OUT, exist_ok=True)
    ref = Image.open(REF).crop((172, 20, 368, 216))
    rm = fit(mask_from(ref))
    for tag in tags:
        p = os.path.join(BUILD, "sculpt", tag, "clay", "front.png")
        cm = fit(mask_from(Image.open(p)))
        w = max(rm.size[0], cm.size[0]) + 120
        canvas = Image.new("RGBA", (w, 700), (16, 16, 20, 255))
        body = Image.new("RGBA", cm.size, (150, 150, 155, 0))
        body.putalpha(cm.point(lambda v: 110 if v > 127 else 0))
        place(canvas, body, w // 2)
        place(canvas, outline(cm, (190, 195, 205)), w // 2)
        place(canvas, outline(rm, (226, 92, 70)), w // 2)
        f = os.path.join(OUT, "%s.png" % tag)
        canvas.convert("RGB").save(f)
        print("overlay", tag, "candidate %dx%d  reference %dx%d"
              % (cm.size[0], cm.size[1], rm.size[0], rm.size[1]))


if __name__ == "__main__":
    main(sys.argv[1:] or ["g3a", "g3b", "g3c"])
