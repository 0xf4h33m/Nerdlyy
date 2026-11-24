# Nerdlyy Asset Integration Guide

How the Nerdlyy application consumes the asset library. All paths below are
relative to the repo root; the library lives at `assets/`.

---

## 1. The manifest is the contract

**Never hardcode asset paths in app code.** Load
`assets/ASSET_MANIFEST.json` (schema `nerdlyy.asset-manifest/1.0`) and resolve
assets by **id** or by **category + tag**. The manifest is stable: ids never
change, records only gain/lose optional fields, and `version` bumps on content
changes.

```js
import manifest from "./assets/ASSET_MANIFEST.json";

const byId = new Map(manifest.assets.map(a => [a.id, a]));
const icon = byId.get("nerdlyy-icon-nav-dashboard");
// { id, name, category, subcategory, format, path, dimensions, description,
//   tags, license, source, recommended_usage, author, version, status, preview }
```

Recommended: build-time script generates a typed index (`assetId → url`) so the
client never ships the full manifest.

### Record fields

| Field | Meaning |
|---|---|
| `id` | Stable unique id `nerdlyy-<cat>-<slug>` |
| `path` | Primary file (relative to `assets/`) |
| `ogg_path` | Audio only: pre-compressed OGG twin |
| `json_path` | VFX transitions: JSON replay config twin |
| `dimensions` | `{width, height}` (px / model units) |
| `duration_ms` | Audio / animation duration |
| `subcategory`, `tags`, `description`, `recommended_usage` | Retrieval + placement |
| `status` | `approved` lifecycle state |
| `preview` | Contact sheet pointer (categories with raster sheets) |
| `license`, `source`, `author`, `version` | Provenance |

---

## 2. SVG (icons, illustrations, backgrounds, educational, vfx)

```html
<!-- Inline (preferred for icons — allows currentColor theming) -->
<span class="icon" aria-hidden="true">
  <!-- contents of nerdlyy-icon-nav-dashboard.svg, minus the <svg> attrs you override -->
</span>

<!-- As <img> (no theming, but cacheable) -->
<img src="/assets/icons/status/nerdlyy-icon-status-success.svg" alt="" width="24" height="24">
```

```css
.icon svg { stroke: currentColor; }        /* icons are stroke-based, 24-grid */
.edu-figure svg { max-width: 100%; height: auto; }   /* respect viewBox */
```

Rules:

- Icons draw with `stroke="currentColor"` and no baked fill — colour is yours.
- Educational SVGs ship **without baked captions**; supply titles in your UI layer.
- Educational figures expect the shared arrow markers (`ar`, `ao`) defined in
  their `defs` — when concatenating multiple SVGs into one figure, dedupe the
  defs blocks (the `arrows_defs()` helper in `edu_primitives.py` shows the exact XML).
- Preserve transparency — backgrounds *have* their own fills; icons/illustrations
  do not.

---

## 3. Motion presets (JSON)

Each preset (schema `nerdlyy.motion-preset/1.0`) declares `duration`, `easing`
(or `spring` params), animated `properties` and a `reduced_motion` policy.

```js
import preset from "./assets/motion/button/nerdlyy-motion-button-press.json";

function runPreset(el, preset) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { duration, easing } = reduce ? preset.reduced_motion : preset;
  el.animate(preset.keyframes, { duration, easing, fill: "forwards" });
}
```

Library motion rules (follow when composing presets):

- Micro feedback (buttons, hovers): **120–200 ms**
- Standard transitions (modals, dropdowns, pages): **200–300 ms**
- Expressive reveals: **300–500 ms**, staggered 30–50 ms per item
- Springs: damping ratio ≥ 0.8 unless explicitly playful
- **Always honour `prefers-reduced-motion`** — each preset documents its
  reduced variant; use it verbatim, don't invent fallbacks.

---

## 4. Animated illustrations

### Lottie (70 assets, `animations/lottie/*.json`)

```js
import lottie from "lottie-web";

const player = lottie.loadAnimation({
  container: document.getElementById("anim"),
  renderer: "svg",
  loop: true,
  autoplay: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  path: "/assets/animations/lottie/nerdlyy-anim-ai-thinking.json",
});
```

