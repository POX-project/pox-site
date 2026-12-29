"""The 60 pictures inside the Redmi Note 8 Pro (begonia) logo partition, drawn for POX.

Awake screens are navy. Charging screens are black: they are 2160 px tall on a 2340 px display and the
bootloader paints digits (49-59), waves (15-24) and a fill row (36) over them, so sizes and the battery
position must not change.
"""
import os
import cairo
from PIL import Image, ImageDraw, ImageFont
import mark as m

BLACK, FONT = (0, 0, 0), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'font/KodeMono-Bold.ttf')
DIM = {m.MINT: (0, 52, 35), m.CORAL: (64, 18, 15), m.LIGHT: (50, 51, 56)}
FULL, CHG = (1080, 2340), (1080, 2160)
IN = (388, 910, 692, 1462)                 # inside of the battery: 304 px wide, like the wave pictures
WAVE_H = 52


class Pic:
    def __init__(s, size, bg):
        s.size, s.sf = size, cairo.ImageSurface(cairo.FORMAT_RGB24, *size)
        s.c = cairo.Context(s.sf); s.c.set_antialias(cairo.ANTIALIAS_BEST); s.col(bg); s.c.paint(); s.texts = []
    def col(s, c): s.c.set_source_rgb(*[v / 255 for v in c])
    def poly(s, col, *ps):
        s.c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
        for p in filter(None, ps):
            s.c.move_to(*p[0]); [s.c.line_to(*q) for q in p[1:]]; s.c.close_path()
        s.col(col); s.c.fill()
    def text(s, t, cx, cy, px, col): s.texts.append((t, cx, cy, px, col))
    def image(s):
        im = Image.frombuffer('RGB', s.size, bytes(s.sf.get_data()), 'raw', 'BGRX', s.sf.get_stride(), 1).copy()
        d = ImageDraw.Draw(im)
        for t, cx, cy, px, col in s.texts: d.text((cx, cy), t, fill=col, font=ImageFont.truetype(FONT, px), anchor='mm')
        return im


def place(polys, cx, cy, k, ox=m.CX):
    return [p and [(cx + (x - ox) * k, cy + (y - m.CY) * k) for x, y in p] for p in polys]


def boot(lock):
    from build import draw
    return draw(FULL, 0, [1, 1, 1], lock)


def fastboot():
    p = Pic(FULL, m.NAVY)
    k = .3
    for i, (col, dx) in enumerate(((m.MINT, 0), (m.CORAL, 272), (m.LIGHT, 540))):     # three bars, stepping forward
        p.poly(col, *place([m.bar(531.5 + dx, .55 + .225 * i)], 540, 1010, k, 907.5))
    p.text('FASTBOOT', 540, 1330, 92, m.LIGHT)
    p.text('Waiting for a computer', 540, 1420, 38, m.MINT)
    return p.image()


def broken():
    p = Pic(FULL, m.NAVY); k = .26
    p.poly(m.MINT, *place([m.bar(531.5, 1)], 540, 960, k))
    p.poly(m.LIGHT, *place(m.ring(0, 1), 540, 960, k))
    c = p.c; c.save(); c.translate(540 + (909 - m.CX) * k, 1100); c.rotate(-.32)       # the coral bar has slipped
    p.poly(m.CORAL, *place([m.bar(803.5, 1)], 0, -60, k, 909)); c.restore()
    p.text('System can\'t start', 540, 1335, 62, m.LIGHT)
    p.text('Press the power button to turn off', 540, 1420, 34, m.CORAL)
    return p.image()


