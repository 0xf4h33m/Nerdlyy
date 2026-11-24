"""Render contact sheets (montage grids) for the visual asset categories.

One sheet per category, written to previews/contact-sheets/<category>.png.
Categories without raster previews (motion JSON, audio, 3D GLB) are skipped -
the preview gallery renders those natively instead.

Uses inkscape for SVG -> PNG and ImageMagick montage for tiling.
"""

from __future__ import annotations

import glob
import math
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", ".."))
SHEETS = os.path.join(ASSETS, "previews", "contact-sheets")
TMP = os.path.abspath(os.path.join(os.environ.get("TMPDIR", "/tmp"), "opencode", "csheets"))

# category -> (glob pattern, tile render width, columns)
PLAN = {
    "icons": ("icons/*/*.svg", 96, 10),
    "illustrations": ("illustrations/*/*.svg", 160, 10),
    "backgrounds": ("backgrounds/*/*.svg", 160, 10),
    "educational": ("educational/*/*.svg", 200, 10),
    "vfx": ("vfx/*/*.svg", 200, 10),
    "animations-smil": ("animations/svg/*.svg", 200, 10),
}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"WARN {' '.join(cmd[:2])}: {r.stderr.strip()[:200]}")


def main() -> int:
    os.makedirs(SHEETS, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    only = sys.argv[1:] or list(PLAN)
    for cat in only:
        pattern, width, cols = PLAN[cat]
        files = sorted(glob.glob(os.path.join(ASSETS, pattern)))
        if not files:
            print(f"skip {cat}: no files")
            continue
        cat_tmp = os.path.join(TMP, cat)
        os.makedirs(cat_tmp, exist_ok=True)
        pngs = []
        failed = []
        for f in files:
            out = os.path.join(cat_tmp, os.path.basename(f) + ".png")
            if not os.path.exists(out):
                run(["inkscape", f, "--export-type=png", f"--export-filename={out}",
                     f"--export-width={width}"])
            if os.path.exists(out):
                pngs.append(out)
            else:
                failed.append(f)
        if failed:
            print(f"note {cat}: {len(failed)} of {len(files)} tiles failed to render")
        rows = max(1, math.ceil(len(pngs) / cols))
        sheet = os.path.join(SHEETS, f"{cat}.png")
        geo = f"{width + 8}x{width + 8}+4+4"
        # montage in chunks to keep the command line short
        mids = []
        chunk = 100
        for i in range(0, len(pngs), chunk):
            part = os.path.join(cat_tmp, f"_part{i}.png")
            run(["montage"] + pngs[i:i + chunk] + ["-tile", f"{cols}x", "-geometry", geo,
                                                   "-background", "#e9edf5", part])
            mids.append(part)
        if len(mids) == 1:
            shutil.move(mids[0], sheet)
        else:
            run(["montage"] + mids + ["-tile", "1x", "-geometry", "+0+0",
                                      "-background", "#e9edf5", sheet])
            for m in mids:
                if os.path.exists(m) and m != sheet:
                    os.remove(m)
        print(f"sheet {cat}: {len(pngs)} tiles -> {sheet}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
