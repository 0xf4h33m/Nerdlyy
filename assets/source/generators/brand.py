"""
Nerdlyy shared brand + generation toolkit.

Single source of truth for the Nerdlyy asset library. Every generator script
imports from here so that colour, geometry and typography stay consistent.

Palette values are sampled directly from the official brand guidelines poster
(assets/branding/nerdlyy/guidelines/nerdlyy-brand-guidelines.png).
"""

from __future__ import annotations

import hashlib
import json
import math
import os
from typing import Any, Dict, Iterable, List, Optional

# --------------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------------

ASSETS_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
META_DIR = os.path.join(ASSETS_ROOT, "source", "_meta")
SOURCE_DIR = os.path.join(ASSETS_ROOT, "source", "generators")

# --------------------------------------------------------------------------
# Brand palette  (sampled from the official guidelines poster)
# --------------------------------------------------------------------------

NAVY = "#001E4E"        # Deep navy  - primary brand colour, icon strokes, text
NAVY_DEEP = "#001647"   # Darker navy - shadows, dark-mode surfaces
NAVY_SOFT = "#16336B"   # Mid navy   - secondary strokes on dark surfaces
ORANGE = "#FF6B50"      # Nerdlyy orange - accent, highlights, active state
ORANGE_SOFT = "#FF927A"  # Lightened orange for gradients
BLUE = "#8DB5F4"        # Nerdlyy blue - secondary accent
BLUE_DEEP = "#4F86E0"   # Saturated blue for gradient stops
BLUE_PALE = "#DDE9FC"   # Pale blue tint - panel fills
BLUE_MIST = "#EEF4FD"   # Very pale blue - page tint
BLUE_HAZE = "#E8F0FD"   # Pale blue tint - section fills
PAPER = "#F7F5F0"       # Warm off-white - app background
PAPER_DEEP = "#EFEDE7"  # Slightly deeper paper - cards
NEUTRAL = "#8A93A6"     # Muted slate - secondary text / inactive strokes
LINE = "#DDE3EE"        # Hairline / divider
WHITE = "#FFFFFF"
INK = "#0B1B3A"         # Text on light surfaces

# Ordered brand ramp used by generators so palettes never drift.
BRAND = {
    "navy": NAVY,
    "navy_deep": NAVY_DEEP,
    "navy_soft": NAVY_SOFT,
    "orange": ORANGE,
    "orange_soft": ORANGE_SOFT,
    "blue": BLUE,
    "blue_deep": BLUE_DEEP,
    "blue_pale": BLUE_PALE,
    "blue_mist": BLUE_MIST,
    "blue_haze": BLUE_HAZE,
    "paper": PAPER,
    "paper_deep": PAPER_DEEP,
    "neutral": NEUTRAL,
    "line": LINE,
    "white": WHITE,
    "ink": INK,
}

# Categorical ramp for charts / diagrams (brand-first, no neon).
DATA_RAMP = [NAVY, BLUE, ORANGE, NAVY_SOFT, BLUE_DEEP, ORANGE_SOFT]

# Dark-mode surface colours
DARK_SURFACE = "#0A1F47"
DARK_SURFACE_2 = "#0E2A5C"
DARK_LINE = "#1D3E7A"

# Typography (from the official guidelines sheet)
FONT_HEADING = "Inter Display"
FONT_BODY = "Inter"

# --------------------------------------------------------------------------
# SVG helpers
# --------------------------------------------------------------------------

ICON_SIZE = 24          # UI icons live on a 24 x 24 grid
STROKE = 1.7           # default stroke width for UI icons
STROKE_LIGHT = 1.55    # slightly lighter stroke for large illustrations


def fmt(n: float) -> str:
    """Compact number formatting for SVG output."""
    if isinstance(n, int):
        return str(n)
    r = round(float(n), 2)
    if r == int(r):
        return str(int(r))
    return f"{r:g}"


def svg_document(
    body: str,
    width: int,
    height: int,
    *,
    viewbox: Optional[str] = None,
    title: str = "",
    desc: str = "",
    defs: str = "",
    background: Optional[str] = None,
    extra_attrs: str = "",
) -> str:
    """Wrap SVG body markup in a complete, valid SVG document."""
    vb = viewbox or f"0 0 {width} {height}"
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="{vb}" fill="none" role="img"{extra_attrs}>',
    ]
    if title:
        parts.append(f'<title>{title}</title>')
    if desc:
        parts.append(f'<desc>{desc}</desc>')
    if defs:
        parts.append(f"<defs>{defs}</defs>")
    if background:
        parts.append(f'<rect width="{width}" height="{height}" fill="{background}"/>')
    parts.append(body)
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def icon_document(body: str, title: str = "", desc: str = "") -> str:
    """A 24x24 UI icon with consistent stroke defaults applied to the group."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{ICON_SIZE}" height="{ICON_SIZE}" '
        f'viewBox="0 0 24 24" fill="none" role="img">'
        + (f"<title>{title}</title>" if title else "")
        + (f"<desc>{desc}</desc>" if desc else "")
        + f'<g stroke="{NAVY}" stroke-width="{STROKE}" stroke-linecap="round" stroke-linejoin="round">'
        + body
        + "</g></svg>\n"
    )


def gradient_defs(gid: str, stops: Iterable[tuple], *, x1=0, y1=0, x2=1, y2=1) -> str:
    """Build a linearGradient definition.

    stops: iterable of (offset, colour, opacity)
    """
    s = []
    for off, col, opa in stops:
        s.append(f'<stop offset="{fmt(off)}" stop-color="{col}" stop-opacity="{fmt(opa)}"/>')
    return (
        f'<linearGradient id="{gid}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">'
        + "".join(s)
        + "</linearGradient>"
    )


def write_asset(path: str, content: str, *, binary: bool = False) -> str:
    """Write an asset, creating parent directories. Returns the path."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    mode = "wb" if binary else "w"
    with open(path, mode) as fh:
        fh.write(content)
    return path


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def asset_id(category: str, name: str) -> str:
    """Stable unique identifier, e.g. icon-navigation-home -> NRD-ICON-0007."""
    slug = f"{category}-{name}".lower()
    slug = "".join(ch if ch.isalnum() else "-" for ch in slug)
    slug = "-".join(p for p in slug.split("-") if p)
    return slug


