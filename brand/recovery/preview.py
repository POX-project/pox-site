#!/usr/bin/env python3
"""Draw OrangeFox pages on the computer, close enough to judge a design. Needs Pillow and resvg_py.

  preview.py THEME_DIR OUT.png page [page ...]      e.g. advanced wipe reboot restore settings filemanagerlist
"""
import io, os, re, sys
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import resvg_py

H = 2260                                # begonia: 2340 less the 80 px beside the camera
T, cut = Path(sys.argv[1]), True
V = {'screen_original_h': str(H), 'status_h': '80', 'status_indent_left': '64', 'status_indent_right': '48', 'status_info_y': '20', 'center_y': str(H // 2),
     'tw_cpu_temp': '38', 'tw_time': '13:37', 'tw_battery': '84', 'tw_battery_charge': '84%', 'fox_compatibility_fox_device': 'begonia', 'fox_actual_build': 'R12.0', 'fox_build_type1': 'Beta', 'tw_zip_queue_count': '1', 'tw_zip_index': '1', 'qcount_temp': '1', 'tw_busy': '0', 'of_flashlight_enable': '1', 'tw_reboot_poweroff': '1', 'tw_reboot_system': '1', 'tw_reboot_recovery': '1',
     'tw_reboot_bootloader': '1', 'tw_fastboot_mode': '1', 'enable_app_manager': '1', 'tw_backup_system_size': '900', 'tw_min_system': '50', 'tw_storage_free_size': '48213',
     'tw_operation_status': '0', 'tw_file_location1': '/sdcard', 'tw_back': 'main', 'fox_branch': '12', 'tw_has_boot_slots': '0', 'center_clock': '1', 'transparent': '#00000000', 'text_fail': '#FF4B3E'}
RES, FONT, STYLE, TPL, PAGE, STR = {}, {}, {}, {}, {}, {}


def sub(s):
    for _ in range(6):
        n = re.sub(r'%(\w+)%', lambda m: V.get(m[1], ''), s or '')
        if n == s: break
        s = n
    return re.sub(r'\{@(\w+)(=[^}]*)?\}', lambda m: STR.get(m[1], (m[2] or '=' + m[1])[1:]), s or '').replace('%tw_cpu_temp%', '38')


def num(s, d=0):
    s = sub(s)
    try: return int(sum(int(x) for x in re.findall(r'[+-]?\d+', s))) if s else d
    except ValueError: return d


def rgba(s):
    s = sub(s).lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in range(0, len(s), 2)) + ((255,) if len(s) == 6 else ()) if len(s) in (6, 8) else (255, 0, 255, 255)


def shape(w, h, r, stroke, col, corners='tl tr bl br'):
    k = 4; a = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(a); m = min(w, h) // 2
    r = m if r < 0 or r > m else r
    def outline(i):
        if not cut: return None
        c = [min(r, m * 6 // 10) - i * .6 if q in corners else 0 for q in ('tl', 'tr', 'br', 'bl')]; x0, y0, x1, y1 = i, i, w - i, h - i
        return [(x * k, y * k) for x, y in ((x0 + c[0], y0), (x1 - c[1], y0), (x1, y0 + c[1]), (x1, y1 - c[2]), (x1 - c[2], y1), (x0 + c[3], y1), (x0, y1 - c[3]), (x0, y0 + c[0]))]
    if cut:
        d.polygon(outline(0), 255)
        if stroke: d.polygon(outline(stroke), 0)
    else: d.rounded_rectangle((0, 0, w * k - 1, h * k - 1), r * k, None if stroke else 255, 255, stroke * k)
    im = Image.new('RGBA', (w, h), col[:3] + (0,)); im.putalpha(a.resize((w, h), Image.BOX).point(lambda v: v * col[3] // 255)); return im


def load(name):
    n = RES.get(name)
    if n is None: return None
    if n.tag == 'shape': return shape(num(n.get('w'), 1), num(n.get('h'), 1), num(n.get('radius')), num(n.get('stroke')), rgba(n.get('color')))
    f = T / 'images' / (n.get('filename') + ('_001' if n.tag == 'animation' and 0 else '')); im = None
    if n.tag == 'animation': f = Path(str(f) + '010')
    if f.suffix == '.svg':
        t = f.read_text(); s = float(n.get('scale', 1)); a = dict(re.findall(r'\b(width|height|viewBox)="([^"]+)"', re.search(r'<svg[^>]*>', t)[0]))
        b = [float(x) for x in a.get('viewBox', '0 0 0 0').split()]; b = b[:2] + [float(re.match(r'[\d.]+', a[k])[0]) if k in a and '%' not in a[k] else b[i] for i, k in ((2, 'width'), (3, 'height'))]
        im = Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=t, width=round(b[2] * s), height=round(b[3] * s))))).convert('RGBA')
    else:
        for q in (f, Path(str(f) + '.png'), Path(str(f) + '.jpg')):
            if q.is_file(): im = Image.open(q).convert('RGBA'); break
    if im and n.get('tint'):
        a = im.getchannel('A'); im = Image.new('RGBA', im.size, rgba(n.get('tint'))); im.putalpha(a)
    return im


