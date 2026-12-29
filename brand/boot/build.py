#!/usr/bin/env python3
"""Render the POX boot picture and animations. Needs a GPU and: pip install -r requirements.txt

  build.py [--size 1080x2340] [--out DIR]           picture + bootanimation.zip + shutdownanimation.zip
  build.py --logo-bin STOCK.bin [...]               also write logo.bin from your own MediaTek logo dump
  build.py --hub bootanimation.zip                  no rendering: write bootanimation-poxhub.zip next to it
"""
import argparse, io, os, struct, zipfile, zlib
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops
import mark as m, motion
from studio import Studio, image

PART_BUDGET = 150 * 1024 * 1024            # POX OS refuses parts over 160 MiB once decoded


def lock(im):
    """Quiet open padlock near the top: the bootloader is unlocked."""
    from PIL import ImageDraw
    k, (W, H) = 4, im.size; o = Image.new('L', (60 * k, 60 * k)); d = ImageDraw.Draw(o)
    pt = lambda *p: [((x + 30) * k, (y + 28) * k) for x, y in p]
    d.line(pt((-14, 0), (14, 0), (14, 22), (-14, 22), (-14, 0), (14, 0)), 255, 3 * k, 'curve')
    d.line(pt((-9, 0), (-9, -9), (-3, -16), (6, -16), (11, -10)), 255, 3 * k, 'curve')
    im = im.copy(); im.paste((96, 98, 170), (W // 2 - 30, int(H * .064) - 28), o.resize((60, 60), Image.LANCZOS)); return im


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
    """Cut away everything that is only background, and pack."""
    im, bg = job
    size = im.size
    box = ImageChops.difference(im, Image.new('RGB', size, bg)).getbbox() or (size[0] // 2, size[1] // 2, size[0] // 2 + 2, size[1] // 2 + 2)
    w, h = box[2] - box[0], box[3] - box[1]
    return png(im.crop(box)), f'{w}x{h}+{box[0]}+{box[1]}', w * h * 4


def shots(studio, name, n):
    for f in range(n):
        yield image(studio.render(**motion.PARTS[name][0](f)) if name != 'dark' else studio.render(lit=(0,) * 3, glow=(0,) * 3)), m.NAVY


def animation(studio, size, out, seq, files):
    bg = '#%02X%02X%02X' % m.NAVY
    parts = []
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 2)) as ex:
        for name, n in seq:
            frames, cur, used = list(ex.map(frame, shots(studio, name, n), chunksize=2)), [], 0
            for fr in frames:
                if name != 'loop' and used + fr[2] > PART_BUDGET:
                    parts.append((name, cur)); cur, used = [], 0
                cur.append(fr); used += fr[2]
            assert used <= PART_BUDGET, f'{name} needs {used >> 20} MiB'
            parts.append((name, cur))

    def write(path, loop_line):
        desc = f'{size[0]} {size[1]} {motion.FPS}\n' + ''.join(
            f'{loop_line if name in ("loop", "dark") else "c 1 0"} part{i} {bg}\n' for i, (name, _) in enumerate(parts))
        with zipfile.ZipFile(path, 'w', zipfile.ZIP_STORED) as z:
            add = lambda n, d: z.writestr(zipfile.ZipInfo(n, (2009, 1, 1, 0, 0, 0)), d)
            add('desc.txt', desc)
            for i, (_, fs) in enumerate(parts):
                add(f'part{i}/trim.txt', ''.join(t + '\n' for _, t, _ in fs))
                for j, (data, _, _) in enumerate(fs): add(f'part{i}/{j:04d}.png', data)
        print(f'{path}  {os.path.getsize(path) / 1e6:.2f} MB'); print(desc, end='')
    for file, line in files: write(f'{out}/{file}', line)


def hub(path):
    """POX Hub takes only an animation with an interruptible loop: p where the ROM's copy says c 0."""
    new = os.path.join(os.path.dirname(path), 'bootanimation-poxhub.zip')
    with zipfile.ZipFile(path) as a, zipfile.ZipFile(new, 'w', zipfile.ZIP_STORED) as b:
        for i in a.infolist(): d = a.read(i); b.writestr(i, d.replace(b'\nc 0 0 ', b'\np 0 0 ') if i.filename == 'desc.txt' else d)
    print(new)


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
    a.add_argument('--size', default='1080x2340'); a.add_argument('--out', default='.'); a.add_argument('--logo-bin'); a.add_argument('--hub')
    a = a.parse_args()
    if a.hub: hub(a.hub); raise SystemExit
    size = tuple(map(int, a.size.split('x'))); os.makedirs(a.out, exist_ok=True)
    studio = Studio(size); logo = image(studio.render(**motion.rest()))
    logo.save(f'{a.out}/logo.png'); lock(logo).save(f'{a.out}/logo-unlocked.png')
    if a.logo_bin: os.makedirs(f'{a.out}/screens', exist_ok=True); logo_bin(a.logo_bin, a.out)
    # c 0: finish the running turn, then play the ending. This is the one for a ROM image.
    # p 0: POX OS accepts only an interruptible loop for a user-installed animation.
    animation(studio, size, a.out, [(n, motion.PARTS[n][1]) for n in ('intro', 'loop', 'outro')],
              (('bootanimation.zip', 'c 0 0'),)); hub(f'{a.out}/bootanimation.zip')
    animation(studio, size, a.out, (('off', motion.OFF), ('dark', 1)), (('shutdownanimation.zip', 'p 0 0'),))
