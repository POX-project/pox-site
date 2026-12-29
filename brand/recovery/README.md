# POX Recovery 0.1

The interface of POX Recovery, based on OrangeFox (12.1 and 16.0 branches). These scripts change an OrangeFox source tree; OrangeFox's own files are not kept here.

- **Home**: battery, free space, and the things people open a recovery for. *Install* lists only ZIP and IMG files.
- **Five tabs**: Home, Files, Backups, Wipe, Menu.
- **Files**: solid icons, one colour per kind. Mint folders and images to flash, coral for what installs, white for documents.
- **Results**: the log on a card, with a green or red badge.
- **About**: POX Project, methylphetamine and txorav with their GitHub profiles, then OrangeFox's own people and credits.
- The splash is the boot picture in `logo.bin`, in the same place, so power on to recovery has no jump.

**In a build**, after syncing the sources:

    python3 brand/recovery/build.py <source>/bootable/recovery/gui/theme/portrait_hdpi [--kernel 7.4.0]

This also makes the recovery draw cut corners (`gui/resources.cpp`). With `--kernel`, Home shows that version instead of the CPU temperature.

**Colours only, no new build:** `build.py THEME_DIR OUT`, then copy `OUT/.theme/` into OrangeFox's settings folder.

| File | |
|---|---|
| `build.py` | Colours, shapes, name, fonts, splash |
| `pages.py` | Home, tabs, file icons, results, About. The version number is here |
| `assets/` | Pictures, made by `assets.py` and `art.py` |
| `preview.py` | Draws pages on the computer: `preview.py THEME_DIR out.png pox_home filemanagerlist about` |
| `check.py` | Finds broken references: `check.py CHANGED_THEME ORIGINAL_THEME` |

Not yet tried on a phone.
