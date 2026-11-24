"""Subject + prop drawing routines shared by the Nerdlyy illustration generator.

Each routine returns SVG markup for one distinct visual subject. Subjects are
drawn from primitives (lines, arcs, polygons) so they stay crisp at any size
and consistent with the 1.7px-stroke icon language.
"""

from __future__ import annotations

import math

import brand

N = brand.NAVY
O = brand.ORANGE
B = brand.BLUE
BP = brand.BLUE_PALE
SL = brand.NEUTRAL
LN = brand.LINE
P = brand.PAPER


def _s(x, y, cx, cy, s=1.0):
    return (cx + (x - 12) * s, cy + (y - 12) * s)


def subject_book(cx, cy, s=1.0):
    left = ((cx - 10 * s, cy - 7 * s), (cx - 1.2 * s, cy - 5.4 * s), (cx - 1.2 * s, cy + 8.4 * s), (cx - 10 * s, cy + 6 * s))
    right = ((cx + 10 * s, cy - 7 * s), (cx + 1.2 * s, cy - 5.4 * s), (cx + 1.2 * s, cy + 8.4 * s), (cx + 10 * s, cy + 6 * s))
    def page(p):
        return (f'<path d="M {brand.fmt(p[0][0])} {brand.fmt(p[0][1])} Q {brand.fmt((p[0][0]+p[1][0])/2)} {brand.fmt(p[0][1]-1.2*s)} '
                f'{brand.fmt(p[1][0])} {brand.fmt(p[1][1])} L {brand.fmt(p[2][0])} {brand.fmt(p[2][1])} Q {brand.fmt((p[2][0]+p[3][0])/2)} {brand.fmt(p[3][1]+1.2*s)} '
                f'{brand.fmt(p[3][0])} {brand.fmt(p[3][1])} Z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>')
    lines = []
    for i in range(3):
        y = cy - 2.4 * s + i * 3.2 * s
        lines.append(f'<path d="M {brand.fmt(cx-8.4*s)} {brand.fmt(y)} h 5.6" stroke="{N}" stroke-width="{brand.fmt(1.1*s)}" stroke-linecap="round" opacity="0.55"/>')
        lines.append(f'<path d="M {brand.fmt(cx+2.8*s)} {brand.fmt(y)} h 5.6" stroke="{N}" stroke-width="{brand.fmt(1.1*s)}" stroke-linecap="round" opacity="0.55"/>')
    spine = f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-6.2*s)} V {brand.fmt(cy+8.4*s)}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linecap="round"/>'
    return page(left) + page(right) + spine + "".join(lines)


def subject_folder(cx, cy, s=1.0):
    d = (f"M {cx-11*s} {cy-7*s} h 7 l 2.4 3 h 9.6 a 2 2 0 0 1 2 2 v 8 a 2 2 0 0 1 -2 2 h -19 a 2 2 0 0 1 -2 -2 v -11 a 2 2 0 0 1 2 -2 z")
    return (f'<path d="{d}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-11*s)} {brand.fmt(cy-1*s)} h 22" stroke="{O}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>')


def subject_search(cx, cy, s=1.0):
    return (f'<circle cx="{brand.fmt(cx-2.4*s)}" cy="{brand.fmt(cy-2.4*s)}" r="{brand.fmt(7*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx+2.8*s)} {brand.fmt(cy+2.8*s)} L {brand.fmt(cx+9*s)} {brand.fmt(cy+9*s)}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx-5.4*s)} {brand.fmt(cy-2.4*s)} h 6" stroke="{SL}" stroke-width="{brand.fmt(1.3*s)}" stroke-linecap="round"/>')


def subject_chart(cx, cy, s=1.0):
    bars = [(0, 8), (1, 13), (2, 5)]
    out = [f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy+8*s)} V {brand.fmt(cy-8*s)} H {brand.fmt(cx+10*s)}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>']
    for i, hgt in bars:
        x = cx - 6.4 * s + i * 5.4 * s
        col = O if i == 2 else B
        out.append(f'<rect x="{brand.fmt(x)}" y="{brand.fmt(cy+8*s-hgt*s)}" width="{brand.fmt(3.4*s)}" height="{brand.fmt(hgt*s)}" rx="{brand.fmt(1*s)}" fill="{col}"/>')
    return "".join(out)


