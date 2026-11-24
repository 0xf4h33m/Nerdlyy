"""Educational diagram families C: physics, vectors, motion, timelines, flowcharts."""

from __future__ import annotations

import math

from edu_primitives import (N, O, B, BP, BM, BH, LN, NE, OS, BD, NS, WH, PP,
                            F, T, seg, circ, rrect, poly, curve, wave, grid,
                            axes, ticks, dot_at, arrows_defs, right_angle_mark,
                            angle_arc, wedge, dotted, wire, battery, bulb,
                            chip_box, diamond, brand)


def pill(cx, cy, w, h, label, fill=BM, col=N, size=16):
    return rrect(cx - w / 2, cy - h / 2, w, h, h / 2, fill, col, 2.6) + T(cx, cy + size * 0.35, label, size, col)


def io_shape(cx, cy, w, h, label, fill=BM, col=N, size=15):
    sk = 22
    pts = [(cx - w / 2 + sk, cy - h / 2), (cx + w / 2 + sk, cy - h / 2),
           (cx + w / 2 - sk, cy + h / 2), (cx - w / 2 - sk, cy + h / 2)]
    return poly(pts, fill, col, 2.6) + T(cx, cy + size * 0.35, label, size, col)


def elbow(pts, col=N, sw=3, marker="ar", dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = f' marker-end="url(#{marker})"' if marker else ""
    path = "M " + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
    return f'<path d="{path}" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linejoin="round"{d}{m}/>'


# ---------------------------------------------------------------------------
# PHYSICS (12)
# ---------------------------------------------------------------------------

def d_phys_circuit_series():
    body = wire([(140, 120), (500, 120), (500, 300), (140, 300), (140, 120)])
    body += battery(320, 120)
    body += bulb(280, 300) + bulb(420, 300)
    body += T(320, 90, "battery", 14, O)
    body += T(280, 350, "bulb", 14, NE) + T(420, 350, "bulb", 14, NE)
    body += T(320, 390, "One loop: same current through every part", 15, NE)
    return body


def d_phys_circuit_parallel():
    body = wire([(200, 160), (140, 160), (140, 280), (200, 280)])
    body += seg(118, 214, 162, 214, N, 5) + seg(130, 226, 150, 226, N, 3)
    body += T(96, 222, "battery", 12, O, anchor="start")
    body += wire([(200, 160), (460, 160), (520, 160), (520, 280), (460, 280)])
    for x in (300, 400):
        body += wire([(x, 160), (x, 204)]) + bulb(x, 220) + wire([(x, 236), (x, 280)])
        body += dot_at(x, 160, 4, N) + dot_at(x, 280, 4, N)
    body += T(320, 110, "Two branches share the supply", 15, NE)
    body += T(320, 350, "If one bulb breaks, the other stays lit", 15, NE)
    return body


def d_phys_ohms_law_triangle():
    body = poly([(320, 110), (460, 340), (180, 340)], BM, N, 3)
    body += seg(250, 225, 390, 225, N, 2.6)
    body += seg(320, 225, 320, 340, N, 2.6)
    body += T(320, 180, "V", 26, O, weight=700)
    body += T(258, 300, "I", 24, N, weight=700)
    body += T(392, 300, "R", 24, N, weight=700)
    body += T(320, 390, "Cover the one you want: V = I x R", 15, NE)
    return body


def d_phys_wave_anatomy():
    body = dotted("M 80 210 L 560 210", NE, 2.4, "6 8")
    body += wave(80, 560, 210, 50, 2, O, 4)
    body += seg(140, 150, 380, 150, B, 3, marker="ar")
    body += T(260, 136, "wavelength", 15, B)
    body += seg(440, 210, 440, 165, N, 3, marker="ar")
    body += T(452, 192, "amplitude", 14, N, anchor="start")
    body += T(140, 130, "crest", 14, NE)
    body += T(260, 296, "trough", 14, NE)
    return body


def d_phys_wave_interference():
    body = ""
    for r in (34, 68, 102, 136, 170):
        body += f'<circle cx="240" cy="220" r="{F(r)}" fill="none" stroke="{B}" stroke-width="2.4" opacity="{F(max(0.25, 1 - r / 190))}"/>'
        body += f'<circle cx="400" cy="220" r="{F(r)}" fill="none" stroke="{O}" stroke-width="2.4" opacity="{F(max(0.25, 1 - r / 190))}"/>'
    body += dot_at(240, 220, 8, B) + dot_at(400, 220, 8, O)
    body += T(320, 100, "Two sources, overlapping waves", 15, NE)
    body += T(320, 396, "Crests add up, crest plus trough cancels", 14, NE)
    return body


def d_phys_reflection_law():
    body = seg(120, 280, 520, 280, BD, 5)
    body += dotted("M 320 280 L 320 120", NE, 2.4, "6 8")
    body += seg(160, 140, 320, 280, O, 3.4, marker="ao")
    body += seg(320, 280, 480, 140, O, 3.4, marker="ao")
    body += angle_arc(320, 280, 44, 221, 270, B, 3)
    body += angle_arc(320, 280, 44, 270, 319, B, 3)
    body += T(140, 120, "incoming ray", 14, NE, anchor="start")
    body += T(500, 120, "reflected ray", 14, NE, anchor="end")
    body += T(344, 130, "normal", 14, N, anchor="start")
    body += T(320, 330, "mirror", 14, BD)
    body += T(320, 390, "Angle in equals angle out", 15, NE)
    return body


def d_phys_refraction_light():
    body = f'<rect x="100" y="80" width="440" height="140" fill="{BM}"/>'
    body += f'<rect x="100" y="220" width="440" height="140" fill="{B}" opacity="0.35"/>'
    body += seg(100, 220, 540, 220, N, 3)
    body += dotted("M 320 90 L 320 350", NE, 2.4, "6 8")
    body += seg(160, 100, 320, 220, O, 3.4, marker="ao")
    body += seg(320, 220, 404, 350, O, 3.4, marker="ao")
    body += T(140, 140, "air", 15, NE, anchor="start")
    body += T(140, 330, "water", 15, N, anchor="start")
    body += T(320, 386, "Light bends toward the normal in water", 15, NE)
    return body


def d_phys_lens_convex():
    body = f'<path d="M 320 120 A 190 190 0 0 0 320 320 A 190 190 0 0 0 320 120 Z" fill="{BP}" stroke="{N}" stroke-width="3"/>'
    body += dotted("M 100 220 L 560 220", NE, 2, "6 8")
    for y in (180, 220, 260):
        body += seg(120, y, 330, y, O, 3, marker="ao")
    for y in (180, 260):
        body += seg(335, y, 480, 220, O, 3)
    body += seg(335, 220, 560, 220, O, 3)
    body += dot_at(480, 220, 7, N)
    body += T(480, 260, "F", 16, N, weight=700)
    body += T(320, 90, "convex lens", 15, NE)
    body += T(320, 386, "Parallel rays meet at the focus", 15, NE)
    return body


def d_phys_mirror_ray():
    body = curve([(470, 110), (505, 220), (470, 330)], BD, 10)
    body += dotted("M 100 220 L 470 220", NE, 2, "6 8")
    body += seg(110, 160, 492, 160, O, 3, marker="ao")
    body += seg(492, 160, 380, 220, O, 3)
    body += seg(110, 220, 505, 220, O, 3)
    body += seg(505, 220, 380, 220, O, 3, marker="ao")
    body += seg(110, 280, 492, 280, O, 3)
    body += seg(492, 280, 380, 220, O, 3)
    body += dot_at(380, 220, 7, N)
    body += T(380, 260, "focus F", 15, N, weight=700)
    body += T(320, 90, "concave mirror", 15, NE)
    body += T(320, 390, "Parallel rays gather at the focus", 15, NE)
    return body


def d_phys_em_spectrum():
    body = f'<defs><linearGradient id="em" x1="0" y1="0" x2="1" y2="0">'
    for off, col in ((0, NS), (0.3, BD), (0.55, B), (0.75, OS), (1, O)):
        body += f'<stop offset="{off}" stop-color="{col}"/>'
    body += "</linearGradient></defs>"
    body += f'<rect x="90" y="170" width="460" height="52" rx="10" fill="url(#em)" stroke="{N}" stroke-width="2.4"/>'
    labels = ("radio", "micro", "infrared", "visible", "UV", "X-ray", "gamma")
    for i, lab in enumerate(labels):
        x = 118 + i * 68
        body += seg(x, 232, x, 244, N, 2)
        body += T(x + 20, 272, lab, 11.5, N)
    body += seg(90, 330, 550, 330, NE, 2.6, marker="ar")
    body += T(320, 360, "frequency increases", 14, NE)
    body += T(320, 140, "The electromagnetic spectrum", 15, N, weight=700)
    return body


def d_phys_pressure_depth():
    body = rrect(190, 110, 260, 250, 8, BM, N, 3)
    body += f'<rect x="190" y="150" width="260" height="210" fill="{B}" opacity="0.4"/>'
    body += seg(190, 150, 450, 150, B, 3)
    for y, ln in ((190, 26), (250, 46), (300, 52)):
        body += seg(320, y, 320, y + ln, O, 4, marker="ao")
    body += T(470, 200, "shallow", 13, NE, anchor="start")
    body += T(470, 330, "deep", 13, NE, anchor="start")
    body += T(320, 388, "Pressure grows with depth: P = h x density x g", 15, NE)
    return body


def d_phys_density_blocks():
    body = rrect(120, 170, 120, 120, 8, BP, N, 3)
    body += rrect(360, 170, 120, 120, 8, BP, N, 3)
    for x, y in ((150, 200), (180, 200), (150, 240), (180, 240)):
        body += dot_at(x, y, 7, B)
    for gy in (200, 240):
        for gx in (390, 415, 440):
            body += dot_at(gx, gy, 7, O)
    body += T(180, 320, "1 kg", 16, N, weight=700)
    body += T(420, 320, "3 kg", 16, N, weight=700)
    body += T(320, 390, "Same size, more mass means more dense", 15, NE)
    return body


PHYSICS = [
    ("phys-circuit-series", "Series circuit", "Single loop circuit with battery and two bulbs.", 640, 420, d_phys_circuit_series),
    ("phys-circuit-parallel", "Parallel circuit", "Two branches sharing one battery.", 640, 420, d_phys_circuit_parallel),
    ("phys-ohms-law-triangle", "Ohm's law triangle", "V I R triangle for rearranging the formula.", 640, 420, d_phys_ohms_law_triangle),
    ("phys-wave-anatomy", "Wave anatomy", "Wavelength and amplitude on a sine wave.", 640, 420, d_phys_wave_anatomy),
    ("phys-wave-interference", "Wave interference", "Overlapping circular wavefronts.", 640, 420, d_phys_wave_interference),
    ("phys-reflection-law", "Law of reflection", "Angle in equals angle out at a mirror.", 640, 420, d_phys_reflection_law),
    ("phys-refraction-light", "Refraction", "Ray bending as it enters water.", 640, 420, d_phys_refraction_light),
    ("phys-lens-convex", "Convex lens", "Parallel rays focusing through a lens.", 640, 420, d_phys_lens_convex),
    ("phys-mirror-ray", "Concave mirror", "Rays gathering at the focus of a mirror.", 640, 420, d_phys_mirror_ray),
    ("phys-em-spectrum", "EM spectrum", "Spectrum bar from radio to gamma.", 640, 420, d_phys_em_spectrum),
    ("phys-pressure-depth", "Pressure and depth", "Arrows growing with water depth.", 640, 420, d_phys_pressure_depth),
    ("phys-density-blocks", "Density comparison", "Same size blocks with different mass.", 640, 420, d_phys_density_blocks),
]


# ---------------------------------------------------------------------------
# VECTORS (8)
# ---------------------------------------------------------------------------

def d_vec_addition_triangle():
    body = seg(140, 300, 300, 240, N, 4, marker="ar")
    body += seg(300, 240, 460, 140, B, 4, marker="ar")
    body += seg(140, 300, 460, 140, O, 4.4, marker="ao")
    body += T(210, 290, "a", 18, N, weight=700)
    body += T(392, 214, "b", 18, B, weight=700)
    body += T(280, 200, "a + b", 18, O, weight=700)
    body += dot_at(140, 300, 6, N)
    return body


def d_vec_addition_parallelogram():
    body = seg(200, 280, 380, 200, N, 4, marker="ar")
    body += seg(200, 280, 300, 120, B, 4, marker="ar")
    body += dotted("M 380 200 L 480 40", NE, 2.4, "6 7")
    body += dotted("M 300 120 L 480 40", NE, 2.4, "6 7")
    body += seg(200, 280, 480, 40, O, 4.4, marker="ao")
    body += T(300, 262, "u", 17, N, weight=700)
    body += T(226, 180, "v", 17, B, weight=700)
    body += T(360, 140, "u + v", 17, O, weight=700)
    return body


def d_vec_subtraction():
    body = seg(150, 280, 350, 180, N, 4, marker="ar")
    body += seg(150, 280, 250, 140, B, 4, marker="ar")
    body += seg(250, 140, 350, 180, O, 4, marker="ao")
    body += dot_at(150, 280, 6, NE)
    body += T(250, 250, "a", 17, N, weight=700)
    body += T(184, 200, "b", 17, B, weight=700)
    body += T(312, 138, "a - b", 17, O, weight=700)
    body += T(320, 360, "a - b points from the tip of b to the tip of a", 14, NE)
    return body


def d_vec_scalar_multiple():
    body = ""
    for k, col, lab in ((1, N, "a"), (2, B, "2a"), (3, O, "3a")):
        body += seg(160, 280, 160 + k * 120, 280 - k * 80, col, 4, marker="ar")
        body += T(160 + k * 120 + 14, 280 - k * 80 - 6, lab, 16, col, anchor="start", weight=700)
    body += dot_at(160, 280, 6, NE)
    body += T(320, 380, "Same direction, stretched length", 15, NE)
    return body


def d_vec_components():
    body = seg(160, 280, 400, 120, O, 4.4, marker="ao")
    body += dotted("M 400 120 L 400 280", B, 3, "7 7")
    body += dotted("M 160 280 L 400 280", B, 3, "7 7")
    body += right_angle_mark(400, 280, -1, -1, 18, N)
    body += T(280, 306, "x part", 14, B)
    body += T(424, 210, "y part", 14, B, anchor="start")
    body += T(258, 180, "vector", 15, O, weight=700)
    body += dot_at(160, 280, 6, NE)
    return body


def d_vec_resultant_force():
    body = rrect(270, 180, 100, 80, 10, BM, N, 2.6)
    body += T(320, 226, "2 kg", 15, N)
    body += seg(270, 210, 180, 140, B, 4, marker="ar")
    body += seg(370, 210, 460, 170, O, 4, marker="ao")
    body += seg(320, 180, 320, 100, N, 4.4, marker="ar")
    body += T(150, 120, "F1", 15, B, weight=700)
    body += T(472, 150, "F2", 15, O, weight=700)
    body += T(344, 110, "resultant R", 15, N, weight=700, anchor="start")
    return body


def d_vec_position():
    body = grid(140, 100, 320, 240, 40, LN)
    body += dot_at(140, 340, 7, N)
    body += T(140, 368, "O", 16, N, weight=700)
    body += seg(140, 340, 300, 220, O, 4.4, marker="ao")
    body += dotted("M 300 220 L 300 340", NE, 2, "5 7")
    body += dotted("M 140 340 L 300 340", NE, 2, "5 7")
    body += dot_at(300, 220, 7, O)
    body += T(330, 216, "P (4, 3)", 16, N, weight=700, anchor="start")
    body += T(320, 400, "Position vector from the origin", 15, NE)
    return body


def d_vec_dot_product():
    body = seg(200, 260, 400, 180, N, 4, marker="ar")
    body += seg(200, 260, 330, 110, B, 4, marker="ar")
    body += dotted("M 200 260 L 520 134", NE, 2, "5 8")
    body += angle_arc(200, 260, 56, 311, 338, O, 3)
    body += T(268, 210, "theta", 14, O, weight=700, anchor="start")
    body += dot_at(200, 260, 6, NE)
    body += T(416, 170, "a", 16, N, weight=700, anchor="start")
    body += T(348, 96, "b", 16, B, weight=700, anchor="start")
    body += T(320, 380, "a dot b = |a| |b| cos theta", 16, NE, weight=700)
    return body


VECTORS = [
    ("vec-addition-triangle", "Vector addition", "Tip-to-tail triangle adding two vectors.", 640, 420, d_vec_addition_triangle),
    ("vec-addition-parallelogram", "Parallelogram rule", "Parallelogram completing the vector sum.", 640, 420, d_vec_addition_parallelogram),
    ("vec-subtraction", "Vector subtraction", "a minus b drawn between vector tips.", 640, 420, d_vec_subtraction),
    ("vec-scalar-multiple", "Scalar multiples", "a, 2a and 3a stretched along one line.", 640, 420, d_vec_scalar_multiple),
    ("vec-components", "Vector components", "Vector split into x and y parts.", 640, 420, d_vec_components),
    ("vec-resultant-force", "Resultant force", "Two forces combining into one resultant.", 640, 420, d_vec_resultant_force),
    ("vec-position", "Position vector", "Vector from the origin to point P.", 640, 420, d_vec_position),
    ("vec-dot-product", "Dot product", "Angle between vectors with the cos rule.", 640, 420, d_vec_dot_product),
]


# ---------------------------------------------------------------------------
# MOTION (8)
# ---------------------------------------------------------------------------

def d_mot_projectile():
    pts = []
    for i in range(21):
        t = i / 20
        pts.append((120 + t * 400, 340 - 240 * math.sin(math.pi * t)))
    body = seg(90, 340, 580, 340, N, 3)
    body += pline(pts, O, 4)
    body += seg(120, 340, 205, 225, B, 3.4, marker="ar")
    body += T(120, 210, "launch speed", 13, B, anchor="start")
    for t in (0.25, 0.5, 0.75):
        x = 120 + t * 400
        y = 340 - 240 * math.sin(math.pi * t)
        body += seg(x, y + 10, x, y + 46, N, 2.6, marker="ar")
    body += T(560, 360, "g", 15, N, weight=700)
    body += T(320, 396, "Gravity pulls every point downward", 14, NE)
    return body


def pline(pts, col=N, sw=3.4):
    return ('<path d="M ' + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
            + f'" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linecap="round"/>')


def d_mot_pendulum():
    body = dot_at(320, 110, 6, N)
    for dx, dy in ((0, 170), (-68, 148), (68, 148)):
        body += seg(320, 110, 320 + dx, 110 + dy, NE, 2.6)
        body += circ(320 + dx, 110 + dy, 14, O if dx == 0 else BP, N, 2.6)
    body += dotted("M 252 258 A 170 170 0 0 1 388 258", NE, 2, "6 8")
    body += T(320, 380, "Swings trade height for speed", 15, NE)
    body += T(320, 96, "pivot", 13, NE)
    return body


def d_mot_free_fall_strobe():
    body = dotted("M 320 80 L 320 360", NE, 1.6, "2 8")
    for i, y in enumerate((100, 118, 152, 202, 268, 348)):
        body += circ(320, y, 12, O, N, 2.4)
        body += seg(280, y, 240, y, NE, 2)
        body += T(228, y + 5, f"t{i}", 12, NE, anchor="end")
    body += T(320, 396, "Equal time gaps, growing distances", 15, NE)
    return body


def d_mot_distance_time():
    body = axes(100, 80, 580, 340)
    body += seg(140, 320, 340, 120, O, 4, marker="ao")
    body += seg(140, 320, 520, 250, B, 4, marker="ar")
    body += T(240, 180, "runner", 15, O, weight=700)
    body += T(420, 260, "walker", 15, B, weight=700)
    body += T(320, 386, "Steeper line means faster", 15, NE)
    return body


def d_mot_acceleration():
    body = axes(100, 80, 580, 340)
    body += f'<polygon points="140,320 500,120 500,320" fill="{BP}" opacity="0.6"/>'
    body += seg(140, 320, 500, 120, O, 4, marker="ao")
    body += T(330, 250, "area = distance", 15, N, weight=700)
    body += T(560, 100, "v", 15, NE)
    body += T(560, 360, "t", 15, NE)
    body += T(320, 386, "Speed rising steadily: acceleration", 14, NE)
    return body


def d_mot_momentum_collision():
    body = T(180, 120, "before", 15, NE, weight=700)
    body += rrect(120, 140, 90, 60, 8, BP, N, 2.6)
    body += seg(220, 170, 260, 170, N, 3.4, marker="ar")
    body += rrect(430, 140, 90, 60, 8, BM, N, 2.6)
    body += T(475, 178, "m", 15, N)
    body += T(180, 260, "after", 15, NE, weight=700)
    body += rrect(180, 280, 80, 56, 8, BP, N, 2.6)
    body += seg(270, 308, 300, 308, N, 3, marker="ar")
    body += rrect(370, 280, 100, 56, 8, BM, N, 2.6)
    body += seg(480, 308, 520, 308, O, 3.4, marker="ao")
    body += T(320, 386, "Momentum is shared out in the crash", 14, NE)
    return body


def d_mot_hooke_spring():
    body = seg(160, 110, 400, 110, N, 4)
    body += '<path d="M 260 110 l 14 14 l -28 14 l 28 14 l -28 14 l 28 14 l -14 14" fill="none" stroke="' + B + '" stroke-width="3.4" stroke-linejoin="round"/>'
    body += dotted("M 200 194 L 340 194", NE, 2, "5 7")
    body += rrect(225, 194, 70, 46, 8, O, N, 2.6)
    body += T(260, 223, "m", 15, WH)
    body += seg(340, 194, 340, 240, N, 2.6, marker="ar")
    body += T(366, 222, "stretch e", 14, N, anchor="start")
    body += T(320, 310, "Pull twice as hard, stretch twice as far", 14, NE)
    body += T(320, 90, "Hooke's law spring", 14, NE)
    return body


def d_mot_circular_motion():
    body = circ(320, 210, 110, "", BP, 3, dash="8 8")
    bx, by = brand.polar(320, 210, 110, -30)
    body += dot_at(bx, by, 11, O)
    body += seg(bx, by, 320, 210, N, 4, marker="ar")
    tv = brand.polar(bx, by, 66, 60)
    body += seg(bx, by, tv[0], tv[1], B, 4, marker="ar")
    body += dot_at(320, 210, 5, N)
    body += T(240, 240, "F to centre", 14, N, weight=700)
    body += T(452, 84, "v along the path", 14, B, anchor="start")
    body += T(320, 380, "Circle needs a force pointing inward", 15, NE)
    return body


MOTION = [
    ("mot-projectile", "Projectile path", "Parabola with launch velocity and gravity arrows.", 640, 420, d_mot_projectile),
    ("mot-pendulum", "Pendulum swing", "Three swing positions around equilibrium.", 640, 420, d_mot_pendulum),
    ("mot-free-fall-strobe", "Free fall strobe", "Strobe photo gaps growing during a fall.", 640, 420, d_mot_free_fall_strobe),
    ("mot-distance-time", "Distance-time race", "Runner and walker lines on one graph.", 640, 420, d_mot_distance_time),
    ("mot-acceleration", "Acceleration area", "Velocity-time area shading for distance.", 640, 420, d_mot_acceleration),
    ("mot-momentum-collision", "Collision momentum", "Carts before and after colliding.", 640, 420, d_mot_momentum_collision),
    ("mot-hooke-spring", "Hooke's law", "Spring stretching under a load.", 640, 420, d_mot_hooke_spring),
    ("mot-circular-motion", "Circular motion", "Tangent velocity and inward force.", 640, 420, d_mot_circular_motion),
]
