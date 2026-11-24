"""Educational diagram families E: architecture, chemistry, biology, science."""

from __future__ import annotations

import math

from edu_primitives import (N, O, B, BP, BM, BH, LN, NE, OS, BD, NS, WH, PP,
                            F, T, seg, circ, rrect, poly, curve, wave, grid,
                            axes, ticks, dot_at, arrows_defs, right_angle_mark,
                            angle_arc, wedge, dotted, wire, battery, bulb,
                            chip_box, diamond, brand)


def pill(cx, cy, w, h, label, fill=BM, col=N, size=15):
    return rrect(cx - w / 2, cy - h / 2, w, h, h / 2, fill, col, 2.6) + T(cx, cy + size * 0.35, label, size, col)


# ---------------------------------------------------------------------------
# ARCHITECTURE (8)
# ---------------------------------------------------------------------------

def d_arch_floor_plan():
    body = rrect(90, 90, 460, 260, 2, BM, N, 5)
    body += seg(320, 90, 320, 250, N, 5)
    body += seg(320, 250, 550, 250, N, 5)
    body += rrect(316, 150, 8, 46, 0, BM, "", 0)
    body += rrect(430, 246, 46, 8, 0, BM, "", 0)
    body += f'<path d="{brand.arc_path(320, 196, 46, 270, 360)}" fill="none" stroke="{O}" stroke-width="2"/>'
    body += seg(320, 196, 320, 150, O, 2)
    body += f'<path d="{brand.arc_path(430, 250, 46, 270, 360)}" fill="none" stroke="{O}" stroke-width="2"/>'
    body += seg(430, 250, 430, 204, O, 2)
    body += seg(130, 90, 230, 90, B, 3)
    body += seg(370, 90, 470, 90, B, 3)
    body += seg(90, 190, 90, 270, B, 3)
    body += seg(550, 280, 550, 330, B, 3)
    body += T(200, 225, "Living", 16, N, weight=700)
    body += T(200, 250, "6m x 5m", 12, NE)
    body += T(435, 170, "Bedroom", 15, N, weight=700)
    body += T(435, 310, "Kitchen", 15, N, weight=700)
    body += T(320, 396, "Walls, doors, windows on a plan", 14, NE)
    return body


def d_arch_elevation():
    body = seg(60, 350, 580, 350, N, 4)
    body += rrect(160, 200, 280, 150, 2, BM, N, 4)
    body += poly([(140, 200), (300, 110), (460, 200)], BP, N, 4)
    body += rrect(270, 270, 60, 80, 4, O, N, 3)
    body += dot_at(315, 315, 3, N)
    body += rrect(190, 230, 55, 55, 4, WH, N, 3)
    body += seg(217, 230, 217, 285, N, 2) + seg(190, 257, 245, 257, N, 2)
    body += rrect(355, 230, 55, 55, 4, WH, N, 3)
    body += seg(382, 230, 382, 285, N, 2) + seg(355, 257, 410, 257, N, 2)
    body += rrect(385, 120, 26, 50, 2, BD, N, 2)
    body += circ(530, 100, 22, O, O, 0)
    for a in range(0, 360, 45):
        p1 = brand.polar(530, 100, 30, a)
        p2 = brand.polar(530, 100, 40, a)
        body += seg(p1[0], p1[1], p2[0], p2[1], O, 2.4)
    body += seg(160, 372, 440, 372, NE, 2) + seg(160, 366, 160, 378, NE, 2) + seg(440, 366, 440, 378, NE, 2)
    body += T(300, 392, "12 m frontage", 13, NE)
    return body


def d_arch_isometric_house():
    body = poly([(220, 250), (360, 250), (360, 340), (220, 340)], BM, N, 3)
    body += poly([(360, 250), (440, 210), (440, 300), (360, 340)], BP, N, 3)
    body += poly([(220, 250), (290, 195), (360, 250)], OS, N, 3)
    body += poly([(290, 195), (370, 155), (440, 215), (360, 250)], BH, N, 3)
    body += rrect(255, 285, 45, 55, 3, O, N, 2)
    body += poly([(385, 265), (420, 247), (420, 290), (385, 308)], WH, N, 2)
    body += f'<ellipse cx="330" cy="352" rx="160" ry="14" fill="{BP}" opacity="0.4"/>'
    body += T(320, 396, "Isometric view of a small house", 15, NE)
    body += T(290, 178, "ridge", 12, NE)
    return body


def d_arch_bridge_types():
    body = seg(70, 180, 220, 180, N, 5)
    body += seg(90, 180, 90, 240, N, 5) + seg(200, 180, 200, 240, N, 5)
    body += f'<path d="{brand.arc_path(355, 240, 65, 180, 360)}" fill="none" stroke="{O}" stroke-width="4"/>'
    body += seg(280, 180, 430, 180, N, 5)
    for x in (310, 355, 400):
        body += seg(x, 180, x, 200, NE, 1.8)
    body += seg(470, 200, 620, 200, N, 5)
    body += rrect(500, 130, 10, 70, 2, N, N, 0) + rrect(585, 130, 10, 70, 2, N, N, 0)
    body += curve([(470, 200), (505, 135), (545, 175), (585, 135), (620, 200)], O, 3)
    for x in (525, 545, 565):
        body += dotted(f"M {x} 178 L {x} 200", NE, 1.6, "3 4")
    body += wave(60, 620, 300, 7, 6, B, 2.4)
    body += T(145, 272, "beam", 15, N, weight=700)
    body += T(355, 272, "arch", 15, N, weight=700)
    body += T(545, 272, "suspension", 15, N, weight=700)
    body += T(320, 370, "Three ways to span a gap", 15, NE)
    return body


