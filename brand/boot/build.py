#!/usr/bin/env python3
"""Draw the POX boot picture and bootanimation. Needs python3-cairo and Pillow.

  build.py [--size 1080x2340] [--out DIR]           picture + bootanimation.zip
  build.py --logo-bin STOCK.bin [...]               also write logo.bin from your own MediaTek logo dump
"""
import argparse, io, os, struct, zipfile, zlib
from concurrent.futures import ProcessPoolExecutor
import cairo
from PIL import Image, ImageChops
import mark as m

PART_BUDGET = 150 * 1024 * 1024            # POX OS refuses parts over 160 MiB once decoded


def draw(size, s, h, lock=False):
    W, H = size
    sf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    c = cairo.Context(sf)
    c.set_antialias(cairo.ANTIALIAS_BEST)
    c.set_source_rgb(*[v / 255 for v in m.NAVY]); c.paint()
    c.save()
    c.translate(W / 2, H / 2)
    k = min(W, H) * .48 / 1390.9            # the mark is 48% of the screen width
    c.scale(k, k)
    c.translate(-m.CX + m.RECENTRE * s, -m.CY)
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)

    def fill(col, *polys):
        for p in filter(None, polys):
            c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path()
        c.set_source_rgb(*[v / 255 for v in col]); c.fill()
    if h[0] > .001: fill(m.MINT, m.bar(531.5, h[0]))
    if h[1] > .001: fill(m.CORAL, m.bar(803.5, h[1]))
    if h[2] > .001: fill(m.LIGHT, *m.ring(s, h[2]))
    c.restore()
    if lock:                                # quiet open padlock: the bootloader is unlocked
        c.translate(W / 2, H * .064); c.set_source_rgb(.30, .30, .52); c.set_line_width(3)
        c.rectangle(-14, 0, 28, 22); c.stroke()
        c.move_to(-9, 0); c.line_to(-9, -9); c.line_to(-3, -16); c.line_to(6, -16); c.line_to(11, -10); c.stroke()
    return Image.frombuffer('RGB', size, bytes(sf.get_data()), 'raw', 'BGRX', sf.get_stride(), 1).copy()


def png(im):
    cols = im.getcolors(256)
    if cols:                                # lossless palette: smaller and quicker to decode at boot
        pal = [c for _, c in sorted(cols, reverse=True)]
        lut = {c: i for i, c in enumerate(pal)}
        data = im.tobytes()
        p = Image.new('P', im.size)
        p.putpalette([v for c in pal for v in c])
        p.putdata([lut[(data[i], data[i + 1], data[i + 2])] for i in range(0, len(data), 3)])
        im = p
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    return b.getvalue()


