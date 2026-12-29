# POX boot experience (begonia)

Everything a Redmi Note 8 Pro shows before the lock screen, drawn from the POX mark.

- **Awake is navy**: boot picture, fastboot, error screen, boot animation.
- **Asleep is black**: all charging screens. Three bars fill up; at 100% the last one opens into the O.
- The first frame of `bootanimation.zip` is the boot picture in `logo.bin`, pixel for pixel, so the hand-over has no jump.

```sh
adb exec-out su -c 'cat /dev/block/by-name/logo' > stock.bin      # keep this: it is your way back
python3 build.py --logo-bin stock.bin --out out                   # needs python3-cairo and Pillow
python3 check.py stock.bin out
```

| File | Goes to |
|---|---|
| `logo.bin` | `fastboot flash logo logo.bin`. Unlocked bootloader only: the certificates no longer match the pictures. |
| `bootanimation.zip`, `shutdownanimation.zip` | `/product/media/` in the ROM image |
| `bootanimation-poxhub.zip` | Installing through POX Hub, which only accepts an interruptible loop |

`logo.bin` is not kept here because it is built from your own phone's partition. Font: Kode Mono, SIL OFL 1.1.