def d_arch_load_path():
    body = poly([(240, 120), (320, 70), (400, 120)], BP, N, 3)
    body += rrect(240, 120, 30, 140, 2, BM, N, 3)
    body += rrect(370, 120, 30, 140, 2, BM, N, 3)
    body += rrect(210, 260, 220, 30, 4, BD, N, 3)
    body += T(320, 280, "foundation", 12, WH)
    body += seg(320, 96, 320, 138, O, 4, marker="ao")
    body += seg(255, 148, 255, 240, O, 3.4, marker="ao")
    body += seg(385, 148, 385, 240, O, 3.4, marker="ao")
    body += seg(180, 292, 460, 292, N, 4)
    for x in range(200, 460, 32):
        body += seg(x, 292, x - 14, 308, NE, 1.8)
    body += T(320, 340, "Load travels down through the walls to the ground", 15, NE)
    return body


def d_arch_column_orders():
    body = T(320, 120, "Classical column orders", 16, N, weight=700)
    for i, (x, lab) in enumerate(((160, "Doric"), (320, "Ionic"), (480, "Corinthian"))):
        body += rrect(x - 28, 180, 56, 150, 3, BM, N, 3)
        body += rrect(x - 40, 160, 80, 22, 3, BP, N, 3)
        body += rrect(x - 40, 330, 80, 18, 3, BP, N, 3)
        body += dotted(f"M {x - 10} 188 L {x - 10} 326", NE, 1.6, "2 6")
        body += dotted(f"M {x + 10} 188 L {x + 10} 326", NE, 1.6, "2 6")
        if lab == "Ionic":
            body += circ(x - 40, 171, 10, WH, N, 2.4) + circ(x + 40, 171, 10, WH, N, 2.4)
        if lab == "Corinthian":
            body += circ(x - 26, 168, 6, O, N, 2) + circ(x + 26, 168, 6, O, N, 2)
            body += circ(x, 163, 6, O, N, 2)
        body += T(x, 372, lab, 14, N, weight=700)
    return body


def d_arch_dome_section():
    body = f'<path d="M 200 260 A 120 120 0 0 1 440 260" fill="{BP}" stroke="{N}" stroke-width="3"/>'
    body += rrect(200, 260, 240, 40, 2, BM, N, 3)
    body += rrect(305, 108, 30, 32, 3, O, N, 2.4)
    body += dotted("M 320 140 L 320 320", NE, 2, "6 8")
    body += seg(320, 260, 404, 176, O, 3, marker="ao")
    body += T(370, 200, "r", 16, O, weight=700)
    body += seg(160, 320, 480, 320, N, 4)
    body += T(320, 388, "The dome pushes outward and downward", 14, NE)
    return body


def d_arch_site_plan():
    body = rrect(100, 100, 440, 240, 2, "none", N, 3, dash="10 8")
    body += rrect(200, 150, 180, 110, 2, BM, N, 3)
    body += T(290, 210, "house", 15, N, weight=700)
    body += poly([(395, 260), (430, 260), (452, 344), (407, 344)], BH, N, 2)
    body += rrect(80, 344, 480, 36, 0, BP, N, 0)
    body += dotted("M 100 362 L 540 362", WH, 3, "14 10")
    for x, y, r in ((150, 160, 16), (150, 260, 14), (510, 170, 16)):
        body += circ(x, y, r, B, N, 2)
        body += seg(x, y + r, x, y + r + 10, NE, 3)
    body += seg(540, 120, 540, 80, O, 3, marker="ao")
    body += T(540, 142, "N", 13, O, weight=700)
    body += T(320, 404, "Plot boundary, footprint, access and trees", 14, NE)
    return body


ARCHITECTURE = [
    ("arch-floor-plan", "Floor plan", "Simple plan with walls, doors and windows.", 640, 420, d_arch_floor_plan),
    ("arch-elevation", "House elevation", "Front view with roof, windows and chimney.", 640, 420, d_arch_elevation),
    ("arch-isometric-house", "Isometric house", "Three faces of a house in isometric.", 640, 420, d_arch_isometric_house),
    ("arch-bridge-types", "Bridge types", "Beam, arch and suspension spans compared.", 640, 420, d_arch_bridge_types),
    ("arch-load-path", "Load path", "Arrows tracing load to the foundation.", 640, 420, d_arch_load_path),
    ("arch-column-orders", "Column orders", "Doric, Ionic and Corinthian shafts.", 640, 420, d_arch_column_orders),
    ("arch-dome-section", "Dome section", "Dome cross section with thrust direction.", 640, 420, d_arch_dome_section),
    ("arch-site-plan", "Site plan", "Plot with footprint, road, trees and north.", 640, 420, d_arch_site_plan),
]


# ---------------------------------------------------------------------------
# CHEMISTRY (8)
# ---------------------------------------------------------------------------

