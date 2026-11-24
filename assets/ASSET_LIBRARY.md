# Nerdlyy Asset Library

The complete original asset ecosystem for the Nerdlyy universal AI teaching platform.
Every asset in this library is **originally created, procedurally generated for Nerdlyy**,
validated, and catalogued in a machine-readable manifest.

- **Total unique assets:** 1,100
- **Manifest:** [`ASSET_MANIFEST.json`](ASSET_MANIFEST.json) (schema `nerdlyy.asset-manifest/1.0`)
- **License:** Nerdlyy Original Asset License — see [`ASSET_LICENSES.md`](ASSET_LICENSES.md)

---

## What is in the library

| Category | Count | Formats | Purpose |
|---|---:|---|---|
| `icons/` | 250 | SVG | UI iconography on a consistent 24-grid stroke system |
| `illustrations/` | 100 | SVG | Scene illustrations for landing, onboarding, states, AI assistant |
| `backgrounds/` | 75 | SVG | Light/dark surfaces, geometric + educational patterns, gradients |
| `motion/` | 150 | JSON | Motion presets (duration / easing / spring configs) for the UI |
| `animations/` | 100 | 70 Lottie JSON + 30 SMIL SVG | Animated illustrations and loaders |
| `audio/` | 100 | WAV + OGG | Original UI sound effects and teacher cues |
| `educational/` | 150 | SVG | Reusable teaching primitives: math, graphs, physics, chemistry, … |
| `vfx/` | 100 | SVG + JSON | Particle, highlight, progress and transition effects |
| `models3d/` | 75 | GLB | Lightweight 3D models (glTF binary) |
| **Total** | **1,100** | | |

Every category also has per-asset metadata in the manifest: id, name, subcategory,
description, tags, dimensions, license, provenance, recommended usage and status.

---

## Directory layout

```
assets/
  ASSET_LIBRARY.md            ← this file
  ASSET_MANIFEST.json         ← machine-readable catalogue of all 1,100 assets
  ASSET_TAXONOMY.md           ← full category / subcategory breakdown
  ASSET_LICENSES.md           ← license and provenance statement
  ASSET_PIPELINE.md           ← how assets are produced, validated and approved
  ASSET_INTEGRATION_GUIDE.md  ← how the Nerdlyy app consumes these assets
  ASSET_AUDIT_REPORT.md       ← final QA results and production-readiness
  ASSET_TAXONOMY.md

  icons/ui/*.svg                        ← all 250 icons (subcategory recorded in metadata)
  illustrations/<subcategory>/*.svg
  backgrounds/<subcategory>/*.svg
  motion/presets/*.json
  animations/{lottie,svg}/...           ← Lottie JSON + SMIL SVG
  audio/{wav,ogg}/*.wav + *.ogg         ← WAV masters + OGG delivery twins
  educational/<subject>/*.svg
  vfx/<subcategory>/*.svg (+ .json for transitions)
  models3d/{glb,source}/...             ← GLB models (+ source README; editable
                                           procedural source: source/generators/gen_models3d.py)

  branding/nerdlyy/           ← OFFICIAL branding (read-only source of truth)
  previews/
    contact-sheets/           ← one PNG overview sheet per visual category
    gallery/                  ← local preview gallery (open gallery.html)
  source/
    generators/               ← Python procedural generators (brand.py + per-category)
    tools/                    ← pipeline tooling (manifest, contact sheets, validation)
    _meta/                    ← per-category metadata fragments feeding the manifest
```

The conceptual `library/` nesting was intentionally **flattened to match the existing
project convention** (`assets/<category>/<subcategory>/…`). The official branding
directory was left untouched.

---

## Identifier scheme

Stable, unique ids across the whole library; the prefix follows the category:

| Category | Id prefix | Example |
|---|---|---|
| icons | `icon-` | `icon-dashboard` |
| backgrounds | `background-` | `background-zigzag-lines` |
| illustrations | `illustration-` | `illustration-worked-example` |
| educational | `edu-` | `edu-graph-pie-subjects` |
| vfx | `vfx-` | `vfx-transition-wipe-left` |
| animations | `nerdlyy-anim-` | `nerdlyy-anim-ai-thinking` |
| motion | `nerdlyy-motion-` | `nerdlyy-motion-button-arrow-nudge` |
| audio | `nerdlyy-sfx-` | `nerdlyy-sfx-click-soft` |
| models3d | `nerdlyy-3d-` | `nerdlyy-3d-abacus` |

Ids never change once an asset is approved. New versions of an asset keep the id and
bump `version` in metadata.

---

## Quick start for developers

```python
import json
m = json.load(open("assets/ASSET_MANIFEST.json"))

# find icons tagged "dashboard"
hits = [a for a in m["assets"]
        if a["category"] == "icons" and "dashboard" in a["tags"]]

for a in hits:
    print(a["id"], a["path"], a["dimensions"])
```

```html
<!-- inline an icon (SVG, 24-grid, currentColor-compatible) -->
<img src="/assets/icons/navigation/nerdlyy-icon-nav-dashboard.svg" alt="" width="24" height="24">

<!-- play an audio effect (each WAV has a pre-compressed OGG twin) -->
<audio src="/assets/audio/click-selection/nerdlyy-audio-click-soft.ogg" preload="none">
```

See [`ASSET_INTEGRATION_GUIDE.md`](ASSET_INTEGRATION_GUIDE.md) for motion presets,
Lottie loading, 3D `<model-viewer>` usage, reduced-motion rules and caching.

---

## Preview gallery

Open `previews/gallery/gallery.html` in a browser (a static local server is enough):

```bash
cd assets && python3 -m http.server 8080
# → http://localhost:8080/previews/gallery/gallery.html
```

The gallery lets you browse categories, search by name/tag, preview SVGs on a
transparency checkerboard, play audio, watch SMIL/Lottie animations, inspect 3D
models and read full metadata with the source path.

---

## Status of this library

All 1,100 assets are generated, validated (format signature, XML/JSON parse,
duplicate hash, path integrity) and registered in the manifest with
`status: "approved"`. Validation methodology and results are recorded in
[`ASSET_AUDIT_REPORT.md`](ASSET_AUDIT_REPORT.md).
