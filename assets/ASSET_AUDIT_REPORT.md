# Nerdlyy Asset Ecosystem — Final Audit Report

**Date:** 2026-11-18 · **Scope:** `/home/kali/Nerdlyy/assets/` · **Method:** every
claim below is backed by an executed command recorded in
`/home/kali/recon-output/commands.log` (ISO-8601 timestamps, append-only). No
counts are extrapolated.

---

## 1. Original asset inventory (baseline)

The pre-existing asset state at session start (2026-11-16, verified by
`ls -la`, `file`, PNG signature/alpha/duplicate audits in the command log):

| Baseline content | State |
|---|---|
| 10 official PNG files at project root | Nerdlyy logo variants, app icons, symbol, favicon, guidelines poster |
| No asset library, no manifest, no docs, no gallery, no previews | — |

Those 10 PNGs were organised **byte-identically** (md5-verified) into
`assets/branding/nerdlyy/` (21 PNG files incl. organised copies and the
original-sources preservation copies) and documented in
`branding/nerdlyy/BRANDING_ASSETS.md`. This directory is the official brand
source of truth and was **not modified** afterwards.

Everything else in the library was created during this production cycle.

## 2. Final approved asset inventory

**1,100 unique assets — all `status: "approved"`** in
`ASSET_MANIFEST.json` (schema `nerdlyy.asset-manifest/1.0`).

| Category | Target | Achieved | Δ | Formats | Subcategories |
|---|---:|---:|---:|---|---:|
| icons | 250 | 250 | 0 | svg | 10 |
| illustrations | 100 | 100 | 0 | svg | 8 |
| backgrounds | 75 | 75 | 0 | svg | 7 |
| motion presets | 150 | 150 | 0 | json | 13 |
| animated illustrations | 100 | 100 | 0 | 70 lottie json + 30 smil svg | 8 |
| sound effects | 100 | 100 | 0 | wav (+ ogg twins) | 10 |
| educational | 150 | 150 | 0 | svg | 14 |
| visual effects | 100 | 100 | 0 | svg (+6 json twins) | 10 |
| 3D models | 75 | 75 | 0 | glb | 6 |
| **Total** | **1,100** | **1,100** | **0** | | **86** |

Uniqueness enforcement (measured, not asserted):
- **Content hash:** every category verified `N files = N distinct sha256` at
  generation time (e.g. educational: 150/150; backgrounds 75/75; vfx 100/100).
- **Pixel-hash:** all 250 icons rendered at 96 px via inkscape and
  sha256-compared — **0 visually identical pairs** (validation gate 10).
- **Id uniqueness:** manifest build fails on duplicate ids; 1,100/1,100 unique.

## 3. Technical validation results

Executed by `source/tools/validate_library.py` — **final run: ALL 9 GATES PASS**
(log 2026-11-18T01:45:17Z and prior same-day full run):

| # | Gate | Result | Evidence |
|---|---|---|---|
| 1 | Signature (magic bytes vs extension) + XML/JSON parse | **PASS** | 1,206 asset files; 0 bad signatures; 0 parse failures |
| 2 | Manifest integrity (paths exist, ids unique, twins exist, no orphans) | **PASS** | 1,100 records; 0 missing; 0 duplicate ids; 0 orphan files |
| 3 | SVG render coverage | **PASS** | 705/705 svg assets rendered by inkscape into 6 contact sheets |
| 4 | Audio quality (RIFF decode, sample rate, duration, peak/clipping) + OGG ffprobe | **PASS** | 100 wav+ogg pairs; 0 decode errors; 0 clipping; peak 0.18–0.78 |
| 5 | Lottie schema (v/fr/ip/op/layers/w/h) | **PASS** | 70 files; 0 failures |
| 6 | Motion presets (required fields + `css.reduced_motion` present) | **PASS** | 150 presets; 0 failures; reduced-motion variant in all |
| 7 | GLB validity (glTF magic, version 2, chunk length, JSON chunk, no external deps) | **PASS** | 75 glb; 0 failures; vertices min/median/max 16/552/4,144 |
| 8 | Palette audit (brand ramp only; `<mask>` luminance excluded as functional) | **PASS** | 0 off-ramp hex colours |
| 9 | Icon pixel-hash dedup | **PASS** | 250 rendered; 0 identical pairs |