def d_chem_atom_bohr():
    body = circ(320, 210, 26, O, N, 3)
    body += T(320, 216, "8p", 15, WH, weight=700)
    for r in (60, 105):
        body += circ(320, 210, r, "", N, 1.8, dash="5 7")
    for a in (0, 180):
        x, y = brand.polar(320, 210, 60, a)
        body += dot_at(x, y, 7, B)
    for a in (0, 60, 120, 180, 240, 300):
        x, y = brand.polar(320, 210, 105, a + 30)
        body += dot_at(x, y, 7, O)
    body += T(470, 128, "shell 1", 13, B, weight=700)
    body += T(470, 158, "shell 2", 13, O, weight=700)
    body += T(320, 380, "Electrons fill the inner shell first", 15, NE)
    return body


def d_chem_water_molecule():
    body = circ(320, 190, 44, O, N, 3)
    body += T(320, 198, "O", 22, WH, weight=700)
    body += circ(230, 280, 30, B, N, 3) + T(230, 288, "H", 20, WH, weight=700)
    body += circ(410, 280, 30, B, N, 3) + T(410, 288, "H", 20, WH, weight=700)
    body += seg(292, 224, 252, 258, N, 4)
    body += seg(348, 224, 388, 258, N, 4)
    body += angle_arc(320, 190, 62, 45, 135, BD, 2.4)
    body += T(320, 292, "104.5 degrees", 13, BD, weight=700)
    for base in (230, 310):
        for da in (-8, 8):
            x, y = brand.polar(320, 190, 50, base + da)
            body += dot_at(x, y, 4, NE)
    body += T(320, 380, "Two shared bonds, two lone pairs", 14, NE)
    return body


def d_chem_states_matter():
    body = rrect(70, 120, 140, 160, 12, BM, N, 3)
    for gy in (155, 190, 225):
        for gx in (105, 140, 175):
            body += dot_at(gx, gy, 8, B)
    body += rrect(260, 120, 140, 160, 12, BP, N, 3)
    for x, y in ((285, 205), (315, 220), (345, 200), (300, 245), (335, 250), (372, 232), (288, 172), (365, 172)):
        body += dot_at(x, y, 8, O)
    body += rrect(450, 120, 140, 160, 12, BH, N, 3)
    for x, y in ((475, 150), (540, 160), (500, 200), (560, 232), (480, 250), (552, 142), (520, 260)):
        body += dot_at(x, y, 7, O)
    body += T(140, 302, "solid", 15, N, weight=700)
    body += T(330, 302, "liquid", 15, N, weight=700)
    body += T(520, 302, "gas", 15, N, weight=700)
    body += T(140, 326, "fixed shape", 12, NE)
    body += T(330, 326, "takes shape", 12, NE)
    body += T(520, 326, "fills space", 12, NE)
    body += T(320, 372, "Same particles, three arrangements", 15, NE)
    return body


def d_chem_phase_changes():
    body = rrect(80, 120, 140, 80, 10, BM, N, 3) + T(150, 166, "solid", 16, N, weight=700)
    body += rrect(420, 120, 140, 80, 10, BP, N, 3) + T(490, 166, "liquid", 16, N, weight=700)
    body += rrect(250, 290, 140, 80, 10, BH, N, 3) + T(320, 336, "gas", 16, N, weight=700)
    body += seg(230, 160, 410, 160, O, 3.4, marker="ao")
    body += T(320, 146, "melting", 14, O, weight=700)
    body += seg(410, 188, 230, 188, NE, 2.6, dash="7 7", marker="ar")
    body += T(320, 214, "freezing", 13, NE)
    body += curve([(470, 205), (450, 260), (398, 288)], O, 3.4, marker="ao")
    body += curve([(372, 290), (400, 260), (428, 206)], NE, 2.6, dash="7 7", marker="ar")
    body += T(520, 240, "evaporating", 13, O, anchor="start", weight=700)
    body += T(520, 264, "condensing", 13, NE, anchor="start")
    body += T(320, 404, "Heating melts and boils; cooling reverses it", 14, NE)
    return body


def d_chem_periodic_trend():
    body = T(320, 110, "Groups go across, periods go down", 16, N, weight=700)
    for r in range(4):
        cols = 8 if r in (1, 2) else 7
        for c in range(cols):
            fill = BP if c < 3 else (B if c < 5 else (O if c < 7 else BD))
            body += rrect(130 + c * 48, 140 + r * 44, 44, 40, 4, fill, N, 1.6)
    for c in range(8):
        body += T(152 + c * 48, 132, str(c + 1), 12, NE)
    for r in range(4):
        body += T(112, 165 + r * 44, str(r + 1), 12, NE)
    body += rrect(130 + 5 * 48, 140 + 44, 44, 40, 4, "none", O, 4)
    body += rrect(130, 348, 16, 16, 3, BP) + T(154, 361, "metals", 12, NE, anchor="start")
    body += rrect(240, 348, 16, 16, 3, O) + T(264, 361, "non-metals", 12, NE, anchor="start")
    body += T(320, 400, "Repeating columns form chemical families", 14, NE)
    return body


def d_chem_bonding_covalent():
    body = circ(270, 200, 70, BP, N, 3)
    body += f'<circle cx="370" cy="200" r="70" fill="{BH}" opacity="0.8"/>'
    body += circ(370, 200, 70, "", N, 3)
    body += dot_at(320, 190, 6, O)
    body += dot_at(320, 214, 6, O)
    for base in (120, 240):
        x, y = brand.polar(270, 200, 52, base)
        body += dot_at(x, y, 5, B)
    for base in (60, 300):
        x, y = brand.polar(370, 200, 52, base)
        body += dot_at(x, y, 5, B)
    body += T(320, 120, "shared pair", 14, O, weight=700)
    body += dotted("M 320 132 L 320 178", NE, 2, "4 6")
    body += T(230, 300, "atom A", 15, N)
    body += T(410, 300, "atom B", 15, N)
    body += T(320, 380, "A covalent bond is a shared electron pair", 14, NE)
    return body