def font(name):
    n = FONT.get(sub(name)); return ImageFont.truetype(str(T / 'fonts' / n.get('filename')), int(n.get('size'))) if n is not None else ImageFont.load_default()


def ok(n):
    for c in n.findall('condition'):
        a, b, op = V.get(c.get('var1'), ''), sub(c.get('var2')), c.get('op', '=')
        if c.get('var1') == 'fileexists': r = (b in ('/sdcard', '/data/media', '/FFiles/OF_reset/OF_reset.zip'))
        else:
            r = a == b
            if op in ('<', '>', '<=', '>='):
                try: r = eval(f'{float(a)}{op}{float(b)}')
                except ValueError: r = False
        if op == '!=': r = not r
        if not r: return False
    return True


def at(n, w, h):
    p = n.find('placement'); x, y, k = num(p.get('x')), num(p.get('y')), num(p.get('placement'))
    return (x - w if k in (1, 3) else x - w // 2 if k in (4, 5) else x), (y - h if k in (2, 3) else y - h // 2 if k == 4 else y)


class Page:
    def __init__(s): s.im = Image.new('RGBA', (1080, H), (0, 0, 0, 255))
    def blit(s, im, x, y):
        if im: s.im.alpha_composite(im, (max(0, x), max(0, y)), (max(0, -x), max(0, -y))) if x < 1080 and y < H else None
    def fill(s, x, y, w, h, c): s.blit(Image.new('RGBA', (max(1, w), max(1, h)), c), x, y)
    def text(s, t, f, col, x, y, anchor='la'):
        l = Image.new('RGBA', s.im.size, col[:3] + (0,)); ImageDraw.Draw(l).text((x, y), t, font=f, fill=col, anchor=anchor); s.im.alpha_composite(l)

    def background(s, root):
        for n in root:
            if n.tag == 'template': s.background(TPL.get(n.get('name'), []))
            if n.tag == 'background': s.fill(0, 0, 1080, H, rgba(n.get('color')))

    def draw(s, root):
        for n in root:
            n = style(n)
            if n.tag == 'template': s.draw(TPL.get(n.get('name'), [])); continue
            if n.tag == 'action' and n.find('touch') is None and ok(n):
                for a in n.findall('action'):
                    if a.get('function') == 'set' and a.text: k, v = a.text.split('=', 1); V[k] = v
            if n.tag == 'scroll': s.scroll(n); continue
            if not ok(n) or n.find('placement') is None: continue
            f = n.find('font')
            if n.tag == 'fill': p = n.find('placement'); w, h = num(p.get('w')), num(p.get('h')); s.fill(*at(n, w, h), w, h, rgba(n.get('color')))
            elif n.tag == 'image':
                im = load(n.find('image').get('resource')) if n.find('image') is not None else None
                if im: s.blit(im, *at(n, *im.size))
            elif n.tag == 'progressbar' or n.tag == 'animation':
                r = n.find('resource'); im = load(r.get('empty') or r.get('name')); im and s.blit(im, *at(n, *im.size))
            elif n.tag == 'text' and f is not None:
                t, ft = sub(n.findtext('text')), font(f.get('resource')); w = int(ft.getlength(t)); a, d = ft.getmetrics(); x, y = at(n, w, a + d); s.text(t, ft, rgba(f.get('color')), x, y)
            elif n.tag == 'button':
                im = load(n.find('image').get('resource')) if n.find('image') is not None else None; p = n.find('placement'); w, h = (im.size if im else (num(p.get('w')), num(p.get('h')))); x, y = at(n, w, h)
                if n.find('fill') is not None: s.fill(x, y, w, h, rgba(n.find('fill').get('color')))
                if im: s.blit(im, x, y)
                if n.findtext('text') and f is not None: s.text(sub(n.findtext('text')), font(f.get('resource')), rgba(f.get('color')), x + w // 2, y + h // 2, 'mm')
            elif n.tag == 'slider':
                r = n.find('resource'); b, h = load(r.get('base')), load(r.get('touch')); x, y = at(n, *b.size); s.blit(b, x, y); s.blit(h, x, y + (b.height - h.height) // 2)
            elif n.tag == 'battery': s.blit(load('battery_android_5'), *at(n, 63, 32))
            elif n.tag in ('listbox', 'partitionlist', 'fileselector'): s.list(n, f)
            elif n.tag in ('console', 'terminal'):
                for i, t in enumerate(('Updating partition details...', '...done', 'I:Mounted /vendor read only', 'Installing zip file \'/sdcard/POX.zip\'', 'Done processing script file')):
                    s.text(t, ImageFont.truetype(str(T / 'fonts/FiraCode-Regular.ttf'), 29), rgba('%text%'), num(n.find('placement').get('x')), num(n.find('placement').get('y')) + i * 40)

    def scroll(s, n):
        y = num(n.get('y')) + num(n.get('paddingtop'))
        for c in n:
            c = style(c); p = c.find('placement')
            if p is None or not ok(c): continue
            i = c.find('iconsize'); rows = sum(ok(q) for q in c.findall('listitem')); h = rows * num(i.get('h')) if c.tag == 'listbox' and i is not None else num(n.get('itemheight'))
            p = ET.fromstring(ET.tostring(p)); p.set('y', str(y)); p.set('h', str(h)); e = ET.Element(c.tag, c.attrib); e.extend([p] + [q for q in c if q.tag not in ('placement', 'condition')])
            s.draw([e]); y += h + num(n.get('spacing'))

    def list(s, n, f):
        p = n.find('placement'); x, y, w, h = [num(p.get(k)) for k in 'xywh']; g, i = n.find('group'), n.find('iconsize'); pad = n.find('padding')
        iw = num(i.get('w')) if i is not None else 0; ih = max(num(i.get('h')) if i is not None else 0, 60); ip = num(i.get('padding')) if i is not None else 0
        ic = n.find('icon')
        if n.tag == 'listbox': rows = [(sub(q.get('name')), load(q.find('icon').get('res')) if q.find('icon') is not None else load(ic.get('selected' if k == 0 else 'unselected')) if ic is not None else None, None) for k, q in enumerate(q for q in n.findall('listitem') if ok(q))]
        elif n.tag == 'partitionlist': rows = [(t, load(ic.get('selected' if k == 1 else 'unselected')), None) for k, t in enumerate(('Dalvik / ART Cache', 'Cache', 'Metadata', 'Data', 'Internal Storage', 'Vendor', 'System'))]
        else:
            bg = load(i.get('bg')) if i.get('bg') else None
            rows = [(t, load(r), a) for t, r, a in (('..', 'up_icon', 'Up one level'), ('Android', 'folder_icon', '2026-12-29'), ('DCIM', 'folder_icon', '2026-12-28'), ('Download', 'folder_icon', '2026-12-29'), ('Fox', 'folder_icon', '2026-12-29'), ('POX-3.0-begonia.zip', 'zip_icon', '1.4 GB'), ('boot.img', 'img_icon', '64 MB'), ('recovery.log', 'txt_icon', '182 KB'), ('screenshot.png', 'png_icon', '640 KB'))]
        if n.tag == 'fileselector' and not i.get('bg'): rows = [(t, load(r + '_small'), None) for t, r in zip([q[0] for q in rows], ('up_icon', *['folder_icon'] * 4, 'zip_icon', 'img_icon', 'txt_icon', 'png_icon'))]
        if g is None or n.find('background') is not None: s.fill(x, y, w, h, rgba(n.find('background').get('color')) if n.find('background') is not None else (0, 0, 0, 0))
        top = num(pad.get('top')) if pad is not None else 0; yy = y + (top if g is not None else 0)
        rows = rows[:max(0, (h - 2 * top) // ih)]
        for k, (t, im, add) in enumerate(rows):
            if g is not None:
                c = ('tl tr ' if k == 0 else '') + ('bl br' if k == len(rows) - 1 else ''); y0 = yy - (top if k == 0 else 0); y1 = yy + ih + (top if k == len(rows) - 1 else 0)
                s.blit(shape(w - 90, y1 - y0, 32 if c else 0, 0, rgba(g.get('color')), c or 'none'), x + 45, y0)
                if g.get('arrowresource'): a = load(g.get('arrowresource')); s.blit(a, w - 45 - 75, yy + (ih - a.height) // 2)
            if n.tag == 'fileselector' and bg: s.blit(bg, x + (iw - bg.width) // 2, yy + (ih - bg.height) // 2)
            if im: s.blit(im, x + (45 if g is not None else 0) + (iw - im.width) // 2 - ip, yy + (ih - im.height) // 2)
            ft, col = font(f.get('resource')), rgba(f.get('color'))
            if add: s.text(t, ft, col, x + iw + 5, yy + ih // 2 - 26, 'lm'); s.text(add, ft, rgba('%text_secondary%'), x + iw + 5, yy + ih // 2 + 32, 'lm')
            else: s.text(t, ft, col, x + iw + 5, yy + ih // 2, 'lm')
            yy += ih


def style(n):
    st = STYLE.get(n.get('style') or n.tag)
    if st is None: return n
    m = ET.Element(n.tag, {**st.attrib, **n.attrib}); own = {c.tag for c in n if c.tag not in ('condition', 'action')}
    for c in st:
        if c.tag not in own: m.append(c)
    for c in n: m.append(c)
    return m


def parse(f):
    # OrangeFox's own files name attributes 100=, 75= ...; its parser allows that, Python's does not
    return ET.fromstring(re.sub(r'(\s)(\d+)="', r'\1n\2="', f.read_text().replace('<?xml version="1.0" encoding="utf-8"?>', '<?xml version="1.0"?>')))


def main():
    for s in parse(next(d for d in (T / 'languages/en.xml', T.parent / 'common/languages/en.xml') if d.exists())).iter('string'): STR[s.get('name')] = (s.text or '').replace('\\n', ' ')
    ui = parse(T / 'ui.xml')
    for x in ui.find('include'):
        p = x.get('default') or x.get('name') or ''; q = T / p.replace('/twres/', '')
        if not q.is_file(): continue
        for n in parse(q).iter():
            if n.tag in ('image', 'shape', 'font', 'animation') and n.get('name'): (FONT if n.tag == 'font' else RES)[n.get('name')] = n
            elif n.tag == 'variable': None if n.get('name') in V else V.__setitem__(n.get('name'), n.get('value', ''))
            elif n.tag == 'style': STYLE[n.get('name')] = n
            elif n.tag == 'template' and len(n): TPL[n.get('name')] = n
            elif n.tag == 'page': PAGE[n.get('name')] = n
    out = []
    for name in sys.argv[3:]:
        if ':' in name: name, kv = name.split(':', 1); V.update(x.split('=') for x in kv.split(','))
        g = Page(); g.background(PAGE[name]); g.draw(PAGE[name]); out.append(g.im.convert('RGB').resize((540, H // 2), Image.LANCZOS))
    o = Image.new('RGB', (len(out) * 560 + 20, H // 2 + 40), (70, 70, 70))
    for i, im in enumerate(out): o.paste(im, (20 + i * 560, 20))
    o.save(sys.argv[2])


main()
