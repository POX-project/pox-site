#!/usr/bin/env python3
"""Put the POX look on an OrangeFox R12.1 theme.

  build.py THEME_DIR            change a theme in place: gui/theme/portrait_hdpi in the source tree, before building
  build.py THEME_DIR OUT_DIR    write a changed copy (OUT_DIR/twres) and OUT_DIR/.theme, the colours alone,
                                which OrangeFox reads from its own settings folder without a new build

THEME_DIR can also be the twres folder unpacked from a finished recovery image.
"""
import re, shutil, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'boot'))
import mark as m

NAVY, MINT, CORAL, LIGHT = '#030164', '#00E599', '#FF4B3E', '#F5F7FD'
CARD, MUTED = '#13117C', '#A9ACD9'
# "Dark" becomes POX. Warm greys and creams turn into navy, off-white and the tints between them.
STYLE = {'#ffe2bd': LIGHT, '#100E0D': NAVY, '#1f1811': CARD, '#1f181166': CARD + '66', '#100E0D66': NAVY + '66', '#c4a68b': MUTED,
         '#957a63': '#7F82BF', '#807463': MUTED, '#5a4a38': '#3B399A', '#3c3125': '#24228A', '#1B1C1F': CARD, '#12121444': CARD + '44',
         '#5F636844': '#A9ACD944', '#fff3e1': '#E0FFF4', '#ffe0b0': '#B3F9E0', '#ffcc7e': '#80F2CC', '#ffb74d': '#4DECB8', '#ffa726': '#26E8A8',
         '#ed7002': MINT, '#e65c00': '#00CC88', '#d84c00': '#00A870', '#712300': '#00593C', '#601e00': '#004730', '#FFA244': CORAL}
ACCENT = {'#ed6f02': MINT, '#D86100': '#00B87A'}


def recolour(text, table):
    low = {k.lower(): v for k, v in table.items()}
    return re.sub(r'#[0-9A-Fa-f]{8}|#[0-9A-Fa-f]{6}', lambda x: low.get(x[0].lower(), x[0]), text)


def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>\n'


def path(points, col, *holes):
    d = ''.join('M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in p) + 'Z' for p in (points, *holes))
    return f'<path fill="{col}" fill-rule="evenodd" d="{d}"/>'


def logo(cols):
    """Drawn at 2x by OrangeFox: 519 px wide, the same size and place as the boot picture."""
    k = 1080 * .48 / 1390.9 / 2
    at = lambda ps: [((x - 531.5) * k, (y - 611.5) * k) for x, y in ps]
    outer, hole = m.ring(0, 1)
    return svg(259.2, 230.3, path(at(m.bar(531.5, 1)), cols[0]) + path(at(m.bar(803.5, 1)), cols[1]) + path(at(outer), cols[2], at(hole)))


def ring(x, y, w, h, c):
    """A box with the O's cut corners."""
    return [(x + c, y), (x + w - c, y), (x + w, y + c * 1.4), (x + w, y + h - c), (x + w - c, y + h), (x + c, y + h), (x, y + h - c * 1.4), (x, y + c)]


def shapes():
    # OrangeFox tints the black shapes with the accent or the text colour.
    B, tick = '#000000', [(13, 27), (18, 22), (24, 28), (37, 15), (42, 20), (24, 38)]
    dot = lambda c, r: ring(c - r, c - r, 2 * r, 2 * r, r * .55)
    return {'Logos/logo_o': logo((MINT, CORAL, LIGHT)), 'Logos/logo_w': logo((LIGHT,) * 3), 'Logos/logo_d': logo((CARD,) * 3),
            'Controls/checkbox_true_d': svg(54, 54, path(ring(0, 0, 54, 54, 11), B, tick)),
            'Controls/checkbox_false_d': svg(54, 54, path(ring(0, 0, 54, 54, 11), B, ring(5, 5, 44, 44, 9))),
            'Controls/radio_true_d': svg(60, 60, path(dot(30, 30), B, dot(30, 24)) + path(dot(30, 15), B)),
            'Controls/radio_false_d': svg(60, 60, path(dot(30, 30), B, dot(30, 24))),
            'Controls/handle': svg(96, 96, path(ring(33, 24, 30, 48, 9), B))}


SPLASH = f'''<?xml version="1.0"?>
<!-- POX splash for OrangeFox: the boot picture in logo.bin, so power on > recovery has no jump.
     Begonia's build moves the interface 80 px down (TW_Y_OFFSET); -41 and scale 2.07 undo that and the
     slight shrink that comes with it. -->
<recovery>
	<details>
		<resolution width="1080" h="1920"/>
		<themeversion>3</themeversion>
	</details>
	<resources>
		<image name="splash_logo" filename="SVG/Logos/logo_o.svg" retainaspect="1" scale="2.07"/>
		<font name="of" filename="KodeMono-Bold.ttf" size="44"/>
	</resources>
	<variables>
		<variable name="name_y" value="%screen_h%-300"/>
	</variables>
	<pages>
		<page name="splash">
			<background color="{NAVY}"/>
			<image>
				<image resource="splash_logo"/>
				<placement x="540" y="%center_y%-41" placement="4"/>
			</image>
			<text style="menu_text">
				<placement x="540" y="%name_y%" placement="4"/>
				<font resource="of" color="{MINT}"/>
				<text>OrangeFox Recovery</text>
			</text>
		</page>
	</pages>
</recovery>
'''
# Headings, clock and buttons in Kode Mono. Body text keeps its font: long file names stay readable.
HEADINGS = ('title', 'Secondary-title', 'clock', 'mainbutton', 'info', 'font_b')


def apply(t):
    t = Path(t)
    if not (t / 'themes/styles/Dark.xml').is_file(): raise SystemExit(f'{t} is not an OrangeFox R12.1 theme')
    dark = t / 'themes/styles/Dark.xml'
    dark.write_text(recolour(dark.read_text(), STYLE))
    for f in [*t.glob('pages/**/*.xml'), *t.glob('resources/*.xml'), t / 'themes/accent.xml', *t.glob('themes/styles/*.xml')]:
        s = f.read_text(); n = recolour(s, ACCENT)
        if n != s: f.write_text(n)
    (t / 'themes/style.xml').write_text(dark.read_text())
    for name, body in shapes().items(): (t / f'images/SVG/{name}.svg').write_text(body)
    (t / 'splash.xml').write_text(SPLASH)
    (t / 'fonts').mkdir(exist_ok=True)
    src = Path(m.__file__).parent / 'font'
    shutil.copy(src / 'KodeMono-Bold.ttf', t / 'fonts'); shutil.copy(src / 'OFL.txt', t / 'fonts/KodeMono_OFL.txt')
    font = t / 'themes/font.xml'; s = font.read_text()
    for h in HEADINGS: s = re.sub(rf'(<font name="{h}" filename=")[^"]+', r'\g<1>KodeMono-Bold.ttf', s)
    font.write_text(s)


if __name__ == '__main__':
    if len(sys.argv) == 2: apply(sys.argv[1])
    elif len(sys.argv) == 3:
        out = Path(sys.argv[2]); t = out / 'twres'
        if t.exists(): raise SystemExit(f'{t} already exists')
        shutil.copytree(sys.argv[1], t); apply(t); (out / '.theme').mkdir(exist_ok=True)
        for f in ('style.xml', 'accent.xml'): shutil.copy(t / 'themes' / f, out / '.theme')
        print('wrote', t, 'and', out / '.theme')
    else: raise SystemExit(__doc__)