def d_chem_bonding_ionic():
    body = circ(220, 200, 56, BP, N, 3)
    body += T(220, 208, "Na", 20, N, weight=700)
    body += circ(420, 200, 56, BD, N, 3)
    body += T(420, 208, "Cl", 20, WH, weight=700)
    for a in (30, 150, 210, 330):
        x, y = brand.polar(220, 200, 62, a)
        body += dot_at(x, y, 5, O)
    body += seg(300, 150, 340, 150, O, 3.4, marker="ao")
    body += T(320, 132, "one electron", 13, O, weight=700)
    body += T(258, 168, "+", 22, O, weight=700)
    body += T(382, 168, "-", 22, B, weight=700)
    body += T(220, 300, "sodium ion Na+", 14, N, weight=700)
    body += T(420, 300, "chloride ion Cl-", 14, N, weight=700)
    body += T(320, 380, "Opposite charges attract: an ionic bond", 14, NE)
    return body


def d_chem_reaction_energy():
    body = axes(90, 80, 580, 350)
    body += dotted("M 120 180 L 280 180", NE, 1.6, "4 7")
    body += dotted("M 420 260 L 560 260", NE, 1.6, "4 7")
    body += curve([(120, 180), (200, 180), (280, 116), (330, 116), (420, 260), (540, 260)], O, 4)
    body += seg(300, 180, 300, 124, B, 2.6, marker="ar")
    body += T(312, 152, "Ea", 14, B, weight=700, anchor="start")
    body += seg(570, 180, 570, 254, O, 2.6, marker="ao")
    body += T(588, 222, "energy out", 13, O, anchor="start")
    body += T(170, 168, "reactants", 13, N, anchor="start")
    body += T(480, 288, "products", 13, N, anchor="start")
    body += T(320, 396, "Energy out overall: an exothermic reaction", 14, NE)
    return body


CHEMISTRY = [
    ("chem-atom-bohr", "Bohr atom", "Nucleus with two electron shells.", 640, 420, d_chem_atom_bohr),
    ("chem-water-molecule", "Water molecule", "Bent HOH molecule with bond angle.", 640, 420, d_chem_water_molecule),
    ("chem-states-matter", "States of matter", "Solid, liquid and gas particle layouts.", 640, 420, d_chem_states_matter),
    ("chem-phase-changes", "Phase changes", "Melting, boiling and their reverses.", 640, 420, d_chem_phase_changes),
    ("chem-periodic-trend", "Periodic layout", "Mini table with groups and periods.", 640, 420, d_chem_periodic_trend),
    ("chem-bonding-covalent", "Covalent bonding", "Two atoms sharing an electron pair.", 640, 420, d_chem_bonding_covalent),
    ("chem-bonding-ionic", "Ionic bonding", "Electron transfer making two ions.", 640, 420, d_chem_bonding_ionic),
    ("chem-reaction-energy", "Reaction energy", "Activation hump and energy out.", 640, 420, d_chem_reaction_energy),
]


# ---------------------------------------------------------------------------
# BIOLOGY (8)
# ---------------------------------------------------------------------------

def d_bio_cell_animal():
    body = f'<ellipse cx="320" cy="230" rx="180" ry="118" fill="{BM}" stroke="{N}" stroke-width="3"/>'
    body += circ(320, 210, 46, BP, N, 3)
    body += circ(320, 210, 14, O, N, 0)
    body += T(320, 286, "nucleus", 13, N)
    body += T(180, 244, "cytoplasm", 12, NE, anchor="start")
    body += f'<ellipse cx="210" cy="296" rx="34" ry="17" transform="rotate(-18 210 296)" fill="{O}" opacity="0.85" stroke="{N}" stroke-width="2.4"/>'
    body += '<path d="M 186 302 l 10 -6 l 10 6 l 10 -6 l 10 6" fill="none" stroke="{0}" stroke-width="1.8" transform="rotate(-18 210 296)"/>'.format(N)
    body += f'<ellipse cx="432" cy="292" rx="32" ry="16" transform="rotate(14 432 292)" fill="{O}" opacity="0.85" stroke="{N}" stroke-width="2.4"/>'
    body += T(210, 340, "mitochondria", 12, NE)
    body += wave(360, 470, 160, 10, 2, B, 2.6, steps=48)
    body += T(470, 140, "membrane folds", 12, B, anchor="start")
    body += circ(180, 170, 10, WH, N, 2) + circ(440, 200, 8, WH, N, 2)
    body += T(320, 396, "Animal cell, simplified", 15, N, weight=700)
    return body


