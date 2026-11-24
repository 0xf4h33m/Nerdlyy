"""Build ASSET_MANIFEST.json from the per-category metadata fragments.

Merges assets/source/_meta/*.json into one validated, searchable catalogue:
- verifies every referenced file exists on disk
- verifies asset ids are globally unique
- adds preview pointer (category contact sheet) and status
- emits totals per category / subcategory / format
"""

from __future__ import annotations

import datetime
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "generators"))
import brand  # noqa: E402

META_DIR = os.path.join(brand.ASSETS_ROOT, "source", "_meta")
OUT_PATH = os.path.join(brand.ASSETS_ROOT, "ASSET_MANIFEST.json")

# Contact-sheet naming produced by source/tools/build_contact_sheets.py
SHEET = {
    "icons": "previews/contact-sheets/icons.png",
    "illustrations": "previews/contact-sheets/illustrations.png",
    "backgrounds": "previews/contact-sheets/backgrounds.png",
    "educational": "previews/contact-sheets/educational.png",
    "vfx": "previews/contact-sheets/vfx.png",
    "animations": "previews/contact-sheets/animations-smil.png",
    "motion": None,   # JSON presets - no raster sheet; gallery renders config cards
    "audio": None,    # WAV/OGG - gallery plays audio directly
    "models3d": None, # GLB - gallery uses a 3D viewer
}


def main() -> int:
    fragments = sorted(glob.glob(os.path.join(META_DIR, "*.json")))
    all_records = []
    ids = {}
    missing = []
    categories = {}
    for frag in fragments:
        data = json.load(open(frag))
        cat = data["category"]
        recs = data["assets"]
        cat_entry = categories.setdefault(cat, {"count": 0, "subcategories": {}, "formats": {}})
        for r in recs:
            if r["id"] in ids:
                print(f"ERROR duplicate id: {r['id']} (also {ids[r['id']]})")
                return 1
            ids[r["id"]] = cat
            path = os.path.join(brand.ASSETS_ROOT, r["path"])
            if not os.path.exists(path):
                missing.append(r["path"])
            extra = [r[k] for k in ("ogg_path", "json_path") if r.get(k)]
            for e in extra:
                if not os.path.exists(os.path.join(brand.ASSETS_ROOT, e)):
                    missing.append(e)
            cat_entry["count"] += 1
            cat_entry["subcategories"][r.get("subcategory", "-")] = \
                cat_entry["subcategories"].get(r.get("subcategory", "-"), 0) + 1
            cat_entry["formats"][r["format"]] = cat_entry["formats"].get(r["format"], 0) + 1
            rec = dict(r)
            rec["status"] = "approved"
            sheet = SHEET.get(cat)
            if sheet:
                rec["preview"] = sheet
            all_records.append(rec)
    if missing:
        print(f"ERROR missing files: {len(missing)}")
        for m in missing[:20]:
            print("  ", m)
        return 1

    all_records.sort(key=lambda r: r["id"])
    manifest = {
        "schema": "nerdlyy.asset-manifest/1.0",
        "generated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "library": "Nerdlyy Original Asset Library",
        "license": "Nerdlyy Original Asset License (NOA-1.0)",
        "counts": {
            "total_assets": len(all_records),
            "by_category": {k: v["count"] for k, v in sorted(categories.items())},
            "by_format": {},
        },
        "categories": {
            k: {"count": v["count"], "subcategories": v["subcategories"], "formats": v["formats"]}
            for k, v in sorted(categories.items())
        },
        "assets": all_records,
    }
    fmt_totals = {}
    for k, v in categories.items():
        for f, n in v["formats"].items():
            fmt_totals[f] = fmt_totals.get(f, 0) + n
    manifest["counts"]["by_format"] = dict(sorted(fmt_totals.items()))

    brand.write_asset(OUT_PATH, json.dumps(manifest, indent=2) + "\n")
    print(f"manifest written: {OUT_PATH}")
    print("assets:", len(all_records))
    print("by_category:", manifest["counts"]["by_category"])
    print("by_format:", manifest["counts"]["by_format"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