def subject_code(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-4*s)} {brand.fmt(cy-6*s)} L {brand.fmt(cx-9*s)} {brand.fmt(cy)} L {brand.fmt(cx-4*s)} {brand.fmt(cy+6*s)}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
            f'<path d="M {brand.fmt(cx+4*s)} {brand.fmt(cy-6*s)} L {brand.fmt(cx+9*s)} {brand.fmt(cy)} L {brand.fmt(cx+4*s)} {brand.fmt(cy+6*s)}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
            f'<path d="M {brand.fmt(cx+1.4*s)} {brand.fmt(cy-7*s)} L {brand.fmt(cx-1.4*s)} {brand.fmt(cy+7*s)}" stroke="{O}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>')


def subject_molecule(cx, cy, s=1.0):
    nodes = [(cx, cy - 8 * s), (cx + 8 * s, cy), (cx, cy + 8 * s), (cx - 8 * s, cy)]
    out = [f'<path d="M {brand.fmt(nodes[0][0])} {brand.fmt(nodes[0][1])} L {brand.fmt(nodes[1][0])} {brand.fmt(nodes[1][1])} L {brand.fmt(nodes[2][0])} {brand.fmt(nodes[2][1])} L {brand.fmt(nodes[3][0])} {brand.fmt(nodes[3][1])} Z" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" fill="none"/>']
    for i, (x, y) in enumerate(nodes):
        col = O if i == 0 else N
        out.append(f'<circle cx="{brand.fmt(x)}" cy="{brand.fmt(y)}" r="{brand.fmt(3.2*s)}" fill="{col}"/>')
    return "".join(out)


def subject_globe(cx, cy, s=1.0):
    return (f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(9*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<ellipse cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" rx="{brand.fmt(4*s)}" ry="{brand.fmt(9*s)}" stroke="{N}" stroke-width="{brand.fmt(1.2*s)}" fill="none"/>'
            f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy)} h 18" stroke="{N}" stroke-width="{brand.fmt(1.2*s)}"/>'
            f'<path d="M {brand.fmt(cx-7.4*s)} {brand.fmt(cy-5*s)} q 7 3 14 0" stroke="{O}" stroke-width="{brand.fmt(1.3*s)}" fill="none" stroke-linecap="round"/>')


def subject_orb(cx, cy, s=1.0):
    """Nerdlyy-style assistant orb: concave sparkle merged with a node graph."""
    pts = brand.star_points(cx, cy - 1 * s, 7 * s, 2.6 * s, 4, rotation=-90)
    poly = brand.polygon_points(pts)
    nodes = [(cx - 5 * s, cy + 8 * s), (cx + 1 * s, cy + 4 * s), (cx + 6.5 * s, cy + 7 * s)]
    gid = f"orb{int(round(cx * 10))}_{int(round(cy * 10))}_{int(round(s * 100))}"
    defs = brand.gradient_defs(gid, [(0, O, 1), (0.55, O, 1), (1, B, 1)])
    out = [f'<defs>{defs}</defs>']
    out.append(f'<path d="M {brand.fmt(nodes[0][0])} {brand.fmt(nodes[0][1])} L {brand.fmt(nodes[1][0])} {brand.fmt(nodes[1][1])} L {brand.fmt(nodes[2][0])} {brand.fmt(nodes[2][1])}" stroke="{N}" stroke-width="{brand.fmt(1.8*s)}" stroke-linecap="round" fill="none"/>')
    for i, (x, y) in enumerate(nodes):
        out.append(f'<circle cx="{brand.fmt(x)}" cy="{brand.fmt(y)}" r="{brand.fmt(2.6*s)}" fill="{N}"/>')
    out.append(f'<path d="M {poly} z" fill="url(#{gid})"/>')
    return "".join(out)


def subject_trophy(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-6*s)} {brand.fmt(cy-8*s)} h 12 v 5.4 a 6 6 0 0 1 -12 0 z" fill="{O}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-6*s)} {brand.fmt(cy-5*s)} h -3 a 2.6 2.6 0 0 0 2.6 3.4M {brand.fmt(cx+6*s)} {brand.fmt(cy-5*s)} h 3 a 2.6 2.6 0 0 1 -2.6 3.4" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" fill="none" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx)} {brand.fmt(cy+3.4*s)} v 4 M {brand.fmt(cx-4*s)} {brand.fmt(cy+8*s)} h 8" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>')