def d_bio_cell_plant():
    body = rrect(130, 100, 380, 260, 18, BH, N, 4)
    body += rrect(146, 116, 348, 228, 14, BM, N, 2.4)
    body += T(136, 92, "cell wall", 12, NE, anchor="start")
    for i, (x, y, rot) in enumerate(((220, 170, -15), (270, 300, 10), (480, 160, -8))):
        body += f'<ellipse cx="{x}" cy="{y}" rx="30" ry="17" transform="rotate({rot} {x} {y})" fill="{B}" stroke="{N}" stroke-width="2.2"/>'
        body += f'<path d="M {x - 18} {y} l 12 -5 l 12 5 l 12 -5" fill="none" stroke="{N}" stroke-width="1.6" transform="rotate({rot} {x} {y})"/>'
    body += T(220, 220, "chloroplasts", 12, B)
    body += circ(400, 240, 62, BP, N, 2.6)
    body += T(400, 244, "vacuole", 13, N)
    body += circ(200, 250, 26, O, N, 2.6)
    body += T(200, 306, "nucleus", 12, NE)
    body += T(320, 396, "Plant cell: wall, chloroplasts, big vacuole", 15, N, weight=700)
    return body


def d_bio_photosynthesis():
    body = T(320, 60, "Photosynthesis in a leaf", 16, N, weight=700)
    body += f'<path d="M 200 260 Q 320 140 460 220 Q 330 330 200 260 Z" fill="{B}" opacity="0.85" stroke="{N}" stroke-width="3"/>'
    body += curve([(225, 262), (330, 235), (450, 222)], N, 2.4)
    body += circ(120, 110, 26, O, O, 0)
    for a in range(0, 360, 45):
        p1 = brand.polar(120, 110, 34, a)
        p2 = brand.polar(120, 110, 44, a)
        body += seg(p1[0], p1[1], p2[0], p2[1], O, 2.4)
    body += seg(160, 130, 235, 200, O, 3.4, marker="ao")
    body += T(130, 172, "light", 14, O, weight=700, anchor="start")
    body += seg(80, 300, 188, 274, N, 3, marker="ar")
    body += T(80, 330, "CO2 in", 13, NE, anchor="start")
    body += seg(452, 242, 560, 220, O, 3, marker="ao")
    body += T(566, 216, "O2 out", 13, O, anchor="start")
    body += seg(320, 390, 320, 332, B, 3, marker="ar")
    body += T(320, 408, "water up from the roots", 13, B)
    body += seg(452, 300, 556, 328, N, 3, marker="ar")
    body += T(562, 342, "sugar", 13, N, anchor="start")
    return body


def d_bio_food_chain():
    body = T(320, 110, "Energy flows from grass to fox", 16, N, weight=700)
    body += dotted("M 100 344 L 560 344", NE, 2, "6 8")
    for dx in (-16, 0, 14, 24):
        body += seg(140 + dx, 330, 136 + dx * 1.4, 292, B, 3)
    body += f'<ellipse cx="330" cy="310" rx="52" ry="34" fill="{BP}" stroke="{N}" stroke-width="3"/>'
    body += circ(378, 288, 22, BP, N, 3)
    body += f'<ellipse cx="372" cy="258" rx="8" ry="18" transform="rotate(-12 372 258)" fill="{BP}" stroke="{N}" stroke-width="2.4"/>'
    body += f'<ellipse cx="388" cy="256" rx="8" ry="18" transform="rotate(10 388 256)" fill="{BP}" stroke="{N}" stroke-width="2.4"/>'
    body += circ(282, 302, 12, WH, N, 2.4)
    body += dot_at(384, 284, 3, N)
    body += f'<ellipse cx="500" cy="300" rx="46" ry="26" fill="{O}" stroke="{N}" stroke-width="3"/>'
    body += circ(544, 280, 18, O, N, 3)
    body += poly([(534, 266), (544, 246), (554, 266)], OS, N, 2)
    body += poly([(556, 266), (566, 248), (572, 268)], OS, N, 2)
    body += curve([(458, 310), (430, 340), (470, 344)], O, 8)
    body += dot_at(548, 276, 3, N)
    body += seg(206, 306, 262, 306, O, 3.4, marker="ao")
    body += seg(410, 300, 440, 300, O, 3.4, marker="ao")
    body += T(140, 370, "grass", 14, B, weight=700)
    body += T(330, 370, "rabbit", 14, N, weight=700)
    body += T(505, 370, "fox", 14, O, weight=700)
    return body


def d_bio_water_cycle():
    body = T(320, 60, "The water cycle", 17, N, weight=700)
    body += circ(110, 110, 24, O, O, 0)
    for a in range(0, 360, 45):
        p1 = brand.polar(110, 110, 32, a)
        p2 = brand.polar(110, 110, 42, a)
        body += seg(p1[0], p1[1], p2[0], p2[1], O, 2.4)
    body += f'<rect x="70" y="322" width="240" height="40" fill="{B}" opacity="0.5"/>'
    body += wave(70, 310, 322, 6, 3, B, 2.4, steps=48)
    body += poly([(380, 360), (470, 200), (560, 360)], BM, N, 3)
    body += poly([(452, 232), (470, 200), (488, 232), (470, 226)], WH, N, 2)
    body += circ(310, 140, 26, WH, N, 3) + circ(340, 130, 30, WH, N, 3) + circ(368, 145, 22, WH, N, 3)
    body += seg(180, 306, 212, 200, O, 3.4, marker="ao")
    body += T(96, 256, "evaporation", 13, O, weight=700, anchor="start")
    body += seg(280, 300, 308, 182, B, 3, marker="ar")
    for x0, y0, x1, y1 in ((342, 178, 334, 212), (358, 182, 352, 218), (374, 184, 370, 214)):
        body += seg(x0, y0, x1, y1, B, 2.6)
    body += T(430, 150, "rain", 13, B, weight=700)
    body += dotted("M 380 352 L 312 352", NE, 2.4, "6 7")
    body += T(345, 376, "run-off", 12, NE)
    body += T(500, 384, "collection", 12, NE, anchor="start")
    return body


