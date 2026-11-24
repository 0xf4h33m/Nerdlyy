# Nerdlyy Asset Taxonomy

The complete classification system for the Nerdlyy asset library: **1,100 unique
assets** across 9 categories and 80 subcategories. Counts below are taken
directly from `ASSET_MANIFEST.json` (`categories` section) and are the
authoritative numbers.

**Id scheme:** stable ids unique across the library, prefixed per category:
`icon-*`, `background-*`, `illustration-*`, `edu-*` (educational),
`vfx-*`, `nerdlyy-anim-*` (animations), `nerdlyy-motion-*` (motion presets),
`nerdlyy-sfx-*` (audio), `nerdlyy-3d-*` (3D models) — see `ASSET_LIBRARY.md`.
File paths follow
`<category>/<subcategory>/nerdlyy-<short>-<slug>.<ext>`.

---

## 1. Icons — 250 assets (`icons/`, SVG)

Line icons on a shared 24×24 grid, 2px stroke, `stroke="currentColor"`,
no baked fills — themeable by colour. Grid-safe for 16/20/24/32 px rendering.

| Subcategory | Count | Coverage |
|---|---:|---|
| `navigation` | 27 | sidebar/dashboard/nav arrows, menu, search, tabs, breadcrumbs |
| `accounts` | 25 | profile, login/auth, permissions, roles, org management |
| `ai` | 25 | assistant, model, prompt, inference, training, AI-specific affordances |
| `audio` | 25 | mic, speaker, volume, voice input, waveform controls |
| `media` | 25 | play/pause, camera, image, video, gallery |
| `science` | 25 | lab, atom, microscope, physics/chem/bio subject markers |
| `settings` | 25 | preferences, sliders, tools, accessibility, system config |
| `status` | 25 | success, warning, error, info, progress indicators |
| `code` | 24 | terminal, brackets, git, debugging, language symbols |
| `learning` | 24 | book, quiz, lesson, assignment, progress tracking |

Naming: `nerdlyy-icon-<sub>-<slug>.svg`, e.g. `nerdlyy-icon-nav-dashboard.svg`.

---

## 2. Illustrations — 100 assets (`illustrations/`, SVG)

Flat editorial illustrations on the brand ramp (navy/orange/blue/paper).
Palette-locked via `brand.py` — no off-brand hues.

| Subcategory | Count | Coverage |
|---|---:|---|
| `landing` | 16 | hero scenes, feature spotlights, CTA art |
| `learning` | 14 | lessons, quizzes, study flow, courses |
| `ai-assistant` | 12 | assistant states: greeting, listening, thinking, explaining |
| `concepts` | 12 | abstract educational concepts (knowledge, growth, connection) |
| `empty-states` | 12 | no-results, no-courses, offline, first-run |
| `onboarding` | 12 | welcome, setup, personalization steps |
| `states` | 12 | success, error, maintenance, upgrade |
| `loading` | 10 | loading scenes and placeholders |

---

## 3. Backgrounds — 75 assets (`backgrounds/`, SVG)

Full-bleed SVG surfaces, all with correct `viewBox`, scalable without artifacts.

| Subcategory | Count | Coverage |
|---|---:|---|
| `geometric` | 16 | grids, dots, waves, tessellations |
| `educational` | 12 | formula-, notebook-, chalkboard-flavoured patterns |
| `gradients` | 12 | brand gradient washes (navy→blue, orange→soft) |
| `abstract` | 10 | organic blob fields, arcs, scatter |
| `light` | 9 | low-distraction light workspace surfaces |
| `dark` | 8 | dark-mode surfaces on `NAVY_DEEP` / `DARK_SURFACE` |
| `sections` | 8 | hero/section headers with decorative structure |

---

## 4. Motion presets — 150 assets (`motion/`, JSON)