def subject_rocket(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-10*s)} c 4 3.4 5.4 7 5.4 10.4 v 3 h -10.8 v -3 c 0 -3.4 1.4 -7 5.4 -10.4 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy-3*s)}" r="{brand.fmt(2.4*s)}" fill="{O}"/>'
            f'<path d="M {brand.fmt(cx-5.4*s)} {brand.fmt(cy+3.4*s)} l -3 4.6 h 3 M {brand.fmt(cx+5.4*s)} {brand.fmt(cy+3.4*s)} l 3 4.6 h -3" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx-2.4*s)} {brand.fmt(cy+6.4*s)} q 2.4 5 4.8 0" stroke="{O}" stroke-width="{brand.fmt(1.7*s)}" fill="none" stroke-linecap="round"/>')


def subject_bulb(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-6*s)} {brand.fmt(cy-2*s)} a 6 6 0 1 1 12 0 c 0 3.4 -2.4 4.4 -2.4 7 h -7.2 c 0 -2.6 -2.4 -3.6 -2.4 -7 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-2.4*s)} {brand.fmt(cy+5*s)} h 4.8 M {brand.fmt(cx-2*s)} {brand.fmt(cy+8*s)} h 4" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx-1.6*s)} {brand.fmt(cy-3*s)} l 1.6 1.6 3.4-3.6" stroke="{O}" stroke-width="{brand.fmt(1.6*s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')


def subject_microscope(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-3*s)} {brand.fmt(cy-9*s)} h 5 v 7 h -5 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-0.6*s)} {brand.fmt(cy-2*s)} v 3" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}"/>'
            f'<path d="M {brand.fmt(cx-6*s)} {brand.fmt(cy+1*s)} h 9 a 3 3 0 0 1 0 6 h -9 a 3 3 0 0 1 0 -6 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}"/>'
            f'<path d="M {brand.fmt(cx-8*s)} {brand.fmt(cy+9*s)} h 13" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>')


def subject_calculator(cx, cy, s=1.0):
    out = [f'<rect x="{brand.fmt(cx-7*s)}" y="{brand.fmt(cy-10*s)}" width="{brand.fmt(14*s)}" height="{brand.fmt(20*s)}" rx="{brand.fmt(2.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>']
    out.append(f'<rect x="{brand.fmt(cx-4.6*s)}" y="{brand.fmt(cy-7.4*s)}" width="{brand.fmt(9.2*s)}" height="{brand.fmt(3.6*s)}" rx="{brand.fmt(1*s)}" fill="{O}"/>')
    for r in range(3):
        for c in range(3):
            out.append(f'<circle cx="{brand.fmt(cx-4.4*s+c*4.4*s)}" cy="{brand.fmt(cy-1.4*s+r*3.6*s)}" r="{brand.fmt(1.2*s)}" fill="{N}"/>')
    return "".join(out)


def subject_puzzle(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy-9*s)} h 7 a 2.6 2.6 0 1 0 5.2 0 h 6 v 6 a 2.6 2.6 0 1 1 0 5.2 v 6 h -7 a 2.6 2.6 0 1 0 -5.2 0 h -6 v -7 a 2.6 2.6 0 1 1 0 -5.2 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>')


def subject_calendar(cx, cy, s=1.0):
    return (f'<rect x="{brand.fmt(cx-9*s)}" y="{brand.fmt(cy-8*s)}" width="{brand.fmt(18*s)}" height="{brand.fmt(16*s)}" rx="{brand.fmt(2.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy-3.4*s)} h 18" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}"/>'
            f'<path d="M {brand.fmt(cx-4*s)} {brand.fmt(cy-10*s)} v 4 M {brand.fmt(cx+4*s)} {brand.fmt(cy-10*s)} v 4" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>'
            f'<circle cx="{brand.fmt(cx-3.6*s)}" cy="{brand.fmt(cy+2*s)}" r="{brand.fmt(1.6*s)}" fill="{O}"/>'
            f'<circle cx="{brand.fmt(cx+3.6*s)}" cy="{brand.fmt(cy+2*s)}" r="{brand.fmt(1.6*s)}" fill="{O}"/>')