def d_bio_heart_circulation():
    body = T(320, 60, "Blood travels in two loops", 16, N, weight=700)
    body += ('<path d="M 320 300 C 240 240 220 170 260 140 C 292 118 320 140 320 170 '
             'C 320 140 348 118 380 140 C 420 170 400 240 320 300 Z" fill="{0}" stroke="{1}" stroke-width="3"/>').format(OS, N)
    body += T(320, 350, "heart", 15, O, weight=700)
    body += f'<ellipse cx="500" cy="210" rx="80" ry="100" fill="none" stroke="{N}" stroke-width="2.6" stroke-dasharray="8 8"/>'
    body += T(500, 340, "body", 14, N, weight=700)
    body += f'<ellipse cx="150" cy="210" rx="60" ry="86" fill="none" stroke="{B}" stroke-width="2.6" stroke-dasharray="8 8"/>'
    body += T(150, 340, "lungs", 14, B, weight=700)
    body += seg(240, 262, 208, 252, B, 3, marker="ar")
    body += seg(212, 168, 248, 158, O, 3, marker="ao")
    body += seg(400, 200, 428, 200, O, 3, marker="ao")
    body += seg(428, 250, 402, 250, B, 3, marker="ar")
    body += T(210, 128, "to lungs", 12, O, anchor="start")
    body += T(214, 288, "from lungs", 12, B, anchor="start")
    body += T(320, 402, "Lungs load oxygen; the body uses it", 14, NE)
    return body


def d_bio_dna_helix():
    pts1 = brand.wave_points(90, 550, 210, 34, 3, 96)
    d1 = "M " + " L ".join(f"{F(x)} {F(y)}" for x, y in pts1)
    d2 = "M " + " L ".join(f"{F(x)} {F(420 - y)}" for x, y in pts1)
    body = f'<path d="{d1}" fill="none" stroke="{O}" stroke-width="4" stroke-linecap="round"/>'
    body += f'<path d="{d2}" fill="none" stroke="{B}" stroke-width="4" stroke-linecap="round"/>'
    for i in range(12):
        x = 120 + i * 34
        y1 = 210 + 34 * math.sin(2 * math.pi * 3 * (x - 90) / 460)
        y2 = 420 - y1
        body += seg(x, y1, x, y2, BD, 2.4)
        ym1 = y1 + (y2 - y1) / 3
        ym2 = y1 + 2 * (y2 - y1) / 3
        body += dot_at(x, ym1, 4, O)
        body += dot_at(x, ym2, 4, B)
    body += T(90, 128, "sugar-phosphate backbone", 12, O, weight=700, anchor="start")
    body += T(560, 300, "base pairs", 12, B, anchor="end")
    body += T(320, 396, "Two strands twisted into a double helix", 14, NE)
    return body


def d_bio_butterfly_cycle():
    body = f'<ellipse cx="180" cy="120" rx="46" ry="16" transform="rotate(-16 180 120)" fill="{B}" opacity="0.8" stroke="{N}" stroke-width="2.4"/>'
    for i, ex in enumerate((164, 184, 202)):
        body += f'<ellipse cx="{ex}" cy="{114 + i * 3}" rx="7" ry="5" fill="{WH}" stroke="{N}" stroke-width="1.8" transform="rotate(-16 180 120)"/>'
    for i in range(5):
        body += circ(400 + i * 22, 130 - i * 2, 12 - i, O if i % 2 else BP, N, 2)
    body += dot_at(410, 136, 2.4, N)
    body += seg(400, 250, 520, 250, N, 4)
    body += seg(460, 250, 460, 268, N, 2)
    body += f'<ellipse cx="460" cy="302" rx="20" ry="34" fill="{B}" stroke="{N}" stroke-width="2.6"/>'
    body += f'<ellipse cx="180" cy="305" rx="8" ry="26" fill="{N}"/>'
    body += f'<ellipse cx="150" cy="290" rx="26" ry="18" transform="rotate(-30 150 290)" fill="{O}" stroke="{N}" stroke-width="2"/>'
    body += f'<ellipse cx="210" cy="290" rx="26" ry="18" transform="rotate(30 210 290)" fill="{O}" stroke="{N}" stroke-width="2"/>'
    body += f'<ellipse cx="154" cy="326" rx="20" ry="14" transform="rotate(24 154 326)" fill="{BP}" stroke="{N}" stroke-width="2"/>'
    body += f'<ellipse cx="206" cy="326" rx="20" ry="14" transform="rotate(-24 206 326)" fill="{BP}" stroke="{N}" stroke-width="2"/>'
    body += seg(240, 122, 368, 122, O, 3, marker="ao")
    body += seg(492, 168, 480, 244, O, 3, marker="ao")
    body += seg(418, 312, 262, 312, O, 3, marker="ao")
    body += seg(158, 262, 168, 164, O, 3, marker="ao")
    body += T(180, 88, "1 egg", 13, N, weight=700)
    body += T(452, 96, "2 caterpillar", 13, N, weight=700)
    body += T(460, 372, "3 chrysalis", 13, N, weight=700)
    body += T(180, 372, "4 butterfly", 13, N, weight=700)
    body += T(320, 404, "Complete metamorphosis in four stages", 14, NE)
    return body


