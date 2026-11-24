"""Educational diagram families A: math and geometry."""

from __future__ import annotations

import math

from edu_primitives import (N, O, B, BP, BM, BH, LN, NE, OS, BD, NS, WH, PP,
                            F, T, seg, circ, rrect, poly, curve, wave, grid,
                            axes, ticks, dot_at, arrows_defs, right_angle_mark,
                            angle_arc, wedge, dotted, wire, chip_box, diamond,
                            battery, bulb, brand)


def tri(cx, cy, w, h, rot=0, fill="none", col=N, sw=3):
    pts = [(cx, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]
    if rot:
        pts = [brand.polar(cx, cy, math.hypot(x - cx, y - cy),
                           math.degrees(math.atan2(y - cy, x - cx)) + rot) for x, y in pts]
    return poly(pts, fill, col, sw)


# ---------------------------------------------------------------------------
# MATH (18)
# ---------------------------------------------------------------------------

def d_math_number_line():
    body = seg(50, 200, 596, 200, N, 4, marker="ar")
    body += ticks(80, 560, 200, 11, N)
    body += dot_at(80 + 7 * 48, 200, 9, O)
    body += T(80 + 7 * 48, 160, "7", 20, O, weight=700)
    body += T(320, 320, "Numbers get bigger to the right", 16, NE)
    return body


def d_math_number_line_negative():
    body = seg(50, 200, 596, 200, N, 4)
    body += seg(50, 200, 60, 200, N, 4, marker="ao")
    body += seg(586, 200, 596, 200, N, 4, marker="ar")
    for i in range(-5, 6):
        x = 320 + i * 48
        body += seg(x, 200, x, 210, N, 2.4)
        body += T(x, 238, str(i), 15, B if i < 0 else (N if i == 0 else O))
    body += dot_at(320 - 3 * 48, 200, 9, B)
    body += T(320, 130, "0 is the midpoint", 16, NE)
    return body


def d_math_place_value():
    body = ""
    cols = [("Hundreds", 2, 180), ("Tens", 5, 320), ("Ones", 3, 460)]
    for name, count, cx in cols:
        body += T(cx, 110, name, 17, N)
        body += rrect(cx - 60, 130, 120, 120, 14, BM, LN, 2)
        for i in range(count):
            gx, gy = cx - 24 + (i % 3) * 24, 165 + (i // 3) * 30
            body += circ(gx, gy, 10, O if name == "Ones" else B, N, 0)
        body += T(cx, 290, str(count * (100 if "H" in name else 10 if "T" in name else 1)), 18, N)
    body += T(320, 340, "200 + 50 + 3 = 253", 20, O, weight=700)
    return body


def d_math_fraction_pie_half():
    body = wedge(280, 200, 120, 0, 180, O, N, 3)
    body += wedge(280, 200, 120, 180, 360, BP, N, 3)
    body += T(280, 175, "1/2", 26, WH, weight=700)
    body += T(280, 250, "one of two equal parts", 15, NE, anchor="start")
    body += T(510, 140, "0.5", 22, O, weight=700)
    body += seg(400, 200, 470, 155, NE, 2, dash="4 6")
    return body


def d_math_fraction_pie_thirds():
    body = wedge(280, 200, 120, 0, 120, O, N, 3)
    body += wedge(280, 200, 120, 120, 240, BP, N, 3)
    body += wedge(280, 200, 120, 240, 360, BP, N, 3)
    body += T(280, 210, "1/3", 24, WH, weight=700)
    body += T(500, 150, "three thirds", 16, NE)
    body += seg(392, 180, 452, 158, NE, 2, dash="4 6")
    return body


def d_math_fraction_pie_quarters():
    body = wedge(280, 200, 120, 0, 90, O, N, 3)
    for a in ((90, 180), (180, 270), (270, 360)):
        body += wedge(280, 200, 120, a[0], a[1], BP, N, 3)
    body += T(280, 210, "1/4", 24, WH, weight=700)
    body += T(500, 130, "quarter = 0.25", 16, NE)
    body += seg(370, 160, 448, 136, NE, 2, dash="4 6")
    return body


def d_math_fraction_bars():
    body = ""
    for row, (y, parts, shaded, lab) in enumerate([(150, 4, 1, "1/4"), (270, 8, 2, "2/8")]):
        w = 480 / parts
        for i in range(parts):
            fill = O if i < shaded else BP
            body += rrect(80 + i * w, y, w, 64, 8, fill, N, 2.4)
        body += T(56, y + 40, lab, 19, N, anchor="middle", weight=700)
    body += T(320, 380, "Same amount, different pieces", 17, NE)
    return body


def d_math_equivalent_fractions():
    body = ""
    for y, frac_n, lab in ((180, 4, "1/2"), (300, 8, "4/8")):
        body += seg(80, y, 560, y, N, 3)
        for i in range(frac_n + 1):
            x = 80 + i * (480 / frac_n)
            body += seg(x, y, x, y + 10, N, 2.4)
            body += T(x, y + 34, f"{i}/{frac_n}", 12, NE)
        body += dot_at(80 + (480 / frac_n) * (frac_n // 2), y, 9, O)
    body += dotted("M 320 190 L 320 292", NE, 2.4, "5 7")
    body += T(320, 372, "1/2 = 4/8", 22, O, weight=700)
    return body


def d_math_multiplication_array():
    body = rrect(190, 110, 260, 190, 14, BM, LN, 2)
    for r in range(4):
        for c in range(6):
            body += circ(220 + c * 40, 140 + r * 44, 12, B if r % 2 else O, N, 0)
    body += T(320, 350, "4 rows of 6 = 4 × 6 = 24", 19, N, weight=700)
    return body


def d_math_multiplication_grid():
    step = 34
    body = ""
    for i in range(11):
        body += seg(120, 70 + i * step, 460, 70 + i * step, LN, 1.4, cap="butt")
        body += seg(120 + i * step, 70, 120 + i * step, 410, LN, 1.4, cap="butt")
    body += f'<rect x="120" y="70" width="{7 * step}" height="{6 * step}" fill="{O}" opacity="0.30"/>'
    for i in range(7):
        body += seg(120, 70 + i * step, 120 + 7 * step, 70 + i * step, O, 2)
    for j in range(8):
        body += seg(120 + j * step, 70, 120 + j * step, 70 + 6 * step, O, 2)
    body += T(120 + 3.5 * step, 60, "7", 17, O, weight=700)
    body += T(104, 70 + 3 * step, "6", 17, O, weight=700, anchor="end")
    body += T(500, 130, "6 × 7", 19, N, weight=700)
    body += T(500, 160, "= 42", 19, O, weight=700)
    return body


def d_math_long_division():
    body = T(320, 90, "156 ÷ 12", 21, O, weight=700)
    body += T(120, 160, "12", 19, N, anchor="middle")
    body += T(140, 160, "156", 19, N, anchor="start")
    body += f'<path d="M 132 132 q 14 10 14 24 V 250" fill="none" stroke="{N}" stroke-width="3"/>'
    body += seg(140, 178, 210, 178, N, 3, cap="butt")
    body += T(170, 118, "13", 19, O, weight=700)
    body += T(152, 200, "12", 16, NE, anchor="start")
    body += T(152, 224, "3", 16, NE, anchor="start")
    body += T(168, 244, "6", 16, N, anchor="start")
    body += T(168, 264, "36", 16, N, anchor="start")
    body += T(176, 284, "36", 16, O, anchor="start")
    body += seg(168, 250, 210, 250, N, 2.4, cap="butt")
    body += seg(168, 290, 214, 290, N, 2.4, cap="butt")
    body += T(320, 340, "Bring down, repeat, remainder 0", 15, NE)
    return body


def d_math_percent_circle():
    body = ""
    for i in range(10):
        fill = O if i < 4 else BP
        body += wedge(280, 200, 120, i * 36, (i + 1) * 36, fill, N, 2)
    body += wedge(280, 200, 120, 180, 198, O, N, 2)
    body += T(280, 205, "45%", 26, N, weight=700)
    body += T(500, 150, "45 parts of 100", 16, NE)
    body += seg(388, 172, 448, 156, NE, 2, dash="4 6")
    return body


def d_math_ratio_bricks():
    body = ""
    for i in range(2):
        body += rrect(140 + i * 96, 140, 88, 56, 8, B, N, 2.4)
    for i in range(3):
        body += rrect(140 + i * 64, 240, 56, 56, 8, O, N, 2.4)
    body += T(228, 230, "2", 18, B, weight=700)
    body += T(224, 330, "3", 18, O, weight=700)
    body += T(320, 380, "2 : 3 stays the same when scaled", 16, NE)
    return body


def d_math_rounding_hill():
    body = curve([(80, 300), (200, 130), (320, 90), (440, 130), (560, 300)], N, 4)
    body += dotted("M 320 90 L 320 330", NE, 2.4, "5 7")
    body += T(190, 350, "round down", 15, B)
    body += T(452, 350, "round up", 15, O)
    body += T(320, 70, "5", 20, N, weight=700)
    body += dot_at(320, 90, 8, O)
    for i, x in enumerate((120, 200, 280, 360, 440, 520)):
        body += T(x, 330, str(i * 2), 13, NE)
    body += T(320, 390, "0 1 2 3 4 stay - 5 to 9 climb", 15, NE)
    return body


def d_math_order_operations():
    def node(cx, cy, s, fill):
        return circ(cx, cy, 26, fill, N, 2.6) + T(cx, cy + 6, s, 18, N if fill != O else WH, weight=700)
    body = node(320, 110, "+", BP) + node(210, 190, "2", WH) + node(430, 190, "×", O)
    body += node(370, 280, "3", WH) + node(490, 280, "4", WH)
    body += seg(300, 128, 232, 172, NE, 2.6)
    body += seg(340, 128, 414, 172, NE, 2.6)
    body += seg(416, 212, 386, 258, NE, 2.6)
    body += seg(446, 212, 476, 258, NE, 2.6)
    body += T(320, 360, "Multiply first:  2 + (3 × 4) = 14", 17, NE)
    return body


def d_math_factor_tree():
    def node(cx, cy, s, prime=False):
        return circ(cx, cy, 24, O if prime else WH, N, 2.6) + T(cx, cy + 6, s, 17, WH if prime else N, weight=700)
    body = node(320, 100, "48")
    body += seg(304, 118, 250, 172, NE, 2.6) + seg(336, 118, 392, 172, NE, 2.6)
    body += node(244, 192, "2", True) + node(400, 192, "24")
    body += seg(386, 210, 340, 258, NE, 2.6) + seg(414, 210, 462, 258, NE, 2.6)
    body += node(334, 278, "2", True) + node(470, 278, "12")
    body += seg(456, 296, 412, 340, NE, 2.6) + seg(486, 296, 528, 340, NE, 2.6)
    body += node(406, 360, "3", True) + node(536, 360, "4")
    body += T(320, 428, "48 = 2 × 2 × 2 × 2 × 3", 17, O, weight=700)
    return body


def d_math_mean_average():
    body = seg(120, 320, 520, 320, N, 3)
    for i, h in enumerate((90, 170, 130, 130)):
        body += rrect(160 + i * 90, 320 - h, 56, h, 8, BP, N, 2.4)
    body += dotted("M 120 190 L 520 190", O, 3, "8 8")
    body += T(560, 196, "mean", 16, O, weight=700)
    for i, lab in enumerate(("2", "4", "3", "3")):
        body += T(188 + i * 90, 350, lab, 15, NE)
    body += T(320, 390, "Share the total equally: 12 ÷ 4 = 3", 16, NE)
    return body


def d_math_function_machine():
    body = chip_box(60, 175, 90, 70, "3", BM, N, 22)
    body += seg(160, 210, 210, 210, N, 3, marker="ar")
    body += rrect(220, 150, 200, 120, 16, BP, N, 2.6)
    body += T(320, 200, "× 2", 21, N, weight=700)
    body += T(320, 232, "+ 1", 21, N, weight=700)
    body += seg(430, 210, 480, 210, N, 3, marker="ar")
    body += chip_box(490, 175, 90, 70, "7", O, N, 22)
    body += T(320, 320, "f(x) = 2x + 1", 20, NE, weight=700)
    body += T(320, 352, "input goes in, rule applies, output comes out", 15, NE)
    return body


MATH = [
    ("math-number-line", "Number line", "Number line from 0 to 10 with a marked point.", 640, 420, d_math_number_line),
    ("math-number-line-negative", "Negative number line", "Number line from -5 to 5 with zero midpoint.", 640, 420, d_math_number_line_negative),
    ("math-place-value", "Place value", "Hundreds, tens and ones columns with dot groups.", 640, 420, d_math_place_value),
    ("math-fraction-pie-half", "Fraction pie half", "Circle split into halves with one half shaded.", 640, 420, d_math_fraction_pie_half),
    ("math-fraction-pie-thirds", "Fraction pie thirds", "Circle split into thirds with one third shaded.", 640, 420, d_math_fraction_pie_thirds),
    ("math-fraction-pie-quarters", "Fraction pie quarters", "Circle split into quarters with one quarter shaded.", 640, 420, d_math_fraction_pie_quarters),
    ("math-fraction-bars", "Fraction bars", "Quarter and eighth fraction bars compared.", 640, 420, d_math_fraction_bars),
    ("math-equivalent-fractions", "Equivalent fractions", "Two number lines showing 1/2 equals 4/8.", 640, 420, d_math_equivalent_fractions),
    ("math-multiplication-array", "Multiplication array", "Dot array showing 4 rows of 6.", 640, 420, d_math_multiplication_array),
    ("math-multiplication-grid", "Area model grid", "Ten-by-ten grid shading 6 by 7 rectangles.", 640, 420, d_math_multiplication_grid),
    ("math-long-division", "Long division", "Long division scaffold for 156 divided by 12.", 640, 420, d_math_long_division),
    ("math-percent-circle", "Percent circle", "Pie of ten tenths with 45 percent shaded.", 640, 420, d_math_percent_circle),
    ("math-ratio-bricks", "Ratio bricks", "Brick rows showing the ratio 2 to 3.", 640, 420, d_math_ratio_bricks),
    ("math-rounding-hill", "Rounding hill", "Hill diagram showing round down and round up rules.", 640, 420, d_math_rounding_hill),
    ("math-order-operations", "Order of operations", "Expression tree for 2 plus 3 times 4.", 640, 420, d_math_order_operations),
    ("math-factor-tree", "Factor tree", "Prime factorisation tree for 48.", 640, 460, d_math_factor_tree),
    ("math-mean-average", "Mean average", "Bar heights with the mean marked by a dashed line.", 640, 420, d_math_mean_average),
    ("math-function-machine", "Function machine", "Input-output machine applying 2x plus 1.", 640, 420, d_math_function_machine),
]


# ---------------------------------------------------------------------------
# GEOMETRY (18)
# ---------------------------------------------------------------------------

def d_geo_triangle_types():
    body = tri(140, 220, 130, 110, fill=BP)
    body += angle_arc(95, 258, 26, -45, -3, O)
    body += poly([(260, 280), (390, 280), (260, 170)], BM, N, 3)
    body += right_angle_mark(260, 280, 1, -1, 20, O)
    body += tri(500, 235, 150, 44, fill=BH)
    body += angle_arc(500, 214, 24, 28, 152, O)
    for x, lab in ((140, "acute"), (325, "right"), (500, "obtuse")):
        body += T(x, 330, lab, 17, N, weight=700)
    return body


def d_geo_angle_sum():
    pts = [(180, 310), (460, 310), (330, 110)]
    body = poly(pts, BM, N, 3)
    body += angle_arc(180, 310, 34, 307, 360, O, 3)
    body += angle_arc(460, 310, 34, 180, 237, O, 3)
    body += angle_arc(330, 110, 34, 57, 127, O, 3)
    body += T(158, 296, "a", 17, O, weight=700)
    body += T(444, 296, "b", 17, O, weight=700)
    body += T(330, 162, "c", 17, O, weight=700)
    body += T(320, 370, "a + b + c = 180 degrees", 18, N, weight=700)
    return body


def d_geo_pythagoras():
    ax, ay, bx, by, cx, cy = 250, 170, 400, 280, 250, 280
    body = poly([(ax, ay), (bx, by), (cx, cy)], BM, N, 3)
    body += f'<rect x="140" y="170" width="110" height="110" fill="{BP}" stroke="{N}" stroke-width="2.4"/>'
    body += f'<rect x="250" y="280" width="150" height="150" fill="{BP}" stroke="{N}" stroke-width="2.4"/>'
    body += poly([(ax, ay), (bx, by), (510, 130), (360, 20)], BH, N, 2.4)
    body += right_angle_mark(cx, cy, -1, -1, 18, O)
    body += T(195, 230, "a²", 18, N, weight=700)
    body += T(325, 360, "b²", 18, N, weight=700)
    body += T(445, 175, "c²", 18, N, weight=700)
    body += T(320, 452, "a² + b² = c²", 19, O, weight=700)
    return body


def d_geo_circle_parts():
    body = circ(280, 210, 120, BM, N, 3)
    body += seg(280, 210, 400, 210, O, 3)
    body += seg(160, 210, 400, 210, N, 3)
    cx, cy, r = 280, 210, 120
    p1 = brand.polar(cx, cy, r, -60)
    p2 = brand.polar(cx, cy, r, 40)
    body += seg(p1[0], p1[1], p2[0], p2[1], BD, 3)
    body += f'<path d="M 400 90 L 400 330" stroke="{O}" stroke-width="3" stroke-dasharray="10 8"/>'
    body += T(340, 198, "r", 16, O, weight=700)
    body += T(280, 244, "d", 16, N, weight=700)
    body += T(392, 200, "chord", 14, BD, anchor="start")
    body += T(430, 100, "tangent", 14, O)
    body += circ(280, 210, 4, N, N, 0)
    return body


def d_geo_circle_area():
    body = circ(280, 200, 120, BP, N, 3)
    body += wedge(280, 200, 120, -90, 0, O, N, 2)
    body += seg(280, 200, 400, 200, N, 3)
    body += T(340, 192, "r", 16, N, weight=700)
    body += T(500, 140, "A = π r²", 21, O, weight=700)
    body += T(500, 175, "quarter = π r² / 4", 15, NE)
    body += seg(388, 172, 448, 148, NE, 2, dash="4 6")
    return body


def d_geo_tangent_line():
    body = circ(240, 210, 110, BM, N, 3)
    body += f'<path d="M 350 60 L 350 360" stroke="{O}" stroke-width="3.4"/>'
    body += seg(240, 210, 350, 210, N, 3)
    body += right_angle_mark(350, 210, -1, -1, 18, O)
    body += circ(350, 210, 5, O, O, 0)
    body += T(280, 195, "radius", 14, N)
    body += T(392, 92, "tangent", 15, O, anchor="start")
    body += T(320, 380, "Tangent meets the radius at 90 degrees", 16, NE)
    return body


def d_geo_quadrilateral_family():
    body = rrect(110, 80, 120, 100, 4, BP, N, 3)
    body += rrect(360, 95, 170, 85, 4, BM, N, 3)
    body += poly([(110, 350), (200, 350), (230, 260), (140, 260)], BH, N, 3)
    body += poly([(360, 350), (540, 350), (570, 260), (390, 260)], WH, N, 3)
    body += T(170, 215, "square", 16, N, weight=700)
    body += T(445, 215, "rectangle", 16, N, weight=700)
    body += T(170, 390, "trapezium", 16, N, weight=700)
    body += T(465, 390, "parallelogram", 16, N, weight=700)
    return body


def d_geo_polygon_angles():
    pts = brand.regular_polygon(300, 200, 120, 5, -90)
    body = poly(pts, BM, N, 3)
    body += dotted(f"M {F(pts[1][0])} {F(pts[1][1])} L {F(pts[1][0] + 70)} {F(pts[1][1])}", NE, 2.4, "6 6")
    body += angle_arc(pts[1][0], pts[1][1], 30, 250, 330, O)
    body += T(pts[1][0] + 58, pts[1][1] - 12, "exterior", 14, O)
    body += T(320, 370, "sum of interior angles = 540 degrees", 17, N, weight=700)
    return body


def d_geo_symmetry_reflection():
    shape = [(250, 140), (315, 220), (250, 300), (185, 220)]
    body = poly(shape, BP, N, 3)
    body += f'<g transform="translate(640 0) scale(-1 1)">{poly(shape, BP, B, 3)}</g>'
    body += dotted("M 320 100 L 320 340", O, 3, "8 8")
    body += T(320, 376, "Mirror line", 16, NE)
    return body


def d_geo_rotation_symmetry():
    body = rrect(200, 130, 160, 160, 6, BP, N, 3)
    body += f'<g transform="rotate(45 280 210)">{rrect(200, 130, 160, 160, 6, BH, O, 2.6)}</g>'
    body += f'<path d="M 280 90 A 130 130 0 0 1 405 165" fill="none" stroke="{O}" stroke-width="3.4" marker-end="url(#ao)"/>'
    body += T(320, 376, "A square fits itself every 90 degree turn", 16, NE)
    return body


def d_geo_translation_slide():
    shape = [(90, 160), (150, 160), (150, 230), (90, 230)]
    body = poly(shape, BP, N, 3)
    body += seg(170, 195, 290, 195, O, 3.4, marker="ao")
    body += f'<g transform="translate(240 0)">{poly(shape, BM, N, 3)}</g>'
    body += T(320, 300, "Same shape, slid to a new position", 16, NE)
    body += T(120, 260, "A", 16, N, weight=700)
    body += T(360, 260, "B", 16, N, weight=700)
    return body


def d_geo_similar_triangles():
    small = [(120, 280), (190, 280), (155, 200)]
    big = [(360, 300), (560, 300), (460, 100)]
    body = poly(small, BP, N, 3) + poly(big, BM, N, 3)
    for a, b in ((small[0], small[1]),):
        body += seg((a[0] + b[0]) / 2 - 8, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2 + 8, (a[1] + b[1]) / 2, N, 2.4)
    body += seg(450, 300, 470, 300, N, 2.4) + seg(450, 292, 470, 292, N, 2.4)
    body += seg(300, 240, 340, 240, O, 3, marker="ao")
    body += T(320, 210, "x 2", 16, O, weight=700)
    body += T(320, 360, "Same shape, different size", 16, NE)
    return body


def d_geo_congruence_marks():
    t1 = [(120, 290), (250, 290), (185, 170)]
    t2 = [(370, 290), (500, 290), (435, 170)]
    body = poly(t1, BP, N, 3) + poly(t2, BP, N, 3)
    for tri_pts in (t1, t2):
        for a, b in ((tri_pts[0], tri_pts[1]), (tri_pts[1], tri_pts[2]), (tri_pts[2], tri_pts[0])):
            body += seg((a[0] + b[0]) / 2 - 7, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2 + 7, (a[1] + b[1]) / 2, O, 2.6)
    body += T(320, 360, "Matching sides and angles", 16, NE)
    return body


def d_geo_area_rectangle():
    body = rrect(150, 110, 288, 180, 4, BM, N, 2.6)
    for i in range(1, 8):
        body += seg(150 + i * 36, 110, 150 + i * 36, 290, LN, 1.6, cap="butt")
    for j in range(1, 5):
        body += seg(150, 110 + j * 36, 438, 110 + j * 36, LN, 1.6, cap="butt")
    body += T(294, 340, "8 columns x 5 rows = 40 squares", 17, N, weight=700)
    body += seg(150, 320, 438, 320, O, 2.6, marker="ao")
    body += T(294, 92, "length 8", 14, O)
    return body


def d_geo_area_triangle():
    body = poly([(170, 320), (470, 320), (320, 130)], BM, N, 3)
    body += dotted("M 320 130 L 320 320", O, 3, "8 8")
    body += right_angle_mark(320, 320, 1, -1, 18, O)
    body += T(320, 350, "base b", 16, N)
    body += T(340, 240, "height h", 15, O, anchor="start")
    body += T(320, 396, "Area = b x h / 2", 18, NE, weight=700)
    return body


def d_geo_volume_cuboid():
    body = rrect(200, 190, 180, 120, 2, BP, N, 3)
    body += poly([(200, 190), (260, 150), (440, 150), (380, 190)], BM, N, 2.6)
    body += poly([(380, 190), (440, 150), (440, 270), (380, 310)], BH, N, 2.6)
    body += T(290, 380, "width w", 15, N)
    body += T(470, 220, "depth d", 15, N, anchor="start")
    body += T(150, 150, "height h", 15, N, anchor="start")
    body += T(320, 410, "V = length x width x height", 17, NE, weight=700)
    return body


def d_geo_nets_cube():
    s = 62
    ox, oy = 120, 160
    cells = [(0, 1), (1, 1), (2, 1), (3, 1), (1, 0), (1, 2)]
    body = ""
    for i, (gx, gy) in enumerate(cells):
        fill = BP if i % 2 == 0 else BH
        body += rrect(ox + gx * s, oy + gy * s, s, s, 6, fill, N, 2.4)
    body += f'<g transform="translate(480 130)"><path d="M 0 40 L 40 20 L 80 40 L 40 60 Z" fill="{BM}" stroke="{N}" stroke-width="2.4"/>'
    body += f'<path d="M 0 40 L 0 90 L 40 110 L 40 60 Z" fill="{BP}" stroke="{N}" stroke-width="2.4"/>'
    body += f'<path d="M 40 60 L 40 110 L 80 90 L 80 40 Z" fill="{BH}" stroke="{N}" stroke-width="2.4"/></g>'
    body += T(320, 400, "Six squares fold into a cube", 16, NE)
    return body


def d_geo_compass_bisector():
    body = seg(120, 220, 520, 220, N, 3.4)
    body += circ(120, 220, 210, "", BP, 2.4, dash="6 8")
    body += circ(520, 220, 210, "", BP, 2.4, dash="6 8")
    body += dotted("M 320 80 L 320 360", O, 3, "8 8")
    body += right_angle_mark(320, 220, 1, -1, 16, O)
    body += dot_at(320, 156, 6, O)
    body += dot_at(320, 284, 6, O)
    body += T(120, 250, "A", 16, N, weight=700)
    body += T(520, 250, "B", 16, N, weight=700)
    body += T(320, 396, "Equal arcs find the perpendicular bisector", 16, NE)
    return body


GEOMETRY = [
    ("geo-triangle-types", "Triangle types", "Acute, right and obtuse triangles compared.", 640, 420, d_geo_triangle_types),
    ("geo-angle-sum", "Angle sum of a triangle", "Interior angles of a triangle sum to 180 degrees.", 640, 420, d_geo_angle_sum),
    ("geo-pythagoras", "Pythagoras theorem", "Squares on the sides of a right triangle.", 640, 460, d_geo_pythagoras),
    ("geo-circle-parts", "Parts of a circle", "Radius, diameter, chord and tangent labelled.", 640, 420, d_geo_circle_parts),
    ("geo-circle-area", "Circle area", "Quarter of a circle shaded with the area formula.", 640, 420, d_geo_circle_area),
    ("geo-tangent-line", "Tangent and radius", "Tangent line meeting the radius at right angles.", 640, 420, d_geo_tangent_line),
    ("geo-quadrilateral-family", "Quadrilateral family", "Square, rectangle and parallelogram compared.", 640, 420, d_geo_quadrilateral_family),
    ("geo-polygon-angles", "Polygon angles", "Pentagon with an exterior angle marked.", 640, 420, d_geo_polygon_angles),
    ("geo-symmetry-reflection", "Reflection symmetry", "Shape and its mirror image across an axis.", 640, 420, d_geo_symmetry_reflection),
    ("geo-rotation-symmetry", "Rotation symmetry", "Square with a 45 degree rotated overlay.", 640, 420, d_geo_rotation_symmetry),
    ("geo-translation-slide", "Translation", "Shape slid to a new position by an arrow.", 640, 420, d_geo_translation_slide),
    ("geo-similar-triangles", "Similar triangles", "Two triangles scaled by a factor of 2.", 640, 420, d_geo_similar_triangles),
    ("geo-congruence-marks", "Congruent triangles", "Two identical triangles with matching side marks.", 640, 420, d_geo_congruence_marks),
    ("geo-area-rectangle", "Area of a rectangle", "Gridded rectangle counting unit squares.", 640, 420, d_geo_area_rectangle),
    ("geo-area-triangle", "Area of a triangle", "Triangle with base and height marked.", 640, 420, d_geo_area_triangle),
    ("geo-volume-cuboid", "Volume of a cuboid", "Isometric cuboid with dimensions labelled.", 640, 420, d_geo_volume_cuboid),
    ("geo-nets-cube", "Cube net", "Cross-shaped net folding into a cube.", 640, 420, d_geo_nets_cube),
    ("geo-compass-bisector", "Perpendicular bisector", "Compass arcs constructing a bisector.", 640, 420, d_geo_compass_bisector),
]