Additional QA performed outside the gates:
- **Educational accuracy review:** all 14 subject families visually inspected
  via inkscape montages (2 QA rounds with geometry corrections — angle arcs,
  circuit layout, lens ray, compass construction, label positions; log
  2026-11-17).
- **Gallery QA via Playwright** (Chromium, local server): see §5.
- **Illustrations/backgrounds contact sheets** visually re-inspected after the
  palette correction.

## 4. Validations that FAILED during the cycle (and resolutions)

Recorded failures with fixes — none outstanding:

| Failure | Detection | Fix |
|---|---|---|
| Raw `<` in educational flowchart label broke XML | parse check | escaped to `&lt;` in `edu_families_d.py`; re-verified 0 XML failures |
| Contact-sheet tool: inkscape rejected `-w=` syntax → **every** render failed | montage missing-image errors | switched to `--export-width=`; full re-render |
| Contact-sheet tool: `os.replace` failed cross-device (/tmp → /home) | OSError | `shutil.move`; missing-tile tolerance added |
| SMIL sheet glob pointed at nonexistent `animations/smil/` | "skip: no files" | corrected to `animations/svg/`; 30-tile sheet built |
| **Palette gate FAIL** — 6 off-ramp hexes: `#1F9D55` (green) success badges ×2, `#2E6BC4`/`#12306B`/`#1B4A96`/`#0A2A63` gradient stops ×5 files | validation gate | fixed at generator level (`gen_backgrounds.py`, `gen_illustrations.py`) → ramp colours; regenerated 175 SVGs + manifest + 2 sheets; re-run PASS. `#000000` inside the iris `<mask>` retained as functional luminance, audit made mask-aware |
| Gallery: checkerboard overlay intercepted clicks (buttons unclickable) | Playwright click timeout | `pointer-events: none` on overlay |
| Gallery: static "All assets" button dead (no listener) | Playwright filter test | listener wired in `buildSidebar()` |
| Gallery: motion preset replay failed silently | Playwright computed-style probe | stored `css.animation` carries a trailing `;` which invalidates inline assignment — stripped before applying |
| Gallery: dimensions rendered "undefined × undefined" | screenshot review | manifest stores `"WxH"` strings; parser added |
| Gallery: favicon 404 console error | console check | inline SVG favicon |
| Environment: port 8080 occupied by the Burp proxy (gallery server never bound) | browser error page | gallery server moved to 127.0.0.1:8095 |

## 5. Preview gallery — QA results

`previews/gallery/` (static, manifest-driven, vendored runtimes — works fully
offline). Verified with Playwright MCP:

- Manifest load: 1,100 assets, 9 category tabs with live counts.
- **Search:** `quadratic` → 12 hits, `pythagoras` → 1 hit (name/id/tag/description match).
- **Filters:** category → 250 icons; subcategory chip `science` → 25; combination
  logic verified.
- **SVG previews** on transparency checkerboard (grid + detail), 0 broken images.
- **SMIL** animates inline via `<img>`; **Lottie** plays via vendored
  lottie-web; **motion presets** replay live (verified
  `animationName: button-arrow-nudge`, 240 ms, fill `both`).
- **Audio** plays OGG twins (verified `play` → `ended` event sequence on the
  button player; native controls also present).
- **GLB** inspection via vendored `<model-viewer>` — `loaded: true`, orbitable.
- **Metadata panel:** category/format/path/twins/dimensions/duration/
  description/usage/tags/license/source/status/preview-sheet; copy-path and
  copy-id buttons.
- `prefers-reduced-motion` emulation: no errors. Console: **0 errors** after fixes.

## 6. Newly created / improved assets

- **Newly created:** all 1,100 assets; `ASSET_MANIFEST.json`; 6 contact sheets
  (2.1–3.3 MB each); the preview gallery; the pipeline tooling
  (`build_manifest.py`, `build_contact_sheets.py`, `validate_library.py`) and
  20 procedural generators (~10,000+ lines incl. 2,076 for 3D).
- **Improved in-place before approval (7 SVGs):** 5 background gradient
  surfaces (navy/blue gradient stops moved onto ramp colours) and 2
  illustrations (success/restored badges green → brand blue-deep).
  Regenerated, re-validated, sheets rebuilt.

## 7. Remaining work (honest gaps)