def write_meta(category: str, records: List[Dict[str, Any]]) -> str:
    """Persist a category metadata fragment for the manifest builder."""
    os.makedirs(META_DIR, exist_ok=True)
    path = os.path.join(META_DIR, f"{category}.json")
    with open(path, "w") as fh:
        json.dump({"category": category, "assets": records}, fh, indent=2, sort_keys=True)
    return path


def load_meta(category: str) -> List[Dict[str, Any]]:
    path = os.path.join(META_DIR, f"{category}.json")
    if not os.path.exists(path):
        return []
    with open(path) as fh:
        return json.load(fh).get("assets", [])


# --------------------------------------------------------------------------
# Geometry helpers (shared by illustrations / backgrounds / diagrams)
# --------------------------------------------------------------------------

def pt(x: float, y: float) -> str:
    return f"{fmt(x)},{fmt(y)}"


def polygon_points(points: Iterable[tuple]) -> str:
    return " ".join(pt(x, y) for x, y in points)


def polar(cx: float, cy: float, r: float, angle_deg: float) -> tuple:
    a = math.radians(angle_deg)
    return (cx + r * math.cos(a), cy + r * math.sin(a))


def star_points(cx: float, cy: float, r_outer: float, r_inner: float, tips: int,
                rotation: float = -90.0) -> List[tuple]:
    """The Nerdlyy sparkle is a 4-point concave star; this generalises it."""
    pts = []
    step = 360.0 / (tips * 2)
    for i in range(tips * 2):
        r = r_outer if i % 2 == 0 else r_inner
        a = rotation + i * step
        pts.append(polar(cx, cy, r, a))
    return pts


def catmull_to_path(points: List[tuple], closed: bool = False, tension: float = 1.0) -> str:
    """Smooth cubic path through points (Catmull-Rom -> Bezier)."""
    if len(points) < 2:
        return ""
    p = list(points)
    if closed:
        p = [p[-1]] + p + [p[0], p[1]]
    else:
        p = [p[0]] + p + [p[-1]]
    d = f"M {fmt(p[1][0])} {fmt(p[1][1])}"
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0 * tension, p1[1] + (p2[1] - p0[1]) / 6.0 * tension)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0 * tension, p2[1] - (p3[1] - p1[1]) / 6.0 * tension)
        d += f" C {fmt(c1[0])} {fmt(c1[1])}, {fmt(c2[0])} {fmt(c2[1])}, {fmt(p2[0])} {fmt(p2[1])}"
    if closed:
        d += " Z"
    return d


def smooth_curve(x0: float, x1: float, y0: float, y1: float, steps: int = 48) -> str:
    """Path string for a smooth cubic-ish curve between two points."""
    return (
        f"M {fmt(x0)} {fmt(y0)} "
        f"C {fmt(x0 + (x1 - x0) * 0.35)} {fmt(y0)}, {fmt(x0 + (x1 - x0) * 0.65)} {fmt(y1)}, "
        f"{fmt(x1)} {fmt(y1)}"
    )


def map_range(v: float, a0: float, a1: float, b0: float, b1: float) -> float:
    if a1 == a0:
        return b0
    return b0 + (v - a0) / (a1 - a0) * (b1 - b0)


def spiral_points(cx: float, cy: float, r0: float, r1: float, turns: float,
                  steps: int = 120, phase: float = 0.0) -> List[tuple]:
    pts = []
    for i in range(steps + 1):
        t = i / steps
        a = phase + t * turns * 2 * math.pi
        r = r0 + (r1 - r0) * t
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def wave_points(x0: float, x1: float, cy: float, amp: float, cycles: float,
                steps: int = 64, phase: float = 0.0) -> List[tuple]:
    pts = []
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = cy + amp * math.sin(2 * math.pi * cycles * t + phase)
        pts.append((x, y))
    return pts


def arc_path(cx: float, cy: float, r: float, a0: float, a1: float) -> str:
    x0, y0 = polar(cx, cy, r, a0)
    x1, y1 = polar(cx, cy, r, a1)
    large = 1 if abs(a1 - a0) > 180 else 0
    sweep = 1 if a1 > a0 else 0
    return f"M {fmt(x0)} {fmt(y0)} A {fmt(r)} {fmt(r)} 0 {large} {sweep} {fmt(x1)} {fmt(y1)}"


def regular_polygon(cx: float, cy: float, r: float, sides: int, rotation: float = -90.0):
    return [polar(cx, cy, r, rotation + i * 360.0 / sides) for i in range(sides)]


def arrow_marker_defs(gid: str = "arrow", colour: str = NAVY, size: float = 5.0) -> str:
    return (
        f'<marker id="{gid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="{fmt(size)}" '
        f'markerHeight="{fmt(size)}" orient="auto-start-reverse">'
        f'<path d="M 0 0 L 10 5 L 0 10 z" fill="{colour}"/></marker>'
    )
