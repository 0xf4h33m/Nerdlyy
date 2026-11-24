# Nerdlyy Asset Pipeline

The repeatable production pipeline for the Nerdlyy asset library: how assets go
from specification to approved, catalogued, previewable state.

```
REQUIREMENTS → ASSET SPECIFICATION → SOURCE CREATION → FORMAT CONVERSION/EXPORT
    → METADATA GENERATION → AUTOMATED VALIDATION → VISUAL/AUDIO INSPECTION
    → QUALITY APPROVAL → MANIFEST REGISTRATION → PREVIEW GALLERY → INTEGRATION
```

---

## 1. Stage definitions

| Stage | What happens | Where |
|---|---|---|
| Requirements | Category targets + gap analysis against product needs | `ASSET_TAXONOMY.md` |
| Specification | Naming, palette, format, grid, accessibility rules | `source/generators/brand.py` |
| Source creation | Procedural Python generators / Blender scenes | `source/generators/`, Blender MCP |
| Format conversion | SVG masters; WAV→OGG; Blender→GLB | generators + ffmpeg |
| Metadata generation | Per-asset JSON records written to fragments | `source/_meta/<category>.json` |
| Automated validation | Signature/format/XML/JSON/duplicate/path checks | pipeline tooling (§4) |
| Visual/audio inspection | Contact sheets, montage spot-QA, playback tests | `previews/contact-sheets/` |
| Quality approval | Status set to `approved` only after checks pass | manifest `status` field |
| Manifest registration | Merge fragments into the master manifest | `source/tools/build_manifest.py` |
| Preview gallery | Local HTML gallery for developers | `previews/gallery/` |

## 2. Source layout

```
source/
  generators/
    brand.py               # palette, fonts, geometry helpers, svg_document(),
                           # write_meta(), asset_id() — single source of truth
    gen_icons.py           # + icons_data_1..4.py (icon definitions)
    gen_illustrations.py   # + illustration_parts.py (reusable scene parts)
    gen_backgrounds.py
    gen_motion_presets.py
    gen_animations.py      # Lottie (70) + SMIL (30)
    gen_audio.py           # procedural synthesis → WAV; OGG transcode
    gen_vfx.py             # + JSON twins for transition effects
    gen_models3d.py        # Blender MCP driver (scene spec → GLB)
    gen_educational.py     # assembly entrypoint (150 assets)
    edu_primitives.py      # axes, arrows, labels, nodes, battery/bulb, …
    edu_families_a..e.py   # subject family builders (math … science)
  tools/
    build_manifest.py      # merges source/_meta/*.json → ASSET_MANIFEST.json
    build_contact_sheets.py# per-category PNG sheets via inkscape + montage
  _meta/
    icons.json … vfx.json  # 9 fragments: {"category": str, "assets": [records]}
```

**Rule:** metadata fragments are the *only* input to the manifest. Never hand-edit
`ASSET_MANIFEST.json` — regenerate it.

## 3. Rebuilding

```bash
cd assets/source/generators
python3 gen_icons.py            # regenerates icons/ + source/_meta/icons.json
python3 gen_educational.py      # regenerates educational/ + _meta/educational.json
# … one entry point per category

cd ../tools
python3 build_manifest.py       # rebuild ASSET_MANIFEST.json (validates paths/ids)
python3 build_contact_sheets.py # rebuild previews/contact-sheets/*.png
```

Generators are **idempotent**: reruns produce identical output for identical code.
Audio regeneration also re-runs the WAV→OGG transcode to keep twins in sync.

## 4. Validation gates

Every asset must pass before `status: approved`:

| Gate | Check | Applies to |
|---|---|---|
| Signature | File magic bytes match the extension | all files |
| Parse | SVG = valid XML; JSON parses; GLB = valid glTF binary | svg/json/glb |
| Path integrity | Every manifest `path` (+ `ogg_path`, `json_path`) exists | all |
| Uniqueness | Global id uniqueness + SHA-256 content dedup | all |
| Dimension | Declared dimensions match actual render | svg/png |
| Palette | Colours ⊆ brand ramp (`brand.py`) | svg |
| Audio | Valid stream, correct sample rate/duration, no clipping | wav/ogg |
| 3D | Valid GLB, sane scale/poly count | glb |
| Metadata completeness | All required fields non-empty | all |

Visual/audio spot inspection uses contact sheets and montage renders; playback
tests (audio, SMIL, Lottie, GLB) run against the preview gallery with Playwright.
Methodology and observed results are recorded in `ASSET_AUDIT_REPORT.md`.

## 5. Asset status lifecycle

```
planned → in_progress → generated → needs_review → approved
                                   → rejected    ↗ (fix & re-enter)
approved → deprecated (superseded; id retained, manifest notes the successor)
```

`approved` is set **only** after validation + inspection. Currently all 1,100
assets are `approved` (see audit report for the checks performed).

## 6. Adding new assets

1. Check the taxonomy for an existing home — no near-duplicates.
2. Add the asset to the correct generator (never hand-place files into a
   category without a metadata record).
3. Regenerate the category fragment.
4. Run `build_manifest.py` — duplicate-id or missing-path failures block the build.
5. Regenerate contact sheets for the category.
6. Add the asset to the gallery (automatic — the gallery reads the manifest).
7. Record the change in the audit report's change log.

## 7. Deprecation & versioning

- Ids are immutable. Improved versions keep the id and bump `version`.
- Deprecated assets stay in the manifest with `status: "deprecated"` and a
  `superseded_by` pointer, so integrations can migrate deliberately.
