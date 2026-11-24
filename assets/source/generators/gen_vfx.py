"""Build the Nerdlyy VFX overlay library (100 assets).

VFX are transparent overlay effects layered on top of Nerdlyy UI: sparkles,
particle bursts, highlights, motion paths, focus frames, selections,
celebrations, emphasis pulses, progress effects and screen transitions.

Six transition assets ship as SVG + JSON parameter twin (same pattern as the
audio category's WAV/OGG pair), so 100 assets produce 106 files.
"""

from __future__ import annotations

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import brand  # noqa: E402

N, O, B = brand.NAVY, brand.ORANGE, brand.BLUE
BP, BM, BH = brand.BLUE_PALE, brand.BLUE_MIST, brand.BLUE_HAZE
LN, NE = brand.LINE, brand.NEUTRAL
OS, BD, NS = brand.ORANGE_SOFT, brand.BLUE_DEEP, brand.NAVY_SOFT

OUT = os.path.join(brand.ASSETS_ROOT, "vfx")


# --------------------------------------------------------------------------
# Shared micro-helpers
# --------------------------------------------------------------------------

def star_path(cx, cy, ro, ri, rot=-90.0, tips=4):
    pts = brand.star_points(cx, cy, ro, ri, tips, rot)
    return "M " + brand.polygon_points(pts) + " Z"


def sparkle(cx, cy, size, col, rot=-90.0, halo=None, halo_col=None):
    """A 4-point Nerdlyy sparkle; optional halo ring behind it."""
    s = size
    body = ""
    if halo:
        body += f'<circle cx="{brand.fmt(cx)}" cy="{brand.fmt(cy)}" r="{brand.fmt(halo)}" fill="none" stroke="{halo_col or BP}" stroke-width="2.4" opacity="0.8"/>'
    body += f'<path d="{star_path(cx, cy, s, s * 0.34, rot)}" fill="{col}"/>'
    body += f'<path d="{star_path(cx, cy, s * 0.42, s * 0.15, rot)}" fill="#ffffff" opacity="0.85"/>'
    return body


def dot(x, y, r, col, op=1.0):
    return f'<circle cx="{brand.fmt(x)}" cy="{brand.fmt(y)}" r="{brand.fmt(r)}" fill="{col}" opacity="{brand.fmt(op)}"/>'


def fmt_pt(p):
    """Format a polar/point tuple as 'x y' for path data."""
    return f"{brand.fmt(p[0])} {brand.fmt(p[1])}"


def confetti_bit(x, y, w, h, col, rot):
    return (f'<rect x="{brand.fmt(x - w / 2)}" y="{brand.fmt(y - h / 2)}" width="{brand.fmt(w)}" '
            f'height="{brand.fmt(h)}" rx="{brand.fmt(min(w, h) * 0.3)}" fill="{col}" '
            f'transform="rotate({brand.fmt(rot)} {brand.fmt(x)} {brand.fmt(y)})"/>')


def scatter(i, mod, salt=0):
    """Deterministic pseudo-random coordinate in [0, mod)."""
    return (i * 137 + salt * 61) % mod


def curve_path(pts, closed=False):
    return brand.catmull_to_path(pts, closed=closed)


def arrow_defs(gid, col, size=6.0):
    return brand.arrow_marker_defs(gid, col, size)


# --------------------------------------------------------------------------
# Sparkles (12) - 240x240
# --------------------------------------------------------------------------

def build_sparkles():
    c = 120
    out = []
    out.append(("sparkle-single-large", "Single sparkle",
                "One large Nerdlyy sparkle with a pale halo ring.",
                lambda: sparkle(c, c, 62, O, halo=84, halo_col=BP)))
    out.append(("sparkle-pair-diagonal", "Sparkle pair",
                "Two sparkles arranged on a diagonal, navy and orange.",
                lambda: sparkle(88, 88, 52, N) + sparkle(162, 162, 30, O)))
    out.append(("sparkle-trio-triangle", "Sparkle trio",
                "Three sparkles in a triangle arrangement.",
                lambda: sparkle(120, 78, 44, O) + sparkle(72, 158, 28, B) + sparkle(168, 158, 20, N)))
    out.append(("sparkle-quintet", "Sparkle quintet",
                "Five sparkles in a quincunx cluster.",
                lambda: sparkle(120, 120, 40, O) + sparkle(58, 58, 18, B) + sparkle(182, 58, 18, N)
                        + sparkle(58, 182, 18, N) + sparkle(182, 182, 18, B)))
    out.append(("sparkle-mini-scatter", "Mini scatter",
                "Six tiny sparkles scattered across the canvas.",
                lambda: "".join(sparkle(40 + scatter(i, 170), 34 + scatter(i, 168, 1), 9 + i % 5,
                                       (O, N, B)[i % 3], -90 + i * 23) for i in range(6))))
    out.append(("sparkle-hero-burst", "Hero burst",
                "Large sparkle with radiating ticks and satellite stars.",
                lambda: sparkle(120, 120, 56, O, halo=88, halo_col=BM)
                        + "".join(f'<path d="M {brand.fmt(120 + 92 * math.cos(math.radians(a)))} {brand.fmt(120 + 92 * math.sin(math.radians(a)))} L {brand.fmt(120 + 110 * math.cos(math.radians(a)))} {brand.fmt(120 + 110 * math.sin(math.radians(a)))}" stroke="{B}" stroke-width="3.6" stroke-linecap="round"/>' for a in (30, 150, 270))
                        + sparkle(40, 52, 13, N) + sparkle(198, 190, 11, B)))
    out.append(("sparkle-diamond-duo", "Diamond duo",
                "Two 45-degree diamond sparkles, blue and orange.",
                lambda: sparkle(96, 120, 48, B, rot=0) + sparkle(158, 96, 26, O, rot=0)))
    out.append(("sparkle-orbit", "Orbit sparkle",
                "Sparkle on a dashed orbit ring with a satellite.",
                lambda: f'<circle cx="120" cy="120" r="78" fill="none" stroke="{BP}" stroke-width="3" stroke-dasharray="4 10"/>'
                        + sparkle(120, 42, 22, O) + sparkle(120, 120, 34, N) + dot(190, 158, 6, B)))
    out.append(("sparkle-cross-glint", "Cross glint",
                "Sparkle with four long cross rays, camera-glint style.",
                lambda: f'<path d="M 120 24 V 216 M 24 120 H 216" stroke="{B}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>'
                        + sparkle(120, 120, 44, O) + dot(120, 120, 7, "#ffffff")))
    out.append(("sparkle-corner-pair", "Corner pair",
                "Two sparkles for corner decoration, large and small.",
                lambda: sparkle(170, 70, 46, O) + sparkle(84, 150, 22, N) + dot(64, 96, 5, B)))
    out.append(("sparkle-gradient-star", "Gradient sparkle",
                "Sparkle with an orange gradient fill and pale echo.",
                lambda: f'<defs>{brand.gradient_defs("gsp", [(0, O, 1), (1, OS, 0.7)], x2=1, y2=1)}</defs>'
                        + f'<path d="{star_path(120, 120, 66, 22)}" fill="url(#gsp)"/>'
                        + f'<path d="{star_path(120, 120, 96, 32, rot=-45)}" fill="{BP}" opacity="0.5"/>'))
    out.append(("sparkle-nested", "Nested sparkle",
                "Three concentric sparkles nested pale to navy.",
                lambda: sparkle(120, 120, 78, BP) + sparkle(120, 120, 52, O) + sparkle(120, 120, 26, N)))
    return out


