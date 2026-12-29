"""The 60 pictures inside the Redmi Note 8 Pro (begonia) logo partition, drawn for POX.

Awake screens are navy. Charging screens are black: they are 2160 px tall on a 2340 px display and the
bootloader paints digits (49-59), waves (15-24) and a fill row (36) over them, so sizes and the battery
position must not change. The bootloader also prints its own text at the top left of the fastboot screen
(see lk_text.py), so nothing is drawn there.
"""
import os
from math import radians as R
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
import mark as m, motion
from studio import Studio, image

BLACK, HERE = (0, 0, 0), os.path.dirname(os.path.abspath(__file__))
MUTED = (150, 154, 214)
FULL, CHG = (1080, 2340), (1080, 2160)
IN = (388, 910, 692, 1462)                 # inside of the battery: 304 px wide, like the wave pictures
WAVE_H, SS = 52, 4
_studios = {}


def studio(size):
    if size not in _studios: _studios[size] = Studio(size)
    return _studios[size]


def poly(im, col, points, holes=(), glow=0):
    """Smooth-edged polygon. glow: also throw its light on what is already there."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]; pad = 3 * glow + 2
    x0, y0, w, h = int(min(xs)) - pad, int(min(ys)) - pad, int(max(xs) - min(xs)) + 2 * pad + 2, int(max(ys) - min(ys)) + 2 * pad + 2
    a = Image.new('L', (w * SS, h * SS)); d = ImageDraw.Draw(a); at = lambda ps: [((x - x0) * SS, (y - y0) * SS) for x, y in ps]
    d.polygon(at(points), 255)
    for q in holes: d.polygon(at(q), 0)
    a = a.resize((w, h), Image.BOX)
    if glow:
        g = a.filter(ImageFilter.GaussianBlur(glow)).point(lambda v: int(v * .55)); lay = Image.new('RGB', im.size)
        lay.paste(Image.composite(Image.new('RGB', (w, h), col), Image.new('RGB', (w, h)), g), (x0, y0)); im.paste(ImageChops.screen(im, lay))
    im.paste(col, (x0, y0), a)


def text(im, t, cx, cy, px, col, anchor='mm', bold=True, space=0):
    f, d = ImageFont.truetype(f'{HERE}/font/KodeMono-{"Bold" if bold else "Regular"}.ttf', px), ImageDraw.Draw(im)
    if not space: return d.text((cx, cy), t, fill=col, font=f, anchor=anchor)
    step = f.getlength('0') + space; x = cx if anchor[0] == 'l' else cx - step * len(t) / 2 + space / 2
    for i, ch in enumerate(t): d.text((x + i * step, cy), ch, fill=col, font=f, anchor='l' + anchor[1])


def button(im, x, y, w, h, label, note):
    """A phone key drawn as the brand's cut-corner bar, with what it does beside it."""
    poly(im, (26, 24, 140), [(x + 14, y), (x + w, y), (x + w, y + h), (x + 14, y + h), (x, y + h - 20), (x, y + 15)])
    text(im, label, x + w / 2 + 3, y + h / 2, 30, m.LIGHT); text(im, note, x + w + 32, y + h / 2, 30, MUTED, 'lm', False)


def boot(lock):
    from build import lock as padlock
    im = image(studio(FULL).render(**motion.rest())); return padlock(im) if lock else im


def fastboot():
    """The three bars caught mid-turn, larger than the screen can comfortably hold."""
    im = image(studio(FULL).render(slide=1, rot=[R(-56), R(-34), R(-16)], x=(-.10, 0, .06), y=(-.17, 0, .17), glow=(1.25, 1.2, 1.1), width=.90, centre=(540, 905)))
    text(im, 'FASTBOOT', 540, 1690, 172, m.LIGHT, space=6)
    text(im, 'Connect to a computer', 540, 1822, 44, m.MINT)
    button(im, 206, 2050, 176, 74, 'Power', 'Hold 10 s to restart')
    return im


def broken():
    """The coral bar has fallen over and the lights of the other two are off."""
    im = image(studio(FULL).render(rot=[motion.REST] * 3, roll=(0, R(-17), 0), x=(-.20, -.04, .20), y=(0, -.03, 0), glow=(.10, 1.5, .10), level=(-9, 9, -9), width=.54, centre=(540, 905)))
    text(im, 'Can\'t start', 540, 1560, 124, m.LIGHT)
    text(im, 'The system on this phone is damaged', 540, 1672, 40, m.CORAL, bold=False)
    button(im, 268, 2050, 176, 74, 'Power', 'Press to turn off')
    return im


