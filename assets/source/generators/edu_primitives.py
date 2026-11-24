"""Shared drawing primitives for the Nerdlyy educational diagram library."""

from __future__ import annotations

import math

import brand

N, O, B = brand.NAVY, brand.ORANGE, brand.BLUE
BP, BM, BH = brand.BLUE_PALE, brand.BLUE_MIST, brand.BLUE_HAZE
LN, NE = brand.LINE, brand.NEUTRAL
OS, BD, NS = brand.ORANGE_SOFT, brand.BLUE_DEEP, brand.NAVY_SOFT
WH, PP = "#ffffff", brand.PAPER


def F(v):
    return brand.fmt(v)


def T(x, y, s, size=16, col=N, anchor="middle", weight=600):
    return (f'<text x="{F(x)}" y="{F(y)}" font-family="Inter, sans-serif" font-size="{F(size)}" '
            f'font-weight="{weight}" fill="{col}" text-anchor="{anchor}">{s}</text>')


def seg(x1, y1, x2, y2, col=N, sw=3, dash="", marker="", cap="round"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = f' marker-end="url(#{marker})"' if marker else ""
    return (f'<path d="M {F(x1)} {F(y1)} L {F(x2)} {F(y2)}" stroke="{col}" stroke-width="{F(sw)}" '
            f'stroke-linecap="{cap}"{d}{m}/>')


def circ(cx, cy, r, fill="none", col=N, sw=3, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<circle cx="{F(cx)}" cy="{F(cy)}" r="{F(r)}" fill="{fill}" stroke="{col}" '
            f'stroke-width="{F(sw)}"{d}/>')


def rrect(x, y, w, h, r=10, fill=BP, col="", sw=2, dash=""):
    s = f' stroke="{col}" stroke-width="{F(sw)}"' if col else ""
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{F(x)}" y="{F(y)}" width="{F(w)}" height="{F(h)}" rx="{F(r)}" fill="{fill}"{s}{d}/>')


def poly(pts, fill="none", col=N, sw=3, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polygon points="{brand.polygon_points(pts)}" fill="{fill}" stroke="{col}" '
            f'stroke-width="{F(sw)}" stroke-linejoin="round"{d}/>')


def curve(pts, col=N, sw=3, dash="", closed=False, marker=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = f' marker-end="url(#{marker})"' if marker else ""
    return (f'<path d="{brand.catmull_to_path(pts, closed=closed)}" fill="none" stroke="{col}" '
            f'stroke-width="{F(sw)}" stroke-linecap="round"{d}{m}/>')


def wave(x0, x1, cy, amp, cycles, col=N, sw=3, dash="", steps=72):
    pts = brand.wave_points(x0, x1, cy, amp, cycles, steps)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return ('<path d="M ' + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
            + f'" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linecap="round"{d}/>')


def grid(x0, y0, w, h, step=40, col=LN):
    out = []
    nx = int(w / step)
    ny = int(h / step)
    for i in range(nx + 1):
        out.append(seg(x0 + i * step, y0, x0 + i * step, y0 + ny * step, col, 1.4, cap="butt"))
    for j in range(ny + 1):
        out.append(seg(x0, y0 + j * step, x0 + nx * step, y0 + j * step, col, 1.4, cap="butt"))
    return "".join(out)


def axes(x0, y0, x1, y1, col=N, sw=3):
    """L-shaped axes with arrow tips pointing right (x) and up (y)."""
    return (f'<path d="M {F(x0)} {F(y1)} L {F(x1)} {F(y1)}" stroke="{col}" stroke-width="{F(sw)}" '
            f'stroke-linecap="round" marker-end="url(#ar)"/>'
            f'<path d="M {F(x0)} {F(y1)} L {F(x0)} {F(y0)}" stroke="{col}" stroke-width="{F(sw)}" '
            f'stroke-linecap="round" marker-end="url(#ar)"/>')


def ticks(x0, x1, y, n, col=N, sw=2.4, size=14):
    out = []
    step = (x1 - x0) / (n - 1) if n > 1 else 0
    for i in range(n):
        x = x0 + i * step
        out.append(seg(x, y, x, y + 8, col, sw))
        out.append(T(x, y + 28, str(i), size, col))
    return "".join(out)


def dot_at(x, y, r=7, col=O):
    return circ(x, y, r, col, col, 0)


def arrows_defs(gid_a="ar", gid_o="ao"):
    return brand.arrow_marker_defs(gid_a, N, 5.0) + brand.arrow_marker_defs(gid_o, O, 5.0)


def battery(x, y, h=46, col=N):
    """Battery symbol: long plate + short plate."""
    return (seg(x - 16, y - h / 2, x - 16, y + h / 2, col, 5) +
            seg(x - 6, y - h / 4, x - 6, y + h / 4, col, 5) +
            seg(x + 6, y - h / 2, x + 6, y + h / 2, col, 3) +
            seg(x + 16, y - h / 4, x + 16, y + h / 4, col, 3))


def bulb(x, y, r=16, col=N):
    return circ(x, y, r, WH, col, 3) + (f'<path d="M {F(x - r * 0.707)} {F(y - r * 0.707)} '
                                        f'L {F(x + r * 0.707)} {F(y + r * 0.707)} '
                                        f'M {F(x - r * 0.707)} {F(y + r * 0.707)} '
                                        f'L {F(x + r * 0.707)} {F(y - r * 0.707)}" '
                                        f'stroke="{col}" stroke-width="2.6" stroke-linecap="round"/>')


def chip_box(x, y, w, h, label, fill=BP, col=N, size=17):
    return rrect(x, y, w, h, 12, fill, col, 2.6) + T(x + w / 2, y + h / 2 + size * 0.36, label, size, col)


def diamond(cx, cy, w, h, label, fill=BM, col=N, size=15):
    pts = [(cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2), (cx - w / 2, cy)]
    return poly(pts, fill, col, 2.6) + T(cx, cy + size * 0.36, label, size, col)


def elec(x, y, col=B):
    return circ(x, y, 7, col, N, 2)


def right_angle_mark(x, y, dx, dy, size=16, col=N):
    return (f'<path d="M {F(x + dx * size)} {F(y)} L {F(x + dx * size)} {F(y + dy * size)} '
            f'L {F(x)} {F(y + dy * size)}" fill="none" stroke="{col}" stroke-width="2.4"/>')


def angle_arc(cx, cy, r, a0, a1, col=O, sw=3):
    return f'<path d="{brand.arc_path(cx, cy, r, a0, a1)}" fill="none" stroke="{col}" stroke-width="{F(sw)}"/>'


def wire(pts, col=N, sw=3):
    d = "M " + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linecap="round" stroke-linejoin="round"/>'


def wedge(cx, cy, r, a0, a1, fill=BP, col=N, sw=2.6):
    """Filled pie wedge from angle a0 to a1 (degrees, clockwise on screen)."""
    x0, y0 = brand.polar(cx, cy, r, a0)
    x1, y1 = brand.polar(cx, cy, r, a1)
    large = 1 if (a1 - a0) > 180 else 0
    return (f'<path d="M {F(cx)} {F(cy)} L {F(x0)} {F(y0)} A {F(r)} {F(r)} 0 {large} 1 {F(x1)} {F(y1)} Z" '
            f'fill="{fill}" stroke="{col}" stroke-width="{F(sw)}" stroke-linejoin="round"/>')


def dotted(d, col=N, sw=3, dash="8 8", cap="round"):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linecap="{cap}" stroke-dasharray="{dash}"/>'
