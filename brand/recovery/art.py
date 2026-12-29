#!/usr/bin/env python3
"""Draw the hero, the file icons, the state badges and the round-up of people. Needs a GPU, the packages of
../boot/requirements.txt and the GitHub pictures.

  art.py PEOPLE_DIR      PEOPLE_DIR holds POX-project, methylphetamine and txorav (https://github.com/<name>.png?size=400)
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'boot'))
from assets import OUT, NAVY, light
MINT, CORAL, LIGHT, DARK, DEEP, MUTED = '#00E599', '#FF4B3E', '#F5F7FD', '#030164', '#00A873', '#A9ACD9'
SVG = OUT / 'SVG'


def path(col, *rings): return f'<path fill="{col}" fill-rule="evenodd" d="{"".join("M" + "L".join(f"{x:g},{y:g}" for x, y in r) + "Z" for r in rings)}"/>'
def cut(x, y, w, h, c): return [(x + c, y), (x + w - c, y), (x + w, y + c), (x + w, y + h - c), (x + w - c, y + h), (x + c, y + h), (x, y + h - c), (x, y + c)]
def box(x, y, w, h): return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def write(name, w, h, body):
    f = SVG / f'{name}.svg'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>\n')


def files():
    """Solid shapes, one colour per kind, dark symbol: a folder is mint, something to install coral, the rest white."""
    folder = path(DEEP, [(10, 16), (46, 16), (58, 30), (110, 30), (116, 36), (116, 60), (4, 60), (4, 22)]) + path(MINT, [(4, 44), (116, 44), (116, 96), (106, 106), (14, 106), (4, 96)])
    write('Files/folder', 120, 120, folder)
    page = lambda col, fold: path(col, [(26, 4), (76, 4), (106, 34), (106, 106), (96, 116), (24, 116), (14, 106), (14, 16)]) + path(fold, [(76, 4), (106, 34), (76, 34)])
    # kind: plate, folded corner, symbol
    kinds = dict(
        zip=(CORAL, '#B92E27', [box(53, 40, 14, 22), [(36, 62), (84, 62), (60, 86)], box(36, 93, 48, 10)]),                            # install: arrow onto a line
        img=(MINT, DEEP, [cut(34, 48, 52, 52, 6), cut(46, 60, 28, 28, 5)] + [box(x, y, 6, 8) for x in (43, 57, 71) for y in (38, 102)]),   # a chip: something to flash
        txt=(LIGHT, MUTED, [box(32, 48, 56, 9), box(32, 67, 56, 9), box(32, 86, 34, 9)]),
        png=(LIGHT, MUTED, [[(28, 100), (50, 66), (64, 84), (74, 72), (92, 100)], cut(70, 46, 16, 16, 4)]),
        file=(LIGHT, MUTED, [cut(46, 60, 28, 28, 7)]),
        link=(MUTED, '#6E71AE', [[(34, 88), (34, 66), (62, 66), (62, 52), (90, 74), (62, 96), (62, 82), (48, 82), (48, 88)]]),
        block=(MUTED, '#6E71AE', [cut(34, 48, 52, 52, 6), cut(46, 60, 28, 28, 5)]))
    for name, (col, fold, sym) in kinds.items(): write(f'Files/{name}', 120, 120, page(col, fold) + (path(DARK, *sym)))
    write('Files/up', 120, 120, path('#211F9C', cut(6, 6, 108, 108, 28)) + path(LIGHT, [(60, 28), (88, 58), (68, 58), (68, 92), (52, 92), (52, 58), (32, 58)]))
    write('Files/bkp', 120, 120, page(MINT, DEEP) + path(DARK, [(60, 42), (84, 68), (67, 68), (67, 84), (53, 84), (53, 68), (36, 68)], box(36, 92, 48, 10)))
    write('Files/module', 120, 120, path(MINT, [(60, 6), (108, 32), (60, 58), (12, 32)]) + path(DEEP, [(12, 42), (55, 66), (55, 114), (12, 90)]) + path('#00C785', [(108, 42), (65, 66), (65, 114), (108, 90)]))


def icons():
    roof = [(30, 2), (56, 25), (56, 48), (4, 48), (4, 25)]
    write('NavPanel/home', 60, 50, path('#000000', roof, box(24, 30, 12, 18)))
    write('NavPanel/home_d', 60, 50, path('#000000', roof, [(30, 10), (50, 27.6), (50, 42), (38, 42), (38, 28), (22, 28), (22, 42), (10, 42), (10, 27.6)]))
    write('POX/ok', 136, 136, path(MINT, cut(0, 0, 136, 136, 34)) + path(DARK, [(30, 68), (43, 55), (60, 72), (95, 37), (108, 50), (60, 98)]))
    write('POX/fail', 136, 136, path(CORAL, cut(0, 0, 136, 136, 34)) + path(DARK, [(40, 53), (53, 40), (68, 55), (83, 40), (96, 53), (81, 68), (96, 83), (83, 96), (68, 81), (53, 96), (40, 83), (55, 68)]))


def hero(w=1080, h=700):
    """The mark, turned towards the title. Same lights and same renderer as the boot animation."""
    from studio import Studio
    im = Studio((w, h), width=.43, aa=4).render(rot=(.62, .62, .5), z=(.12, .06, 0), centre=(770, 372), wall=.42, sweep=.35, sweepA=.55)
    fade = np.clip((h - np.arange(h) - 1) / 90, 0, 1)[:, None, None]; base = NAVY / 255
    im = base + (im - base) * fade
    lit, a = light(w, 236); top = im[:236]; im[:236] = top + (lit / 255 - top) * a[..., None] * (1 - np.clip((top - base).max(2, keepdims=True) * 3, 0, 1))
    Image.fromarray((im.clip(0, 1) * 255 + .5).astype('uint8')).save(OUT / 'Default/Other/pox_hero.png', optimize=True); print('hero', (OUT / 'Default/Other/pox_hero.png').stat().st_size)


def people(folder):
    for n in ('POX-project', 'methylphetamine', 'txorav'):
        im = Image.open(folder / n).convert('RGBA'); o = Image.new('RGBA', im.size, tuple(NAVY.astype(int)) + (255,)); o.alpha_composite(im)
        o.convert('RGB').resize((192, 192), Image.LANCZOS).quantize(255).save(OUT / f'Default/About/pox_{n.lower().replace("-", "_")}.png', optimize=True)


if __name__ == '__main__':
    if len(sys.argv) != 2: raise SystemExit(__doc__)
    files(); icons(); people(Path(sys.argv[1])); hero()
