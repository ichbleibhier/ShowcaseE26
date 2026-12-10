"""Adds the big yellow BEFORE/AFTER band to docs/native/body-redo/build/{web,phone}-{before,after}-{first,full}.png, written as *-labelled.png (full pages cut at 8000 px)."""
from PIL import Image, ImageDraw, ImageFont
import os
d = os.path.join(os.path.dirname(__file__), '..', '..', 'docs', 'native', 'body-redo', 'build')
font = next((ImageFont.truetype(f, 96) for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'] if os.path.exists(f)), None)
for k in ['web', 'phone']:
    for ba in ['before', 'after']:
        for part in ['first', 'full']:
            fn = os.path.join(d, f'{k}-{ba}-{part}.png')
            im = Image.open(fn).convert('RGB')
            if part == 'full' and im.height > 8000: im = im.crop((0, 0, im.width, 8000))
            band = Image.new('RGB', (im.width, 150), '#FFD400'); dr = ImageDraw.Draw(band)
            t = f'{ba.upper()} ({k})'; w = dr.textlength(t, font=font); dr.text(((im.width - w) / 2, 20), t, fill='#000', font=font)
            out = Image.new('RGB', (im.width, im.height + 150)); out.paste(band, (0, 0)); out.paste(im, (0, 150))
            out.save(fn.replace('.png', '-labelled.png'))