Machine-readable animation configs consumed by the Nerdlyy motion engine or
exported to CSS/Web Animations. Every preset declares `duration` (ms), `easing`
or `spring` parameters, and property targets; timings follow the library's
motion rules (fast micro 120–200 ms, standard 200–300 ms, expressive 300–500 ms).
All presets are compatible with `prefers-reduced-motion` — see
`ASSET_INTEGRATION_GUIDE.md`.

| Subcategory | Count | Coverage |
|---|---:|---|
| `button` | 14 | press, release, ripple, glow |
| `page-transitions` | 14 | push, fade-through, shared-axis variants |
| `focus-selection` | 14 | focus ring, selection highlight, keyboard nav |
| `hover` | 14 | lift, tint, scale, underline |
| `loading` | 12 | spinner timing, shimmer, indeterminate bars |
| `modal-dialog` | 12 | enter/exit for sheets, dialogs, popovers |
| `notification` | 12 | toast enter/exit, badge pops |
| `scroll-reveal` | 12 | staggered reveal, parallax, fade-up |
| `dropdown` | 10 | menu expand/collapse, list stagger |
| `progress` | 10 | determinate/indeterminate fills, step transitions |
| `skeleton` | 10 | skeleton pulse/scan variants |
| `drag-drop` | 8 | pickup, drag-over, drop settle |
| `tooltip` | 8 | show/hide with directional variants |

Schema: `nerdlyy.motion-preset/1.0` — `{id, name, subcategory, duration, easing,
properties[], reduced_motion, notes}`.

---

## 5. Animated illustrations — 100 assets (`animations/`)

Two delivery formats:

- **Lottie JSON (70)** in `animations/lottie/` — render with lottie-web
  (`nerdlyy-anim-*.json`). Subcategories: `ai-thinking:10`, `decorative:16`,
  `educational-motion:10`, `empty-state:8`, `loading-spinners:10`, `progress:8`,
  `success-celebration:8`.
- **SMIL SVG (30)** in `animations/svg/` — self-animating SVGs (no JS runtime;
  respect `prefers-reduced-motion` via CSS media query wrapper).

Directory note: subcategory lives in metadata for icons (`icons/ui/`),
audio (`audio/wav/`, `audio/ogg/`), animations (`animations/lottie/`,
`animations/svg/`), motion (`motion/presets/`) and 3D (`models3d/glb/`,
`models3d/source/`); illustrations, backgrounds, educational and vfx use
per-subcategory directories.

| Subcategory | Count | Format | Coverage |
|---|---:|---|---|
| `decorative` | 16 | Lottie | ambient loops, orbiting elements |
| `ai-thinking` | 10 | Lottie | thinking dots, neural pulse, processing rings |
| `loading-spinners` | 10 | Lottie | branded loaders |
| `educational-motion` | 10 | Lottie | animated formulas, counting, lab motion |
| `empty-state` | 8 | Lottie | animated empty states |
| `progress` | 8 | Lottie | progress loops |
| `success-celebration` | 8 | Lottie | checkmarks, confetti, badges |
| `smil-motion` | 30 | SMIL SVG | small looping motions: bounce, orbit, dash, pulse |

---

## 6. Audio — 100 assets (`audio/`, WAV + OGG)

All originally synthesized (procedural — sine/triangle/noise envelopes, no
sample packs). WAV masters: 44.1 kHz / 16-bit mono. OGG twins are the
web-optimized delivery copies (`ogg_path` in metadata).

| Subcategory | Count | Coverage |
|---|---:|---|
| `button-feedback` | 12 | presses, toggles, switches |
| `click-selection` | 12 | taps, picks, checkbox |
| `notifications` | 12 | pings, alerts, reminders |
| `learning` | 12 | quiz right/wrong, hint, exercise feedback |
| `success-error` | 12 | success chimes, error tones |
| `ui-transitions` | 10 | page/nav transitions, drawers |
| `teacher-cues` | 10 | attention, turn-taking, listening start/stop |
| `achievement` | 8 | badges, streaks, level-ups |
| `ambient` | 6 | subtle interface ambience loops |
| `subtle-feedback` | 6 | hovers, fades, micro confirmations |

