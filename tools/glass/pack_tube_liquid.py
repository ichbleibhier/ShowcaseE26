"""Pack render_tube_liquid.py's frames into the sheets the splash plays.

    python3 pack_tube_liquid.py RENDER_OUTDIR ../../assets/glass-tube-liquid

Each frame is the tube's 375 x 55 CSS art box. They are scaled to 1.5x (562 x 83), which
is sharp at the size the splash draws them and about half the memory of 2x, and packed
22 to a sheet in 2 columns, so the splash fetches six files rather than 132. The app
reads the layout from the constants in splashLiquid (index.html): keep them in step.
"""
import glob
import os
import sys

from PIL import Image

SRC = sys.argv[1]
DST = sys.argv[2]
W, H = 562, 83
PER_SHEET, COLS = 22, 2

frames = sorted(glob.glob(os.path.join(SRC, "frames", "*.png")))
if not frames:
    sys.exit("no frames in " + SRC)
os.makedirs(DST, exist_ok=True)
rows = PER_SHEET // COLS
for n, start in enumerate(range(0, len(frames), PER_SHEET)):
    sheet = Image.new("RGBA", (W * COLS, H * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames[start:start + PER_SHEET]):
        im = Image.open(f).convert("RGBA").resize((W, H), Image.LANCZOS)
        sheet.paste(im, ((i % COLS) * W, (i // COLS) * H))
    out = os.path.join(DST, f"sheet-{n}.webp")
    sheet.save(out, "WEBP", quality=86, method=6)
    print(out, os.path.getsize(out))
print(len(frames), "frames")