def subject_chat(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy-7*s)} h 18 a 2.4 2.4 0 0 1 2.4 2.4 v 8 a 2.4 2.4 0 0 1 -2.4 2.4 h -11 l -5 4 v -4 h -2 a 2.4 2.4 0 0 1 -2.4 -2.4 v -8 a 2.4 2.4 0 0 1 2.4 -2.4 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<circle cx="{brand.fmt(cx-4*s)}" cy="{brand.fmt(cy-0.6*s)}" r="{brand.fmt(1.5*s)}" fill="{N}"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy-0.6*s)}" r="{brand.fmt(1.5*s)}" fill="{O}"/>'
            f'<circle cx="{brand.fmt(cx+4*s)}" cy="{brand.fmt(cy-0.6*s)}" r="{brand.fmt(1.5*s)}" fill="{N}"/>')


def subject_music(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-1*s)} {brand.fmt(cy-8*s)} v 12" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx-1*s)} {brand.fmt(cy-8*s)} q 7 -2.6 7 1.4 q 0 2 -3.4 2.6" stroke="{O}" stroke-width="{brand.fmt(1.7*s)}" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="{brand.fmt(cx-3.4*s)}" cy="{brand.fmt(cy+4*s)}" rx="{brand.fmt(3.4*s)}" ry="{brand.fmt(2.6*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}"/>')


def subject_camera(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy-5*s)} h 4.6 l 1.6 -2.6 h 7.6 l 1.6 2.6 h 4.6 a 2 2 0 0 1 2 2 v 9 a 2 2 0 0 1 -2 2 h -20 a 2 2 0 0 1 -2 -2 v -9 a 2 2 0 0 1 2 -2 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy+1*s)}" r="{brand.fmt(4.4*s)}" fill="none" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy+1*s)}" r="{brand.fmt(1.8*s)}" fill="{O}"/>')


def subject_map(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy-6*s)} l 6.6 -2.6 v 14 l -6.6 2.6 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-3.4*s)} {brand.fmt(cy-8.6*s)} l 6.6 -2.6 v 14 l -6.6 2.6 z" fill="#ffffff" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx+3.2*s)} {brand.fmt(cy-11.2*s)} l 6.8 -2.6 v 14 l -6.8 2.6 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>')


def subject_clock(cx, cy, s=1.0):
    return (f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(9.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-5.4*s)} V {brand.fmt(cy)} l 4 2.4" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(1.3*s)}" fill="{O}"/>')


def subject_gear(cx, cy, s=1.0):
    pts = []
    for i in range(8):
        a = i * 45
        r1, r2 = 6 * s, 9.6 * s
        a0 = math.radians(a - 13)
        a1 = math.radians(a + 13)
        pts.append((cx + r2 * math.cos(a0), cy + r2 * math.sin(a0)))
        pts.append((cx + r1 * math.cos(a1), cy + r1 * math.sin(a1)))
    d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts) + " Z"
    return (f'<path d="{d}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" stroke-linejoin="round"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(3*s)}" fill="#ffffff" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}"/>')


def subject_mail(cx, cy, s=1.0):
    return (f'<rect x="{brand.fmt(cx-10*s)}" y="{brand.fmt(cy-7*s)}" width="{brand.fmt(20*s)}" height="{brand.fmt(14*s)}" rx="{brand.fmt(2.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy-6*s)} l 10 7 l 10 -7" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" fill="none" stroke-linejoin="round"/>')


def subject_bell(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-7*s)} {brand.fmt(cy+4*s)} q 7 -1 7 -8 a 7 7 0 0 0 -14 0 q 0 7 -7 8 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-2.6*s)} {brand.fmt(cy+7*s)} a 2.6 2.6 0 0 0 5.2 0" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" fill="none" stroke-linecap="round"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy-9.6*s)}" r="{brand.fmt(1.8*s)}" fill="{O}"/>')


def subject_star(cx, cy, s=1.0):
    pts = brand.star_points(cx, cy, 9.4 * s, 4.2 * s, 5, rotation=-90)
    return (f'<path d="M {brand.polygon_points(pts)} z" fill="{O}" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" stroke-linejoin="round"/>')


def subject_cloud(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-9*s)} {brand.fmt(cy+3*s)} a 4.6 4.6 0 0 1 1 -9 a 6 6 0 0 1 11.4 1.4 a 3.8 3.8 0 0 1 -0.6 7.6 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>')


