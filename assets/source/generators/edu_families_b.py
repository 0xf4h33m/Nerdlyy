"""Educational diagram families B: graphs and equations."""

from __future__ import annotations

from edu_primitives import (N, O, B, BP, BM, BH, LN, NE, OS, BD, NS, WH, PP,
                            F, T, seg, circ, rrect, poly, curve, wave, grid,
                            axes, ticks, dot_at, arrows_defs, right_angle_mark,
                            angle_arc, wedge, dotted, wire, chip_box, diamond,
                            battery, bulb, brand)


def pline(pts, col=N, sw=3.4, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return ('<path d="M ' + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
            + f'" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linecap="round" stroke-linejoin="round"{d}/>')


# ---------------------------------------------------------------------------
# GRAPHS (18)
# ---------------------------------------------------------------------------

def d_graph_line_temperature():
    body = axes(80, 80, 580, 340)
    temps = (12, 15, 19, 17, 21)
    pts = [(120 + i * 100, 340 - (t - 8) * 10) for i, t in enumerate(temps)]
    body += pline(pts, O, 4)
    for p in pts:
        body += dot_at(p[0], p[1], 6, N)
    for i, day in enumerate(("Mon", "Tue", "Wed", "Thu", "Fri")):
        body += T(120 + i * 100, 372, day, 14, NE)
    body += T(56, 90, "deg C", 13, NE)
    return body


def d_graph_bar_fruits():
    body = seg(100, 320, 580, 320, N, 3)
    body += seg(100, 320, 100, 100, N, 3)
    for i, (name, h) in enumerate((("Apples", 9), ("Pears", 6), ("Plums", 4), ("Mango", 7))):
        x = 150 + i * 120
        body += rrect(x, 320 - h * 22, 64, h * 22, 6, BP if i % 2 else O, N, 2.4)
        body += T(x + 32, 344, name, 15, NE)
        body += T(x + 32, 320 - h * 22 - 10, str(h), 14, N, weight=700)
    for g in range(0, 5):
        body += seg(92, 320 - g * 44, 100, 320 - g * 44, N, 2)
        body += T(80, 320 - g * 44 + 4, str(g * 2), 11, NE, anchor="end")
    return body


def d_graph_pictogram():
    rows = (("Sunny", 3), ("Cloudy", 5), ("Rain", 2), ("Windy", 6))
    body = ""
    for i, (name, n) in enumerate(rows):
        y = 120 + i * 62
        body += T(150, y + 6, name, 16, N)
        for k in range(n):
            body += circ(250 + k * 34, y, 12, O if name == "Sunny" else B, N, 0)
    body += T(150, 372, "One dot = one day of that weather", 15, NE)
    return body


def d_graph_pie_subjects():
    body = ""
    wedges = (("Maths", 35, O), ("Science", 25, B), ("Art", 20, BD), ("Sport", 20, BP))
    a = -90
    for name, pct, col in wedges:
        sweep = pct * 3.6
        body += wedge(280, 200, 110, a, a + sweep, col, N, 2.6)
        a += sweep
    for i, (name, pct, col) in enumerate(wedges):
        y = 120 + i * 46
        body += rrect(450, y - 14, 22, 22, 5, col, N, 2)
        body += T(486, y + 3, f"{name} {pct}%", 15, N, anchor="start")
    return body


def d_graph_scatter():
    body = axes(80, 80, 580, 340)
    body += seg(110, 320, 560, 120, O, 3, dash="10 8")
    for i in range(12):
        x = 120 + i * 38
        y = 320 - (x - 110) * 0.45 + ((i * 17) % 23) - 11
        body += dot_at(x, y, 6, B)
    body += T(320, 372, "As study hours rise, scores rise", 15, NE)
    return body


def d_graph_histogram():
    hs = (4, 9, 14, 10, 5, 2)
    body = ""
    for i, h in enumerate(hs):
        body += f'<rect x="{120 + i * 76}" y="{320 - h * 16}" width="76" height="{h * 16}" fill="{BP}" stroke="{N}" stroke-width="2"/>'
    for i in range(7):
        body += T(120 + i * 76, 344, str(i * 10), 11, NE)
    body += T(320, 372, "Test scores grouped into bands", 15, NE)
    return body


def d_graph_cumulative():
    body = axes(80, 80, 580, 340)
    pts = [(120, 320), (200, 290), (280, 240), (360, 160), (440, 90), (520, 70)]
    body += curve(pts, O, 4)
    body += dotted("M 120 160 L 360 160 L 360 320", NE, 2.2, "6 6")
    body += dot_at(360, 160, 6, N)
    body += T(386, 166, "50%", 13, N, weight=700, anchor="start")
    body += T(320, 372, "Cumulative frequency curve", 15, NE)
    return body


def d_graph_box_plot():
    y = 200
    body = seg(100, y, 560, y, NE, 2.4)
    body += rrect(230, y - 34, 170, 68, 6, BP, N, 2.6)
    body += seg(140, y, 230, y, N, 3)
    body += seg(400, y, 520, y, N, 3)
    body += seg(300, y - 34, 300, y + 34, O, 4)
    for x, lab in ((140, "min"), (230, "Q1"), (300, "median"), (400, "Q3"), (520, "max")):
        body += seg(x, y - 44, x, y - 36, N, 2.4)
        body += T(x, y + 74, lab, 13, NE)
    body += T(300, 120, "Spread of scores", 16, N, weight=700)
    return body


def d_graph_stem_leaf():
    body = T(190, 100, "Stem", 15, O, weight=700)
    body += T(300, 100, "Leaf", 15, O, weight=700)
    data = (("1", "2 5 8"), ("2", "1 4 4 9"), ("3", "0 3 6"), ("4", "2 7"), ("5", "1"))
    for i, (stem, leaves) in enumerate(data):
        y = 140 + i * 44
        body += rrect(120, y - 22, 260, 40, 6, BM if i % 2 else WH, LN, 1.6)
        body += T(190, y + 5, stem, 16, N)
        body += T(300, y + 5, leaves, 16, B, anchor="start")
    body += T(320, 380, "Stem 2, leaf 4 means 24", 15, NE)
    return body


def d_graph_frequency_polygon():
    hs = (4, 9, 14, 10, 5, 2)
    body = ""
    for i, h in enumerate(hs):
        body += f'<rect x="{120 + i * 76}" y="{320 - h * 16}" width="76" height="{h * 16}" fill="{BM}" stroke="{LN}" stroke-width="1.6"/>'
    mids = [(158 + i * 76, 320 - h * 16) for i, h in enumerate(hs)]
    body += pline(mids, O, 4)
    for p in mids:
        body += dot_at(p[0], p[1], 5, O)
    body += T(320, 372, "Line through the bar midpoints", 15, NE)
    return body


def d_graph_travel():
    body = axes(80, 80, 580, 340)
    body += T(60, 96, "km", 13, NE)
    pts = [(100, 320), (220, 220), (330, 220), (500, 110)]
    body += pline(pts, O, 4)
    body += T(150, 250, "fast", 14, B, anchor="start")
    body += T(275, 200, "stopped", 14, NE)
    body += T(430, 190, "slow", 14, N, anchor="start")
    body += T(330, 372, "Distance-time journey with a break", 15, NE)
    return body


def d_graph_dual_axis():
    body = seg(100, 100, 100, 330, O, 3, marker="ao")
    body += seg(560, 100, 560, 330, B, 3, marker="ao")
    body += seg(100, 330, 580, 330, N, 3)
    temp = (14, 18, 23, 27, 24)
    rain = (2, 5, 9, 6, 3)
    tpts = [(140 + i * 90, 330 - t * 6) for i, t in enumerate(temp)]
    rpts = [(140 + i * 90, 330 - r * 22) for i, r in enumerate(rain)]
    body += pline(tpts, O, 4)
    body += pline(rpts, B, 4, dash="8 8")
    for i, m in enumerate(("J", "F", "M", "A", "M")):
        body += T(140 + i * 90, 366, m, 14, NE)
    body += T(88, 92, "temp", 13, O, anchor="end")
    body += T(572, 92, "rain", 13, B, anchor="start")
    return body


def d_graph_conversion():
    body = grid(100, 80, 480, 260, 40, LN)
    body += axes(100, 80, 600, 360)
    body += seg(120, 340, 560, 100, O, 4)
    body += T(320, 396, "pounds on this axis, dollars up the side", 14, NE)
    body += T(200, 130, "x1.25", 16, O, weight=700)
    body += dot_at(320, 240, 6, N)
    body += T(352, 240, "(80, 100)", 13, NE, anchor="start")
    return body


def d_graph_tally_chart():
    body = rrect(110, 90, 420, 250, 12, WH, LN, 2)
    body += seg(110, 130, 530, 130, LN, 2)
    body += seg(300, 90, 300, 340, LN, 2)
    body += seg(430, 90, 430, 340, LN, 2)
    body += T(205, 116, "Fruit", 15, O, weight=700)
    body += T(365, 116, "Tally", 15, O, weight=700)
    body += T(480, 116, "Total", 15, O, weight=700)
    rows = (("Apples", 7), ("Pears", 4), ("Plums", 9))
    for i, (name, n) in enumerate(rows):
        y = 175 + i * 62
        body += T(205, y, name, 16, N)
        full = n // 5
        rem = n % 5
        x = 320
        for g in range(full):
            body += seg(x, y - 12, x, y + 8, N, 2.4) + seg(x + 6, y - 12, x + 6, y + 8, N, 2.4) + seg(x + 12, y - 12, x + 12, y + 8, N, 2.4) + seg(x + 18, y - 12, x + 18, y + 8, N, 2.4) + seg(x - 4, y + 8, x + 22, y - 12, N, 2.4)
            x += 44
        for k in range(rem):
            body += seg(x + k * 6, y - 12, x + k * 6, y + 8, N, 2.4)
        body += T(480, y, str(n), 17, B, weight=700)
    return body


def d_graph_venn_2():
    body = rrect(80, 70, 480, 280, 14, BM, LN, 2)
    body += circ(270, 210, 95, BP, N, 2.6)
    body += f'<circle cx="370" cy="210" r="95" fill="{O}" opacity="0.25"/>'
    body += circ(370, 210, 95, "", O, 2.6)
    body += T(210, 216, "12", 20, N, weight=700)
    body += T(320, 216, "5", 20, N, weight=700)
    body += T(428, 216, "8", 20, N, weight=700)
    body += T(180, 130, "A", 17, N, weight=700)
    body += T(452, 130, "B", 17, N, weight=700)
    body += T(320, 386, "Things in both circles belong in the overlap", 15, NE)
    return body


def d_graph_venn_3():
    body = rrect(70, 60, 500, 290, 14, BM, LN, 2)
    for cx, cy in ((250, 175), (390, 175), (320, 262)):
        body += f'<circle cx="{F(cx)}" cy="{F(cy)}" r="84" fill="{BP}" opacity="0.55"/>'
    for cx, cy in ((250, 175), (390, 175), (320, 262)):
        body += circ(cx, cy, 84, "", N, 2.4)
    body += T(206, 148, "6", 17, N, weight=700)
    body += T(434, 148, "5", 17, N, weight=700)
    body += T(320, 322, "4", 17, N, weight=700)
    body += T(320, 208, "3", 17, O, weight=700)
    body += T(258, 250, "2", 17, O, weight=700)
    body += T(382, 250, "2", 17, O, weight=700)
    body += T(320, 258, "1", 15, NE, weight=700)
    body += T(320, 380, "Three set Venn diagram", 15, NE)
    return body


def d_graph_velocity_time():
    body = axes(80, 80, 580, 340)
    body += f'<polygon points="100,320 200,220 330,220 430,320" fill="{BP}" opacity="0.5"/>'
    body += pline([(100, 320), (200, 220), (330, 220), (430, 320)], O, 4)
    body += T(150, 280, "speed up", 13, B, anchor="start")
    body += T(265, 200, "steady", 13, NE)
    body += T(360, 280, "slow down", 13, N, anchor="start")
    body += T(560, 96, "v", 14, NE)
    body += T(560, 360, "t", 14, NE)
    body += T(330, 372, "Area under the line is distance", 14, NE)
    return body


def d_graph_dot_plot():
    counts = (1, 3, 5, 4, 2, 1)
    body = seg(100, 330, 580, 330, N, 3)
    for i in range(6):
        body += T(140 + i * 72, 358, str(i + 1), 14, NE)
        for k in range(counts[i]):
            body += dot_at(140 + i * 72, 300 - k * 28, 9, O if counts[i] >= 4 else B)
    body += T(320, 396, "Stack a dot for every result", 15, NE)
    return body


GRAPHS = [
    ("graph-line-temperature", "Line graph", "Weekly temperature line graph with points.", 640, 420, d_graph_line_temperature),
    ("graph-bar-fruits", "Bar chart", "Fruit count bar chart with labelled axes.", 640, 420, d_graph_bar_fruits),
    ("graph-pictogram", "Pictogram", "Weather pictogram using dot symbols.", 640, 420, d_graph_pictogram),
    ("graph-pie-subjects", "Pie chart", "Subject time split as a four slice pie.", 640, 420, d_graph_pie_subjects),
    ("graph-scatter", "Scatter plot", "Scatter of scores against study hours.", 640, 420, d_graph_scatter),
    ("graph-histogram", "Histogram", "Grouped score bands with touching bars.", 640, 420, d_graph_histogram),
    ("graph-cumulative", "Cumulative curve", "Ogive curve rising to full frequency.", 640, 420, d_graph_cumulative),
    ("graph-box-plot", "Box plot", "Five point summary box and whiskers.", 640, 420, d_graph_box_plot),
    ("graph-stem-leaf", "Stem and leaf", "Stem and leaf table of two digit data.", 640, 420, d_graph_stem_leaf),
    ("graph-frequency-polygon", "Frequency polygon", "Polygon line over a light histogram.", 640, 420, d_graph_frequency_polygon),
    ("graph-travel", "Travel graph", "Distance-time graph with a rest stop.", 640, 420, d_graph_travel),
    ("graph-dual-axis", "Dual axis chart", "Temperature and rainfall on twin axes.", 640, 420, d_graph_dual_axis),
    ("graph-conversion", "Conversion graph", "Pounds to dollars straight line converter.", 640, 420, d_graph_conversion),
    ("graph-tally-chart", "Tally chart", "Tally table with groups of five strokes.", 640, 420, d_graph_tally_chart),
    ("graph-venn-2", "Venn diagram", "Two set Venn with overlap counted.", 640, 420, d_graph_venn_2),
    ("graph-venn-3", "Venn diagram three sets", "Three overlapping counting circles.", 640, 420, d_graph_venn_3),
    ("graph-velocity-time", "Velocity-time graph", "Speed up, steady, slow down profile.", 640, 420, d_graph_velocity_time),
    ("graph-dot-plot", "Dot plot", "Dots stacked above each result value.", 640, 420, d_graph_dot_plot),
]


# ---------------------------------------------------------------------------
# EQUATIONS (12)
# ---------------------------------------------------------------------------

def d_eq_balance_scale():
    body = seg(180, 130, 460, 130, N, 4)
    body += poly([(320, 130), (300, 180), (340, 180)], O, N, 2.6)
    body += seg(320, 180, 320, 240, N, 5)
    body += seg(240, 240, 400, 240, N, 5)
    for px, lab, blocks in ((200, "x + 3", 4), (440, "8", 4)):
        body += seg(px, 130, px, 172, N, 2.4)
        body += rrect(px - 52, 190, 104, 44, 8, BM, N, 2.4)
        body += T(px, 219, lab, 17, N, weight=700)
        body += seg(px, 172, px, 190, N, 2.4)
    body += T(320, 300, "x + 3 = 8", 21, O, weight=700)
    body += T(320, 340, "Both pans balance", 15, NE)
    return body


def d_eq_one_step():
    body = chip_box(90, 170, 170, 70, "x + 3 = 8", BM, N, 19)
    body += seg(270, 205, 350, 205, N, 3, marker="ar")
    body += T(310, 180, "- 3", 16, O, weight=700)
    body += chip_box(360, 170, 120, 70, "x = 5", BP, N, 19)
    body += T(320, 320, "Take 3 from both sides", 17, NE)
    body += T(320, 358, "Balance stays true", 15, NE)
    return body


def d_eq_two_step():
    body = ""
    steps = (("2x + 3 = 11", BM), ("2x = 8", WH), ("x = 4", O))
    for i, (lab, fill) in enumerate(steps):
        x = 80 + i * 200
        body += chip_box(x, 170, 160, 66, lab, fill, N, 18)
        if i < 2:
            body += seg(x + 168, 203, x + 192, 203, N, 3, marker="ar")
    body += T(160, 160, "- 3 both sides", 14, O, weight=700)
    body += T(360, 160, "divide by 2", 14, O, weight=700)
    body += T(320, 320, "Undo addition first, then multiplication", 16, NE)
    return body


def d_eq_inequality():
    body = seg(80, 220, 580, 220, N, 3.4)
    for v in range(-2, 7):
        x = 200 + v * 60
        body += seg(x, 220, x, 230, N, 2.2)
        body += T(x, 258, str(v), 13, NE)
    body += f'<circle cx="320" cy="220" r="10" fill="{WH}" stroke="{O}" stroke-width="4"/>'
    body += seg(330, 220, 560, 220, O, 5, marker="ao")
    body += T(320, 160, "x > 2", 22, O, weight=700)
    body += T(320, 320, "Open circle: 2 is not included", 16, NE)
    body += T(320, 352, "Filled circle would mean x is 2 or more", 14, NE)
    return body


def d_eq_simultaneous_elimination():
    body = chip_box(120, 110, 200, 60, "x + y = 5", BM, N, 18)
    body += chip_box(120, 200, 200, 60, "x - y = 1", BM, N, 18)
    body += T(360, 145, "add the equations", 15, NE, anchor="start")
    body += T(360, 235, "y cancels out", 15, O, anchor="start")
    body += seg(330, 140, 350, 140, O, 2.4) + seg(330, 230, 350, 230, O, 2.4)
    body += chip_box(140, 300, 160, 60, "2x = 6", BP, N, 18)
    body += seg(310, 330, 350, 330, N, 3, marker="ar")
    body += T(420, 338, "x = 3, then y = 2", 18, O, weight=700, anchor="start")
    return body


def d_eq_simultaneous_substitution():
    body = axes(100, 80, 480, 340)
    body += grid(100, 80, 380, 260, 38, LN)
    body += pline([(140, 300), (440, 120)], O, 3.4)
    body += pline([(140, 150), (440, 270)], B, 3.4)
    body += dot_at(290, 210, 8, N)
    body += T(300, 190, "(2, 3)", 15, N, weight=700, anchor="start")
    body += T(560, 170, "y = 5 - x", 15, O)
    body += T(560, 200, "y = x + 1", 15, B)
    body += T(290, 380, "The crossing point solves both", 15, NE)
    return body


def d_eq_quadratic_factoring():
    body = axes(100, 80, 580, 340)
    pts = []
    for i in range(21):
        xv = -1 + i * 0.25
        yv = (xv - 1) * (xv - 3)
        pts.append((160 + (xv + 1) * 80, 300 - yv * 26))
    body += pline(pts, O, 4)
    body += dot_at(320, 300, 7, N) + dot_at(480, 300, 7, N)
    body += T(320, 336, "1", 14, NE)
    body += T(480, 336, "3", 14, NE)
    body += T(500, 130, "y = (x-1)(x-3)", 16, N, weight=700)
    body += T(500, 160, "roots at 1 and 3", 14, NE)
    return body


def d_eq_quadratic_formula():
    body = axes(80, 80, 300, 340)
    pts = []
    for i in range(17):
        xv = -1 + i * 0.25
        yv = (xv - 1) * (xv - 3)
        pts.append((100 + (xv + 1) * 60, 300 - yv * 26))
    body += pline(pts, O, 4)
    body += rrect(360, 130, 240, 160, 16, BM, LN, 2)
    body += T(480, 190, "-b ± √(b² - 4ac)", 20, N, weight=700)
    body += seg(400, 208, 560, 208, N, 2.6)
    body += T(480, 240, "2a", 20, N, weight=700)
    body += T(480, 300, "The quadratic formula", 14, NE)
    return body


def d_eq_completing_square():
    body = rrect(140, 120, 120, 120, 6, BP, N, 2.6)
    body += rrect(260, 120, 60, 120, 6, BM, N, 2.6)
    body += rrect(140, 240, 120, 60, 6, BM, N, 2.6)
    body += rrect(260, 240, 60, 60, 6, O, N, 2.6)
    body += T(200, 185, "x²", 20, N, weight=700)
    body += T(290, 185, "xb", 15, N)
    body += T(200, 275, "xb", 15, N)
    body += T(290, 275, "b²", 15, WH, weight=700)
    body += T(320, 360, "x² + 2xb + b² = (x + b)²", 18, NE, weight=700)
    return body


def d_eq_linear_intercepts():
    body = axes(80, 80, 580, 340)
    body += pline([(80, 220), (380, 370)], O, 4)
    body += dot_at(80, 220, 8, N)
    body += dot_at(320, 340, 8, B)
    body += T(120, 208, "y-intercept (0, 2)", 13, N, anchor="start")
    body += T(332, 366, "x-intercept (4, 0)", 13, B, anchor="start")
    body += T(130, 170, "y = 2 - 0.5x", 18, O, weight=700, anchor="start")
    return body


def d_eq_gradient_rise_run():
    body = grid(120, 80, 400, 260, 40, LN)
    body += seg(120, 340, 600, 340, N, 3)
    body += seg(120, 340, 120, 80, N, 3)
    body += seg(200, 300, 400, 180, O, 4)
    body += dotted("M 200 300 L 400 300", B, 3, "8 8")
    body += dotted("M 400 300 L 400 180", B, 3, "8 8")
    body += T(300, 322, "run 10", 14, B)
    body += T(428, 244, "rise 6", 14, B, anchor="start")
    body += T(320, 396, "gradient = rise / run = 0.6", 17, NE, weight=700)
    return body


def d_eq_identity_vs_equation():
    body = rrect(70, 110, 230, 180, 16, BM, LN, 2)
    body += rrect(340, 110, 230, 180, 16, BP, LN, 2)
    body += T(185, 150, "x + x = 2x", 19, N, weight=700)
    body += T(185, 190, "true for every x", 15, NE)
    body += T(185, 240, "identity", 15, O, weight=700)
    body += T(455, 150, "x + 2 = 5", 19, N, weight=700)
    body += T(455, 190, "true only when x = 3", 15, NE)
    body += T(455, 240, "conditional", 15, O, weight=700)
    body += T(320, 380, "An identity is always true; an equation needs solving", 15, NE)
    return body


EQUATIONS = [
    ("eq-balance-scale", "Balance scale", "Scale showing x plus 3 equals 8.", 640, 420, d_eq_balance_scale),
    ("eq-one-step", "One step equation", "Subtracting 3 from both sides to find x.", 640, 420, d_eq_one_step),
    ("eq-two-step", "Two step equation", "Solving 2x plus 3 equals 11 in two moves.", 640, 420, d_eq_two_step),
    ("eq-inequality", "Inequality on a line", "Open circle number line for x greater than 2.", 640, 420, d_eq_inequality),
    ("eq-simultaneous-elimination", "Elimination method", "Adding equations so y cancels out.", 640, 420, d_eq_simultaneous_elimination),
    ("eq-simultaneous-substitution", "Graphical solution", "Two lines crossing at the shared solution.", 640, 420, d_eq_simultaneous_substitution),
    ("eq-quadratic-factoring", "Quadratic roots", "Parabola crossing the axis at its factors.", 640, 420, d_eq_quadratic_factoring),
    ("eq-quadratic-formula", "Quadratic formula", "Formula card beside a small parabola.", 640, 420, d_eq_quadratic_formula),
    ("eq-completing-square", "Completing the square", "Area model for x squared plus two xb plus b squared.", 640, 420, d_eq_completing_square),
    ("eq-linear-intercepts", "Linear intercepts", "Straight line marking both intercepts.", 640, 420, d_eq_linear_intercepts),
    ("eq-gradient-rise-run", "Gradient rise over run", "Rise and run triangle under a line.", 640, 420, d_eq_gradient_rise_run),
    ("eq-identity-vs-equation", "Identity vs equation", "Always true statement beside a solvable one.", 640, 420, d_eq_identity_vs_equation),
]