def cells(n, done=False):
    """Charging: light rises through three glass bars in six steps. Full: the last bar opens and the logo is complete."""
    if done:
        im = image(studio(CHG).render(**motion.rest(), bg=BLACK, centre=(540, 1117), wall=.30)); text(im, '100%', 540, 600, 150, m.LIGHT); return im
    part = [max(0, min(1, n / 2 - i)) for i in range(3)]
    return image(studio(CHG).render(slide=1, rot=[motion.REST] * 3, bg=BLACK, centre=(540, 1117), wall=.30,
                                    level=[9 if p == 1 else 0 if p else -9 for p in part], glow=[1.1 if p else 0 for p in part]))


def case(im, col, glow=None):
    """Battery with the O's cut corners and a square inside, so the bootloader's tiles fit exactly."""
    x0, y0, x1, y1 = IN; w, k = 20, 28; a, b, c, d = x0 - w, y0 - w, x1 + w, y1 + w
    shape = [(a + k, b), (c - k, b), (c, b + k * 1.4), (c, d - k), (c - k, d), (a + k, d), (a, d - k * 1.4), (a, b + k)]
    if glow: poly(im, glow, shape, glow=46)
    poly(im, col, shape, [[(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]); ImageDraw.Draw(im).rectangle((x0, y0, x1 - 1, y1 - 1), BLACK)
    poly(im, col, [(482, b - 26), (586, b - 26), (600, b - 10), (600, b - 6), (482, b - 6)])


def wave_y(x, f, low, high):
    """A travelling step with the mark's cut corners. One full step crosses in ten frames."""
    u = ((x / 304) + f / 10) % 1; v = min(1, max(0, (abs(u - .5) * 2 - .3) / .4)); return high + (low - high) * v


def wave(im, x, y, f, col, floor, low=40, high=12):
    poly(im, col, [(x, floor)] + [(x + i, y + wave_y(i, f, low, high)) for i in range(0, 305, 2)] + [(x + 304, floor)])


def bolt(im, cx, cy, s, col, glow=0):
    poly(im, col, [(cx + dx * s, cy + dy * s) for dx, dy in ((14, -50), (-34, 8), (-4, 8), (-14, 50), (34, -10), (4, -10))], glow=glow)


DIM = (74, 21, 17)


def battery(level=None, f=None, bolt_col=None, plug=False, pct=None):
    im = Image.new('RGB', CHG); x0, y0, x1, y1 = IN; d = ImageDraw.Draw(im)
    case(im, (132, 135, 158), m.MINT if level == 'full' else m.CORAL if bolt_col == m.CORAL else None)
    if level == 'full': d.rectangle((x0, y0, x1 - 1, y1 - 1), m.MINT)
    if f is not None: wave(im, x0, y1 - WAVE_H, f, m.CORAL, y1)
    if bolt_col: d.rectangle((x0, y1 - 14, x1 - 1, y1 - 1), m.CORAL); bolt(im, 540, 1186, 2.7, bolt_col, 18 if bolt_col == m.CORAL else 0)
    if plug:
        poly(im, m.LIGHT, [(478, 1640), (602, 1640), (602, 1690), (566, 1734), (548, 1734), (548, 1800), (532, 1800), (532, 1734), (514, 1734), (478, 1690)])
        for x in (504, 558): poly(im, m.LIGHT, [(x, 1584), (x + 18, 1584), (x + 18, 1636), (x, 1636)])
    if pct: text(im, pct, 540, 655, 128, m.LIGHT)
    return im


def glyph(t, size, px, cy):
    im = Image.new('RGB', size); text(im, t, size[0] / 2, cy, px, m.LIGHT); return im


def small_battery(charging):
    im = Image.new('RGB', (178, 350))
    poly(im, m.LIGHT, [(22, 16), (164, 16), (177, 34), (177, 332), (164, 349), (22, 349), (0, 322), (0, 38)],
         [[(26, 24), (160, 24), (169, 37), (169, 329), (160, 341), (26, 341), (8, 319), (8, 41)]])
    poly(im, m.LIGHT, [(66, 0), (118, 0), (118, 10), (60, 10)])
    if charging: bolt(im, 89, 184, .8, m.MINT)
    return im


def tile(f):
    im = Image.new('RGB', (304, WAVE_H)); wave(im, 0, 0, f, m.MINT, WAVE_H); return im


def pictures():
    out = {0: boot(False), 1: boot(True), 2: small_battery(True), 3: small_battery(False), 4: broken(), 14: glyph('%', (108, 121), 150, 60),
           35: battery(), 36: Image.new('RGB', (304, 1), m.MINT), 37: battery('full', pct='100%'), 38: fastboot(),
           39: battery(bolt_col=m.CORAL), 40: battery(bolt_col=DIM), 41: battery(bolt_col=DIM, plug=True),
           42: cells(6, True), 59: glyph('%', (108, 192), 150, 96)}
    for i in range(9): out[5 + i] = glyph(str(i + 1), (84, 121), 140, 60)
    for i in range(10): out[15 + i], out[25 + i], out[49 + i] = tile(i), battery(f=i), glyph(str(i), (108, 192), 150, 96)
    for i in range(6): out[43 + i] = cells(i + 1)
    return out