def subject_layers(cx, cy, s=1.0):
    out = []
    for i, col in enumerate((B, O, N)):
        y = cy - 6 * s + i * 5 * s
        out.append(f'<path d="M {brand.fmt(cx)} {brand.fmt(y)} l 9 4.6 l -9 4.6 l -9 -4.6 z" fill="{col}" stroke="{N}" stroke-width="{brand.fmt(1.3*s)}" stroke-linejoin="round"/>')
    return "".join(out)


def subject_hexagon(cx, cy, s=1.0):
    pts = brand.regular_polygon(cx, cy, 9 * s, 6, rotation=-90)
    return (f'<path d="M {brand.polygon_points(pts)} z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-4.6*s)} {brand.fmt(cy+2.4*s)} l 3 -5.2 l 3 5.2 z" fill="{O}" stroke="none"/>')


def subject_wave(cx, cy, s=1.0):
    pts = brand.wave_points(cx - 11 * s, cx + 11 * s, cy, 4 * s, 1.6, 48)
    d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
    return (f'<path d="{d}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" fill="none" stroke-linecap="round"/>'
            f'<path d="M {brand.fmt(cx-11*s)} {brand.fmt(cy+6*s)} q 5.5 -3 11 0 t 11 0" stroke="{O}" stroke-width="{brand.fmt(1.5*s)}" fill="none" stroke-linecap="round"/>')


def subject_ruler(cx, cy, s=1.0):
    return (f'<g transform="rotate(-18 {brand.fmt(cx)} {brand.fmt(cy)})"><rect x="{brand.fmt(cx-12*s)}" y="{brand.fmt(cy-3.4*s)}" width="{brand.fmt(24*s)}" height="{brand.fmt(6.8*s)}" rx="{brand.fmt(1.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}"/>'
            f'<path d="M {brand.fmt(cx-8*s)} {brand.fmt(cy-3.4*s)} v 2.6 M {brand.fmt(cx-4*s)} {brand.fmt(cy-3.4*s)} v 3.8 M {brand.fmt(cx)} {brand.fmt(cy-3.4*s)} v 2.6 M {brand.fmt(cx+4*s)} {brand.fmt(cy-3.4*s)} v 3.8 M {brand.fmt(cx+8*s)} {brand.fmt(cy-3.4*s)} v 2.6" stroke="{N}" stroke-width="{brand.fmt(1.2*s)}"/></g>')


def subject_pyramid(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-9*s)} L {brand.fmt(cx+10*s)} {brand.fmt(cy+7*s)} H {brand.fmt(cx-10*s)} z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-9*s)} L {brand.fmt(cx)} {brand.fmt(cy+7*s)}" stroke="{N}" stroke-width="{brand.fmt(1.2*s)}" stroke-dasharray="3 3"/>'
            f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy+7*s)} H {brand.fmt(cx+10*s)}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linecap="round"/>')


def subject_flask(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-3.4*s)} {brand.fmt(cy-9*s)} v 6 l -4.6 9.4 a 2 2 0 0 0 1.7 3 h 11.8 a 2 2 0 0 0 1.7 -3 l -4.6 -9.4 v -6" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-5.4*s)} {brand.fmt(cy+1*s)} h 10.8" stroke="{O}" stroke-width="{brand.fmt(1.5*s)}" stroke-linecap="round"/>')


def subject_dna(cx, cy, s=1.0):
    out = []
    for t in range(0, 21):
        y = cy - 10 * s + t * s
        off = math.sin(t / 20 * math.pi * 2) * 6 * s
        out.append(f'<path d="M {brand.fmt(cx+off)} {brand.fmt(y)} L {brand.fmt(cx-off)} {brand.fmt(y)}" stroke="{LN}" stroke-width="{brand.fmt(1.2*s)}"/>')
    for side in (-1, 1):
        pts = []
        for t in range(0, 41):
            yy = cy - 10 * s + t * 0.5 * s
            off = math.sin(t / 40 * math.pi * 2) * 6 * s * side
            pts.append((cx + off, yy))
        d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
        out.append(f'<path d="{d}" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" fill="none" stroke-linecap="round"/>')
    return "".join(out)


def subject_lightning(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx+2.4*s)} {brand.fmt(cy-10*s)} L {brand.fmt(cx-6*s)} {brand.fmt(cy+1*s)} h 5.4 L {brand.fmt(cx-2.4*s)} {brand.fmt(cy+10*s)} L {brand.fmt(cx+6*s)} {brand.fmt(cy-1*s)} h -5.4 z" fill="{O}" stroke="{N}" stroke-width="{brand.fmt(1.5*s)}" stroke-linejoin="round"/>')


