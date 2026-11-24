# Nerdlyy Asset Licenses & Provenance

## 1. License

**All 1,100 assets in this library are licensed under the
Nerdlyy Original Asset License (NOA-1.0).**

Procedurally generated for Nerdlyy, they are **original works** with no
third-party derivation.

```text
Nerdlyy Original Asset License (NOA-1.0)

Copyright © 2026 Nerdlyy

1. GRANT
   Nerdlyy grants its team and authorized contractors an irrevocable,
   worldwide, royalty-free right to use, reproduce, modify, adapt,
   publish, distribute and integrate these assets into Nerdlyy products,
   documentation, marketing and derivative works, without limitation
   by format, medium or number of copies.

2. ORIGINALITY & PROVENANCE
   All assets are originally created for Nerdlyy via procedural
   generation pipelines documented in ASSET_PIPELINE.md. No asset
   incorporates third-party copyrighted artwork, sample libraries,
   commercial icon packs or proprietary animations.

3. ATTRIBUTION
   Attribution in the asset manifest ("author", "source" fields) is the
   authoritative provenance record and must be preserved when assets
   are redistributed within Nerdlyy materials.

4. THIRD-PARTY TOOLS
   Assets were produced using open-source tooling only: Python,
   Inkscape, ImageMagick, Blender. Tool licenses do not restrict the
   license of generated output data.

5. NO WARRANTY
   Assets are provided "as is", without warranty of any kind.
```

## 2. Provenance summary

| Field | Value (all assets) |
|---|---|
| `source` | `original-procedural` |
| `author` | `Nerdlyy Asset Pipeline` |
| `license` | `NOA-1.0` |
| `version` | `1` |

### Production methods by category

| Category | Method |
|---|---|
| icons | Python SVG generation (`source/generators/gen_icons.py` family) |
| illustrations | Python SVG generation, brand-ramp locked |
| backgrounds | Python SVG generation (pattern/gradient engines) |
| motion | JSON preset authoring via generator scripts |
| animations (Lottie) | Python Lottie JSON emission |
| animations (SMIL) | Python SVG generation with SMIL timing elements |
| audio | Procedural synthesis (Python → WAV; OGG via ffmpeg) |
| educational | Python SVG generation (`edu_primitives.py` + family modules) |
| vfx | Python SVG generation (+ JSON transition twins) |
| models3d | Blender 5.x (MCP-driven, procedural scenes) → GLB export |

### Third-party runtime dependencies (not asset content)

The following open-source libraries may be used to *consume* assets and are
documented in `ASSET_INTEGRATION_GUIDE.md`; they are not embedded in the assets:

- **lottie-web** (MIT) — Lottie playback
- **model-viewer / three.js** (Apache-2.0 / MIT) — GLB preview
- **ffmpeg / oggenc** (GPL/LGPL) — was used to transcode WAV→OGG (transformation of our own content)

## 3. Official branding (separate status)

Files under `assets/branding/nerdlyy/` are the **official Nerdlyy brand assets**
and are governed by Nerdlyy's internal brand policy, not by NOA-1.0. They are
referenced (not duplicated) by this library and were **not modified** during
library production. See `branding/nerdlyy/BRANDING_ASSETS.md`.

## 4. Verification statement

- No asset reproduces a commercial icon pack, stock illustration, sample
  library or proprietary animation.
- Audio was synthesized from mathematical waveforms; nothing was sampled from
  external recordings.
- Fonts referenced by name (Inter, Inter Display) are used as typography
  references; the font files themselves are subject to their own upstream
  license (SIL OFL) and are not redistributed inside this library.
