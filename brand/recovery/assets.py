#!/usr/bin/env python3
"""Draw the pictures in assets/ that build.py copies into the theme. Needs the packages of ../boot/requirements.txt.

  assets.py THEME_DIR BOOT_PICTURE     an untouched OrangeFox theme (for its icon outlines) and logo.png from ../boot/build.py
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parent / 'assets'
NAVY, MINT, CORAL, LIGHT, VIOLET = [np.array(x, float) for x in ((3, 1, 100), (0, 229, 153), (255, 75, 62), (245, 247, 253), (92, 84, 255))]
rng = np.random.default_rng(7)


def save(name, rgb, alpha=None, colours=0):
    im = Image.fromarray(np.clip(rgb + rng.uniform(-.5, .5, rgb.shape), 0, 255).round().astype('uint8'))
    if alpha is not None: im.putalpha(Image.fromarray(np.clip(alpha * 255 + rng.uniform(-.5, .5, alpha.shape), 0, 255).round().astype('uint8')))
    if colours: im = im.quantize(colours, dither=Image.Dither.FLOYDSTEINBERG)
    (OUT / name).parent.mkdir(parents=True, exist_ok=True); im.save(OUT / name, optimize=True); print(name, im.size, (OUT / name).stat().st_size)


def light(w=1080, h=236):
    """The three lights of the mark, shining down from the top edge: colour and opacity."""
    x, y = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5); lit = np.zeros((h, w, 3)); sum_a = np.zeros((h, w))
    for cx, wide, tall, col, s in ((130, 300, 150, MINT, .62), (500, 250, 120, CORAL, .5), (900, 360, 165, VIOLET, .85)):
        a = s * np.exp(-((x - cx) / wide) ** 2 - (y / tall) ** 2); lit += a[..., None] * col; sum_a += a
    return lit / np.maximum(sum_a, 1e-6)[..., None], (1 - np.exp(-sum_a)) * np.clip((h - y) / h, 0, 1) ** 1.3


def cut(w, h, c, k=8):
    y, x = np.mgrid[0:h * k, 0:w * k] / k + .5 / k
    m = np.minimum.reduce([x + y, w - x + y, x + h - y, w - x + h - y]) >= c
    return m.reshape(h, k, w, k).mean((1, 3))


def settings(theme):
    tint = dict(global_=MINT, ota=CORAL, custom=LIGHT, screen=MINT, vibro=CORAL, secure=LIGHT, regional=MINT, about=LIGHT)
    for f in sorted((theme / 'images/Default/Icons').glob('bs_btn_*.png')):
        a = np.asarray(Image.open(f).convert('RGBA'))[..., 3] / 255.; h, w = a.shape
        plate = np.median(a[h // 2 - 40:h // 2 + 40, 14:18]); glyph = np.clip((a - plate) / (1 - plate), 0, 1)[..., None]
        col = tint.get(f.stem[11:].replace('global', 'global_'), CORAL)
        save(f'Default/Icons/{f.name}', np.array((38, 36, 146.)) * (1 - glyph) + col * glyph, cut(w, h, 24))


def progress(w=1080, h=9, n=32):
    """Three bars chase each other from right to left, like the boot animation."""
    x = np.arange(w) + .5; smooth = lambda t: t * t * (3 - 2 * t)
    for i in range(n):
        row = np.tile(NAVY * .6 + np.array((19, 17, 124.)) * .4, (w, 1))
        for j, col in enumerate((MINT, CORAL, LIGHT)):
            t = ((i / n) - j * .09) % 1; cx = w + 260 - smooth(t) * (w + 520); half = 70 + 150 * np.sin(np.pi * t)
            a = np.clip(half - abs(x - cx) + .5, 0, 1)[:, None]; row = row * (1 - a) + col * a
        Image.fromarray(np.tile(row.round().astype('uint8')[None], (h, 1, 1))).quantize(32, dither=0).save(OUT / f'Default/Progress/indeterminate{i + 1:03}.png', optimize=True)
    for tag, width in (('', w), ('_small', 428)):
        t = np.linspace(0, 1, width)[:, None]; save(f'Default/Progress/progress_empty{tag}.png', np.tile(np.array((19, 17, 124.)), (h, width, 1)))
        save(f'Default/Progress/progress_fill{tag}.png', np.tile((MINT * (1 - t) + np.array((120, 255, 214.)) * t)[None], (h, 1, 1)))


def splash(picture):
    im = np.asarray(Image.open(picture).convert('RGB'), float); assert im.shape == (2340, 1080, 3), 'needs the 1080x2340 picture'
    y0, y1, x0, x1 = 790, 1550, 130, 950; part = im[y0:y1, x0:x1]
    Image.fromarray(part.astype('uint8')).quantize(255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(OUT / 'Default/Other/pox_splash.png', optimize=True)
    print('splash', (x1 - x0, y1 - y0), (OUT / 'Default/Other/pox_splash.png').stat().st_size, 'corner', part[0, 0], part[-1, -1])


if __name__ == '__main__':
    if len(sys.argv) != 3: raise SystemExit(__doc__)
    for d in ('Progress', 'About'): (OUT / 'Default' / d).mkdir(parents=True, exist_ok=True)
    save('Default/Other/pox_glow.png', *light()); settings(Path(sys.argv[1])); progress(); splash(sys.argv[2])