def subject_shield(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx)} {brand.fmt(cy-10*s)} L {brand.fmt(cx+8*s)} {brand.fmt(cy-6.4*s)} v 6.4 c 0 5 -3.6 8.4 -8 10 c -4.4 -1.6 -8 -5 -8 -10 v -6.4 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-3.4*s)} {brand.fmt(cy)} l 2.4 2.4 4.6 -5" stroke="{O}" stroke-width="{brand.fmt(1.8*s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')


def subject_target(cx, cy, s=1.0):
    return (f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(9.4*s)}" fill="none" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(5.4*s)}" fill="none" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(1.8*s)}" fill="{O}"/>')


def subject_inbox(cx, cy, s=1.0):
    return (f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy+7*s)} v -11 a 2 2 0 0 1 2 -2 h 16 a 2 2 0 0 1 2 2 v 11 l -3.4 3.4 h -13.2 z" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}" stroke-linejoin="round"/>'
            f'<path d="M {brand.fmt(cx-10*s)} {brand.fmt(cy+2*s)} h 5 l 1.4 2.4 h 7.2 l 1.4 -2.4 h 5" stroke="{N}" stroke-width="{brand.fmt(1.6*s)}" fill="none" stroke-linejoin="round"/>')


def subject_terminal(cx, cy, s=1.0):
    return (f'<rect x="{brand.fmt(cx-10*s)}" y="{brand.fmt(cy-8*s)}" width="{brand.fmt(20*s)}" height="{brand.fmt(16*s)}" rx="{brand.fmt(2.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx-5*s)} {brand.fmt(cy-3*s)} l 3 3 l -3 3 M {brand.fmt(cx+0.4*s)} {brand.fmt(cy+3.4*s)} h 4.6" stroke="{O}" stroke-width="{brand.fmt(1.6*s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')


def subject_grid_matrix(cx, cy, s=1.0):
    out = []
    for r in range(3):
        for c in range(3):
            col = O if (r + c) % 4 == 0 else B
            out.append(f'<rect x="{brand.fmt(cx-8*s+c*5.6*s)}" y="{brand.fmt(cy-8*s+r*5.6*s)}" width="{brand.fmt(4.4*s)}" height="{brand.fmt(4.4*s)}" rx="{brand.fmt(1*s)}" fill="{col}"/>')
    return "".join(out)


def subject_sparkle_cluster(cx, cy, s=1.0):
    out = []
    big = brand.star_points(cx, cy, 9 * s, 3.2 * s, 4, rotation=-90)
    out.append(f'<path d="M {brand.polygon_points(big)} z" fill="{O}" stroke="{N}" stroke-width="{brand.fmt(1.4*s)}" stroke-linejoin="round"/>')
    small = brand.star_points(cx + 10 * s, cy - 7 * s, 4.4 * s, 1.6 * s, 4, rotation=-90)
    out.append(f'<path d="M {brand.polygon_points(small)} z" fill="{B}" stroke="{N}" stroke-width="{brand.fmt(1.2*s)}" stroke-linejoin="round"/>')
    small2 = brand.star_points(cx - 9 * s, cy + 7 * s, 3.4 * s, 1.2 * s, 4, rotation=-90)
    out.append(f'<path d="M {brand.polygon_points(small2)} z" fill="{N}"/>')
    return "".join(out)


def subject_play(cx, cy, s=1.0):
    return (f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(9.4*s)}" fill="{BP}" stroke="{N}" stroke-width="{brand.fmt(1.7*s)}"/>'
            f'<path d="M {brand.fmt(cx-3.4*s)} {brand.fmt(cx*0 + cy-4.4*s)} L {brand.fmt(cx+4*s)} {brand.fmt(cy)} L {brand.fmt(cx-3.4*s)} {brand.fmt(cy+4.4*s)} z" fill="{O}" stroke="{N}" stroke-width="{brand.fmt(1.3*s)}" stroke-linejoin="round"/>')


