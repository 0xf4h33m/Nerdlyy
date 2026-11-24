"""Build the Nerdlyy background & pattern library (75 SVG assets).

Everything here is web-ready: tileable patterns use SVG <pattern>, gradients use
<linearGradient>/<radialGradient>, and file sizes stay small.
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import brand  # noqa: E402

N, O, B = brand.NAVY, brand.ORANGE, brand.BLUE
BP, BM, BH = brand.BLUE_PALE, brand.BLUE_MIST, brand.BLUE_HAZE
LN, SL = brand.LINE, brand.NEUTRAL
PAPER, WHITE = brand.PAPER, "#ffffff"
DARK, DARK2 = brand.DARK_SURFACE, brand.DARK_SURFACE_2

OUT = os.path.join(brand.ASSETS_ROOT, "backgrounds")


def tile(w, h, body, defs=""):
    """A seamless tile of size w x h."""
    return brand.svg_document(body, w, h, viewbox=f"0 0 {w} {h}", defs=defs)


def full(w, h, body, defs=""):
    return brand.svg_document(body, w, h, viewbox=f"0 0 {w} {h}", defs=defs)


# --------------------------------------------------------------------------
# Pattern builders
# --------------------------------------------------------------------------

def p_dots(sp, r, col, opacity=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<circle cx="{r}" cy="{r}" r="{r}" fill="{col}" opacity="{opacity}"/></pattern>')


def p_plus(sp, s, col, sw=1.6, opacity=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="M {sp/2} {sp/2 - s} v {2*s} M {sp/2 - s} {sp/2} h {2*s}" stroke="{col}" '
            f'stroke-width="{sw}" stroke-linecap="round" opacity="{opacity}"/></pattern>')


def p_grid(sp, col, sw=1):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="M {sp} 0 H 0 V {sp}" fill="none" stroke="{col}" stroke-width="{sw}"/></pattern>')


def p_diagonal(sp, col, sw=2, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
            f'<path d="M 0 0 V {sp}" stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_tri(sp, col, op=1.0):
    d = f'M {sp/2} 2 L {sp-2} {sp-2} L 2 {sp-2} Z'
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="1.3" opacity="{op}"/></pattern>')


def p_hex(sp, col, op=1.0):
    r = sp / 2.6
    pts = [(sp / 2, 0), (sp / 2 + r, sp / 4), (sp / 2, sp / 2), (sp / 2 - r, sp / 4)]
    d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts) + " Z"
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="1.2" opacity="{op}"/></pattern>')


def p_checker(sp, c1, c2):
    return (f'<pattern id="p" width="{sp*2}" height="{sp*2}" patternUnits="userSpaceOnUse">'
            f'<rect width="{sp*2}" height="{sp*2}" fill="{c1}"/>'
            f'<rect width="{sp}" height="{sp}" fill="{c2}"/><rect x="{sp}" y="{sp}" width="{sp}" height="{sp}" fill="{c2}"/></pattern>')


def p_squares(sp, col, sw=1.3, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<rect x="{sp*0.15}" y="{sp*0.15}" width="{sp*0.7}" height="{sp*0.7}" fill="none" '
            f'stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_circles(sp, col, sw=1.3, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<circle cx="{sp/2}" cy="{sp/2}" r="{sp*0.32}" fill="none" stroke="{col}" '
            f'stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_waves(sp, col, sw=1.4, op=1.0):
    d = f'M 0 {sp/2} q {sp/4} {-sp/3} {sp/2} 0 t {sp/2} 0'
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_zigzag(sp, col, sw=1.4, op=1.0):
    d = f'M 0 {sp} L {sp/4} {sp/2} L {sp/2} {sp} L {3*sp/4} {sp/2} L {sp} {sp}'
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_stairs(sp, col, sw=1.3, op=1.0):
    d = (f'M 0 {sp} V {sp*0.6} H {sp*0.25} V {sp*0.4} H {sp*0.5} V {sp*0.2} H {sp*0.75} V 0')
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_fan(sp, col, sw=1.3, op=1.0):
    d = f'M {sp/2} {sp} A {sp/2} {sp/2} 0 0 1 {sp/2} 0'
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" opacity="{op}"/></pattern>')


def p_crosshatch(sp, col, sw=1, op=1.0):
    d = f'M 0 0 L {sp} {sp} M {sp} 0 L 0 {sp}'
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="{d}" stroke="{col}" stroke-width="{sw}" opacity="{op}" fill="none"/></pattern>')


def p_music(sp, col, op=1.0):
    notes = []
    for i, x in enumerate((sp * 0.28, sp * 0.62)):
        notes.append(f'<ellipse cx="{brand.fmt(x)}" cy="{brand.fmt(sp*0.66)}" rx="{sp*0.09}" ry="{sp*0.07}" fill="none" stroke="{col}" stroke-width="1.2" transform="rotate(-18 {brand.fmt(x)} {brand.fmt(sp*0.66)})"/>')
        notes.append(f'<path d="M {brand.fmt(x+sp*0.08)} {brand.fmt(sp*0.64)} V {brand.fmt(sp*0.22)}" stroke="{col}" stroke-width="1.2"/>')
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'{"".join(notes)}</pattern>')


def p_braces(sp, col, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="M {sp*0.42} {sp*0.2} q -{sp*0.12} {sp*0.3} 0 {sp*0.6} M {sp*0.58} {sp*0.2} q {sp*0.12} {sp*0.3} 0 {sp*0.6}" '
            f'fill="none" stroke="{col}" stroke-width="1.4" opacity="{op}"/></pattern>')


def p_binary(sp, col, op=1.0):
    cells = []
    for i in range(2):
        for j in range(2):
            if (i + j) % 2 == 0:
                cells.append(f'<rect x="{sp*i}" y="{sp*j}" width="{sp/2}" height="{sp/2}" fill="{col}" opacity="{op*0.5}"/>')
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">{"".join(cells)}</pattern>')


def p_atom(sp, col, op=1.0):
    ell = "".join(
        f'<ellipse cx="{sp/2}" cy="{sp/2}" rx="{sp*0.44}" ry="{sp*0.17}" fill="none" stroke="{col}" stroke-width="1" opacity="{op}" transform="rotate({a} {sp/2} {sp/2})"/>'
        for a in (0, 60, 120))
    return f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">{ell}</pattern>'


def p_compass(sp, col, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<circle cx="{sp/2}" cy="{sp/2}" r="{sp*0.3}" fill="none" stroke="{col}" stroke-width="1" opacity="{op}"/>'
            f'<path d="M {sp/2} {sp*0.28} L {sp*0.58} {sp/2} L {sp/2} {sp*0.72} L {sp*0.42} {sp/2} Z" fill="none" stroke="{col}" stroke-width="1" opacity="{op}"/></pattern>')


def p_fractions(sp, col, op=1.0):
    cells = []
    for i in range(2):
        for j in range(2):
            cells.append(f'<rect x="{sp*i + sp*0.2}" y="{sp*j + sp*0.28}" width="{sp*0.6}" height="{sp*0.4}" fill="none" stroke="{col}" stroke-width="1" opacity="{op}"/>')
    return f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">{"".join(cells)}</pattern>'


def p_ticks(sp, col, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="M {sp/2} 0 V {sp*0.3} M {sp/2} {sp*0.7} V {sp}" stroke="{col}" stroke-width="1.2" opacity="{op}"/></pattern>')


def p_scatter(sp, col, op=1.0):
    dots = [(0.22, 0.3, 2.4), (0.62, 0.18, 1.6), (0.42, 0.72, 2.0), (0.84, 0.58, 1.4), (0.12, 0.82, 1.8)]
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            + "".join(f'<circle cx="{brand.fmt(sp*x)}" cy="{brand.fmt(sp*y)}" r="{r}" fill="{col}" opacity="{op}"/>' for x, y, r in dots)
            + "</pattern>")


def p_layered(sp, col, op=1.0):
    return (f'<pattern id="p" width="{sp}" height="{sp}" patternUnits="userSpaceOnUse">'
            f'<path d="M 0 {sp*0.5} q {sp*0.25} {-sp*0.28} {sp*0.5} 0 t {sp*0.5} 0" fill="none" stroke="{col}" stroke-width="1.6" opacity="{op}"/>'
            f'<path d="M 0 {sp*0.85} q {sp*0.25} {-sp*0.28} {sp*0.5} 0 t {sp*0.5} 0" fill="none" stroke="{col}" stroke-width="1.6" opacity="{op*0.6}"/></pattern>')


# --------------------------------------------------------------------------
# Catalogue
# --------------------------------------------------------------------------
# (folder, slug, title, description, tags, svg_builder)

def geometric_specs():
    specs = [
        ("dots-grid", "Dot grid", "Regular dot grid tile for section fills.", p_dots(24, 2.4, N, 0.10)),
        ("dots-grid-fine", "Fine dot grid", "Tight dot grid for dense surfaces.", p_dots(14, 1.5, N, 0.12)),
        ("dots-grid-blue", "Blue dot grid", "Light-blue dot grid on paper.", p_dots(28, 2.6, B, 0.35)),
        ("plus-grid", "Plus grid", "Small plus-sign grid for learning surfaces.", p_plus(36, 6, N, 1.6, 0.16)),
        ("plus-grid-blue", "Blue plus grid", "Blue plus grid for lesson headers.", p_plus(28, 5, B, 1.8, 0.45)),
        ("diagonal-stripes", "Diagonal stripes", "45-degree hairline stripe tile.", p_diagonal(18, N, 2, 0.12)),
        ("diagonal-stripes-wide", "Wide diagonal stripes", "Wide-spaced diagonal stripe tile.", p_diagonal(34, N, 2.4, 0.10)),
        ("triangle-grid", "Triangle grid", "Outlined triangle tessellation.", p_tri(46, N, 0.16)),
        ("hexagon-grid", "Hexagon grid", "Hexagon outline tessellation.", p_hex(52, N, 0.16)),
        ("crosshatch", "Crosshatch", "Crossed hairline hatch tile.", p_crosshatch(22, N, 1, 0.10)),
        ("checker-soft", "Soft checker", "Two-tone checker tile for empty areas.", p_checker(18, "#ffffff", BP)),
        ("squares-outline", "Outline squares", "Outlined square tile.", p_squares(40, N, 1.3, 0.16)),
        ("circles-outline", "Outline circles", "Outlined circle tile.", p_circles(44, N, 1.3, 0.16)),
        ("wave-lines", "Wave lines", "Repeating sine line tile.", p_waves(60, N, 1.4, 0.14)),
        ("zigzag-lines", "Zigzag lines", "Repeating zigzag tile.", p_zigzag(48, N, 1.4, 0.16)),
        ("staircase", "Staircase", "Stepped line tile.", p_stairs(44, N, 1.3, 0.16)),
    ]
    return specs


def educational_specs():
    return [
        ("graph-paper", "Graph paper", "Graph-paper tile for maths worksheets.", p_grid(26, N, 1)),
        ("graph-paper-fine", "Fine graph paper", "Fine graph-paper tile for plotting.", p_grid(16, N, 0.8)),
        ("music-staff", "Music staff", "Music notation tile.", p_music(64, N, 0.20)),
        ("chemistry-lattice", "Chemistry lattice", "Molecular lattice tile.", p_atom(72, N, 0.14)),
        ("code-braces", "Code braces", "Curly-brace tile for developer surfaces.", p_braces(40, N, 0.18)),
        ("binary-grid", "Binary grid", "Checker binary block tile.", p_binary(28, N, 1)),
        ("compass-rose", "Compass rose", "Compass rose tile for geometry lessons.", p_compass(60, N, 0.16)),
        ("fraction-bars", "Fraction bars", "Fraction-bar tile.", p_fractions(52, N, 0.16)),
        ("timeline-ticks", "Timeline ticks", "Tick-mark tile for timeline rails.", p_ticks(40, N, 0.20)),
        ("number-line-dots", "Number line dots", "Evenly spaced marker tile.", p_dots(48, 2.0, N, 0.18)),
        ("ruler-ticks", "Ruler ticks", "Ruler tick tile for measurement panels.", p_ticks(24, N, 0.26)),
        ("lattice-dots", "Lattice dots", "Dense lattice dot tile.", p_scatter(56, N, 0.22)),
    ]


def gradient_specs():
    g = []
    combos = [
        ("navy-to-blue", "Navy to blue gradient", [(0, N, 1), (1, brand.BLUE_DEEP, 1)], "linear", 0, 0, 1, 1),
        ("orange-to-blue", "Orange to blue gradient", [(0, O, 1), (1, B, 1)], "linear", 0, 0, 1, 1),
        ("paper-to-mist", "Paper to mist gradient", [(0, PAPER, 1), (1, BM, 1)], "linear", 0, 0, 0, 1),
        ("mist-to-pale", "Mist to pale gradient", [(0, BM, 1), (1, BP, 1)], "linear", 0, 0, 1, 0),
        ("navy-deep-angle", "Deep navy diagonal", [(0, N, 1), (1, brand.NAVY_DEEP, 1)], "linear", 0, 0, 1, 1),
        ("blue-soft-fade", "Soft blue fade", [(0, BP, 0.9), (1, BM, 0.2)], "linear", 0, 0, 0.4, 1),
        ("orange-fade", "Orange accent fade", [(0, O, 0.24), (1, O, 0)], "linear", 0, 0, 1, 0.6),
        ("navy-radial", "Navy radial glow", [(0, brand.NAVY_SOFT, 1), (1, N, 1)], "radial", 0, 0, 1, 1),
        ("blue-radial", "Blue radial glow", [(0, B, 0.65), (1, B, 0)], "radial", 0, 0, 1, 1),
        ("orange-radial", "Orange radial glow", [(0, O, 0.5), (1, O, 0)], "radial", 0, 0, 1, 1),
        ("navy-to-blue-135", "Navy to blue at 135", [(0, N, 1), (0.55, brand.NAVY_SOFT, 1), (1, brand.BLUE_DEEP, 1)], "linear", 1, 0, 0, 1),
        ("dual-tone-soft", "Dual tone soft gradient", [(0, BM, 1), (0.55, BP, 1), (1, WHITE, 1)], "linear", 0, 0, 1, 1),
    ]
    for slug, title, stops, kind, x1, y1, x2, y2 in combos:
        g.append((slug, title, f"{title} for section and card surfaces.", kind, stops, (x1, y1, x2, y2)))
    return g


def abstract_specs():
    return [
        ("soft-blobs", "Soft blobs", "Overlapping organic blob shapes."),
        ("arc-stack", "Arc stack", "Stacked concentric arcs."),
        ("ring-scatter", "Ring scatter", "Scattered outline rings."),
        ("layered-curves", "Layered curves", "Overlapping smooth curve bands."),
        ("scattered-shapes", "Scattered shapes", "Small triangle and dot scatter."),
        ("wave-field", "Wave field", "Flowing wave line field."),
        ("dot-cloud", "Dot cloud", "Irregular dot cloud."),
        ("square-spiral", "Square spiral", "Nested square spiral."),
        ("diagonal-swoosh", "Diagonal swoosh", "Broad diagonal colour bands."),
        ("particle-field", "Particle field", "Sparse particle field."),
    ]


def light_specs():
    return [
        ("paper-surface", "Paper surface", "Warm paper background for light UI."),
        ("mist-surface", "Mist surface", "Pale blue page background."),
        ("haze-surface", "Haze surface", "Pale blue section background."),
        ("pale-surface", "Pale surface", "Very light blue card background."),
        ("paper-to-white", "Paper to white", "Subtle paper-to-white wash."),
        ("warm-corner-glow", "Warm corner glow", "Paper with a soft orange corner glow."),
        ("paper-dots", "Paper with dots", "Paper background with a faint dot texture."),
        ("white-panel-lines", "White panel lines", "White background with hairline grid."),
        ("pale-dots", "Pale with dots", "Pale blue background with dot texture."),
    ]


def dark_specs():
    return [
        ("deep-navy-surface", "Deep navy surface", "Solid deep navy dark-mode surface."),
        ("navy-gradient-surface", "Navy gradient surface", "Deep navy gradient dark surface."),
        ("navy-dots", "Navy with dots", "Dark surface with subtle dot texture."),
        ("navy-grid", "Navy grid", "Dark surface with hairline grid."),
        ("navy-arcs", "Navy arcs", "Dark surface with faint arcs."),
        ("navy-waves", "Navy waves", "Dark surface with wave lines."),
        ("navy-glow", "Navy corner glow", "Dark surface with a blue corner glow."),
        ("dark-blue-gradient", "Dark blue gradient", "Two-tone dark blue gradient."),
    ]


def section_specs():
    return [
        ("soft-divider", "Soft divider", "Soft horizontal divider band."),
        ("curve-divider", "Curve divider", "Curved section separator."),
        ("wave-divider", "Wave divider", "Wavy section separator."),
        ("angled-divider", "Angled divider", "Angled section separator."),
        ("panel-card", "Panel card", "Rounded panel background for cards."),
        ("hero-panel", "Hero panel", "Large rounded hero background."),
        ("sidebar-panel", "Sidebar panel", "Narrow vertical panel background."),
        ("modal-panel", "Modal panel", "Modal surface background."),
    ]


def build_geometric(spec):
    slug, title, desc, defs = spec
    body = f'<rect width="100%" height="100%" fill="url(#p)"/>'
    return tile(160, 160, body, defs), title, desc


def build_educational(spec):
    slug, title, desc, defs = spec
    body = f'<rect width="100%" height="100%" fill="url(#p)"/>'
    return tile(160, 160, body, defs), title, desc


def build_gradient(spec):
    slug, title, desc, kind, stops, xy = spec
    x1, y1, x2, y2 = xy
    if kind == "radial":
        defs = (f'<radialGradient id="g" cx="{x1}" cy="{y1}" r="1" fx="{x1}" fy="{y1}">'
                + "".join(f'<stop offset="{brand.fmt(o)}" stop-color="{c}" stop-opacity="{brand.fmt(a)}"/>' for o, c, a in stops)
                + "</radialGradient>")
    else:
        defs = (f'<linearGradient id="g" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'
                + "".join(f'<stop offset="{brand.fmt(o)}" stop-color="{c}" stop-opacity="{brand.fmt(a)}"/>' for o, c, a in stops)
                + "</linearGradient>")
    body = '<rect width="100%" height="100%" fill="url(#g)"/>'
    return full(1600, 900, body, defs), title, desc


def build_abstract(spec):
    slug, title, desc = spec
    defs = ""
    body = []
    if slug == "soft-blobs":
        body.append(f'<path d="{brand.catmull_to_path([(120, 700), (400, 380), (820, 420), (1080, 180), (1420, 260), (1500, 620), (900, 780), (380, 860)], closed=True)}" fill="{BP}" opacity="0.85"/>')
        body.append(f'<path d="{brand.catmull_to_path([(240, 820), (560, 620), (980, 700), (1340, 540), (1300, 860)], closed=True)}" fill="{BM}" opacity="0.9"/>')
        body.append(f'<circle cx="1240" cy="700" r="150" fill="{BH}"/>')
    elif slug == "arc-stack":
        for i, (r, col, op) in enumerate([(620, BP, 1), (480, BM, 1), (340, BH, 1), (200, O, 0.16)]):
            body.append(f'<circle cx="800" cy="900" r="{r}" fill="none" stroke="{col}" stroke-width="26" opacity="{op}"/>')
    elif slug == "ring-scatter":
        rng = [(180, 220, 90), (520, 140, 60), (900, 260, 120), (1320, 180, 70), (260, 620, 110), (760, 540, 80), (1240, 660, 100)]
        for x, y, r in rng:
            body.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{B if x % 2 else BP}" stroke-width="18"/>')
    elif slug == "layered-curves":
        for i, (col, off) in enumerate([(BP, 0), (BM, 90), (BH, 180)]):
            pts = brand.wave_points(-100, 1700, 380 + off, 150, 1.6, 80)
            d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
            body.append(f'<path d="{d} L 1700 900 L -100 900 Z" fill="{col}"/>')
    elif slug == "scattered-shapes":
        for i, (x, y, s, rot) in enumerate([(180, 160, 70, 20), (520, 320, 50, -15), (860, 180, 90, 40), (1220, 380, 60, 10),
                                             (340, 620, 80, 35), (760, 700, 55, -30), (1180, 660, 75, 15), (1420, 200, 45, 50)]):
            pts = [brand.polar(x, y, s, rot + a) for a in (0, 120, 240)]
            body.append(f'<path d="M {brand.polygon_points(pts)} z" fill="{[BP, BM, BH, O][i % 4]}" opacity="{0.9 if i % 4 != 3 else 0.25}"/>')
    elif slug == "wave-field":
        for i in range(7):
            pts = brand.wave_points(-120, 1720, 180 + i * 90, 60, 3 + i * 0.2, 90, phase=i * 0.6)
            d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
            body.append(f'<path d="{d}" fill="none" stroke="{B}" stroke-width="10" opacity="{0.5 - i * 0.05}"/>')
    elif slug == "dot-cloud":
        for i in range(70):
            x = (i * 239) % 1600
            y = (i * 397) % 900
            r = 5 + (i % 5) * 4
            body.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{B if i % 3 else O}" opacity="0.35"/>')
    elif slug == "square-spiral":
        for i in range(9):
            k = 90 + i * 78
            body.append(f'<rect x="{800-k/2}" y="{450-k/2}" width="{k}" height="{k}" rx="14" fill="none" stroke="{BP if i % 2 else BM}" stroke-width="16"/>')
    elif slug == "diagonal-swoosh":
        body.append(f'<path d="M -200 900 L 500 -100 L 900 -100 L 200 900 Z" fill="{BP}"/>')
        body.append(f'<path d="M 400 900 L 1100 -100 L 1400 -100 L 700 900 Z" fill="{BM}"/>')
    elif slug == "particle-field":
        for i in range(90):
            x = (i * 313) % 1600
            y = (i * 173) % 900
            r = 2 + (i % 4) * 2
            body.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{N}" opacity="0.14"/>')
    elif slug == "corner-radii":
        for i, r in enumerate((300, 440, 580, 720)):
            body.append(f'<path d="M {1600-r} 0 H 1600 V {r} A {r} {r} 0 0 0 {1600-r} {r} Z" fill="{[BP, BM, BH, O][i]}" opacity="{0.9 if i < 3 else 0.12}"/>')
    elif slug == "gradient-blobs":
        defs = (brand.gradient_defs("g1", [(0, B, 0.75), (1, B, 0)]) +
                brand.gradient_defs("g2", [(0, O, 0.5), (1, O, 0)]))
        body.append(f'<circle cx="520" cy="300" r="420" fill="url(#g1)"/>')
        body.append(f'<circle cx="1160" cy="640" r="380" fill="url(#g2)"/>')
    return full(1600, 900, "".join(body), defs), title, desc


def build_light(spec):
    slug, title, desc = spec
    defs = ""
    body = []
    if slug == "paper-surface":
        body.append(f'<rect width="1600" height="900" fill="{PAPER}"/>')
    elif slug == "mist-surface":
        body.append(f'<rect width="1600" height="900" fill="{BM}"/>')
    elif slug == "haze-surface":
        body.append(f'<rect width="1600" height="900" fill="{BH}"/>')
    elif slug == "pale-surface":
        body.append(f'<rect width="1600" height="900" fill="{BP}"/>')
    elif slug == "paper-to-white":
        defs = brand.gradient_defs("g", [(0, PAPER, 1), (1, WHITE, 1)], y2=1)
        body.append('<rect width="1600" height="900" fill="url(#g)"/>')
    elif slug == "warm-corner-glow":
        defs = (f'<radialGradient id="g" cx="1" cy="0" r="0.9">'
                '<stop offset="0" stop-color="#FF6B50" stop-opacity="0.18"/>'
                '<stop offset="1" stop-color="#FF6B50" stop-opacity="0"/></radialGradient>')
        body.append(f'<rect width="1600" height="900" fill="{PAPER}"/>')
        body.append('<rect width="1600" height="900" fill="url(#g)"/>')
    elif slug == "paper-dots":
        defs = p_dots(22, 1.6, N, 0.10)
        body.append(f'<rect width="1600" height="900" fill="{PAPER}"/>')
        body.append('<rect width="1600" height="900" fill="url(#p)"/>')
    elif slug == "white-panel-lines":
        defs = p_grid(40, LN, 1)
        body.append(f'<rect width="1600" height="900" fill="{WHITE}"/>')
        body.append('<rect width="1600" height="900" fill="url(#p)"/>')
    elif slug == "pale-dots":
        defs = p_dots(26, 2.0, B, 0.28)
        body.append(f'<rect width="1600" height="900" fill="{BM}"/>')
        body.append('<rect width="1600" height="900" fill="url(#p)"/>')
    return full(1600, 900, "".join(body), defs), title, desc


def build_dark(spec):
    slug, title, desc = spec
    defs = ""
    body = []
    if slug == "deep-navy-surface":
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
    elif slug == "navy-gradient-surface":
        defs = brand.gradient_defs("g", [(0, brand.NAVY_SOFT, 1), (1, brand.NAVY_DEEP, 1)])
        body.append('<rect width="1600" height="900" fill="url(#g)"/>')
    elif slug == "navy-dots":
        defs = p_dots(24, 2.0, WHITE, 0.10)
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
        body.append('<rect width="1600" height="900" fill="url(#p)"/>')
    elif slug == "navy-grid":
        defs = p_grid(48, WHITE, 1).replace('stroke-width="1"', 'stroke-width="1" opacity="0.08"')
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
        body.append('<rect width="1600" height="900" fill="url(#p)"/>')
    elif slug == "navy-arcs":
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
        for i, r in enumerate((260, 420, 580, 740)):
            body.append(f'<path d="M {1600-r} 900 A {r} {r} 0 0 1 1600 {900-r}" fill="none" stroke="{B}" stroke-width="20" opacity="{0.22 - i*0.04}"/>')
    elif slug == "navy-waves":
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
        for i in range(6):
            pts = brand.wave_points(-120, 1720, 220 + i * 110, 52, 2.4 + i * 0.3, 80, phase=i * 0.7)
            d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
            body.append(f'<path d="{d}" fill="none" stroke="{B}" stroke-width="9" opacity="{0.28 - i*0.035}"/>')
    elif slug == "navy-glow":
        defs = (f'<radialGradient id="g" cx="1" cy="0.1" r="0.85">'
                '<stop offset="0" stop-color="#8DB5F4" stop-opacity="0.30"/>'
                '<stop offset="1" stop-color="#8DB5F4" stop-opacity="0"/></radialGradient>')
        body.append(f'<rect width="1600" height="900" fill="{N}"/>')
        body.append('<rect width="1600" height="900" fill="url(#g)"/>')
    elif slug == "dark-blue-gradient":
        defs = brand.gradient_defs("g", [(0, brand.NAVY_SOFT, 1), (0.6, N, 1), (1, brand.NAVY_DEEP, 1)])
        body.append('<rect width="1600" height="900" fill="url(#g)"/>')
    return full(1600, 900, "".join(body), defs), title, desc


def build_section(spec):
    slug, title, desc = spec
    defs = ""
    body = []
    if slug == "soft-divider":
        body.append(f'<rect width="1600" height="120" fill="{BM}"/>')
        body.append(f'<rect y="118" width="1600" height="2" fill="{LN}"/>')
    elif slug == "curve-divider":
        pts = brand.wave_points(-100, 1700, 60, 60, 1.2, 60)
        d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
        body.append(f'<path d="{d} L 1700 160 L -100 160 Z" fill="{BM}"/>')
    elif slug == "wave-divider":
        pts = brand.wave_points(-100, 1700, 70, 34, 2.4, 80)
        d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
        body.append(f'<path d="{d} L 1700 160 L -100 160 Z" fill="{BP}"/>')
    elif slug == "angled-divider":
        body.append(f'<path d="M 0 160 L 1600 0 L 1600 120 L 0 120 Z" fill="{BM}"/>')
    elif slug == "panel-card":
        body.append(f'<rect x="40" y="40" width="1520" height="820" rx="36" fill="{WHITE}" stroke="{LN}" stroke-width="2"/>')
    elif slug == "hero-panel":
        body.append(f'<rect x="0" y="0" width="1600" height="520" rx="0" fill="{BM}"/>')
        body.append(f'<path d="{brand.catmull_to_path([(0, 520), (420, 470), (900, 560), (1600, 480)], closed=False)} L 1600 620 L 0 620 Z" fill="{BP}"/>')
    elif slug == "sidebar-panel":
        body.append(f'<rect width="360" height="900" fill="{BM}"/>')
        body.append(f'<rect x="358" width="2" height="900" fill="{LN}"/>')
    elif slug == "modal-panel":
        body.append(f'<rect width="1600" height="900" fill="{N}" opacity="0.28"/>')
        body.append(f'<rect x="360" y="140" width="880" height="620" rx="28" fill="{WHITE}"/>')
    return full(1600, 900, "".join(body), defs), title, desc


FOLDERS = [
    ("geometric", geometric_specs(), build_geometric),
    ("educational", educational_specs(), build_educational),
    ("gradients", gradient_specs(), build_gradient),
    ("abstract", abstract_specs(), build_abstract),
    ("light", light_specs(), build_light),
    ("dark", dark_specs(), build_dark),
    ("sections", section_specs(), build_section),
]


def main() -> int:
    records = []
    total = 0
    for folder, specs, builder in FOLDERS:
        for spec in specs:
            doc, title, desc = builder(spec)
            slug = spec[0]
            path = os.path.join(OUT, folder, f"nerdlyy-bg-{slug}.svg")
            brand.write_asset(path, doc)
            total += 1
            records.append({
                "id": brand.asset_id("background", slug),
                "name": title,
                "category": "backgrounds",
                "subcategory": folder,
                "format": "svg",
                "path": os.path.relpath(path, brand.ASSETS_ROOT),
                "dimensions": "1600x900",
                "duration_ms": None,
                "description": desc,
                "tags": ["background", folder, "web"],
                "license": "Nerdlyy Original Asset License (NOA-1.0)",
                "source": "Original - generated by assets/source/generators/gen_backgrounds.py",
                "recommended_usage": "Section, card or page background in the Nerdlyy web app.",
                "author": "Nerdlyy Creative Asset Team",
                "version": "1.0.0",
            })
    assert total == 75, f"expected 75 backgrounds, got {total}"
    brand.write_meta("backgrounds", records)
    print(f"backgrounds written: {total}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