def frame(job):
    size, part, f = job
    im = draw(size, *m.pose(part, f))
    # bounding box of everything that is not navy
    box = ImageChops.difference(im, Image.new('RGB', size, m.NAVY)).getbbox() or (size[0] // 2, size[1] // 2, size[0] // 2 + 2, size[1] // 2 + 2)
    w, h = box[2] - box[0], box[3] - box[1]
    return png(im.crop(box)), f'{w}x{h}+{box[0]}+{box[1]}', w * h * 4


def animation(size, out, seq, files):
    bg = '#%02X%02X%02X' % m.NAVY
    parts = []
    with ProcessPoolExecutor(min(6, os.cpu_count() or 1)) as ex:
        for name, n in seq:
            frames, cur, used = list(ex.map(frame, [(size, name, f) for f in range(n)], chunksize=4)), [], 0
            for fr in frames:
                if name != 'loop' and used + fr[2] > PART_BUDGET:
                    parts.append((name, cur)); cur, used = [], 0
                cur.append(fr); used += fr[2]
            assert used <= PART_BUDGET, f'{name} needs {used >> 20} MiB'
            parts.append((name, cur))

    def write(path, loop_line):
        desc = f'{size[0]} {size[1]} {m.FPS}\n' + ''.join(
            f'{loop_line if name in ("loop", "dark") else "c 1 0"} part{i} {bg}\n' for i, (name, _) in enumerate(parts))
        with zipfile.ZipFile(path, 'w', zipfile.ZIP_STORED) as z:
            add = lambda n, d: z.writestr(zipfile.ZipInfo(n, (2009, 1, 1, 0, 0, 0)), d)
            add('desc.txt', desc)
            for i, (_, fs) in enumerate(parts):
                add(f'part{i}/trim.txt', ''.join(t + '\n' for _, t, _ in fs))
                for j, (data, _, _) in enumerate(fs): add(f'part{i}/{j:04d}.png', data)
        print(f'{path}  {os.path.getsize(path) / 1e6:.2f} MB'); print(desc, end='')
    for file, line in files: write(f'{out}/{file}', line)


MAGIC = 0x58881688


def logo_bin(stock, out):
    """Swap every picture for its POX one, keeping each at its stock size. Begonia's 60-picture layout only."""
    import screens
    b = open(stock, 'rb').read()
    magic, n = struct.unpack('<II', b[:8])
    if magic != MAGIC or b[8:12] != b'logo': raise SystemExit('not a MediaTek logo image')
    p = b[512:512 + n]
    count, total = struct.unpack('<II', p[:8])
    if count != 60: raise SystemExit(f'expected 60 pictures (begonia), found {count}')
    off = [*struct.unpack(f'<{count}I', p[8:8 + 4 * count]), total]
    new, pics = screens.pictures(), []
    for i in range(count):
        want, im = len(zlib.decompress(p[off[i]:off[i + 1]])), new[i]
        if im.width * im.height * 4 != want: raise SystemExit(f'picture {i}: {im.size} does not match the stock size')
        im.save(f'{out}/screens/{i:02d}.png')
        pics.append(zlib.compress(im.convert('RGBA').tobytes('raw', 'BGRA'), 9))
    at, offs = 8 + 4 * count, []
    for z in pics: offs.append(at); at += len(z)
    body = struct.pack(f'<II{count}I', count, at, *offs) + b''.join(pics)
    pad = lambda d, a: d + bytes(-len(d) % a)
    tail = b[(512 + n + 15) & ~15:].rstrip(b'\0')          # certificates that follow the pictures
    data = pad(b[:4] + struct.pack('<I', len(body)) + b[8:512] + body, 16) + tail
    data = pad(data.ljust(len(b.rstrip(b'\0')), b'\0'), 4096)   # long enough to cover the old contents
    if len(data) > len(b): raise SystemExit('does not fit the partition')
    open(f'{out}/logo.bin', 'wb').write(data)
    print(f'{out}/logo.bin  {len(data) / 1e6:.2f} MB, {count} pictures')


if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--size', default='1080x2340'); a.add_argument('--out', default='.'); a.add_argument('--logo-bin')
    a = a.parse_args(); size = tuple(map(int, a.size.split('x'))); os.makedirs(a.out, exist_ok=True)
    draw(size, 0, [1, 1, 1]).save(f'{a.out}/logo.png')
    draw(size, 0, [1, 1, 1], True).save(f'{a.out}/logo-unlocked.png')
    if a.logo_bin: os.makedirs(f'{a.out}/screens', exist_ok=True); logo_bin(a.logo_bin, a.out)
    # c 0: finish the running pulse, then play the ending. This is the one for a ROM image.
    # p 0: POX OS accepts only an interruptible loop for a user-installed animation.
    animation(size, a.out, (('intro', m.INTRO), ('loop', m.LOOP), ('outro', m.OUTRO)),
              (('bootanimation.zip', 'c 0 0'), ('bootanimation-poxhub.zip', 'p 0 0')))
    animation(size, a.out, (('off', 84), ('dark', 1)), (('shutdownanimation.zip', 'p 0 0'),))