# --------------------------------------------------------------------------
# Particles (14) - 320x320
# --------------------------------------------------------------------------

def build_particles():
    c = 160
    out = []
    out.append(("particles-burst-radial-8", "Radial burst 8",
                "Eight dots bursting radially from the centre.",
                lambda: "".join(dot(*brand.polar(c, c, 30 + (i % 2) * 58, i * 45 - 90),
                                    7 - (i % 2) * 2, (O, N, B, BD)[i % 4]) for i in range(8))))
    out.append(("particles-burst-radial-16", "Radial burst 16",
                "Sixteen dots on two radial rings.",
                lambda: "".join(dot(*brand.polar(c, c, 34 if i < 8 else 82, i * 45 - 90 + (18 if i >= 8 else 0)),
                                    8 if i < 8 else 5, (O, B)[(i // 2) % 2], 1.0 if i < 8 else 0.7) for i in range(16))))
    out.append(("particles-confetti-burst", "Confetti burst",
                "Confetti bits flying out from the centre with dots.",
                lambda: "".join(confetti_bit(*brand.polar(c, c, 58 + scatter(i, 44), i * 30 - 90 + scatter(i, 17)),
                                             10, 6, (O, B, N, OS)[i % 4], i * 27) for i in range(12))
                        + "".join(dot(*brand.polar(c, c, 118, i * 60 - 78), 4, B, 0.8) for i in range(6))))
    out.append(("particles-dust-scatter", "Dust scatter",
                "Twenty-four tiny dust dots scattered unevenly.",
                lambda: "".join(dot(26 + scatter(i, 270), 22 + scatter(i, 272, 3), 2 + (i % 3),
                                    N, 0.12 + (i % 4) * 0.05) for i in range(24))))
    out.append(("particles-bubble-rise", "Bubble rise",
                "Circles rising like bubbles with varied sizes.",
                lambda: "".join(dot(34 + scatter(i, 252), 300 - scatter(i, 260, 2), 4 + (i % 5) * 2.4,
                                    B, 0.25 + (i % 4) * 0.12) for i in range(10))))
    out.append(("particles-snow-drift", "Snow drift",
                "Soft dots drifting down like snow.",
                lambda: "".join(dot(20 + scatter(i, 284), 30 + scatter(i, 280, 5), 3 + (i % 4) * 1.6,
                                    BD, 0.16 + (i % 3) * 0.08) for i in range(14))))
    out.append(("particles-ember-drift", "Ember drift",
                "Warm dots drifting up on the right side.",
                lambda: "".join(dot(180 + scatter(i, 116), 290 - scatter(i, 250, 4), 2.5 + (i % 4),
                                    (O, OS, B)[i % 3], 0.35 + (i % 4) * 0.12) for i in range(12))))
    out.append(("particles-starfield", "Starfield",
                "Tiny sparkle stars scattered like a night field.",
                lambda: "".join(sparkle(24 + scatter(i, 272), 22 + scatter(i, 274, 6), 5 + (i % 4) * 2.4,
                                        (N, B, O)[i % 3], -90 + i * 31) for i in range(18))))
    out.append(("particles-pollen-drift", "Pollen drift",
                "Dots and rings drifting on a diagonal breeze.",
                lambda: "".join(dot(30 + i * 28 + scatter(i, 12), 270 - i * 26, 3 + (i % 3), B, 0.4) for i in range(9))
                        + f'<circle cx="212" cy="84" r="9" fill="none" stroke="{B}" stroke-width="2.4" opacity="0.5"/>'
                        + f'<circle cx="122" cy="168" r="6" fill="none" stroke="{O}" stroke-width="2.4" opacity="0.55"/>'))
    out.append(("particles-comet-tail", "Comet tail",
                "Bright head with a fading tail along an arc.",
                lambda: dot(c + 54, c - 54, 13, O)
                        + "".join(dot(*brand.polar(c, c, 108, -45 + i * 13), 8 - i, O, 0.55 - i * 0.05) for i in range(7))))
    out.append(("particles-splash-droplets", "Splash droplets",
                "Droplets arcing up and out from a centre splash.",
                lambda: dot(c, c + 40, 12, B)
                        + "".join(dot(c + (i - 4) * 22, c + 8 - abs(i - 4) * 14, 5.5 - abs(i - 4) * 0.7,
                                      BD if abs(i - 4) < 3 else BP) for i in range(9))
                        + f'<path d="M {c - 30} {c + 44} q 30 -14 60 0" stroke="{B}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.5"/>'))
    out.append(("particles-ring-particles", "Ring particles",
                "Dots orbiting a dashed ring.",
                lambda: f'<circle cx="160" cy="160" r="88" fill="none" stroke="{BP}" stroke-width="3" stroke-dasharray="2 8"/>'
                        + "".join(dot(*brand.polar(c, c, 88, i * 40 - 90), 6 - (i % 3), (O, N, B)[i % 3]) for i in range(9))))
    out.append(("particles-spiral-dots", "Spiral dots",
                "Dots winding out along a spiral.",
                lambda: "".join(dot(*brand.spiral_points(c, c, 10, 122, 2.4, 26)[i], 6.5 - i * 0.2,
                                    (O, B, N)[i % 3], 0.9 - i * 0.02) for i in range(20))))
    out.append(("particles-grid-dissolve", "Grid dissolve",
                "Square grid dissolving toward one corner.",
                lambda: "".join(f'<rect x="{20 + gx * 56}" y="{20 + gy * 56}" width="26" height="26" rx="6" fill="{B if (gx + gy) % 2 else N}" opacity="{brand.fmt(max(0.06, 0.55 - (gx + gy) * 0.09))}"/>'
                                for gx in range(5) for gy in range(5))))
    return out


# --------------------------------------------------------------------------
# Highlights (10) - 480x160
# --------------------------------------------------------------------------

def build_highlights():
    out = []

    def band(pts, col, w, op=1.0):
        return f'<path d="{curve_path(pts)}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" opacity="{op}"/>'

    out.append(("highlight-swipe-straight", "Swipe highlight",
                "Thick marker band swiped behind text.",
                lambda: band([(70, 88), (150, 78), (330, 86), (410, 80)], O, 34, 0.5)))
    out.append(("highlight-underline-sweep", "Underline sweep",
                "Bold underline stroke with a tapered finish.",
                lambda: band([(56, 104), (200, 96), (396, 100)], O, 16)
                        + band([(396, 100), (428, 96)], O, 7)))
    out.append(("highlight-circle-scribble", "Circle scribble",
                "Hand-drawn double-loop circle highlight.",
                lambda: f'<path d="{brand.catmull_to_path([(150, 70), (300, 44), (400, 84), (352, 122), (180, 120), (128, 86), (210, 56), (330, 52), (398, 88), (330, 118), (206, 112)], closed=False)}" fill="none" stroke="{O}" stroke-width="7" stroke-linecap="round" opacity="0.7"/>'))
    out.append(("highlight-double-underline", "Double underline",
                "Two parallel underline strokes.",
                lambda: band([(60, 84), (420, 80)], O, 10) + band([(60, 108), (420, 104)], B, 8, 0.75)))
    out.append(("highlight-bracket-underline", "Bracket underline",
                "Underline that hooks up at the end like a bracket.",
                lambda: band([(56, 102), (380, 96), (416, 84), (420, 62)], O, 12)))
    out.append(("highlight-wave-underline", "Wave underline",
                "Wavy underline stroke.",
                lambda: f'<path d="M 60 92 ' + "".join(f'q {22.5} {(-22 if i % 2 == 0 else 22)} 45 0 ' for i in range(8)).strip()
                        + f'" fill="none" stroke="{O}" stroke-width="11" stroke-linecap="round"/>'))
    out.append(("highlight-box-sketch", "Sketch box",
                "Sketchy rectangle drawn with slightly offset strokes.",
                lambda: band([(84, 46), (300, 40), (398, 44)], O, 9, 0.8)
                        + band([(398, 44), (402, 116)], O, 9, 0.8)
                        + band([(402, 116), (200, 124), (88, 118)], O, 9, 0.8)
                        + band([(88, 118), (84, 46)], O, 9, 0.8)))
    out.append(("highlight-arrow-swoosh", "Arrow swoosh",
                "Underline sweeping up into an arrowhead.",
                lambda: f'<path d="{curve_path([(56, 108), (240, 100), (400, 92)])} Q 428 84 430 58" fill="none" stroke="{O}" stroke-width="13" stroke-linecap="round" marker-end="url(#ah)"/><defs>{arrow_defs("ah", O, 2.6)}</defs>'))
    out.append(("highlight-edge-glow", "Edge glow",
                "Gradient band glowing and fading to transparent.",
                lambda: f'<defs>{brand.gradient_defs("hg", [(0, O, 0), (0.5, O, 0.55), (1, O, 0)])}</defs>'
                        + f'<rect x="40" y="66" width="400" height="30" rx="15" fill="url(#hg)"/>'))
    out.append(("highlight-star-emphasis", "Star emphasis",
                "Short highlight band finishing in a small sparkle.",
                lambda: band([(56, 96), (180, 88), (300, 94)], O, 26, 0.5)
                        + sparkle(368, 82, 26, N)))
    return out


# --------------------------------------------------------------------------
# Motion paths (12) - 640x360
# --------------------------------------------------------------------------

def build_paths():
    out = []
    dash = f'stroke-dasharray="10 12"'

    def P(pts):
        return f'<path d="{curve_path(pts)}" fill="none" stroke="{N}" stroke-width="4" {dash} stroke-linecap="round" marker-end="url(#pa)"/>'

    out.append(("path-curve-s", "S curve path",
                "Smooth S-shaped motion path with an arrow.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>' + P([(60, 280), (200, 90), (360, 280), (560, 80)])
                        + dot(60, 280, 8, O)))
    out.append(("path-curve-c", "C curve path",
                "Curved path with start and end markers.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>' + P([(70, 290), (90, 80), (420, 70), (570, 240)])
                        + dot(70, 290, 8, O) + dot(570, 240, 8, B)))
    out.append(("path-loop", "Loop path",
                "Motion path with a loop-the-loop.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>'
                        + f'<path d="M 56 290 C 160 240 260 240 300 190 C 340 130 280 96 250 140 C 210 200 340 240 470 170 C 540 132 580 110 596 96" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round" marker-end="url(#pa)"/>'
                        + dot(56, 290, 8, O)))
    out.append(("path-zigzag", "Zigzag path",
                "Sharp zigzag motion path with an arrowhead.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>'
                        + f'<path d="M 60 280 L 160 90 L 260 280 L 360 90 L 460 280 L 560 110" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" stroke-linejoin="round" marker-end="url(#pa)"/>'))
    out.append(("path-orbit-ellipse", "Orbit path",
                "Dashed elliptical orbit with an orbiting dot.",
                lambda: f'<ellipse cx="320" cy="180" rx="220" ry="98" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12"/>'
                        + dot(320 + 220, 180, 10, O) + dot(320, 180, 12, BD, 0.35)))
    out.append(("path-bezier-nodes", "Bezier nodes",
                "Cubic bezier with visible anchor and control handles.",
                lambda: f'<path d="M 80 280 C 200 60 420 320 570 110" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round"/>'
                        + f'<path d="M 80 280 L 200 60 M 570 110 L 420 320" stroke="{BP}" stroke-width="2.4"/>'
                        + "".join(f'<rect x="{x - 7}" y="{y - 7}" width="14" height="14" rx="3" fill="#ffffff" stroke="{N}" stroke-width="2.6"/>'
                                  for x, y in [(80, 280), (570, 110)])
                        + dot(200, 60, 6, O) + dot(420, 320, 6, O)))
    out.append(("path-racing-line", "Racing line",
                "Racing line through checkpoint rings.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>' + P([(50, 300), (190, 150), (330, 260), (470, 110), (590, 180)])
                        + "".join(f'<circle cx="{x}" cy="{y}" r="18" fill="none" stroke="{B}" stroke-width="3"/>' for x, y in [(190, 150), (330, 260), (470, 110)])))
    out.append(("path-wave", "Wave path",
                "Sine wave motion path with an arrow.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>'
                        + f'<path d="M 40 180 ' + "".join(f'q 37.5 {(-70 if i % 2 == 0 else 70)} 75 0 ' for i in range(7)).strip()
                        + f'" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round" marker-end="url(#pa)"/>'
                        + dot(40, 180, 8, O)))
    out.append(("path-spiral", "Spiral path",
                "Dashed spiral path winding inward.",
                lambda: f'<path d="{curve_path(brand.spiral_points(320, 180, 128, 12, 2.6, 60))}" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round"/>'
                        + dot(*brand.spiral_points(320, 180, 128, 12, 2.6, 60)[-1], 8, O)))
    out.append(("path-arc-jump", "Arc jump",
                "Dashed jump arc with a landing ripple.",
                lambda: f'<defs>{arrow_defs("pa", N)}</defs>' + P([(80, 280), (320, 60), (540, 280)])
                        + f'<ellipse cx="540" cy="300" rx="52" ry="12" fill="none" stroke="{B}" stroke-width="3" opacity="0.6"/>'
                        + dot(80, 280, 8, O)))
    out.append(("path-breadcrumbs", "Breadcrumb path",
                "Dots of decreasing size tracing a curve.",
                lambda: f'<path d="{curve_path([(60, 290), (200, 120), (380, 230), (560, 90)])}" fill="none" stroke="{BP}" stroke-width="3"/>'
                        + "".join(dot(x, y, 10 - i * 0.9, O if i < 4 else B)
                                  for i, (x, y) in enumerate([(60, 290), (160, 168), (262, 156), (362, 218),
                                                              (452, 172), (516, 122), (560, 90)]))))
    out.append(("path-return-loop", "Return loop",
                "Out-and-back path with two arrowheads.",
                lambda: f'<defs>{arrow_defs("pa", N)}{arrow_defs("pb", O)}</defs>'
                        + f'<path d="M 90 270 C 240 120 420 120 550 240" fill="none" stroke="{N}" stroke-width="4" stroke-dasharray="10 12" marker-end="url(#pa)"/>'
                        + f'<path d="M 550 240 C 470 320 220 330 96 300" fill="none" stroke="{O}" stroke-width="4" stroke-dasharray="10 12" marker-end="url(#pb)"/>'
                        + dot(90, 270, 8, N)))
    return out


# --------------------------------------------------------------------------
# Focus (8) - 480x480
# --------------------------------------------------------------------------

def build_focus():
    c = 240
    out = []
    out.append(("focus-spotlight-vignette", "Spotlight vignette",
                "Dimmed vignette with a transparent spotlight centre.",
                lambda: f'<defs><radialGradient id="fv" cx="0.5" cy="0.5" r="0.52">'
                        f'<stop offset="0.55" stop-color="{N}" stop-opacity="0"/>'
                        f'<stop offset="1" stop-color="{N}" stop-opacity="0.34"/></radialGradient></defs>'
                        + f'<rect width="480" height="480" fill="url(#fv)"/>'))
    out.append(("focus-ring-double", "Double focus ring",
                "Two concentric focus rings, blue and orange.",
                lambda: f'<circle cx="240" cy="240" r="150" fill="none" stroke="{B}" stroke-width="4"/>'
                        + f'<circle cx="240" cy="240" r="176" fill="none" stroke="{O}" stroke-width="4" stroke-dasharray="14 12"/>'
                        + dot(240, 240, 6, N)))
    out.append(("focus-corner-brackets", "Corner brackets",
                "Four corner brackets framing the centre.",
                lambda: "".join(f'<path d="M {x + 46 * (-dx)} {y} H {x} V {y + 46 * dy}" fill="none" stroke="{N}" stroke-width="7" stroke-linecap="round"/>'
                                for x, y, dx, dy in [(92, 92, 1, 1), (388, 92, -1, 1), (92, 388, 1, -1), (388, 388, -1, -1)])))
    out.append(("focus-dim-frame", "Dim frame",
                "Dimmed overlay with a rounded focus hole (even-odd).",
                lambda: f'<path fill-rule="evenodd" fill="{N}" opacity="0.30" d="M 0 0 H 480 V 480 H 0 Z '
                        f'M 148 130 H 332 A 18 18 0 0 1 350 148 V 332 A 18 18 0 0 1 332 350 H 148 '
                        f'A 18 18 0 0 1 130 332 V 148 A 18 18 0 0 1 148 130 Z" />'
                        + f'<rect x="130" y="130" width="220" height="220" rx="18" fill="none" stroke="{B}" stroke-width="4"/>'))
    out.append(("focus-crosshair", "Crosshair",
                "Crosshair with centre dot and split ring.",
                lambda: f'<circle cx="240" cy="240" r="120" fill="none" stroke="{N}" stroke-width="4"/>'
                        + f'<path d="M 240 84 V 150 M 240 330 V 396 M 84 240 H 150 M 330 240 H 396" stroke="{O}" stroke-width="6" stroke-linecap="round"/>'
                        + dot(240, 240, 9, O)))
    out.append(("focus-highlight-box", "Highlight box",
                "Rounded focus box with a soft outer glow.",
                lambda: f'<rect x="112" y="132" width="256" height="216" rx="26" fill="none" stroke="{O}" stroke-width="18" opacity="0.18"/>'
                        + f'<rect x="112" y="132" width="256" height="216" rx="26" fill="none" stroke="{O}" stroke-width="5"/>'
                        + dot(368, 132, 7, O)))
    out.append(("focus-radar-sector", "Radar sector",
                "Radar-style sweep sector with rings.",
                lambda: f'<circle cx="240" cy="240" r="150" fill="none" stroke="{BP}" stroke-width="3"/>'
                        + f'<circle cx="240" cy="240" r="100" fill="none" stroke="{BP}" stroke-width="3"/>'
                        + f'<path d="M 240 240 L 240 90 A 150 150 0 0 1 352 132 Z" fill="{B}" opacity="0.28"/>'
                        + f'<path d="M 240 240 L 240 90" stroke="{B}" stroke-width="4" stroke-linecap="round"/>'))
    out.append(("focus-pulse-rings", "Pulse rings",
                "Three static rings fading outward like a sonar ping.",
                lambda: "".join(f'<circle cx="240" cy="240" r="{r}" fill="none" stroke="{B}" stroke-width="{w}" opacity="{op}"/>'
                                for r, w, op in [(96, 8, 0.85), (146, 6, 0.45), (196, 4, 0.2)])
                        + dot(240, 240, 10, N)))
    return out


# --------------------------------------------------------------------------
# Selection (10) - 360x260
# --------------------------------------------------------------------------

def build_selection():
    out = []
    ants = f'stroke-dasharray="8 8"'
    out.append(("select-marching-ants", "Marching ants",
                "Dashed selection rectangle with animated marching ants.",
                lambda: f'<rect x="60" y="50" width="240" height="160" fill="{B}" opacity="0.12"/>'
                        + f'<rect x="60" y="50" width="240" height="160" fill="none" stroke="{N}" stroke-width="3" {ants}>'
                        + f'<animate attributeName="stroke-dashoffset" values="0;-16" dur="0.5s" repeatCount="indefinite"/></rect>'
                        + "".join(f'<rect x="{x - 6}" y="{y - 6}" width="12" height="12" fill="#ffffff" stroke="{N}" stroke-width="2.4"/>'
                                  for x, y in [(60, 50), (180, 50), (300, 50), (60, 210), (300, 210)])))
    out.append(("select-ellipse-marching", "Ellipse marching",
                "Dashed elliptical selection with animated dashes.",
                lambda: f'<ellipse cx="180" cy="130" rx="120" ry="80" fill="{B}" opacity="0.10"/>'
                        + f'<ellipse cx="180" cy="130" rx="120" ry="80" fill="none" stroke="{N}" stroke-width="3" {ants}>'
                        + f'<animate attributeName="stroke-dashoffset" values="0;-16" dur="0.5s" repeatCount="indefinite"/></ellipse>'))
    out.append(("select-lasso", "Lasso",
                "Freehand lasso loop with trailing rope.",
                lambda: f'<path d="{brand.catmull_to_path([(70, 130), (110, 60), (210, 48), (290, 90), (286, 160), (210, 208), (110, 196), (76, 158), (98, 130), (200, 96)], closed=False)}" fill="none" stroke="{N}" stroke-width="3.4" {ants} stroke-linecap="round"/>'
                        + dot(70, 130, 5, O)))
    out.append(("select-node-handles", "Node handles",
                "Bounding box with eight transform handles.",
                lambda: f'<rect x="70" y="60" width="220" height="140" fill="none" stroke="{B}" stroke-width="2.6"/>'
                        + "".join(f'<rect x="{x - 6}" y="{y - 6}" width="12" height="12" rx="2" fill="#ffffff" stroke="{N}" stroke-width="2.4"/>'
                                  for x, y in [(70, 60), (180, 60), (290, 60), (70, 130), (290, 130), (70, 200), (180, 200), (290, 200)])))
    out.append(("select-freehand-dash", "Freehand selection",
                "Wavy freehand closed selection outline.",
                lambda: f'<path d="{brand.catmull_to_path([(80, 120), (120, 70), (200, 60), (280, 84), (296, 140), (252, 196), (160, 202), (94, 176), (78, 148)], closed=True)}" fill="{B}" opacity="0.10"/>'
                        + f'<path d="{brand.catmull_to_path([(80, 120), (120, 70), (200, 60), (280, 84), (296, 140), (252, 196), (160, 202), (94, 176), (78, 148)], closed=True)}" fill="none" stroke="{N}" stroke-width="3.2" {ants} stroke-linecap="round"/>'))
    out.append(("select-column", "Column select",
                "Vertical column band selection.",
                lambda: f'<rect x="130" y="36" width="100" height="188" rx="10" fill="{B}" opacity="0.16"/>'
                        + f'<path d="M 130 36 V 224 M 230 36 V 224" stroke="{N}" stroke-width="3" {ants}/>'))
    out.append(("select-row", "Row select",
                "Horizontal row band selection.",
                lambda: f'<rect x="36" y="104" width="288" height="56" rx="10" fill="{B}" opacity="0.16"/>'
                        + f'<path d="M 36 104 H 324 M 36 160 H 324" stroke="{N}" stroke-width="3" {ants}/>'))
    out.append(("select-text", "Text selection",
                "Text line selection with an I-beam caret.",
                lambda: f'<rect x="60" y="84" width="180" height="26" rx="5" fill="{B}" opacity="0.28"/>'
                        + f'<rect x="60" y="84" width="180" height="26" rx="5" fill="none" stroke="{N}" stroke-width="2.6" {ants}/>'
                        + f'<path d="M 262 70 V 124 M 262 70 q -7 4 -12 4 M 262 70 q 7 4 12 4 M 262 124 q -7 -4 -12 -4 M 262 124 q 7 -4 12 -4" stroke="{O}" stroke-width="3.4" stroke-linecap="round" fill="none"/>'))
    out.append(("select-anchor-points", "Anchor points",
                "Vector path with anchor dots and bezier handles.",
                lambda: f'<path d="M 70 190 C 130 60 230 240 296 84" fill="none" stroke="{N}" stroke-width="3.4"/>'
                        + f'<path d="M 130 60 L 200 40 M 296 84 L 240 150" stroke="{B}" stroke-width="2.4"/>'
                        + "".join(dot(x, y, 7, "#ffffff") for x, y in [(70, 190), (296, 84)])
                        + "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="#ffffff" stroke="{N}" stroke-width="2.6"/>'
                                  for x, y in [(70, 190), (296, 84)])
                        + dot(130, 60, 5, O) + dot(200, 40, 5, O) + dot(240, 150, 5, O)))
    out.append(("select-group-brackets", "Group brackets",
                "Group selection shown with corner brackets and tab.",
                lambda: f'<rect x="70" y="70" width="220" height="130" rx="12" fill="{B}" opacity="0.10"/>'
                        + "".join(f'<path d="M {x} {y} h {18 * dx} M {x} {y} v {18 * dy}" stroke="{N}" stroke-width="5" stroke-linecap="round"/>'
                                  for x, y, dx, dy in [(70, 70, 1, 1), (290, 70, -1, 1), (70, 200, 1, -1), (290, 200, -1, -1)])
                        + f'<rect x="70" y="46" width="64" height="20" rx="6" fill="{N}"/>'))
    return out


# --------------------------------------------------------------------------
# Celebration (10) - 512x512
# --------------------------------------------------------------------------

def build_celebration():
    c = 256
    out = []
    out.append(("celebrate-confetti-cannon", "Confetti cannon",
                "Party cannon firing an arc of confetti.",
                lambda: f'<path d="M 96 448 L 150 394 L 186 430 Z" fill="{O}"/>'
                        + f'<path d="M 96 448 L 150 394 L 138 382 Z" fill="{OS}"/>'
                        + "".join(confetti_bit(150 + 40 + i * 26, 380 - i * 34 + scatter(i, 26), 12, 7,
                                               (O, B, N, OS, BD)[i % 5], i * 33) for i in range(12))
                        + "".join(dot(200 + i * 30, 330 - i * 20, 4, B, 0.8) for i in range(6))))
    out.append(("celebrate-confetti-rain", "Confetti rain",
                "Confetti bits falling from above.",
                lambda: "".join(confetti_bit(30 + scatter(i, 460), 40 + scatter(i, 380, 7), 11, 6,
                                             (O, B, N, OS, BD)[i % 5], i * 37) for i in range(18))
                        + "".join(dot(50 + scatter(i, 420), 60 + scatter(i, 400, 3), 3.5, B, 0.7) for i in range(8))))
    out.append(("celebrate-star-burst", "Star burst",
                "Large star with radiating ticks and dots.",
                lambda: f'<path d="{star_path(c, c, 96, 34)}" fill="{O}"/>'
                        + "".join(f'<path d="M {fmt_pt(brand.polar(c, c, 128, a))} L {fmt_pt(brand.polar(c, c, 164, a))}" stroke="{B}" stroke-width="5" stroke-linecap="round"/>' for a in range(0, 360, 45))
                        + "".join(dot(*brand.polar(c, c, 196, a + 22), 5, N) for a in range(0, 360, 90))))
    out.append(("celebrate-ribbon-swoosh", "Ribbon swoosh",
                "Two crossing ribbon bands in brand colours.",
                lambda: f'<path d="{brand.catmull_to_path([(40, 380), (170, 250), (330, 320), (470, 200)], closed=False)}" fill="none" stroke="{O}" stroke-width="26" stroke-linecap="round"/>'
                        + f'<path d="{brand.catmull_to_path([(40, 300), (190, 340), (320, 220), (470, 300)], closed=False)}" fill="none" stroke="{B}" stroke-width="26" stroke-linecap="round" opacity="0.85"/>'))
    out.append(("celebrate-party-poppers", "Party poppers",
                "Two poppers firing from opposite corners.",
                lambda: f'<path d="M 60 452 L 128 384 L 164 420 Z" fill="{O}"/>'
                        + f'<path d="M 452 452 L 384 384 L 348 420 Z" fill="{B}"/>'
                        + "".join(confetti_bit(150 + i * 22, 360 - i * 30, 11, 6, (O, N, B)[i % 3], i * 29) for i in range(8))
                        + "".join(confetti_bit(362 - i * 22, 360 - i * 30, 11, 6, (B, O, N)[i % 3], -i * 29) for i in range(8))))
    out.append(("celebrate-firework-bloom", "Firework bloom",
                "Radial firework spokes with bright tips.",
                lambda: "".join(f'<path d="M {fmt_pt(brand.polar(c, c, 46, a))} L {fmt_pt(brand.polar(c, c, 150, a))}" stroke="{(O, B)[i % 2]}" stroke-width="{6 if i % 2 else 4}" stroke-linecap="round"/>' for i, a in enumerate(range(0, 360, 30)))
                        + "".join(dot(*brand.polar(c, c, 168, a), 7, (O, B, N)[i % 3]) for i, a in enumerate(range(0, 360, 30)))
                        + f'<circle cx="256" cy="256" r="86" fill="none" stroke="{B}" stroke-width="3" opacity="0.5"/>'))
    out.append(("celebrate-medal-burst", "Medal burst",
                "Medal disc with ribbon and surrounding stars.",
                lambda: f'<path d="M 216 132 L 296 132 L 320 220 L 192 220 Z" fill="none"/>'
                        + f'<path d="M 208 140 L 232 140 L 250 224 L 226 224 Z" fill="{O}"/>'
                        + f'<path d="M 304 140 L 280 140 L 262 224 L 286 224 Z" fill="{B}"/>'
                        + f'<circle cx="256" cy="300" r="76" fill="{O}"/>'
                        + f'<circle cx="256" cy="300" r="56" fill="#ffffff"/>'
                        + f'<path d="{star_path(256, 300, 40, 16)}" fill="{N}"/>'
                        + "".join(sparkle(*brand.polar(256, 300, 116, a), 12, B) for a in (30, 150, 270))))
    out.append(("celebrate-trophy-sparkle", "Trophy sparkle",
                "Trophy cup with sparkles and confetti.",
                lambda: f'<path d="M 196 160 h 120 v 60 a 60 60 0 0 1 -120 0 Z" fill="{O}"/>'
                        + f'<path d="M 196 176 q -40 0 -36 -34 q 4 -26 36 -18" fill="none" stroke="{O}" stroke-width="12"/>'
                        + f'<path d="M 316 176 q 40 0 36 -34 q -4 -26 -36 -18" fill="none" stroke="{O}" stroke-width="12"/>'
                        + f'<rect x="236" y="278" width="40" height="34" fill="{OS}"/>'
                        + f'<rect x="200" y="312" width="112" height="22" rx="8" fill="{N}"/>'
                        + sparkle(150, 140, 20, B) + sparkle(372, 120, 26, O) + sparkle(390, 250, 14, N)
                        + confetti_bit(120, 260, 10, 6, B, 24) + confetti_bit(398, 320, 10, 6, O, -30)))
    out.append(("celebrate-balloons", "Balloons",
                "Three balloons with strings and confetti bits.",
                lambda: f'<ellipse cx="180" cy="200" rx="52" ry="64" fill="{O}"/>'
                        + f'<ellipse cx="290" cy="160" rx="46" ry="58" fill="{B}"/>'
                        + f'<ellipse cx="248" cy="270" rx="40" ry="50" fill="{N}"/>'
                        + f'<path d="M 180 266 q -14 60 10 130 M 290 220 q 14 70 -6 176 M 248 322 q -10 50 6 96" fill="none" stroke="{NE}" stroke-width="3"/>'
                        + confetti_bit(120, 330, 10, 6, B, 20) + confetti_bit(360, 300, 10, 6, O, -24)
                        + dot(390, 210, 5, O) + dot(110, 250, 5, B)))
    out.append(("celebrate-streamers", "Streamers",
                "Curled streamers hanging with confetti.",
                lambda: "".join(f'<path d="{brand.catmull_to_path([(x, 20), (x + (18 if i % 2 else -18), 130), (x - (14 if i % 2 else -14), 240), (x + 8, 350)], closed=False)}" fill="none" stroke="{(O, B, N)[i % 3]}" stroke-width="10" stroke-linecap="round"/>'
                                for i, x in enumerate((110, 200, 290, 380)))
                        + "".join(confetti_bit(60 + scatter(i, 400), 60 + scatter(i, 360, 9), 10, 6, (O, B)[i % 2], i * 31) for i in range(8))))
    return out


# --------------------------------------------------------------------------
# Emphasis (8) - 320x320
# --------------------------------------------------------------------------

def build_emphasis():
    c = 160
    out = []
    out.append(("emphasis-pulse-ring", "Pulse ring",
                "Expanding pulse ring animation for attention.",
                lambda: f'<circle cx="160" cy="160" r="52" fill="none" stroke="{N}" stroke-width="5"/>'
                        + f'<circle cx="160" cy="160" r="52" fill="none" stroke="{O}" stroke-width="5">'
                        + f'<animate attributeName="r" values="52;118" dur="1.2s" repeatCount="indefinite"/>'
                        + f'<animate attributeName="opacity" values="0.9;0" dur="1.2s" repeatCount="indefinite"/></circle>'))
    out.append(("emphasis-pulse-double", "Double pulse",
                "Two staggered pulse rings.",
                lambda: f'<circle cx="160" cy="160" r="50" fill="none" stroke="{B}" stroke-width="4"/>'
                        + (f'<circle cx="160" cy="160" r="50" fill="none" stroke="{O}" stroke-width="4">'
                           f'<animate attributeName="r" values="50;120" dur="1.4s" begin="0s" repeatCount="indefinite"/>'
                           f'<animate attributeName="opacity" values="0.9;0" dur="1.4s" begin="0s" repeatCount="indefinite"/></circle>')
                        + (f'<circle cx="160" cy="160" r="50" fill="none" stroke="{O}" stroke-width="4">'
                           f'<animate attributeName="r" values="50;120" dur="1.4s" begin="0.7s" repeatCount="indefinite"/>'
                           f'<animate attributeName="opacity" values="0.9;0" dur="1.4s" begin="0.7s" repeatCount="indefinite"/></circle>')))
    out.append(("emphasis-attention-arrow", "Attention arrow",
                "Curved arrow circling in toward the centre.",
                lambda: f'<defs>{arrow_defs("ea", O)}</defs>'
                        + f'<path d="{brand.arc_path(c, c, 104, 150, 40)}" fill="none" stroke="{O}" stroke-width="9" stroke-linecap="round" marker-end="url(#ea)"/>'
                        + f'<circle cx="160" cy="160" r="40" fill="{B}" opacity="0.2"/>'
                        + dot(160, 160, 10, N)))
    out.append(("emphasis-glow-halo", "Glow halo",
                "Radial orange halo glow for emphasis.",
                lambda: f'<defs><radialGradient id="gh" cx="0.5" cy="0.5" r="0.5">'
                        f'<stop offset="0" stop-color="{O}" stop-opacity="0.5"/>'
                        f'<stop offset="1" stop-color="{O}" stop-opacity="0"/></radialGradient></defs>'
                        + f'<circle cx="160" cy="160" r="140" fill="url(#gh)"/>'
                        + f'<circle cx="160" cy="160" r="64" fill="none" stroke="{O}" stroke-width="4" opacity="0.8"/>'))
    out.append(("emphasis-throb-dots", "Throb dots",
                "Three dots throbbing in sequence.",
                lambda: "".join(f'<circle cx="{130 + i * 30}" cy="160" r="9" fill="{(O, N, B)[i]}">'
                                + f'<animate attributeName="opacity" values="0.25;1;0.25" dur="1.2s" begin="{brand.fmt(i * 0.2)}s" repeatCount="indefinite"/>'
                                + f'<animate attributeName="r" values="7;10;7" dur="1.2s" begin="{brand.fmt(i * 0.2)}s" repeatCount="indefinite"/></circle>' for i in range(3))))
    out.append(("emphasis-shake-lines", "Shake lines",
                "Zigzag shake strokes on both sides.",
                lambda: f'<path d="M 44 130 l 14 -12 l -14 -12 l 14 -12" fill="none" stroke="{O}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
                        + f'<path d="M 276 130 l -14 -12 l 14 -12 l -14 -12" fill="none" stroke="{O}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
                        + f'<circle cx="160" cy="140" r="34" fill="{B}" opacity="0.18"/>'
                        + f'<circle cx="160" cy="140" r="14" fill="{N}"/>'))
    out.append(("emphasis-pointer-click", "Pointer click",
                "Cursor pointer with click arcs.",
                lambda: f'<path d="M 150 130 L 150 210 L 172 192 L 186 226 L 202 218 L 188 186 L 214 182 Z" fill="{N}" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>'
                        + f'<path d="M 130 116 A 44 44 0 0 1 176 106" fill="none" stroke="{O}" stroke-width="6" stroke-linecap="round"/>'
                        + f'<path d="M 196 96 A 66 66 0 0 1 234 140" fill="none" stroke="{O}" stroke-width="6" stroke-linecap="round" opacity="0.55"/>'))
    out.append(("emphasis-redraw-circle", "Redraw circle",
                "Hand-drawn emphasis circle with a visible pen start.",
                lambda: f'<path d="{brand.catmull_to_path([(160, 68), (250, 76), (282, 148), (240, 224), (152, 232), (92, 180), (92, 118), (140, 76), (222, 70), (272, 106)], closed=False)}" fill="none" stroke="{O}" stroke-width="9" stroke-linecap="round"/>'
                        + dot(160, 68, 7, N)))
    return out


# --------------------------------------------------------------------------
# Progress (10) - 280x280
# --------------------------------------------------------------------------

def build_progress():
    c = 140
    r = 96
    circ = 2 * math.pi * r
    out = []

    def ring(frac, col, width=16, gap_col=BP):
        sweep = circ * frac
        base = (f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{gap_col}" stroke-width="{width}"/>')
        head = (f'<path d="{brand.arc_path(c, c, r, -90, -90 + 360 * frac)}" fill="none" stroke="{col}" '
                f'stroke-width="{width}" stroke-linecap="round"/>')
        return base + head

    out.append(("progress-ring-25", "Ring 25 percent",
                "Progress ring at 25 percent in orange.",
                lambda: ring(0.25, O) + dot(c, c - r, 6, O)))
    out.append(("progress-ring-75", "Ring 75 percent",
                "Progress ring at 75 percent in blue.",
                lambda: ring(0.75, B) + dot(c, c - r, 6, B)))
    out.append(("progress-ring-full-glow", "Ring complete",
                "Complete ring with gradient stroke and inner dot.",
                lambda: f'<defs>{brand.gradient_defs("pg", [(0, O, 1), (1, B, 1)])}</defs>'
                        + f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="url(#pg)" stroke-width="18" stroke-linecap="round"/>'
                        + f'<path d="{star_path(c, c, 30, 11)}" fill="{N}"/>'))
    out.append(("progress-ring-indeterminate", "Ring indeterminate",
                "Indeterminate ring with an orbiting dash.",
                lambda: f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{BP}" stroke-width="14"/>'
                        + f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{O}" stroke-width="14" '
                        f'stroke-linecap="round" stroke-dasharray="{brand.fmt(circ * 0.25)} {brand.fmt(circ)}">'
                        + f'<animate attributeName="stroke-dashoffset" values="0;{brand.fmt(-circ)}" dur="1.4s" repeatCount="indefinite"/></circle>'))
    out.append(("progress-bar-shine", "Bar shine",
                "Progress bar with a sweeping shine highlight.",
                lambda: f'<defs><clipPath id="pbc"><rect x="20" y="120" width="240" height="40" rx="20"/></clipPath></defs>'
                        + f'<rect x="20" y="120" width="240" height="40" rx="20" fill="{BP}"/>'
                        + f'<g clip-path="url(#pbc)"><rect x="20" y="120" width="150" height="40" fill="{B}"/>'
                        + f'<rect x="0" y="120" width="56" height="40" fill="{O}" opacity="0.85">'
                        + f'<animate attributeName="x" values="-56;240" dur="1.5s" repeatCount="indefinite"/></rect></g>'
                        + f'<rect x="20" y="120" width="240" height="40" rx="20" fill="none" stroke="{N}" stroke-width="3"/>'))
    out.append(("progress-steps-4", "Steps indicator",
                "Four-step progress with connectors, step two active.",
                lambda: f'<path d="M 70 140 H 210" stroke="{BP}" stroke-width="8" stroke-linecap="round"/>'
                        + f'<path d="M 70 140 H 140" stroke="{O}" stroke-width="8" stroke-linecap="round"/>'
                        + "".join(f'<circle cx="{70 + i * 46.7}" cy="140" r="{18 if i <= 1 else 14}" fill="{O if i < 1 else N if i == 1 else "#ffffff"}" stroke="{N if i == 1 else BP}" stroke-width="4"/>'
                                  for i in range(4))
                        + dot(70, 140, 5, "#ffffff")))
    out.append(("progress-gauge-semi", "Semi gauge",
                "Semi-circular gauge with tick marks and needle.",
                lambda: f'<path d="{brand.arc_path(c, c + 20, 100, 180, 360)}" fill="none" stroke="{BP}" stroke-width="18" stroke-linecap="round"/>'
                        + f'<path d="{brand.arc_path(c, c + 20, 100, 180, 288)}" fill="none" stroke="{O}" stroke-width="18" stroke-linecap="round"/>'
                        + "".join(f'<path d="M {fmt_pt(brand.polar(c, c + 20, 116, a))} L {fmt_pt(brand.polar(c, c + 20, 128, a))}" stroke="{N}" stroke-width="3" stroke-linecap="round"/>'
                                  for a in range(190, 360, 20))
                        + f'<path d="M {c} {c + 20} L {fmt_pt(brand.polar(c, c + 20, 74, 250))}" stroke="{N}" stroke-width="6" stroke-linecap="round"/>'
                        + dot(c, c + 20, 10, O)))
    out.append(("progress-buffering-bars", "Buffering bars",
                "Signal-style buffering bars.",
                lambda: "".join(f'<rect x="{52 + i * 32}" y="{196 - h}" width="22" height="{h}" rx="6" fill="{O if i == 2 else BP}"/>'
                                for i, h in enumerate((40, 70, 100, 70, 40)))))
    out.append(("progress-segments-spinner", "Segment spinner",
                "Radial spokes with stepped opacity, static spinner frame.",
                lambda: "".join(f'<path d="M {fmt_pt(brand.polar(c, c, 44, a))} L {fmt_pt(brand.polar(c, c, 96, a))}" stroke="{N}" stroke-width="10" stroke-linecap="round" opacity="{brand.fmt(0.2 + 0.8 * i / 8)}"/>'
                                for i, a in enumerate(range(-90, 270, 45)))))
    out.append(("progress-milestone-ring", "Milestone ring",
                "Half ring with two milestone dots.",
                lambda: ring(0.5, B) + dot(*brand.polar(c, c, r, 0), 9, O) + dot(*brand.polar(c, c, r, 180), 9, O)
                        + dot(c, c, 8, N)))
    return out


# --------------------------------------------------------------------------
# Transitions (6) - 800x600, SVG + JSON twin
# --------------------------------------------------------------------------

TRANSITION_JSON = {
    "transition-wipe-left": {
        "type": "screen-transition", "duration_ms": 1000,
        "easing": "cubic-bezier(0.4, 0, 0.2, 1)", "direction": "left",
        "layers": [{"role": "cover", "colour": N}, {"role": "edge", "colour": O, "width_px": 8}],
        "keyframes": [{"offset": 0, "cover_width_pct": 0}, {"offset": 1, "cover_width_pct": 100}],
    },
    "transition-fade-veil": {
        "type": "screen-transition", "duration_ms": 1600,
        "easing": "cubic-bezier(0.4, 0, 0.6, 1)", "direction": "in-place",
        "layers": [{"role": "veil", "colour": N, "peak_opacity": 0.45}],
        "keyframes": [{"offset": 0, "opacity": 0}, {"offset": 0.5, "opacity": 0.45}, {"offset": 1, "opacity": 0}],
    },
    "transition-slide-panel": {
        "type": "screen-transition", "duration_ms": 1200,
        "easing": "cubic-bezier(0.22, 1, 0.36, 1)", "direction": "from-left",
        "layers": [{"role": "panel", "colour": BP, "width_pct": 40}, {"role": "edge", "colour": O, "width_px": 6}],
        "keyframes": [{"offset": 0, "panel_x_pct": -40}, {"offset": 1, "panel_x_pct": 0}],
    },
    "transition-iris-circle": {
        "type": "screen-transition", "duration_ms": 1200,
        "easing": "cubic-bezier(0.4, 0, 0.2, 1)", "direction": "centre-out",
        "layers": [{"role": "mask", "shape": "circle", "max_radius_px": 560}],
        "keyframes": [{"offset": 0, "radius_pct": 0}, {"offset": 1, "radius_pct": 100}],
    },
    "transition-curtain-vertical": {
        "type": "screen-transition", "duration_ms": 1200,
        "easing": "cubic-bezier(0.65, 0, 0.35, 1)", "direction": "open-vertical",
        "layers": [{"role": "curtain-top", "colour": N}, {"role": "curtain-bottom", "colour": N}],
        "keyframes": [{"offset": 0, "gap_pct": 0}, {"offset": 1, "gap_pct": 100}],
    },
    "transition-crossfade-blur": {
        "type": "screen-transition", "duration_ms": 1600,
        "easing": "linear", "direction": "in-place",
        "layers": [{"role": "from", "colour": BP}, {"role": "to", "colour": N}],
        "keyframes": [{"offset": 0, "from_opacity": 1, "to_opacity": 0},
                      {"offset": 0.5, "from_opacity": 0, "to_opacity": 1},
                      {"offset": 1, "from_opacity": 1, "to_opacity": 0}],
    },
}


def build_transitions():
    W, H = 800, 600
    out = []
    out.append(("transition-wipe-left", "Wipe left",
                "Full-screen wipe transition sweeping from the left.",
                lambda: f'<rect x="0" y="0" width="{W}" height="{H}" fill="{N}">'
                        + f'<animate attributeName="width" values="0;{W}" dur="1s" repeatCount="indefinite"/></rect>'
                        + f'<rect x="0" y="0" width="8" height="{H}" fill="{O}">'
                        + f'<animate attributeName="x" values="0;{W}" dur="1s" repeatCount="indefinite"/></rect>'))
    out.append(("transition-fade-veil", "Fade veil",
                "Navy veil that fades in and out over content.",
                lambda: f'<rect width="{W}" height="{H}" fill="{N}" opacity="0.22">'
                        + f'<animate attributeName="opacity" values="0;0.45;0" dur="1.6s" repeatCount="indefinite"/></rect>'))
    out.append(("transition-slide-panel", "Slide panel",
                "Panel sliding in from the left with an accent edge.",
                lambda: f'<g><rect x="-160" y="0" width="320" height="{H}" fill="{BP}"/>'
                        + f'<rect x="-8" y="0" width="8" height="{H}" fill="{O}"/>'
                        + f'<animateTransform attributeName="transform" type="translate" values="0 0;320 0" dur="1.2s" repeatCount="indefinite"/></g>'))
    out.append(("transition-iris-circle", "Iris circle",
                "Iris reveal transition using an animated circle mask.",
                lambda: f'<defs><mask id="iris"><rect width="{W}" height="{H}" fill="#000000"/>'
                        + f'<circle cx="{W // 2}" cy="{H // 2}" r="240" fill="#ffffff">'
                        + f'<animate attributeName="r" values="0;560" dur="1.2s" repeatCount="indefinite"/></circle></mask></defs>'
                        + f'<rect width="{W}" height="{H}" fill="{N}" mask="url(#iris)"/>'))
    out.append(("transition-curtain-vertical", "Curtain vertical",
                "Curtains parting vertically from the centre.",
                lambda: f'<g><rect x="0" y="0" width="{W}" height="{H // 2}" fill="{N}"/>'
                        + f'<rect x="0" y="{H // 2 - 6}" width="{W}" height="6" fill="{O}"/>'
                        + f'<animateTransform attributeName="transform" type="translate" values="0 0;0 -{H // 2}" dur="1.2s" repeatCount="indefinite"/></g>'
                        + f'<g><rect x="0" y="{H // 2}" width="{W}" height="{H // 2}" fill="{N}"/>'
                        + f'<rect x="0" y="{H // 2}" width="{W}" height="6" fill="{O}"/>'
                        + f'<animateTransform attributeName="transform" type="translate" values="0 0;0 {H // 2}" dur="1.2s" repeatCount="indefinite"/></g>'))
    out.append(("transition-crossfade-blur", "Crossfade blur",
                "Two-tone crossfade between pale and navy layers.",
                lambda: f'<rect width="{W}" height="{H}" fill="{BP}" opacity="1">'
                        + f'<animate attributeName="opacity" values="1;0;1" dur="1.6s" repeatCount="indefinite"/></rect>'
                        + f'<rect width="{W}" height="{H}" fill="{N}" opacity="0">'
                        + f'<animate attributeName="opacity" values="0;1;0" dur="1.6s" repeatCount="indefinite"/></rect>'))
    return out


# --------------------------------------------------------------------------
# Catalogue assembly
# --------------------------------------------------------------------------

FAMILIES = [
    ("sparkles", build_sparkles, 240, 240, "ui-overlay, sparkle, decoration"),
    ("particles", build_particles, 320, 320, "particles, burst, overlay"),
    ("highlight", build_highlights, 480, 160, "highlight, marker, emphasis"),
    ("paths", build_paths, 640, 360, "motion-path, arrow, wayfinding"),
    ("focus", build_focus, 480, 480, "focus, spotlight, overlay"),
    ("selection", build_selection, 360, 260, "selection, ui-overlay"),
    ("celebration", build_celebration, 512, 512, "celebration, reward, overlay"),
    ("emphasis", build_emphasis, 320, 320, "emphasis, attention, pulse"),
    ("progress", build_progress, 280, 280, "progress, indicator, overlay"),
    ("transitions", build_transitions, 800, 600, "transition, overlay, screen"),
]


def main() -> int:
    expected = {"sparkles": 12, "particles": 14, "highlight": 10, "paths": 12, "focus": 8,
                "selection": 10, "celebration": 10, "emphasis": 8, "progress": 10, "transitions": 6}
    ANIM_MS = {"transition-wipe-left": 1000, "transition-fade-veil": 1600, "transition-slide-panel": 1200,
               "transition-iris-circle": 1200, "transition-curtain-vertical": 1200, "transition-crossfade-blur": 1600,
               "select-marching-ants": 500, "select-ellipse-marching": 500, "emphasis-pulse-ring": 1200,
               "emphasis-pulse-double": 1400, "emphasis-throb-dots": 1200, "progress-ring-indeterminate": 1400,
               "progress-bar-shine": 1500}
    records = []
    for family, builder, w, h, tagline in FAMILIES:
        specs = builder()
        assert len(specs) == expected[family], f"{family}: expected {expected[family]}, got {len(specs)}"
        for slug, title, desc, fn in specs:
            doc = fn()
            folder = os.path.join(OUT, family)
            svg_name = f"nerdlyy-vfx-{slug}.svg"
            svg_path = os.path.join(folder, svg_name)
            brand.write_asset(svg_path, brand.svg_document(doc, w, h, title=title, desc=desc))
            record = {
                "id": brand.asset_id("vfx", slug),
                "name": title,
                "category": "vfx",
                "subcategory": family,
                "format": "svg",
                "path": os.path.relpath(svg_path, brand.ASSETS_ROOT),
                "dimensions": f"{w}x{h}",
                "duration_ms": ANIM_MS.get(slug),
                "description": desc,
                "tags": ["vfx", family] + tagline.split(", "),
                "license": "Nerdlyy Original Asset License (NOA-1.0)",
                "source": "Original - generated by assets/source/generators/gen_vfx.py",
                "recommended_usage": f"Transparent overlay effect for {family.replace('-', ' ')} in the Nerdlyy web app.",
                "author": "Nerdlyy Creative Asset Team",
                "version": "1.0.0",
            }
            if family == "transitions":
                twin = TRANSITION_JSON[slug]
                json_name = f"nerdlyy-vfx-{slug}.json"
                json_path = os.path.join(folder, json_name)
                payload = {"id": record["id"], "name": title, **twin,
                           "companion_svg": svg_name,
                           "license": record["license"]}
                brand.write_asset(json_path, json.dumps(payload, indent=2, sort_keys=True) + "\n")
                record["json_path"] = os.path.relpath(json_path, brand.ASSETS_ROOT)
            records.append(record)
    assert len(records) == 100, f"expected 100 vfx assets, got {len(records)}"
    brand.write_meta("vfx", records)
    print(f"vfx written: {len(records)} assets (106 files)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())