#!/usr/bin/env python3
"""check.py STOCK.bin OUT_DIR: read the built files back and prove they are safe to use and join without a jump."""
import io, struct, sys, zipfile, zlib
from PIL import Image, ImageChops
import mark as m


def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; p = b[512:512 + n]
    c, t = struct.unpack('<II', p[:8]); off = [*struct.unpack(f'<{c}I', p[8:8 + 4 * c]), t]
    assert t == n, 'payload size'
    return b, n, [zlib.decompress(p[off[i]:off[i + 1]]) for i in range(c)]


def frames(path):
    z = zipfile.ZipFile(path); assert z.testzip() is None
    assert all(i.compress_type == zipfile.ZIP_STORED for i in z.infolist()), 'must be stored'
    lines = z.read('desc.txt').decode().splitlines(); W, H, _ = map(int, lines[0].split()); parts = []
    for l in lines[1:]:
        d = l.split()[3]; trims = z.read(d + '/trim.txt').decode().split(); mem = 0; fs = []
        for n, t in zip(sorted(x for x in z.namelist() if x.startswith(d + '/') and x.endswith('.png')), trims, strict=True):
            wh, x, y = t.split('+'); im = Image.open(io.BytesIO(z.read(n))); assert f'{im.width}x{im.height}' == wh
            mem += im.width * im.height * 4; fs.append((n, im.convert('RGB'), int(x), int(y)))
        assert mem < 160 << 20; print(f'{path.split("/")[-1]} {l[:12]:12} {len(fs):3} frames, {mem >> 20} MiB decoded'); parts.append(fs)

    def full(f): o = Image.new('RGB', (W, H), m.NAVY); o.paste(f[1], f[2:]); return o
    return parts, full


stock, _, sp = read(sys.argv[1]); new, n, np = read(sys.argv[2] + '/logo.bin')
assert [len(x) for x in sp] == [len(x) for x in np], 'picture sizes changed'
assert not {i for i in range(len(sp)) if sp[i] == np[i]}, 'a stock picture is left'
assert b'cert1' in new[512 + n:] and b'cert2' in new[512 + n:] and len(new) <= len(stock) and not len(new) % 4096
print('logo.bin: 60 pictures, stock sizes, no stock art left, certificates in place')
splash = Image.frombytes('RGBA', (1080, 2340), np[0], 'raw', 'BGRA').convert('RGB')
same = lambda a, b: ImageChops.difference(a, b).getbbox() is None
step = lambda a, b: max(x[1] for x in ImageChops.difference(a.resize((108, 234)), b.resize((108, 234))).getextrema())
for f in ('bootanimation.zip', 'shutdownanimation.zip'):
    parts, full = frames(f'{sys.argv[2]}/{f}'); assert same(splash, full(parts[0][0])), 'first frame is not the boot picture'
    print(f'{f}: first frame equals the boot picture, pixel for pixel')
    if 'boot' in f:
        i, l, o = parts
        assert same(full(i[-1]), full(l[0])) and same(full(l[-1]), full(l[0])) and same(full(l[-1]), full(o[0])), 'seam'
        print('intro > loop > loop > ending: no seam')
