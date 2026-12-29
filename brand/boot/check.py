#!/usr/bin/env python3
"""check.py STOCK.bin OUT_DIR: read the built files back and prove they are safe to use and join without a jump."""
import io, struct, sys, zipfile, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageChops
import mark as m


def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; p = b[512:512 + n]
    c, t = struct.unpack('<II', p[:8]); off = [*struct.unpack(f'<{c}I', p[8:8 + 4 * c]), t]
    assert t == n, 'payload size'
    return b, n, [zlib.decompress(p[off[i]:off[i + 1]]) for i in range(c)]


def load(job):
    """One frame as shown on screen: its picture, its size in memory, and a small copy to compare motion with."""
    data, trim, size, keep = job; wh, x, y = trim.split('+'); im = Image.open(io.BytesIO(data)); assert f'{im.width}x{im.height}' == wh
    full = Image.new('RGB', size, m.NAVY); full.paste(im.convert('RGB'), (int(x), int(y)))
    return im.width * im.height * 4, np.asarray(full.resize((size[0] // 4, size[1] // 4), Image.BOX), 'int16'), full if keep else None


def frames(path, ex):
    z = zipfile.ZipFile(path); assert z.testzip() is None
    assert all(i.compress_type == zipfile.ZIP_STORED for i in z.infolist()), 'must be stored'
    lines = z.read('desc.txt').decode().splitlines(); W, H, _ = map(int, lines[0].split()); parts, first = [], None
    for l in lines[1:]:
        d = l.split()[3]; trims = z.read(d + '/trim.txt').decode().split(); names = sorted(x for x in z.namelist() if x.startswith(d + '/') and x.endswith('.png'))
        out = list(ex.map(load, [(z.read(n), t, (W, H), t if first is None and i == 0 else None) for i, (n, t) in enumerate(zip(names, trims, strict=True))], chunksize=4))
        mem = sum(o[0] for o in out); first = first or out[0][2]
        assert mem < 160 << 20; print(f'  {l[:12]:12} {len(out):3} frames, {mem >> 20} MiB decoded'); parts.append([o[1] for o in out])
    return parts, first


def main():
    stock, _, sp = read(sys.argv[1]); new, n, np_ = read(sys.argv[2] + '/logo.bin')
    assert [len(x) for x in sp] == [len(x) for x in np_], 'picture sizes changed'
    assert not {i for i in range(len(sp)) if sp[i] == np_[i]}, 'a stock picture is left'
    assert b'cert1' in new[512 + n:] and b'cert2' in new[512 + n:] and len(new) <= len(stock) and not len(new) % 4096
    print('logo.bin: 60 pictures, stock sizes, no stock art left, certificates in place')
    splash = Image.frombytes('RGBA', (1080, 2340), np_[0], 'raw', 'BGRA').convert('RGB')
    move = lambda a, b: float(np.abs(a - b).mean())
    with ProcessPoolExecutor() as ex:
        for f in ('bootanimation.zip', 'shutdownanimation.zip'):
            print(f); parts, first = frames(f'{sys.argv[2]}/{f}', ex)
            assert ImageChops.difference(splash, first).getbbox() is None, 'first frame is not the boot picture'
            print('  first frame equals the boot picture, pixel for pixel')
            inside = max(move(a, b) for p in parts for a, b in zip(p, p[1:]))
            joins = {f'{i} > {i + 1}': move(a[-1], b[0]) for i, (a, b) in enumerate(zip(parts, parts[1:]))}
            if 'boot' in f: joins['1 > 1 (loop)'] = move(parts[1][-1], parts[1][0])
            assert all(v <= inside for v in joins.values()), f'jump: {joins}, largest step inside a part {inside:.2f}'
            print('  joins move no more than neighbouring frames do:', ', '.join(f'{k}: {v:.2f}' for k, v in joins.items()), f'(most inside a part: {inside:.2f})')


if __name__ == '__main__': main()