SUBJECTS = {
    "book": subject_book, "folder": subject_folder, "search": subject_search,
    "chart": subject_chart, "code": subject_code, "molecule": subject_molecule,
    "globe": subject_globe, "orb": subject_orb, "trophy": subject_trophy,
    "rocket": subject_rocket, "bulb": subject_bulb, "microscope": subject_microscope,
    "calculator": subject_calculator, "puzzle": subject_puzzle, "calendar": subject_calendar,
    "chat": subject_chat, "music": subject_music, "camera": subject_camera,
    "map": subject_map, "clock": subject_clock, "gear": subject_gear,
    "mail": subject_mail, "bell": subject_bell, "star": subject_star,
    "cloud": subject_cloud, "layers": subject_layers, "hexagon": subject_hexagon,
    "wave": subject_wave, "ruler": subject_ruler, "pyramid": subject_pyramid,
    "flask": subject_flask, "dna": subject_dna, "lightning": subject_lightning,
    "shield": subject_shield, "target": subject_target, "inbox": subject_inbox,
    "terminal": subject_terminal, "matrix": subject_grid_matrix,
    "sparkles": subject_sparkle_cluster, "play": subject_play,
}


# ---------------------------------------------------------------------------
# Decorative props
# ---------------------------------------------------------------------------

def prop_sparkle(x, y, r, colour=None, rot=0):
    pts = brand.star_points(x, y, r, r * 0.34, 4, rotation=-90 + rot)
    return f'<path d="M {brand.polygon_points(pts)} z" fill="{colour or O}"/>'


def prop_dot(x, y, r, colour=None):
    return f'<circle cx="{brand.fmt(x)}" cy="{brand.fmt(y)}" r="{brand.fmt(r)}" fill="{colour or B}"/>'


def prop_ring(x, y, r, colour=None, w=1.6, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<circle cx="{brand.fmt(x)}" cy="{brand.fmt(y)}" r="{brand.fmt(r)}" fill="none" stroke="{colour or N}" stroke-width="{brand.fmt(w)}"{d}/>'


def prop_arc(x, y, r, a0, a1, colour=None, w=1.8):
    return (f'<path d="{brand.arc_path(x, y, r, a0, a1)}" fill="none" stroke="{colour or O}" '
            f'stroke-width="{brand.fmt(w)}" stroke-linecap="round"/>')


def prop_plus(x, y, s=4.0, colour=None):
    return (f'<path d="M {brand.fmt(x-s)} {brand.fmt(y)} h {brand.fmt(2*s)} M {brand.fmt(x)} {brand.fmt(y-s)} v {brand.fmt(2*s)}" '
            f'stroke="{colour or N}" stroke-width="1.5" stroke-linecap="round"/>')


def prop_triangle(x, y, s=5.0, colour=None, rot=0):
    pts = [brand.polar(x, y, s, rot + a) for a in (0, 120, 240)]
    return f'<path d="M {brand.polygon_points(pts)} z" fill="{colour or B}" opacity="0.85"/>'


def prop_bracket(x, y, s=6.0, colour=None, flip=False):
    col = colour or N
    sgn = -1 if flip else 1
    return (f'<path d="M {brand.fmt(x)} {brand.fmt(y-s)} h {brand.fmt(3*sgn)} M {brand.fmt(x)} {brand.fmt(y-s)} v {brand.fmt(2*s)} M {brand.fmt(x)} {brand.fmt(y+s)} h {brand.fmt(3*sgn)}" '
            f'stroke="{col}" stroke-width="1.6" stroke-linecap="round" fill="none"/>')


def prop_dashes(x, y, w=54, colour=None, sw=2.4):
    return (f'<path d="M {brand.fmt(x)} {brand.fmt(y)} h {brand.fmt(w)}" stroke="{colour or N}" '
            f'stroke-width="{brand.fmt(sw)}" stroke-linecap="round" stroke-dasharray="1 7"/>')


def prop_wave(x, y, w=60, amp=4.0, colour=None, cycles=1.5):
    pts = brand.wave_points(x, x + w, y, amp, cycles, 32)
    d = "M " + " L ".join(f"{brand.fmt(px)} {brand.fmt(py)}" for px, py in pts)
    return f'<path d="{d}" fill="none" stroke="{colour or B}" stroke-width="1.8" stroke-linecap="round"/>'


PROPS = {
    "sparkle": prop_sparkle, "dot": prop_dot, "ring": prop_ring, "arc": prop_arc,
    "plus": prop_plus, "triangle": prop_triangle, "bracket": prop_bracket,
    "dashes": prop_dashes, "wave": prop_wave,
}