Play on demand for one-shots (`success-celebration`, `progress`): set
`autoplay: false`, call `player.play()` when the moment happens, and destroy
(`player.destroy()`) when hidden.

### SMIL SVG (30 assets, `animations/smil/*.svg`)

Self-animating SVGs — no runtime needed. Embed like any SVG:

```html
<img src="/assets/animations/smil/nerdlyy-anim-smil-bounce-orb.svg" alt="" width="120">
```

Note: SMIL ignores `prefers-reduced-motion` inside `<img>` (external documents
can't inherit media queries). If reduced motion matters for these, inline the
SVG and gate its animations:

```css
@media (prefers-reduced-motion: reduce) {
  .smil-host svg * { animation: none !important; }
}
```

`duration_ms` in metadata gives you cycle length for scheduling.

---

## 5. Audio (WAV + OGG)

Each audio asset has a WAV master (`path`) and an OGG delivery copy (`ogg_path`).
**Ship the OGG** — same content, ~10× smaller. Keep the WAV for editing masters.

```js
const Sfx = {
  _pool: new Map(),
  play(id) {
    const rec = byId.get(id);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches &&
        rec.tags.includes("motion-coupled")) return;   // motion-coupled sounds follow motion rules
    let a = this._pool.get(rec.id) ?? new Audio();
    a.src = `/assets/${rec.ogg_path}`;
    a.volume = 0.6;                                    // keep UI sfx subtle
    a.currentTime = 0;
    a.play().catch(() => {});                          // autoplay policies
    this._pool.set(rec.id, a);
  },
};
Sfx.play("nerdlyy-audio-click-soft");
```

Conventions: user-gesture-triggered only (respect autoplay policies); never loop
except `ambient` subcategory; pick `subtle-feedback` for hover-type events.

---

## 6. VFX (SVG + JSON twins)

Static SVG previews render like any SVG. Transition effects include a
`json_path` twin describing the animated sequence (element → target → timing)
so your effect runtime can replay it programmatically:

```js
const vfx = byId.get("nerdlyy-vfx-transition-wipe-left");
const spec = await fetch(`/assets/${vfx.json_path}`).then(r => r.json());
// drive your effect renderer from spec (elements, timings, easings)
```

Keep VFX SVGs short-lived (append → animate → remove); they are designed for
single-shot use, not permanent DOM decoration.

---

## 7. 3D models (GLB)

Valid glTF-binary, metres scale, Y-up, low-poly, no heavy textures.

```html
<script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js"></script>

<model-viewer src="/assets/models3d/educational/nerdlyy-3d-edu-abacus.glb"
              alt="Abacus" camera-controls
              auto-rotate rotation-per-second="12s"
              shadow-intensity="0.6"
              style="width:320px;height:320px"></model-viewer>
```

In the teacher-3D context (three.js), load via `GLTFLoader` and keep models in
their own group so scale/orientation assumptions hold. Metadata `dimensions`
carries the bounding-box size in metres.

---

## 8. Performance & delivery

| Asset type | Delivery rule |
|---|---|
| Icons | Inline or sprite; they are tiny — no lazy-loading needed |
| Illustrations/backgrounds | `<img loading="lazy">` for below-fold; fetch as needed |
| Audio | `preload="none"`, OGG only, small volume pool |
| Lottie | Load JSON on demand; destroy off-screen players |
| SMIL | Fine as `<img>`; inline only if reduced-motion gating needed |
| 3D | Lazy-mount `<model-viewer>`; never preload all 75 |
| Manifest | Ship a filtered subset per bundle if the full file is too large |

## 9. Reduced motion — the one rule

Any UI that consumes motion presets, Lottie, SMIL or motion-coupled audio must
check `prefers-reduced-motion` and swap to the documented reduced behaviour.
Static SVGs, icons, backgrounds and educational figures are unaffected.

## 10. Caching & integrity

- Asset files are immutable for a given `version` — cache aggressively
  (`Cache-Control: public, max-age=31536000, immutable` with content hashes).
- When `version` bumps, the URL changes (hash the file) or bust the cache.
- The manifest `generated_at` timestamp tells you when the library last changed.
