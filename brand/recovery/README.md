# POX look for OrangeFox R12.1 (begonia)

Navy surfaces, mint accent, the POX mark as splash and logo, cut-corner checkboxes and radios, Kode Mono headings.
The splash is placed to match the boot picture in `logo.bin`.

**In a build (everything):** after syncing the sources and before building, run

    python3 brand/recovery/build.py <source>/bootable/recovery/gui/theme/portrait_hdpi

**Colours only, no new build:** `build.py THEME_DIR OUT`, then copy `OUT/.theme/` into OrangeFox's settings folder.

OrangeFox's own files are not kept here; the script changes your copy. Its credits page is left as it is.
Not yet tried on a phone.
