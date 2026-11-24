# Nerdlyy — Branding Asset Inventory

Official branding asset library for the Nerdlyy project.
Location: `assets/branding/nerdlyy/` · Compiled: 2026-11-16

---

## 1. Asset inventory

| # | Final filename | Asset purpose | Actual format | Dimensions | Transparency | Organized location |
|---|---|---|---|---|---|---|
| 1 | `nerdlyy-logo-primary.png` | **Primary brand mark** — full-colour horizontal lockup (gradient sparkle + node-graph symbol beside the navy "Nerdlyy" wordmark). Default logo for light surfaces. | PNG (8-bit RGBA, non-interlaced) | 2172 × 724 | Transparent (true alpha, 0–255) | `logos/primary/` |
| 2 | `nerdlyy-logo-horizontal.png` | Alias of the primary horizontal lockup for "horizontal lockup" placements. Same inode as #1 — 0 extra bytes, no second copy of the artwork. | PNG (8-bit RGBA) | 2172 × 724 | Transparent | `logos/horizontal/` |
| 3 | `nerdlyy-logo-vertical.png` | **Vertical lockup** — symbol stacked above the wordmark. For square/vertical placements, splash screens, print. | PNG (8-bit RGBA) | 1600 × 1800 | Transparent | `logos/vertical/` |
| 4 | `nerdlyy-symbol.png` | **Standalone symbol** — the orange→blue gradient 4-point sparkle merged with the navy node-graph / locator mark. No text. | PNG (8-bit RGBA) | 1254 × 1254 | Transparent | `logos/symbol/` |
| 5 | `nerdlyy-wordmark.png` | **Standalone wordmark** — the navy "Nerdlyy" lettering only, no symbol. | PNG (8-bit RGBA) | 2172 × 724 | Transparent | `logos/wordmark/` |
| 6 | `nerdlyy-logo-dark.png` | **Dark-mode logo** — light/white lockup for dark UI surfaces (white symbol + wordmark, gradient sparkle retained). | PNG (8-bit RGBA) | 2172 × 724 | Transparent | `logos/dark-mode/` |
| 7 | `nerdlyy-logo-monochrome.png` | **Monochrome logo** — single-colour deep-navy lockup (symbol + wordmark), for one-colour print and restricted contexts. | PNG (8-bit RGBA) | 2172 × 724 | Transparent | `logos/monochrome/` |
| 8 | `nerdlyy-app-icon.png` | **App icon, light** — 1024 × 1024 square icon on the warm off-white app background. | PNG (8-bit RGB, no alpha) | 1024 × 1024 | Not transparent (flat background by design) | `icons/app/` |
| 9 | `nerdlyy-app-icon-dark.png` | **App icon, dark** — 1024 × 1024 square icon on the deep-navy app background, white symbol. | PNG (8-bit RGB, no alpha) | 1024 × 1024 | Not transparent (flat background by design) | `icons/app/` |
| 10 | `nerdlyy-favicon.png` | **Favicon** — 512 × 512 transparent symbol mark for browser tabs. | PNG (8-bit RGBA) | 512 × 512 | Transparent | `icons/favicon/` |
| 11 | `nerdlyy-brand-guidelines.png` | **Brand guidelines poster** — full brand system sheet (identity, palette, typography, spacing, approved usage, incorrect usage). | PNG (8-bit RGB, 300 dpi) | 2800 × 4000 | Not transparent (document sheet) | `guidelines/` |

No dedicated **social media / Open Graph** image exists in the supplied set — see §5.

---

## 2. Original → new filename map

| Original filename (as generated) | New filename | New location |
|---|---|---|
| `a_clean_graphic_logo_image_on_a_transparent_backgr.png` | `nerdlyy-logo-primary.png` | `logos/primary/` |
| `clean_graphic_logo_wordmark_on_a_transparent_backg.png` | `nerdlyy-wordmark.png` | `logos/wordmark/` |
| `Gradient Sparkle Network Logo.png` | `nerdlyy-symbol.png` | `logos/symbol/` |
| `nerdlyy_vertical_logo_lockup.png` | `nerdlyy-logo-vertical.png` | `logos/vertical/` |
| `nerdlyy_horizontal_logo_dark_mode.png` | `nerdlyy-logo-dark.png` | `logos/dark-mode/` |
| `nerdlyy_horizontal_logo_monochrome_navy.png` | `nerdlyy-logo-monochrome.png` | `logos/monochrome/` |
| `nerdlyy_square_app_icon_1024.png` | `nerdlyy-app-icon.png` | `icons/app/` |
| `nerdlyy_dark_background_app_icon_1024.png` | `nerdlyy-app-icon-dark.png` | `icons/app/` |
| `nerdlyy_official_favicon_512.png` | `nerdlyy-favicon.png` | `icons/favicon/` |
| `nerdlyy_official_brand_guidelines.png` | `nerdlyy-brand-guidelines.png` | `guidelines/` |

All 10 originals are preserved byte-for-byte, under their original names, in `original-sources/`.

---

## 3. Directory structure

