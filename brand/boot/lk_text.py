#!/usr/bin/env python3
"""Put the POX wording into a copy of begonia's bootloader (lk): the fastboot, download and boot-menu lines.

  lk_text.py LK_DUMP OUT      reads your own dump, writes a new file. It never talks to a phone.

DANGER: a bad lk stops the phone before fastboot, and only a service cable or test point brings it back. Keep the dump.
Do not flash the result unless you can recover from that. Only text changes: same addresses, same file size, and the
warnings about an unlocked or changed phone stay as they are. The bootloader draws these lines in its own font.
"""
import sys

MENU = (('Recovery    Mode', 'Recovery'), ('Fastboot    Mode', 'Fastboot'), ('Normal      Boot', 'Android'))
LINES = {' => FASTBOOT mode...\n': 'POX / Fastboot\n', ' => Downloading...\n': 'POX / Receiving\n',
         'Select Boot Mode:\n[VOLUME_UP to select.  VOLUME_DOWN is OK.]\n\n': 'POX / Start\nVolume up: next    Volume down: start\n\n',
         **{f'[{old}]         <<==\n': f'  > {new}\n' for old, new in MENU}, **{f'[{old}]             \n': f'    {new}\n' for old, new in MENU}}
KAERU = {' => %s mode...\n': 'POX / %s\n', ' => %s mode%s\n': 'POX / %s%s\n'}      # only in a bootloader patched with kaeru


def patch(data):
    out, done = bytearray(data), []
    for table, needed in ((LINES, True), (KAERU, False)):
        for old, new in table.items():
            a, b = old.encode() + b'\0', new.encode() + b'\0'; n = data.count(a)
            if n == 0 and not needed: continue
            if n != 1: raise SystemExit(f'{old!r} is there {n} times, expected once. This is not the lk this tool knows, nothing written.')
            if len(b) > len(a) or old.count('%s') != new.count('%s'): raise SystemExit(f'{new!r} does not fit')
            # The menu pads short names with spaces, so moving the marker wipes the longer line under it.
            if old.startswith('['): b = new.rstrip('\n').ljust(len(old) - 1).encode() + b'\n\0'
            at = data.index(a); out[at:at + len(a)] = b.ljust(len(a), b'\0'); done.append((at, new))
    return bytes(out), done


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] == sys.argv[2]: raise SystemExit(__doc__)
    data = open(sys.argv[1], 'rb').read()
    if data[:4] != b'\x88\x16\x88\x58': raise SystemExit('not a MediaTek image')
    out, done = patch(data); assert len(out) == len(data)
    open(sys.argv[2], 'wb').write(out)
    for at, new in sorted(done): print(hex(at), repr(new))
    print(f'{sys.argv[2]}: {sum(x != y for x, y in zip(data, out))} of {len(data)} bytes changed. Read the DANGER note in this file before you flash it.')