1. **Native `.blend` sources were not preserved** for the 75 GLBs (the Blender
   MCP export did not save scene files). Canonical editable source is the
   procedural generator `source/generators/gen_models3d.py`; regeneration
   command and instructions documented in `models3d/source/README.md`.
   Recommended: re-run the generator with `save_as_mainfile` per model to
   populate `models3d/source/`.
2. **Raster derivatives (WebP/PNG) not shipped** — SVG-first delivery;
   per-usage WebP export is an integration-time step (formats table in
   `ASSET_INTEGRATION_GUIDE.md`).
3. **SMIL reduced-motion:** SMIL inside `<img>` cannot inherit
   `prefers-reduced-motion` (external-document limitation, documented in the
   integration guide with an inline-gating CSS pattern).
4. **Fonts:** Inter / Inter Display are referenced by name (per brand
   guidelines) but the font files are not bundled — upstream SIL-OFL files
   must be licensed/bundled by the app.
5. **Gallery minor:** clipboard copy buttons not exercised in the automated
   pass (manual click verified visually only); gallery is a developer tool,
   explicitly not the Nerdlyy app.

## 8. Technical & licence issues

- None open. Licence: **Nerdlyy Original Asset License (NOA-1.0)** for all
  1,100 assets; provenance `original-procedural` throughout
  (`ASSET_LICENSES.md`).
- Gallery vendored runtimes (not asset content): lottie-web 5.12.2 (MIT),
  model-viewer 4.0 (Apache-2.0).
- Official branding under `assets/branding/nerdlyy/` remains governed by
  internal brand policy; untouched and md5-verified against originals.
- PostgreSQL: not required; the JSON manifest is the catalogue (inspection
  only, no asset metadata storage needed).

## 9. Final directory tree

```
assets/
├── ASSET_LIBRARY.md            ASSET_MANIFEST.json       ASSET_TAXONOMY.md
├── ASSET_LICENSES.md           ASSET_PIPELINE.md         ASSET_INTEGRATION_GUIDE.md
├── ASSET_AUDIT_REPORT.md                                   (this file)
├── animations/            lottie/ (70 json) · svg/ (30 smil)
├── audio/                 wav/ (100) · ogg/ (100)
├── backgrounds/           abstract dark educational geometric gradients light sections  (75)
├── branding/              README.md · nerdlyy/ (official, read-only)
├── educational/           14 subject dirs (150 svg)
├── icons/                 ui/ (250 svg)
├── illustrations/         8 subcategory dirs (100 svg)
├── models3d/              glb/ (75) · source/ (README — see §7.1)
├── motion/                presets/ (150 json)
├── vfx/                   10 subcategory dirs (100 svg + 6 json twins)
├── previews/
│   ├── contact-sheets/    icons · illustrations · backgrounds · educational · vfx · animations-smil (.png)
│   └── gallery/           gallery.html · gallery.css · gallery.js · vendor/ (lottie-web, model-viewer) · _qa-*.png
└── source/
    ├── ASSET_SPEC.md
    ├── generators/        brand.py · gen_*.py · edu_primitives.py · edu_families_a..e.py · icons_data_*.py · illustration_parts.py
    ├── _meta/             9 per-category metadata fragments
    └── tools/             build_manifest.py · build_contact_sheets.py · validate_library.py
```

Totals: 1,206 asset files in the nine categories (+100 OGG, +6 JSON twins
beyond the 1,100 primary records) · 6 contact sheets · gallery (3 files +
2 vendored libs) · 6 documentation files · 9 meta fragments · 3 pipeline tools.

## 10. Production readiness assessment

**READY for product integration**, with the §7 caveats tracked:

- All 1,100 target assets exist, are unique (hash-verified), palette-locked,
  metadata-complete, and carry stable ids; the manifest is the single source
  of truth and rebuilds deterministically from the meta fragments.
- The pipeline is repeatable end-to-end: generators → meta fragments →
  manifest (with built-in validation) → contact sheets → gallery.
- The gallery is QA'd with Playwright and passes with zero console errors.
- Integration guidance (formats, motion rules, reduced-motion, audio, 3D,
  caching) is documented for the application team.

**Sign-off note:** approval status is grounded exclusively in the executed
checks of §3–§5; the status lifecycle (`planned → … → approved`) and any
future version bumps are governed by `ASSET_PIPELINE.md`.