BIOLOGY = [
    ("bio-cell-animal", "Animal cell", "Membrane, nucleus and organelles.", 640, 420, d_bio_cell_animal),
    ("bio-cell-plant", "Plant cell", "Cell wall, chloroplasts and vacuole.", 640, 420, d_bio_cell_plant),
    ("bio-photosynthesis", "Photosynthesis", "Leaf with inputs and outputs labelled.", 640, 420, d_bio_photosynthesis),
    ("bio-food-chain", "Food chain", "Grass to rabbit to fox energy flow.", 640, 420, d_bio_food_chain),
    ("bio-water-cycle", "Water cycle", "Evaporation, cloud, rain and run-off.", 640, 420, d_bio_water_cycle),
    ("bio-heart-circulation", "Double circulation", "Heart with lung and body loops.", 640, 420, d_bio_heart_circulation),
    ("bio-dna-helix", "DNA double helix", "Two backbones with paired bases.", 640, 420, d_bio_dna_helix),
    ("bio-butterfly-cycle", "Butterfly life cycle", "Egg, caterpillar, chrysalis, butterfly.", 640, 420, d_bio_butterfly_cycle),
]


# ---------------------------------------------------------------------------
# SCIENCE (6)
# ---------------------------------------------------------------------------

def d_sci_solar_system():
    body = T(320, 70, "Inner solar system", 16, N, weight=700)
    body += circ(250, 220, 26, O, N, 3)
    body += f'<circle cx="250" cy="220" r="36" fill="{OS}" opacity="0.35"/>'
    planets = ((60, -20, 7, BD, "Mercury"), (100, 140, 10, O, "Venus"), (140, -60, 11, B, "Earth"), (180, 200, 9, N, "Mars"))
    for r, a, pr, col, name in planets:
        body += circ(250, 220, r, "", NE, 1.6, dash="5 7")
        x, y = brand.polar(250, 220, r, a)
        body += circ(x, y, pr, col, N, 2)
        lx, ly = brand.polar(250, 220, r, a)
        body += T(lx, ly + pr + 16, name, 11, NE)
    body += T(250, 224, "Sun", 13, WH, weight=700)
    body += T(320, 396, "Rocky worlds circle a middle-aged star", 14, NE)
    return body


def d_sci_moon_phases():
    body = T(320, 56, "Phases of the moon", 16, N, weight=700)
    body += circ(320, 220, 34, B, N, 3)
    body += T(320, 224, "Earth", 12, WH, weight=700)
    body += circ(320, 220, 120, "", NE, 1.8, dash="5 7")
    for i in range(8):
        x, y = brand.polar(320, 220, 120, i * 45 - 90)
        body += circ(x, y, 26, BM, N, 2.6)
        if i == 0:
            body += f'<circle cx="{F(x)}" cy="{F(y)}" r="26" fill="{N}" opacity="0.62"/>'
        elif i in (1, 2, 3):
            body += f'<path d="M {F(x)} {F(y - 26)} A 26 26 0 0 0 {F(x)} {F(y + 26)} Z" fill="{N}" opacity="0.55"/>'
        elif i in (5, 6, 7):
            body += f'<path d="M {F(x)} {F(y - 26)} A 26 26 0 0 1 {F(x)} {F(y + 26)} Z" fill="{N}" opacity="0.55"/>'
    body += f'<path d="{brand.arc_path(320, 220, 120, -66, -24)}" fill="none" stroke="{O}" stroke-width="3" marker-end="url(#ao)"/>'
    body += f'<path d="{brand.arc_path(320, 220, 120, 114, 156)}" fill="none" stroke="{O}" stroke-width="3" marker-end="url(#ao)"/>'
    body += T(320, 82, "new moon", 12, NE)
    body += T(320, 384, "full moon", 12, NE)
    body += T(320, 412, "Lit side always faces the Sun", 13, NE)
    return body


def d_sci_seasons_earth():
    body = T(320, 36, "A tilted axis gives seasons", 15, N, weight=700)
    body += circ(320, 220, 130, "", NE, 2, dash="6 8")
    body += circ(320, 220, 34, O, O, 0)
    for a in range(0, 360, 30):
        p1 = brand.polar(320, 220, 42, a)
        p2 = brand.polar(320, 220, 50, a)
        body += seg(p1[0], p1[1], p2[0], p2[1], OS, 2.2)
    for x, y in ((320, 90), (450, 220), (320, 350), (190, 220)):
        body += f'<g transform="rotate(-23 {x} {y})">'
        body += circ(x, y, 24, B, N, 3)
        body += circ(x - 7, y - 5, 7, BP, N, 0)
        body += circ(x + 9, y + 7, 5, BP, N, 0)
        body += seg(x, y - 30, x, y + 30, N, 2.6)
        body += dotted(f"M {x - 24} {y} L {x + 24} {y}", O, 2, "4 5")
        body += "</g>"
    body += T(320, 56, "summer (north)", 13, O, weight=700)
    body += T(320, 392, "winter (north)", 13, B, weight=700)
    body += T(468, 214, "autumn", 12, NE, anchor="start")
    body += T(172, 214, "spring", 12, NE, anchor="end")
    return body