def case(p, col):
    """Battery with the O's cut corners and a square inside, so the bootloader's tiles fit exactly."""
    x0, y0, x1, y1 = IN; w = 18; a, b, c, d = x0 - w, y0 - w, x1 + w, y1 + w; k = 26
    p.poly(col, [(a + k, b), (c - k, b), (c, b + k * 1.4), (c, d - k), (c - k, d), (a + k, d), (a, d - k * 1.4), (a, b + k)],
           [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    p.poly(col, [(482, b - 24), (586, b - 24), (598, b - 10), (598, b - 4), (482, b - 4)])


def wave_y(x, f, low, high):
    """A travelling step with the mark's 45 degree corners. One full step crosses in ten frames."""
    u = ((x / 304) + f / 10) % 1
    v = min(1, max(0, (abs(u - .5) * 2 - .3) / .4))
    return high + (low - high) * v


def wave(p, x, y, f, col, floor, low=40, high=12):
    p.poly(col, [(x, floor)] + [(x + i, y + wave_y(i, f, low, high)) for i in range(0, 305, 2)] + [(x + 304, floor)])


def bolt(p, cx, cy, s, col):
    p.poly(col, [(cx + dx * s, cy + dy * s) for dx, dy in ((14, -50), (-34, 8), (-4, 8), (-14, 50), (34, -10), (4, -10))])


def battery(level=None, f=None, bolt_col=None, plug=False, pct=None, frame=(120, 122, 132)):
    p = Pic(CHG, BLACK); case(p, frame); x0, y0, x1, y1 = IN
    if level == 'full': p.poly(m.MINT, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    if f is not None: wave(p, x0, y1 - WAVE_H, f, m.CORAL, y1)
    if bolt_col:
        p.poly(m.CORAL, [(x0, y1 - 14), (x1, y1 - 14), (x1, y1), (x0, y1)]); bolt(p, 540, 1186, 2.7, bolt_col)
    if plug:
        p.poly(m.LIGHT, [(x, y) for x, y in ((478, 1640), (602, 1640), (602, 1690), (566, 1734), (548, 1734), (548, 1800), (532, 1800), (532, 1734), (514, 1734), (478, 1690))])
        for x in (504, 558): p.poly(m.LIGHT, [(x, 1584), (x + 18, 1584), (x + 18, 1636), (x, 1636)])
    if pct: p.text(pct, 540, 655, 128, m.LIGHT)
    return p.image()


def cells(n, done=False):
    """Charging: three bars fill in six steps. Full: the last bar opens into the O and the logo is complete."""
    p = Pic(CHG, BLACK); k = .3727; cy = 1117
    if done:
        for col, ps in ((m.MINT, [m.bar(531.5, 1)]), (m.CORAL, [m.bar(803.5, 1)]), (m.LIGHT, m.ring(0, 1))): p.poly(col, *place(ps, 540, cy, k))
        p.text('100%', 540, 600, 150, m.LIGHT); return p.image()
    for i, col in enumerate((m.MINT, m.CORAL, m.LIGHT)):
        shape = place([m.bar(531.5 + (0, 272, 540)[i], 1)], 540, cy, k, 907.5)
        p.poly(DIM[col], *shape)
        part = max(0, min(1, n / 2 - i))
        if part:
            c = p.c; c.save(); top = cy + 230.5 - 461 * part; c.rectangle(0, top, 1080, 1000); c.clip(); p.poly(col, *shape); c.restore()
    return p.image()


def glyph(t, size, px, cy):
    p = Pic(size, BLACK); p.text(t, size[0] / 2, cy, px, m.LIGHT); return p.image()


def small_battery(charging):
    p = Pic((178, 350), BLACK)
    p.poly(m.LIGHT, [(22, 16), (164, 16), (178, 34), (178, 332), (164, 350), (22, 350), (0, 322), (0, 38)],
           [(26, 24), (160, 24), (170, 37), (170, 329), (160, 342), (26, 342), (8, 319), (8, 41)])
    p.poly(m.LIGHT, [(66, 0), (118, 0), (118, 10), (60, 10)])
    if charging: bolt(p, 89, 184, .8, m.MINT)
    return p.image()


def tile(f):
    p = Pic((304, WAVE_H), BLACK); wave(p, 0, 0, f, m.MINT, WAVE_H); return p.image()


def pictures():
    out = {0: boot(False), 1: boot(True), 2: small_battery(True), 3: small_battery(False), 4: broken(), 14: glyph('%', (108, 121), 150, 60),
           35: battery(), 36: Image.new('RGB', (304, 1), m.MINT), 37: battery('full', pct='100%'), 38: fastboot(),
           39: battery(bolt_col=m.CORAL), 40: battery(bolt_col=DIM[m.CORAL]), 41: battery(bolt_col=DIM[m.CORAL], plug=True),
           42: cells(6, True), 59: glyph('%', (108, 192), 150, 96)}
    for i in range(9): out[5 + i] = glyph(str(i + 1), (84, 121), 140, 60)
    for i in range(10): out[15 + i], out[25 + i], out[49 + i] = tile(i), battery(f=i), glyph(str(i), (108, 192), 150, 96)
    for i in range(6): out[43 + i] = cells(i + 1)
    return out
