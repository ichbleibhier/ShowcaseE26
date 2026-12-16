"""Assemble the review package. Every panel is framed and scaled the same way.

    python3 tools/fe/fe_sheets.py

Nothing here renders anything; it only arranges what the other scripts made,
so that a reviewer compares characters rather than crops.
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, "build")
S = os.path.join(B, "sheets")
os.makedirs(S, exist_ok=True)
SCRATCH = "/tmp/claude-0/s/030347271639/scratchpad"


def run(*a):
    subprocess.run([str(x) for x in a], check=False)


def label(src, text, dst, h=640):
    run("convert", src, "-resize", "x%d" % h, "-background", "#101010",
        "-fill", "#E9E6E1", "-pointsize", "26", "-gravity", "north",
        "-splice", "0x38", "-annotate", "+0+6", text, dst)


def tile(paths, out, cols, bg="#101010"):
    run(*(["montage"] + list(paths) +
          ["-tile", "%dx" % cols, "-geometry", "+8+8", "-background", bg, out]))


def main():
    # 2. three geometry prototypes under matte clay
    cells = []
    names = {"a": "A  metaball blob (incumbent)",
             "b": "B  skeleton + skin",
             "c": "C  lofted quad cage"}
    for p in ("a", "b", "c"):
        for v in ("front", "q34", "side", "back"):
            src = os.path.join(B, "clay", p, v + ".png")
            if not os.path.exists(src):
                continue
            d = os.path.join(S, "_clay_%s_%s.png" % (p, v))
            label(src, "%s - %s" % (names[p], v) if v == "front" else v, d, 420)
            cells.append(d)
    tile(cells, os.path.join(S, "02_geometry_clay.png"), 4)

    # 4 / 5. material treatments, same geometry, same camera
    mn = {"m1": "M1  honest thick glass",
          "m2": "M2  art-directed refraction",
          "m3": "M3  film-character"}
    cells = []
    for m in ("m1", "m2", "m3"):
        for v in ("front", "q34", "closeup"):
            src = os.path.join(B, "look", m, v + ".png")
            if not os.path.exists(src):
                continue
            d = os.path.join(S, "_look_%s_%s.png" % (m, v))
            label(src, "%s - %s" % (mn[m], v) if v == "front" else v, d, 440)
            cells.append(d)
    tile(cells, os.path.join(S, "04_material_comparison.png"), 3)

    # 6. eye and core close-ups
    cells = []
    for v, t in (("eye", "eyes"), ("corecu", "iron core")):
        src = os.path.join(B, "look", "m2", v + ".png")
        if os.path.exists(src):
            d = os.path.join(S, "_cu_%s.png" % v)
            label(src, t, d, 560)
            cells.append(d)
    if cells:
        tile(cells, os.path.join(S, "06_eye_core_closeups.png"), 2)

    print("sheets written to", S)


if __name__ == "__main__":
    main()