def d_sci_food_web():
    body = T(320, 70, "A small food web", 16, N, weight=700)
    for dx in (-18, -6, 6, 16):
        body += seg(320 + dx, 330, 314 + dx, 296, B, 3)
    body += dotted("M 240 344 L 440 344", NE, 2, "5 7")
    body += circ(160, 250, 30, BP, N, 3)
    body += circ(480, 250, 24, B, N, 3)
    body += circ(160, 130, 32, O, N, 3)
    body += circ(480, 130, 30, N, N, 3)
    body += poly([(140, 110), (152, 96), (160, 112)], OS, N, 2)
    body += poly([(162, 110), (172, 94), (180, 112)], OS, N, 2)
    body += curve([(450, 130), (490, 108), (510, 130)], NE, 2.6)
    body += seg(296, 322, 216, 278, O, 2.6, marker="ao")
    body += seg(348, 322, 436, 276, O, 2.6, marker="ao")
    body += seg(160, 218, 160, 168, O, 2.6, marker="ao")
    body += seg(480, 224, 480, 164, O, 2.6, marker="ao")
    body += curve([(196, 240), (320, 196), (444, 158)], O, 2.2, dash="6 6", marker="ao")
    body += curve([(446, 258), (320, 236), (204, 236)], O, 2.2, dash="6 6", marker="ao")
    body += T(320, 368, "grass", 13, B, weight=700)
    body += T(160, 298, "rabbit", 13, N, weight=700)
    body += T(480, 292, "mouse", 13, N, weight=700)
    body += T(160, 182, "fox", 13, O, weight=700)
    body += T(480, 178, "hawk", 13, N, weight=700)
    body += T(320, 400, "Many chains weave into one web", 14, NE)
    return body


def d_sci_sound_vibrations():
    body = wire([(100, 160), (100, 250), (140, 250), (140, 160)], N, 7)
    body += seg(120, 250, 120, 290, N, 6)
    body += rrect(112, 290, 16, 50, 4, O, N, 2)
    body += f'<path d="{brand.arc_path(146, 160, 26, -90, 20)}" fill="none" stroke="{O}" stroke-width="2.6"/>'
    body += f'<path d="{brand.arc_path(94, 160, 26, 160, 270)}" fill="none" stroke="{O}" stroke-width="2.6"/>'
    body += T(120, 138, "vibrating fork", 13, O, weight=700)
    body += f'<path d="{brand.arc_path(170, 210, 60, -40, 40)}" fill="none" stroke="{B}" stroke-width="2.6"/>'
    body += f'<path d="{brand.arc_path(170, 210, 100, -34, 34)}" fill="none" stroke="{BD}" stroke-width="2.4"/>'
    body += f'<path d="{brand.arc_path(170, 210, 140, -28, 28)}" fill="none" stroke="{NE}" stroke-width="2.2"/>'
    body += T(300, 130, "sound waves spread", 13, B, weight=700, anchor="start")
    body += curve([(560, 170), (520, 190), (545, 220), (520, 250), (560, 270)], N, 3.4)
    body += dotted("M 545 220 L 570 220", NE, 2, "3 4")
    body += T(562, 296, "ear", 13, NE, anchor="end")
    body += T(320, 396, "Vibrations travel through air to your ear", 14, NE)
    return body


def d_sci_simple_machines():
    body = T(320, 90, "Three simple machines", 16, N, weight=700)
    body += poly([(120, 300), (160, 300), (140, 276)], BM, N, 2.6)
    body += seg(80, 270, 200, 294, O, 5)
    body += seg(80, 244, 80, 264, B, 3, marker="ar")
    body += rrect(184, 264, 32, 26, 4, O, N, 2.4)
    body += circ(320, 200, 26, BP, N, 3)
    body += dot_at(320, 200, 5, N)
    body += f'<path d="{brand.arc_path(320, 200, 26, 180, 360)}" fill="none" stroke="{N}" stroke-width="2.6"/>'
    body += seg(294, 214, 294, 290, N, 2.6) + seg(346, 214, 346, 290, N, 2.6)
    body += rrect(278, 290, 32, 26, 4, O, N, 2.4)
    body += seg(346, 296, 346, 322, B, 3, marker="ar")
    body += T(356, 314, "pull", 12, B, anchor="start")
    body += poly([(430, 300), (570, 300), (570, 220)], BM, N, 2.6)
    body += f'<rect x="478" y="246" width="34" height="22" rx="4" fill="{O}" stroke="{N}" stroke-width="2.4" transform="rotate(-30 495 257)"/>'
    body += seg(548, 288, 506, 264, B, 3, marker="ar")
    body += T(140, 340, "lever", 14, N, weight=700)
    body += T(320, 340, "pulley", 14, N, weight=700)
    body += T(500, 340, "inclined plane", 14, N, weight=700)
    body += T(320, 396, "Each one trades distance for force", 14, NE)
    return body


SCIENCE = [
    ("sci-solar-system", "Inner solar system", "Four rocky planets around the Sun.", 640, 420, d_sci_solar_system),
    ("sci-moon-phases", "Moon phases", "Eight phases around the Earth.", 640, 420, d_sci_moon_phases),
    ("sci-seasons-earth", "Seasons and tilt", "Tilted Earth at four orbit points.", 640, 420, d_sci_seasons_earth),
    ("sci-food-web", "Food web", "Grass linking rabbit, mouse, fox and hawk.", 640, 420, d_sci_food_web),
    ("sci-sound-vibrations", "Sound vibrations", "Fork waves travelling to an ear.", 640, 420, d_sci_sound_vibrations),
    ("sci-simple-machines", "Simple machines", "Lever, pulley and inclined plane.", 640, 420, d_sci_simple_machines),
]