```
assets/
  branding/
    README.md
    nerdlyy/
      BRANDING_ASSETS.md
      logos/
        primary/      nerdlyy-logo-primary.png
        horizontal/   nerdlyy-logo-horizontal.png      (alias of primary — same inode)
        vertical/     nerdlyy-logo-vertical.png
        symbol/       nerdlyy-symbol.png
        wordmark/     nerdlyy-wordmark.png
        monochrome/   nerdlyy-logo-monochrome.png
        dark-mode/    nerdlyy-logo-dark.png
      icons/
        app/          nerdlyy-app-icon.png, nerdlyy-app-icon-dark.png
        favicon/      nerdlyy-favicon.png
      social/
        open-graph/   README.md  (no OG asset supplied)
      guidelines/     nerdlyy-brand-guidelines.png
      original-sources/   10 files under their original generated names
      references/    README.md  (reserved for external reference material)
```

---

## 4. Format & integrity verification

- **Magic bytes**: every image starts with `89 50 4E 47 0D 0A 1A 0A` — a genuine PNG signature. Confirmed with `file`, `exiftool` and `xxd`.
- **Extensions**: every `.png` file is a true PNG. No file was a WebP/JPEG/SVG wearing a `.png` extension, so **no extension corrections were required** and no file was renamed to `.svg`.
- **No re-encoding**: files were copied byte-for-byte (MD5 verified against the originals after every copy). No resize, no re-compression, no colour-space conversion, no background flattening.
- **Transparency preserved**: all 7 RGBA assets retain a genuine alpha channel (alpha range 0–255, ~99.3–99.9 % of pixels fully transparent, all four corners alpha = 0). The 3 RGB assets (2 app icons + guidelines sheet) had no alpha channel in the originals and still have none — their flat backgrounds were not removed.
- **Decode test**: all 21 PNGs in the tree (10 organised + 10 originals + 1 alias) open and fully decode via Pillow (`verify()` + `load()`).
- **No duplicate artwork lost**: all 10 original MD5 hashes are still present in the tree.

### Duplicate / near-duplicate analysis (checked, not assumed)

| Comparison | Alpha-mask difference | Verdict |
|---|---|---|
| primary vs dark-mode vs monochrome (all 2172 × 724) | 0.00 % | Same geometry, **different colour treatments** — all three kept |
| light app icon vs dark app icon | 0.00 % | Same geometry, different background — both kept |
| standalone symbol vs favicon | 22.00 % | Genuinely different renderings — both kept |
| standalone symbol vs light app icon | 98.69 % | Different (symbol vs icon-with-padding) — both kept |

No two files are byte-identical (all 10 MD5 sums are unique), so nothing was collapsed or removed.

---

## 5. Items flagged for review

1. **No Open Graph / social share image was supplied.** The 10 supplied files cover logos, icons, favicon and the guidelines sheet only. `social/open-graph/` is intentionally empty apart from a README — a 1200 × 630 OG image still needs to be produced and placed there. This is the only gap against the intended asset set.
2. **No vector (SVG) master was supplied.** All assets are raster PNG. A vector master of the symbol and wordmark would be needed for print and for crisp scaling.
3. **No small-size favicon set.** Only a single 512 × 512 PNG favicon exists; 16/32 px raster favicons and `favicon.svg` / `site.webmanifest` were not supplied.
4. **Legacy assets outside this project were left untouched.** A separate, older asset pack exists at `~/OLD_NERDLYY_.../Nerdlyy_v6/assets/` (coral blobs, mint/soft-yellow palette, `nerdlyy_logo.svg`, `social-preview.png`). It is a *different* brand identity and the directory is explicitly marked off-limits, so nothing there was read into this library or modified.
5. `nerdlyy-logo-horizontal.png` is a **hard link** to `nerdlyy-logo-primary.png` (same inode, no duplicated bytes). If the library is later distributed via an archive format that expands hard links, delete one of the two paths rather than shipping the artwork twice.

---

## 6. Provenance

| Original file | MD5 |
|---|---|
| `a_clean_graphic_logo_image_on_a_transparent_backgr.png` | `b263d77c8c98dfd8b82da76429a1b337` |
| `clean_graphic_logo_wordmark_on_a_transparent_backg.png` | `41515c7fd346f86313ea9e1c1d181e69` |
| `Gradient Sparkle Network Logo.png` | `0b995e1b5b57a9e17e4105905034fb03` |
| `nerdlyy_dark_background_app_icon_1024.png` | `7d77eb69293ee9296676e8731d597854` |
| `nerdlyy_horizontal_logo_dark_mode.png` | `cd369c66162ded449267cebeaaebaa31` |
| `nerdlyy_horizontal_logo_monochrome_navy.png` | `c2a8fd2cc85d543df99cbc50dec2badd` |
| `nerdlyy_official_brand_guidelines.png` | `48f111296561fdce2f609146066c6179` |
| `nerdlyy_official_favicon_512.png` | `2cd107ad470fe757cfe11366a17e293e` |
| `nerdlyy_square_app_icon_1024.png` | `cce3a038a8c15faa2c59decf79d756ee` |
| `nerdlyy_vertical_logo_lockup.png` | `e963ef93ccb0e9bbc02b6336832a9e1b` |
