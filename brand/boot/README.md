# POX boot experience (begonia)

Everything a Redmi Note 8 Pro shows before the lock screen, drawn from the POX mark.

- **Awake is navy**: boot picture, fastboot, error screen, boot animation.
- **Asleep is black**: all charging screens. Three bars fill up; at 100% the last one opens into the O.
- The first frame of `bootanimation.zip` is the boot picture in `logo.bin`, pixel for pixel, so the hand-over has no jump.

```sh
adb exec-out su -c 'cat /dev/block/by-name/logo' > stock.bin      # keep this: it is your way back
pip install -r requirements.txt                                   # and a GPU: the mark is rendered in 3D
python3 build.py --logo-bin stock.bin --out out
python3 check.py stock.bin out
```

| File | Goes to |
|---|---|
| `logo.bin` | `fastboot flash logo logo.bin`. Unlocked bootloader only: the certificates no longer match the pictures. |
| `bootanimation.zip`, `shutdownanimation.zip` | `/product/media/` in the ROM image |
| `bootanimation-poxhub.zip` | Installing through POX Hub, which only accepts an interruptible loop. From the ready-made one: `build.py --hub out/bootanimation.zip` |

`studio.py` renders the mark (light, bevels, glow), `motion.py` moves it, `screens.py` draws the 60 bootloader pictures.

**Fastboot text.** `lk_text.py` changes the words the bootloader itself prints, in a copy of your own `lk` dump. Nothing here flashes it, and it has not been tried on a phone: a bad `lk` stops the phone before fastboot. Read the note at the top of the file first.

`preview.mp4` shows the start-up and shutdown animations. The zips are not kept here (24 MB); `logo.bin` is not either, because it is built from your own phone's partition. Font: Kode Mono, SIL OFL 1.1.