---

## 7. Educational visuals — 150 assets (`educational/`, SVG)

Reusable teaching primitives designed for consumption by the Nerdlyy visual
rendering engine. **No baked captions** — titles are supplied at assembly time.
All SVGs accept the standard `arrows_defs()` defs block (markers `ar`/`ao`).
Static unless noted; physics/vector/motion primitives are parametric and can be
re-generated with different values.

| Family | Count | Coverage |
|---|---:|---|
| `geometry/` | 18 | angles, triangles, circle parts, compass, transformations |
| `math/` | 18 | fractions, ratios, function machine, number lines |
| `graphs/` | 18 | bar, line, pie, scatter, cumulative, Venn |
| `physics/` | 12 | circuits, optics, forces, pressure, waves |
| `equations/` | 12 | balance model, quadratic forms, linear/simultaneous systems |
| `flowcharts/` | 10 | if/else, loops, switch, function-call flow |
| `programming/` | 10 | stack/queue ops, pointers, sorting visualization |
| `architecture/` | 8 | floor plans, memory hierarchy, buses |
| `chemistry/` | 8 | atom, states of matter, periodic trends, reactions |
| `biology/` | 8 | water cycle, cell, food chain, photosynthesis |
| `vectors/` | 8 | addition, dot product, position/displacement |
| `motion/` | 8 | projectile, pendulum, velocity-time, trajectories |
| `science/` | 6 | moon phases, seasons, eclipses |
| `timelines/` | 6 | project phases, historical sequence |

---

## 8. Visual effects — 100 assets (`vfx/`, SVG + JSON)

Tasteful, low-cost teaching/interface effects. Transition effects ship as
**SVG + JSON twins** (`path` + `json_path`) so they can drive both static
preview and programmatic replay.

| Subcategory | Count | Coverage |
|---|---:|---|
| `particles` | 14 | burst, drift, float fields |
| `paths` | 12 | animated draw lines, traced routes |
| `sparkles` | 12 | twinkle, glint, shimmer |
| `highlight` | 10 | underlay sweeps, outline pulses |
| `selection` | 10 | select rings, marching ants |
| `celebration` | 10 | confetti bursts, fanfare flashes |
| `progress` | 10 | completion washes, fill glows |
| `emphasis` | 8 | zoom attention, colour shift |
| `focus` | 8 | focus beams, dim spotlights |
| `transitions` | 6 | wipe/crossfade masks (with JSON twins) |

---

## 9. 3D models — 75 assets (`models3d/`, GLB)

Valid glTF-binary models produced in Blender (sources preserved in `source/`).
Low-poly, clean scale (metres), Y-up, sensible orientation; no baked textures
(brand-flat materials) unless noted.

| Subcategory | Count | Coverage |
|---|---:|---|
| `geometric` | 18 | primitives, polyhedra, constructions |
| `educational` | 16 | abacus, geometry solids, molecule set, classroom props |
| `scientific` | 12 | atom, DNA helix, planet, lab equipment |
| `abstract` | 10 | flows, knots, parametric forms |
| `ui` | 10 | 3D icons, badges, floating panels |
| `environment` | 9 | desks, shelves, scene props |

---

## Cross-cutting rules

1. **Unique assets only** — recolours/resizes of the same design count once.
2. **Brand-locked palette** — all visual assets draw from `brand.py` ramps.
3. **Stable ids** — ids are permanent; content versions change under the same id.
4. **Metadata-complete** — every asset carries id/name/category/subcategory/
   format/path/dimensions/duration/description/tags/license/source/
   recommended_usage/author/version in the manifest.
5. **Accessibility** — animations declare reduced-motion behaviour; icons are
   stroke-based and contrast-checked against light and dark surfaces.
