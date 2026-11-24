"""Educational diagram families D: timelines, flowcharts, programming."""

from __future__ import annotations

from edu_primitives import (N, O, B, BP, BM, BH, LN, NE, OS, BD, NS, WH, PP,
                            F, T, seg, circ, rrect, poly, curve, grid,
                            axes, ticks, dot_at, arrows_defs, right_angle_mark,
                            wedge, dotted, wire, chip_box, diamond, battery,
                            bulb, brand)


def pill(cx, cy, w, h, label, fill=BM, col=N, size=15):
    return rrect(cx - w / 2, cy - h / 2, w, h, h / 2, fill, col, 2.6) + T(cx, cy + size * 0.35, label, size, col)


def io_shape(cx, cy, w, h, label, fill=BM, col=N, size=14):
    sk = 20
    pts = [(cx - w / 2 + sk, cy - h / 2), (cx + w / 2 + sk, cy - h / 2),
           (cx + w / 2 - sk, cy + h / 2), (cx - w / 2 - sk, cy + h / 2)]
    return poly(pts, fill, col, 2.6) + T(cx, cy + size * 0.35, label, size, col)


def elbow(pts, col=N, sw=3, marker="ar", dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = f' marker-end="url(#{marker})"' if marker else ""
    path = "M " + " L ".join(f"{F(x)} {F(y)}" for x, y in pts)
    return f'<path d="{path}" fill="none" stroke="{col}" stroke-width="{F(sw)}" stroke-linejoin="round"{d}{m}/>'


def dnode(cx, cy, w, h, label, fill=BM, size=14):
    pts = [(cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2), (cx - w / 2, cy)]
    return poly(pts, fill, N, 2.6) + T(cx, cy + size * 0.35, label, size, N)


# ---------------------------------------------------------------------------
# TIMELINES (6)
# ---------------------------------------------------------------------------

def d_tl_civilisations():
    body = seg(70, 220, 586, 220, N, 4, marker="ar")
    marks = ((130, "3100 BC", "Egypt"), (280, "800 BC", "Greece"), (410, "27 BC", "Rome"), (530, "476", "Middle Ages"))
    for i, (x, year, name) in enumerate(marks):
        body += seg(x, 220, x, 196 if i % 2 == 0 else 244, O, 2.6)
        body += dot_at(x, 220, 8, O if i % 2 == 0 else B)
        body += T(x, 176 if i % 2 == 0 else 280, year, 14, N, weight=700)
        body += T(x, 156 if i % 2 == 0 else 302, name, 15, NE)
    body += T(320, 380, "Four turning points in ancient history", 15, NE)
    return body


def d_tl_science_discoveries():
    body = seg(70, 220, 586, 220, N, 4, marker="ar")
    marks = ((130, "1440", "Printing press"), (280, "1800", "Electric power"), (410, "1903", "First flight"), (530, "1989", "World Wide Web"))
    for i, (x, year, name) in enumerate(marks):
        body += dot_at(x, 220, 8, O if i % 2 == 0 else B)
        body += T(x, 176 if i % 2 == 0 else 280, year, 15, N, weight=700)
        body += T(x, 156 if i % 2 == 0 else 302, name, 14, NE)
    body += T(320, 380, "Ideas that reshaped daily life", 15, NE)
    return body


def d_tl_project_phases():
    phases = (("Plan", BP), ("Build", B), ("Test", O), ("Launch", BD))
    body = ""
    for i, (name, col) in enumerate(phases):
        x = 80 + i * 128
        body += rrect(x, 180, 118, 52, 10, col, N, 2.4)
        body += T(x + 59, 212, name, 16, N if col in (BP, B, BD) else WH, weight=700)
        if i < 3:
            body += seg(x + 120, 206, x + 126, 206, N, 2.6, marker="ar")
    body += dotted("M 80 260 L 574 260", NE, 2, "6 8")
    for i in range(5):
        body += T(80 + i * 124, 292, f"Week {i * 2}", 12, NE)
    body += T(320, 380, "A project plan from idea to launch", 15, NE)
    return body


def d_tl_day_schedule():
    body = seg(70, 220, 586, 220, N, 4, marker="ar")
    hours = ("6am", "8am", "10am", "12pm", "2pm", "4pm", "6pm", "8pm")
    for i, h in enumerate(hours):
        x = 90 + i * 66
        body += seg(x, 220, x, 230, N, 2.2)
        body += T(x, 254, h, 12, NE)
    body += rrect(150, 190, 190, 30, 8, B, N, 2)
    body += T(245, 210, "Lessons", 14, WH, weight=700)
    body += rrect(390, 190, 100, 30, 8, BP, N, 2)
    body += T(440, 210, "Games", 14, N)
    body += dot_at(160, 220, 7, O) + dot_at(540, 220, 7, O)
    body += T(160, 172, "Breakfast", 13, N)
    body += T(540, 172, "Bedtime", 13, N)
    body += T(320, 380, "One day from wake up to lights out", 15, NE)
    return body


def d_tl_geological_eras():
    bands = (("Precambrian", 80, 210, BP), ("Palaeozoic", 210, 130, BM), ("Mesozoic", 340, 130, BH), ("Cenozoic", 470, 110, O))
    body = ""
    for name, x, w, col in bands:
        body += rrect(x, 170, w - 10, 70, 8, col, N, 2.4)
        body += T(x + (w - 10) / 2, 210, name, 13, N if col != O else WH, weight=700)
    body += T(320, 300, "Wider bands lasted far longer", 15, NE)
    body += T(320, 140, "Earth history in four eras", 15, N, weight=700)
    return body


def d_tl_school_year():
    body = seg(70, 220, 586, 220, N, 4, marker="ar")
    terms = (("Autumn", 90, 130, O), ("Spring", 250, 130, B), ("Summer", 410, 120, BD))
    for name, x, w, col in terms:
        body += rrect(x, 190, w, 34, 8, col, N, 2)
        body += T(x + w / 2, 212, name + " term", 13, WH, weight=700)
    for x, lab in ((80, "Sep"), (240, "Dec"), (400, "Apr"), (560, "Jul")):
        body += seg(x, 236, x, 246, N, 2.2)
        body += T(x, 268, lab, 13, NE)
    body += T(320, 380, "Three terms with breaks between", 15, NE)
    return body


TIMELINES = [
    ("tl-ancient-civilisations", "Ancient civilisations", "Egypt to the Middle Ages on one line.", 640, 420, d_tl_civilisations),
    ("tl-science-discoveries", "Science discoveries", "Printing to the web across five centuries.", 640, 420, d_tl_science_discoveries),
    ("tl-project-phases", "Project phases", "Plan, build, test and launch weeks.", 640, 420, d_tl_project_phases),
    ("tl-day-schedule", "Daily schedule", "One day mapped from breakfast to bed.", 640, 420, d_tl_day_schedule),
    ("tl-geological-eras", "Geological eras", "Earth history bands by length.", 640, 420, d_tl_geological_eras),
    ("tl-school-year", "School year", "Three school terms across the year.", 640, 420, d_tl_school_year),
]


# ---------------------------------------------------------------------------
# FLOWCHARTS (10)
# ---------------------------------------------------------------------------

def d_fc_if_else():
    body = pill(320, 70, 140, 44, "Start")
    body += elbow([(320, 92), (320, 116)])
    body += dnode(320, 168, 190, 84, "score >= 50?")
    body += elbow([(415, 168), (470, 168), (470, 232)]) + T(430, 156, "yes", 13, O, weight=700)
    body += chip_box(410, 240, 120, 46, "Pass", BP, N, 15)
    body += elbow([(320, 210), (320, 244)]) + T(298, 232, "no", 13, O, weight=700)
    body += chip_box(200, 240, 120, 46, "Try again", BM, N, 15)
    body += elbow([(320, 286), (320, 330)])
    body += pill(320, 356, 140, 44, "End", O)
    return body


def d_fc_while_loop():
    body = pill(140, 66, 130, 42, "Start")
    body += elbow([(140, 87), (140, 110)])
    body += dnode(140, 160, 170, 80, "more items?")
    body += elbow([(225, 160), (300, 160)]) + T(255, 148, "yes", 13, O, weight=700)
    body += chip_box(310, 138, 130, 44, "print item", BP, N, 15)
    body += elbow([(375, 182), (375, 260), (140, 260), (140, 202)], N, 3)
    body += elbow([(140, 200), (140, 300)]) + T(162, 268, "no", 13, O, weight=700)
    body += pill(140, 340, 130, 42, "End", O)
    return body


def d_fc_for_loop():
    body = pill(140, 60, 130, 40, "Start")
    body += elbow([(140, 80), (140, 98)])
    body += chip_box(70, 104, 140, 42, "i = 0", BM, N, 15)
    body += elbow([(140, 146), (140, 168)])
    body += dnode(140, 210, 170, 76, "i &lt; 5 ?")
    body += elbow([(225, 210), (300, 210)]) + T(255, 198, "yes", 13, O, weight=700)
    body += chip_box(310, 188, 130, 44, "do task", BP, N, 15)
    body += elbow([(375, 232), (375, 292), (240, 292)]) + T(300, 282, "i = i + 1", 14, N)
    body += elbow([(240, 292), (240, 210), (225, 210)], N, 3)
    body += elbow([(140, 248), (140, 330)]) + T(162, 300, "no", 13, O, weight=700)
    body += pill(140, 366, 130, 40, "End", O)
    return body


def d_fc_function_call():
    body = chip_box(80, 150, 120, 50, "main()", BM, N, 16)
    body += elbow([(200, 175), (250, 175)])
    body += chip_box(260, 150, 150, 50, "runCheck()", O, N, 16)
    body += elbow([(335, 200), (335, 250)])
    body += rrect(240, 250, 190, 70, 12, BP, N, 2.6)
    body += T(335, 280, "steps inside", 15, N)
    body += T(335, 302, "the subroutine", 13, NE)
    body += elbow([(435, 265), (520, 265), (520, 175)], N, 3, dash="7 7")
    body += elbow([(410, 175), (480, 175)]) + T(445, 162, "returns", 13, O, weight=700)
    body += chip_box(480, 150, 120, 50, "done", BM, N, 16)
    return body


def d_fc_switch():
    body = pill(320, 70, 150, 44, "pick value")
    body += elbow([(320, 92), (320, 120)])
    body += dnode(320, 158, 180, 72, "value?")
    for x, lab in ((150, "one"), (320, "two"), (490, "three")):
        body += elbow([(320, 194), (x, 194), (x, 226)], N, 3)
        body += chip_box(x - 65, 226, 130, 44, lab, BP if lab != "two" else BM, N, 15)
    body += elbow([(150, 270), (150, 320), (320, 320)])
    body += elbow([(490, 270), (490, 320), (320, 320)])
    body += elbow([(320, 270), (320, 330)])
    body += pill(320, 360, 140, 42, "End", O)
    return body


def d_fc_sum_algorithm():
    body = pill(320, 60, 130, 40, "Start")
    body += elbow([(320, 80), (320, 100)])
    body += io_shape(320, 128, 190, 52, "read n")
    body += elbow([(320, 154), (320, 176)])
    body += chip_box(210, 180, 220, 48, "total = 0", BM, N, 16)
    body += elbow([(320, 228), (320, 252)])
    body += dnode(320, 296, 190, 78, "counted all?")
    body += elbow([(415, 296), (480, 296), (480, 356), (320, 356)])
    body += chip_box(90, 330, 130, 46, "show total", BP, N, 15)
    body += elbow([(255, 353), (215, 353)])
    body += T(500, 284, "yes", 13, O, weight=700)
    body += T(320, 396, "Add numbers one by one, then show", 13, NE)
    return body


def d_fc_login():
    body = pill(320, 60, 130, 40, "Start")
    body += elbow([(320, 80), (320, 100)])
    body += io_shape(320, 128, 210, 52, "enter details")
    body += elbow([(320, 154), (320, 176)])
    body += dnode(320, 220, 190, 82, "details ok?")
    body += elbow([(415, 220), (480, 220), (480, 260)])
    body += chip_box(410, 264, 140, 46, "open app", BP, N, 15)
    body += elbow([(320, 261), (320, 280)])
    body += chip_box(200, 284, 150, 46, "show error", BM, N, 15)
    body += elbow([(200, 307), (140, 307), (140, 128), (205, 128)], N, 3, dash="7 7")
    body += T(440, 208, "yes", 13, O, weight=700)
    body += T(298, 276, "no", 13, O, weight=700)
    body += pill(480, 350, 130, 40, "Done", O)
    body += elbow([(480, 287), (480, 330)])
    return body


def d_fc_bubble_sort():
    body = pill(320, 60, 130, 40, "Start")
    body += elbow([(320, 80), (320, 102)])
    body += dnode(320, 152, 230, 84, "all in order?")
    body += elbow([(435, 152), (500, 152), (500, 200)])
    body += chip_box(430, 204, 140, 46, "move on", BP, N, 15)
    body += elbow([(320, 194), (320, 224)])
    body += chip_box(200, 228, 140, 46, "swap them", BM, N, 15)
    body += elbow([(200, 274), (200, 310), (320, 310), (320, 250)], N, 3, dash="7 7")
    body += T(345, 212, "no", 13, O, weight=700)
    body += T(298, 214, "yes", 13, O, weight=700)
    body += elbow([(500, 250), (500, 330), (320, 330)])
    body += pill(320, 360, 140, 42, "Sorted!", O)
    return body


def d_fc_state_light():
    states = (("Red", 160, O), ("Green", 320, B), ("Amber", 480, OS))
    body = ""
    for name, x, col in states:
        body += pill(x, 150, 120, 50, name, col, N, 15)
    body += elbow([(220, 150), (250, 150)], N, 3)
    body += elbow([(380, 150), (410, 150)], N, 3)
    body += elbow([(480, 175), (480, 280), (160, 280), (160, 175)], N, 3)
    body += T(320, 300, "light cycles through the three states", 14, NE)
    body += T(320, 340, "Stop - Go - Get ready", 15, N, weight=700)
    return body


def d_fc_approval():
    body = pill(320, 60, 130, 40, "Start")
    body += elbow([(320, 80), (320, 100)])
    body += io_shape(320, 128, 210, 52, "submit form")
    body += elbow([(320, 154), (320, 176)])
    body += dnode(320, 222, 200, 84, "approved?")
    body += elbow([(420, 222), (490, 222), (490, 262)])
    body += chip_box(415, 266, 150, 46, "notify team", BP, N, 15)
    body += elbow([(320, 264), (320, 286)])
    body += chip_box(195, 290, 180, 46, "request changes", BM, N, 14)
    body += elbow([(195, 313), (130, 313), (130, 128), (207, 128)], N, 3, dash="7 7")
    body += T(448, 210, "yes", 13, O, weight=700)
    body += T(298, 278, "no", 13, O, weight=700)
    body += elbow([(490, 289), (490, 350)])
    body += pill(490, 372, 120, 38, "Done", O)
    return body


FLOWCHARTS = [
    ("fc-if-else", "If else flow", "Decision with two branches and an end.", 640, 420, d_fc_if_else),
    ("fc-while-loop", "While loop", "Loop back arrow around a condition.", 640, 420, d_fc_while_loop),
    ("fc-for-loop", "For loop", "Counting loop with increment step.", 640, 420, d_fc_for_loop),
    ("fc-function-call", "Function call", "Main flow calling a subroutine and returning.", 640, 420, d_fc_function_call),
    ("fc-switch", "Switch branches", "One value routing to three cases.", 640, 420, d_fc_switch),
    ("fc-sum-algorithm", "Sum algorithm", "Classic accumulate-and-show flow.", 640, 420, d_fc_sum_algorithm),
    ("fc-login", "Login flow", "Credential check with error retry.", 640, 420, d_fc_login),
    ("fc-bubble-sort", "Bubble sort", "Compare and swap loop to sorted.", 640, 420, d_fc_bubble_sort),
    ("fc-state-light", "State cycle", "Traffic light state machine cycle.", 640, 420, d_fc_state_light),
    ("fc-approval", "Approval process", "Submit, review, approve or revise.", 640, 420, d_fc_approval),
]


# ---------------------------------------------------------------------------
# PROGRAMMING (10)
# ---------------------------------------------------------------------------

def d_prog_variable_box():
    body = rrect(150, 130, 220, 90, 12, BM, N, 2.6)
    body += T(260, 165, "score", 16, NE)
    body += T(260, 200, "10", 24, N, weight=700)
    body += seg(370, 175, 430, 175, O, 3.4, marker="ao")
    body += T(400, 158, "score = 15", 14, O, anchor="start", weight=700)
    body += rrect(430, 130, 120, 90, 12, BP, N, 2.6)
    body += T(490, 200, "15", 24, O, weight=700)
    body += T(320, 300, "A variable is a labelled box that can change", 15, NE)
    body += T(320, 90, "score = 10", 15, N, weight=700)
    return body


def d_prog_array_index():
    body = ""
    for i, v in enumerate((7, 14, 21, 28, 35)):
        body += rrect(110 + i * 84, 170, 76, 70, 8, BM if i % 2 else BP, N, 2.4)
        body += T(148 + i * 84, 212, str(v), 20, N, weight=700)
        body += T(148 + i * 84, 158, f"[{i}]", 14, O, weight=700)
    body += T(320, 300, "Positions start counting at zero", 15, NE)
    body += seg(148, 250, 148, 268, N, 2.6, marker="ar")
    body += T(148, 292, "first", 13, NE)
    return body


def d_prog_stack_push_pop():
    body = ""
    for i, lab in enumerate(("A", "B", "C")):
        body += rrect(220, 290 - i * 54, 140, 48, 8, BP if i else O, N, 2.4)
        body += T(290, 320 - i * 54, lab, 18, WH if i == 0 else N, weight=700)
    body += seg(400, 344, 400, 290, O, 3, marker="ao")
    body += T(412, 320, "push", 14, O, anchor="start", weight=700)
    body += seg(180, 290, 180, 344, N, 3, marker="ar")
    body += T(168, 320, "pop", 14, N, anchor="end", weight=700)
    body += T(290, 130, "Last in, first out", 16, NE, weight=700)
    return body


def d_prog_queue_fifo():
    body = ""
    for i, v in enumerate(("A", "B", "C", "D")):
        body += rrect(120 + i * 100, 180, 90, 70, 8, BM if i % 2 else BP, N, 2.4)
        body += T(165 + i * 100, 222, v, 20, N, weight=700)
    body += seg(70, 215, 110, 215, O, 3.4, marker="ao")
    body += T(70, 190, "in", 14, O, anchor="start", weight=700)
    body += seg(530, 215, 570, 215, N, 3.4, marker="ar")
    body += T(570, 190, "out", 14, N, anchor="end", weight=700)
    body += T(320, 300, "First in, first out, like a queue", 15, NE)
    return body


def d_prog_recursion_stack():
    frames = (("factorial(1)", 290), ("factorial(2)", 230), ("factorial(3)", 170))
    body = ""
    for i, (lab, y) in enumerate(frames):
        body += rrect(200, y, 220, 48, 8, O if i == 2 else BP, N, 2.4)
        body += T(310, y + 30, lab, 15, WH if i == 2 else N, weight=700)
    body += seg(460, 290, 500, 290, N, 3, marker="ar")
    body += T(512, 294, "returns 1", 13, NE, anchor="start")
    body += T(310, 120, "Each call waits on the one below", 15, NE)
    body += T(310, 88, "Call stack, top to bottom", 15, N, weight=700)
    return body


def d_prog_binary_search():
    vals = (3, 8, 14, 21, 27, 33, 40)
    body = ""
    for i, v in enumerate(vals):
        body += rrect(90 + i * 66, 190, 60, 64, 8, BM if i == 3 else BP, N, 2.4)
        body += T(120 + i * 66, 230, str(v), 17, N, weight=700)
    body += elbow([(300, 150), (300, 182)], O, 3)
    body += T(300, 134, "middle first", 14, O, weight=700)
    body += dotted("M 90 286 L 262 286", NE, 2, "5 7")
    body += dotted("M 338 286 L 510 286", NE, 2, "5 7")
    body += T(176, 310, "too small - go right", 12, NE)
    body += T(424, 310, "too big - go left", 12, NE)
    body += T(320, 130, "Halve the search every step", 15, N, weight=700)
    body += T(320, 376, "Find 21: check the middle box first", 13, NE)
    return body


def d_prog_merge_sort():
    def mini(vals, x, y, w=54, h=30):
        out = ""
        for i, v in enumerate(vals):
            out += rrect(x + i * (w + 6), y, w, h, 6, BP, N, 1.8)
            out += T(x + i * (w + 6) + w / 2, y + h / 2 + 5, str(v), 13, N)
        return out
    body = mini((38, 12, 27, 5), 140, 110)
    body += elbow([(268, 145), (250, 180)], N, 2.6) + elbow([(392, 145), (410, 180)], N, 2.6)
    body += mini((38, 12), 110, 190) + mini((27, 5), 330, 190)
    body += elbow([(160, 225), (140, 258)], N, 2.6) + elbow([(212, 225), (232, 258)], N, 2.6)
    body += elbow([(380, 225), (360, 258)], N, 2.6) + elbow([(432, 225), (452, 258)], N, 2.6)
    body += mini((38,), 80, 270) + mini((12,), 190, 270) + mini((27,), 300, 270) + mini((5,), 410, 270)
    body += T(320, 370, "Split until single items, then merge in order", 14, NE)
    return body


def d_prog_git_branch():
    body = circ(110, 220, 8, N, N, 0) + circ(210, 220, 8, N, N, 0) + circ(310, 220, 8, N, N, 0)
    body += seg(110, 220, 202, 220, N, 3) + seg(218, 220, 302, 220, N, 3)
    body += elbow([(260, 220), (300, 150), (400, 150)], B, 3, marker="ar")
    body += circ(400, 150, 8, B, B, 0) + circ(480, 150, 8, B, B, 0)
    body += seg(408, 150, 472, 150, B, 3)
    body += elbow([(480, 150), (560, 180), (560, 220), (330, 220)], O, 3, marker="ao")
    body += circ(330, 220, 8, O, O, 0)
    body += T(150, 260, "main", 14, N, weight=700)
    body += T(400, 120, "feature", 14, B, weight=700)
    body += T(430, 250, "merge", 14, O, weight=700)
    body += T(320, 340, "Branch out, experiment, merge back", 15, NE)
    return body


def d_prog_api_request():
    body = rrect(80, 150, 150, 100, 12, BM, N, 2.6)
    body += T(155, 200, "client", 17, N)
    body += rrect(410, 150, 150, 100, 12, BP, N, 2.6)
    body += T(485, 200, "server", 17, N)
    body += seg(240, 175, 400, 175, O, 3.4, marker="ao")
    body += T(320, 162, "request", 14, O, weight=700)
    body += seg(400, 230, 240, 230, N, 3.4, marker="ar")
    body += T(320, 220, "response", 14, N, weight=700)
    body += T(320, 300, "Ask, wait, receive, render", 15, NE)
    body += T(320, 110, "One API round trip", 15, N, weight=700)
    return body


def d_prog_truth_table():
    body = rrect(150, 100, 340, 220, 12, WH, LN, 2)
    body += seg(150, 150, 490, 150, LN, 2)
    body += seg(150, 230, 490, 230, LN, 2)
    body += seg(285, 100, 285, 320, LN, 2)
    body += T(220, 132, "A AND B", 15, O, weight=700)
    body += T(390, 132, "A OR B", 15, B, weight=700)
    rows = (("0 0", "0", "0"), ("0 1", "0", "1"), ("1 0", "0", "1"), ("1 1", "1", "1"))
    for i, (a, aand, aor) in enumerate(rows):
        y = 180 + i * 35
        body += T(200, y, a, 15, N)
        body += T(370, y, aand, 15, N if aand == "0" else O, weight=700)
        body += T(465, y, aor, 15, N if aor == "0" else B, weight=700)
    body += T(320, 370, "AND needs both true; OR needs one", 15, NE)
    return body


PROGRAMMING = [
    ("prog-variable-box", "Variable box", "A named box holding a changing value.", 640, 420, d_prog_variable_box),
    ("prog-array-index", "Array indexing", "Cells numbered from zero.", 640, 420, d_prog_array_index),
    ("prog-stack-push-pop", "Stack push pop", "Last in first out box stack.", 640, 420, d_prog_stack_push_pop),
    ("prog-queue-fifo", "Queue", "First in first out waiting line.", 640, 420, d_prog_queue_fifo),
    ("prog-recursion-stack", "Recursion stack", "Call frames stacked and returning.", 640, 420, d_prog_recursion_stack),
    ("prog-binary-search", "Binary search", "Halving a sorted list each step.", 640, 420, d_prog_binary_search),
    ("prog-merge-sort", "Merge sort", "Splitting then merging sorted halves.", 640, 420, d_prog_merge_sort),
    ("prog-git-branch", "Branch and merge", "Feature branch diverging and merging.", 640, 420, d_prog_git_branch),
    ("prog-api-request", "API request", "Client request and server response.", 640, 420, d_prog_api_request),
    ("prog-truth-table", "Truth table", "AND and OR logic table.", 640, 420, d_prog_truth_table),
]
