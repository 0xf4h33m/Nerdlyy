"""Build the Nerdlyy illustration library (100 SVG scenes).

Scenes are composed from a subject library (illustration_parts.py) plus
decorative props and layout furniture, so every plate is a distinct
composition rather than a recoloured copy.
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import brand  # noqa: E402
import illustration_parts as ip  # noqa: E402

W, H = 480, 360
OUT = os.path.join(brand.ASSETS_ROOT, "illustrations")

# --------------------------------------------------------------------------
# Scene builders
# --------------------------------------------------------------------------


def backdrop(spec):
    """Soft brand backdrop - a pale blob / panel behind the subject."""
    kind, accent = spec["backdrop"], spec["accent"]
    out = []
    if kind == "blob":
        out.append(f'<path d="{brand.catmull_to_path([(60, 250), (130, 150), (250, 140), (330, 205), (300, 300), (150, 320)], closed=True)}" fill="{brand.BLUE_PALE}" opacity="0.75"/>')
        out.append(f'<circle cx="{400 - spec["seed"] % 60}" cy="80" r="46" fill="{brand.BLUE_MIST}"/>')
    elif kind == "panel":
        out.append(f'<rect x="70" y="54" width="340" height="252" rx="26" fill="#ffffff" stroke="{brand.LINE}" stroke-width="1.6"/>')
    elif kind == "card":
        out.append(f'<rect x="96" y="70" width="288" height="220" rx="20" fill="#ffffff" stroke="{brand.LINE}" stroke-width="1.6"/>')
        out.append(f'<rect x="96" y="70" width="288" height="46" rx="20" fill="{brand.BLUE_MIST}"/>')
        out.append(f'<rect x="96" y="96" width="288" height="20" fill="{brand.BLUE_MIST}"/>')
    elif kind == "dots":
        for i in range(5):
            for j in range(3):
                out.append(f'<circle cx="{40 + i * 26}" cy="{60 + j * 26}" r="3" fill="{brand.LINE}"/>')
        for i in range(4):
            for j in range(2):
                out.append(f'<circle cx="{380 + i * 26}" cy="{230 + j * 26}" r="3" fill="{brand.LINE}"/>')
    elif kind == "arcs":
        out.append(f'<path d="{brand.arc_path(70, 60, 120, 10, 110)}" fill="none" stroke="{brand.BLUE_PALE}" stroke-width="18" stroke-linecap="round"/>')
        out.append(f'<path d="{brand.arc_path(420, 320, 100, 190, 290)}" fill="none" stroke="{brand.BLUE_MIST}" stroke-width="18" stroke-linecap="round"/>')
    elif kind == "rings":
        out.append(ip.prop_ring(70, 90, 42, brand.BLUE_PALE, 6))
        out.append(ip.prop_ring(420, 290, 34, brand.BLUE_MIST, 6))
    elif kind == "wave":
        pts = brand.wave_points(-20, 500, 320, 26, 2.4, 60)
        d = "M " + " L ".join(f"{brand.fmt(x)} {brand.fmt(y)}" for x, y in pts)
        out.append(f'<path d="{d}" fill="none" stroke="{brand.BLUE_MIST}" stroke-width="26" stroke-linecap="round"/>')
    elif kind == "none":
        pass
    return "".join(out)


def furniture(spec):
    """Family-specific UI furniture that frames the subject."""
    fam = spec["family"]
    out = []
    if fam == "empty-states":
        out.append(ip.prop_dashes(140, 300, 200, brand.LINE, 3))
        out.append(ip.prop_dashes(170, 322, 140, brand.LINE, 3))
        out.append(f'<rect x="186" y="238" width="108" height="34" rx="17" fill="{brand.NAVY}"/>')
        out.append(f'<rect x="200" y="251" width="80" height="8" rx="4" fill="#ffffff" opacity="0.85"/>')
    elif fam == "loading":
        out.append(f'<rect x="150" y="292" width="180" height="10" rx="5" fill="{brand.LINE}"/>')
        out.append(f'<rect x="150" y="292" width="{60 + spec["seed"] % 90}" height="10" rx="5" fill="{brand.ORANGE}"/>')
        for i in range(3):
            out.append(f'<circle cx="{218 + i * 22}" cy="322" r="5" fill="{brand.NAVY if i == 0 else brand.LINE}"/>')
    elif fam == "onboarding":
        out.append(f'<circle cx="240" cy="58" r="22" fill="{brand.ORANGE}"/>')
        out.append(f'<text x="240" y="66" font-family="Inter Display, Inter, sans-serif" font-size="22" font-weight="700" fill="#ffffff" text-anchor="middle">{spec["step"]}</text>')
        out.append(f'<rect x="196" y="96" width="88" height="9" rx="4.5" fill="{brand.NAVY}"/>')
        out.append(f'<rect x="212" y="116" width="56" height="7" rx="3.5" fill="{brand.LINE}"/>')
    elif fam == "learning":
        out.append(f'<rect x="120" y="286" width="240" height="34" rx="10" fill="#ffffff" stroke="{brand.LINE}" stroke-width="1.5"/>')
        for i in range(4):
            out.append(f'<rect x="{132 + i * 56}" y="296" width="44" height="14" rx="7" fill="{brand.BLUE_PALE if i != 2 else brand.ORANGE}"/>')
    elif fam == "states":
        col, label = spec["badge"]
        out.append(f'<rect x="186" y="262" width="108" height="30" rx="15" fill="{col}" opacity="0.14"/>')
        out.append(f'<circle cx="206" cy="277" r="7" fill="{col}"/>')
        out.append(f'<text x="222" y="282" font-family="Inter, sans-serif" font-size="13" font-weight="600" fill="{col}">{label}</text>')
    elif fam == "ai-assistant":
        out.append(f'<rect x="88" y="252" width="180" height="46" rx="16" fill="#ffffff" stroke="{brand.LINE}" stroke-width="1.5"/>')
        out.append(ip.prop_dashes(104, 270, 120, brand.LINE, 3))
        out.append(ip.prop_dashes(104, 286, 76, brand.LINE, 3))
        out.append(f'<circle cx="372" cy="268" r="22" fill="{brand.ORANGE}"/>')
        out.append(f'<path d="M 372 256 l 3.2 8.8 8.8 3.2 -8.8 3.2 -3.2 8.8 -3.2 -8.8 -8.8 -3.2 8.8 -3.2 z" fill="#ffffff"/>')
    elif fam == "concepts":
        out.append(f'<circle cx="240" cy="300" r="9" fill="{brand.NAVY}"/>')
        for i, x in enumerate((180, 240, 300)):
            out.append(f'<path d="M {x} 300 L 240 190" stroke="{brand.LINE}" stroke-width="2"/>')
            out.append(f'<circle cx="{x}" cy="{300}" r="6" fill="{brand.BLUE}"/>')
        out.append(ip.prop_ring(240, 190, 58, brand.BLUE_PALE, 4))
    elif fam == "landing":
        out.append(f'<rect x="92" y="96" width="132" height="12" rx="6" fill="{brand.NAVY}"/>')
        out.append(f'<rect x="92" y="120" width="96" height="9" rx="4.5" fill="{brand.LINE}"/>')
        out.append(f'<rect x="92" y="142" width="112" height="9" rx="4.5" fill="{brand.LINE}"/>')
        out.append(f'<rect x="92" y="176" width="104" height="30" rx="15" fill="{brand.ORANGE}"/>')
        out.append(f'<rect x="92" y="216" width="84" height="26" rx="13" fill="none" stroke="{brand.NAVY}" stroke-width="1.6"/>')
    return "".join(out)


def build(spec) -> str:
    accent = spec["accent"]
    layout = spec["layout"]
    subj = ip.SUBJECTS[spec["subject"]]
    if layout == "center":
        sx, sy, ss = 240, 170, 7.0
    elif layout == "left":
        sx, sy, ss = 158, 168, 5.8
    elif layout == "right":
        sx, sy, ss = 322, 168, 5.8
    elif layout == "top":
        sx, sy, ss = 240, 128, 5.6
    else:  # "lower"
        sx, sy, ss = 240, 188, 6.2

    if spec["family"] == "landing" and layout in ("center", "right"):
        sx, sy, ss = 332, 172, 6.2

    body = [backdrop(spec)]
    # subjects are authored on a local 24x24 grid centred on (12,12)
    body.append(
        f'<g transform="translate({brand.fmt(sx)} {brand.fmt(sy)}) scale({brand.fmt(ss)}) translate(-12 -12)">'
        f"{subj(12, 12, 1.0)}</g>"
    )

    for prop in spec["props"]:
        kind = prop[0]
        x, y = prop[1], prop[2]
        args = prop[3:]
        if kind == "sparkle":
            body.append(ip.prop_sparkle(x, y, args[0], args[1] if len(args) > 1 else accent, args[2] if len(args) > 2 else 0))
        elif kind == "dot":
            body.append(ip.prop_dot(x, y, args[0], args[1] if len(args) > 1 else brand.BLUE))
        elif kind == "ring":
            body.append(ip.prop_ring(x, y, args[0], args[1] if len(args) > 1 else brand.BLUE_PALE, args[2] if len(args) > 2 else 4))
        elif kind == "arc":
            body.append(ip.prop_arc(x, y, args[0], args[1], args[2], args[3] if len(args) > 3 else accent))
        elif kind == "plus":
            body.append(ip.prop_plus(x, y, args[0], args[1] if len(args) > 1 else brand.NAVY))
        elif kind == "triangle":
            body.append(ip.prop_triangle(x, y, args[0], args[1] if len(args) > 1 else brand.BLUE, args[2] if len(args) > 2 else 0))
        elif kind == "bracket":
            body.append(ip.prop_bracket(x, y, args[0], args[1] if len(args) > 1 else brand.NAVY, len(args) > 2 and args[2]))
        elif kind == "dashes":
            body.append(ip.prop_dashes(x, y, args[0], args[1] if len(args) > 1 else brand.LINE))
        elif kind == "wave":
            body.append(ip.prop_wave(x, y, args[0], args[1] if len(args) > 1 else 5, args[2] if len(args) > 2 else brand.BLUE, args[3] if len(args) > 3 else 1.5))

    body.append(furniture(spec))

    title = spec["title"]
    body.append(f'<text x="24" y="336" font-family="Inter Display, Inter, sans-serif" font-size="15" font-weight="600" fill="{brand.NAVY}">{title}</text>')
    body.append(f'<rect x="24" y="26" width="34" height="4" rx="2" fill="{accent}"/>')

    return brand.svg_document(
        "".join(body), W, H,
        title=title, desc=spec["desc"],
        background=None,
    )


# --------------------------------------------------------------------------
# The 100 scene specifications
# --------------------------------------------------------------------------
# (folder, slug, subject, layout, backdrop, accent, props, title, desc)

S = []


def add(folder, slug, subject, layout, backdrop_kind, accent, props, title, desc, step=1, badge=("", "")):
    S.append({
        "family": folder, "slug": slug, "subject": subject, "layout": layout,
        "backdrop": backdrop_kind, "accent": accent, "props": props,
        "title": title, "desc": desc, "step": step, "badge": badge,
        "seed": len(S) * 7,
    })


# --- empty states (12) ---
add("empty-states", "no-search-results", "search", "center", "blob", brand.ORANGE,
    [("sparkle", 150, 110, 16), ("dot", 330, 120, 5), ("ring", 352, 250, 26, brand.BLUE_PALE, 5)],
    "No results yet", "Empty state for a search that returned no matches.")
add("empty-states", "empty-inbox", "inbox", "center", "dots", brand.BLUE,
    [("dot", 120, 110, 4), ("dot", 140, 90, 3), ("wave", 290, 120, 90, 4, brand.BLUE_PALE)],
    "Inbox zero", "Empty state for a cleared message inbox.")
add("empty-states", "no-projects-yet", "folder", "center", "panel", brand.ORANGE,
    [("triangle", 140, 120, 10, brand.BLUE, 20), ("plus", 350, 250, 6)],
    "No projects yet", "Empty state shown before a learner creates a project.")
add("empty-states", "no-notifications", "bell", "center", "arcs", brand.BLUE,
    [("ring", 120, 260, 30, brand.BLUE_MIST, 6), ("dot", 360, 110, 6)],
    "All caught up", "Empty state for an inbox with no unread notifications.")
add("empty-states", "empty-course-list", "book", "center", "card", brand.ORANGE,
    [("bracket", 110, 120, 8), ("dot", 370, 130, 5, brand.BLUE)],
    "No courses enrolled", "Empty state for the learner course library.")
add("empty-states", "empty-saved-items", "star", "center", "rings", brand.ORANGE,
    [("sparkle", 150, 110, 13), ("ring", 350, 240, 22, brand.BLUE_PALE, 5)],
    "Nothing saved yet", "Empty state for the saved items collection.")
add("empty-states", "empty-assignments", "calendar", "center", "panel", brand.BLUE,
    [("plus", 130, 120, 7), ("dot", 355, 245, 5)],
    "No assignments", "Empty state for the assignments list.")
add("empty-states", "empty-schedule", "clock", "center", "dots", brand.ORANGE,
    [("arc", 340, 110, 24, 200, 320, brand.BLUE)],
    "Nothing scheduled", "Empty state for the class timetable.")
add("empty-states", "empty-library", "layers", "center", "blob", brand.BLUE,
    [("triangle", 130, 250, 11, brand.ORANGE, 40), ("dot", 350, 120, 5)],
    "Library is empty", "Empty state for a shared resource library.")
add("empty-states", "empty-analytics", "chart", "center", "panel", brand.ORANGE,
    [("ring", 340, 250, 24, brand.BLUE_PALE, 5), ("dot", 140, 110, 4)],
    "No data to show", "Empty state for an analytics dashboard before data exists.")
add("empty-states", "empty-messages", "chat", "center", "wave", brand.BLUE,
    [("dot", 130, 130, 5, brand.ORANGE), ("wave", 300, 110, 90, 5, brand.BLUE_PALE)],
    "No messages", "Empty state for an empty conversation thread.")
add("empty-states", "empty-glossary", "search", "left", "arcs", brand.ORANGE,
    [("ring", 360, 230, 28, brand.BLUE_PALE, 5), ("sparkle", 330, 110, 12)],
    "Glossary is empty", "Empty state for a course glossary.")

# --- loading (10) ---
add("loading", "loading-content", "book", "center", "panel", brand.BLUE,
    [("arc", 120, 120, 22, 40, 300, brand.ORANGE)],
    "Loading lesson", "Loading placeholder while lesson content streams in.")
add("loading", "loading-progress", "chart", "center", "dots", brand.ORANGE,
    [("dot", 360, 130, 6, brand.NAVY), ("dot", 130, 110, 4)],
    "Crunching results", "Loading state while analytics are computed.")
add("loading", "loading-ai-response", "orb", "center", "blob", brand.BLUE,
    [("ring", 350, 130, 26, brand.BLUE_PALE, 5), ("sparkle", 140, 240, 12)],
    "Thinking", "Loading state while the assistant composes an answer.")
add("loading", "loading-profile", "orb", "center", "rings", brand.ORANGE,
    [("dot", 120, 120, 5), ("arc", 340, 250, 20, 30, 260, brand.BLUE)],
    "Loading profile", "Loading state for a learner profile fetch.")
add("loading", "loading-session", "play", "center", "panel", brand.BLUE,
    [("arc", 350, 120, 20, 200, 340, brand.ORANGE)],
    "Joining session", "Loading state while joining a live classroom.")
add("loading", "loading-upload", "cloud", "center", "wave", brand.ORANGE,
    [("dot", 340, 120, 5), ("wave", 120, 120, 90, 4, brand.BLUE_PALE)],
    "Uploading", "Loading state for a file upload in progress.")
add("loading", "loading-quiz", "puzzle", "center", "dots", brand.BLUE,
    [("sparkle", 350, 250, 13), ("dot", 130, 110, 4)],
    "Preparing quiz", "Loading state while a quiz is assembled.")
add("loading", "loading-report", "flask", "center", "arcs", brand.ORANGE,
    [("ring", 340, 240, 24, brand.BLUE_PALE, 5), ("dot", 130, 120, 5)],
    "Generating report", "Loading state while a lab report is rendered.")
add("loading", "loading-sync", "cloud", "center", "blob", brand.BLUE,
    [("arc", 130, 110, 20, 0, 260, brand.ORANGE), ("dot", 350, 250, 5)],
    "Syncing", "Loading state while data syncs across devices.")
add("loading", "loading-assets", "layers", "center", "panel", brand.ORANGE,
    [("triangle", 130, 250, 10, brand.BLUE, 15), ("dot", 350, 120, 5)],
    "Loading assets", "Loading state while 3D and media assets stream.")

# --- onboarding (12) ---
add("onboarding", "step-welcome", "orb", "center", "blob", brand.ORANGE,
    [("sparkle", 130, 110, 18), ("dot", 355, 250, 5)], "Welcome to Nerdlyy",
    "Onboarding step 1 - welcoming the learner.", step=1)
add("onboarding", "step-profile", "gear", "center", "panel", brand.BLUE,
    [("ring", 350, 120, 22, brand.BLUE_PALE, 5)], "Set up your profile",
    "Onboarding step 2 - profile setup.", step=2)
add("onboarding", "step-goal", "target", "center", "dots", brand.ORANGE,
    [("sparkle", 350, 250, 13), ("dot", 130, 120, 4)], "Choose a goal",
    "Onboarding step 3 - learning goal selection.", step=3)
add("onboarding", "step-course", "book", "center", "card", brand.BLUE,
    [("bracket", 120, 240, 7)], "Pick your first course",
    "Onboarding step 4 - course selection.", step=4)
add("onboarding", "step-ai-assistant", "orb", "center", "arcs", brand.ORANGE,
    [("ring", 130, 250, 24, brand.BLUE_MIST, 6)], "Meet your assistant",
    "Onboarding step 5 - introducing the AI assistant.", step=5)
add("onboarding", "step-classroom", "chat", "center", "wave", brand.BLUE,
    [("dot", 340, 120, 5, brand.ORANGE)], "Join a classroom",
    "Onboarding step 6 - classroom joining.", step=6)
add("onboarding", "step-notifications", "bell", "center", "blob", brand.ORANGE,
    [("dot", 130, 250, 5), ("ring", 350, 120, 20, brand.BLUE_PALE, 5)], "Stay in the loop",
    "Onboarding step 7 - notification preferences.", step=7)
add("onboarding", "step-accessibility", "target", "center", "rings", brand.BLUE,
    [("sparkle", 350, 250, 12)], "Make it yours",
    "Onboarding step 8 - accessibility preferences.", step=8)
add("onboarding", "step-security", "shield", "center", "panel", brand.ORANGE,
    [("dot", 340, 120, 5)], "Secure your account",
    "Onboarding step 9 - account security.", step=9)
add("onboarding", "step-teacher", "puzzle", "center", "dots", brand.BLUE,
    [("triangle", 130, 250, 10, brand.ORANGE, 30)], "Teach with Nerdlyy",
    "Onboarding step 10 - teacher workspace.", step=10)
add("onboarding", "step-ready", "rocket", "center", "blob", brand.ORANGE,
    [("sparkle", 130, 110, 16), ("dot", 350, 250, 5)], "You are ready",
    "Onboarding final step - completion.", step=11)
add("onboarding", "step-tour", "map", "center", "card", brand.BLUE,
    [("dot", 350, 120, 5, brand.ORANGE)], "Take the tour",
    "Onboarding step 0 - product tour.", step=0)

# --- learning (14) ---
add("learning", "practice-question", "calculator", "center", "panel", brand.BLUE,
    [("dot", 130, 120, 5, brand.ORANGE)], "Try it yourself", "Practice question prompt illustration.")
add("learning", "lesson-step", "book", "center", "dots", brand.ORANGE,
    [("bracket", 340, 130, 7)], "Step by step", "Guided lesson step illustration.")
add("learning", "flashcard-review", "puzzle", "center", "blob", brand.BLUE,
    [("sparkle", 350, 250, 12)], "Flashcard review", "Flashcard flip review illustration.")
add("learning", "quiz-session", "target", "center", "arcs", brand.ORANGE,
    [("dot", 130, 250, 5)], "Quiz in progress", "Live quiz session illustration.")
add("learning", "lab-experiment", "flask", "center", "panel", brand.BLUE,
    [("ring", 340, 120, 22, brand.BLUE_PALE, 5)], "Virtual lab", "Virtual laboratory experiment illustration.")
add("learning", "diagram-explain", "molecule", "center", "card", brand.ORANGE,
    [("dot", 350, 250, 5)], "See the structure", "Concept diagram explanation illustration.")
add("learning", "study-streak", "lightning", "center", "wave", brand.ORANGE,
    [("sparkle", 130, 120, 14)], "Keep the streak", "Study streak illustration.")
add("learning", "assignment-brief", "book", "center", "panel", brand.BLUE,
    [("dashes", 120, 250, 60, brand.LINE)], "Read the brief", "Assignment brief illustration.")
add("learning", "peer-review", "chat", "center", "dots", brand.ORANGE,
    [("dot", 340, 130, 5)], "Peer review", "Peer review and feedback illustration.")
add("learning", "worked-example", "calculator", "center", "rings", brand.BLUE,
    [("bracket", 130, 250, 7)], "Worked example", "Stepped worked-example illustration.")
add("learning", "group-project", "matrix", "center", "blob", brand.ORANGE,
    [("dot", 350, 120, 5)], "Group project", "Collaborative group project illustration.")
add("learning", "concept-map", "layers", "center", "card", brand.BLUE,
    [("triangle", 130, 250, 10, brand.ORANGE, 25)], "Map the topic", "Concept map illustration.")
add("learning", "lesson-complete", "trophy", "center", "arcs", brand.ORANGE,
    [("sparkle", 340, 120, 14)], "Lesson complete", "Lesson completion illustration.")
add("learning", "practice-lab-report", "flask", "center", "panel", brand.BLUE,
    [("dashes", 300, 120, 70, brand.LINE)], "Write it up", "Lab report writing illustration.")

# --- states (12) ---
add("states", "success-state", "shield", "center", "blob", brand.ORANGE,
    [("sparkle", 130, 120, 14)], "Saved successfully", "Success confirmation illustration.",
    badge=(brand.BLUE_DEEP, "Success"))
add("states", "error-state", "lightning", "center", "arcs", brand.ORANGE,
    [("dot", 340, 130, 5)], "Something went wrong", "Error state illustration.",
    badge=(brand.ORANGE, "Error"))
add("states", "warning-state", "bell", "center", "panel", brand.ORANGE,
    [("bracket", 130, 250, 7)], "Heads up", "Warning state illustration.",
    badge=(brand.ORANGE, "Warning"))
add("states", "offline-state", "cloud", "center", "dots", brand.BLUE,
    [("ring", 340, 250, 24, brand.BLUE_PALE, 5)], "You are offline", "Offline state illustration.",
    badge=(brand.NEUTRAL, "Offline"))
add("states", "permission-needed", "shield", "center", "panel", brand.BLUE,
    [("dot", 340, 130, 5)], "Permission needed", "Permission request illustration.",
    badge=(brand.BLUE, "Action needed"))
add("states", "session-expired", "clock", "center", "wave", brand.ORANGE,
    [("arc", 130, 130, 22, 40, 300, brand.BLUE)], "Session expired", "Expired session illustration.",
    badge=(brand.NEUTRAL, "Expired"))
add("states", "quota-reached", "target", "center", "card", brand.ORANGE,
    [("dot", 340, 120, 5)], "Limit reached", "Quota or usage limit illustration.",
    badge=(brand.ORANGE, "Limit"))
add("states", "payment-due", "mail", "center", "panel", brand.BLUE,
    [("dot", 130, 250, 5, brand.ORANGE)], "Payment due", "Billing reminder illustration.",
    badge=(brand.ORANGE, "Action needed"))
add("states", "maintenance-mode", "gear", "center", "rings", brand.BLUE,
    [("arc", 340, 250, 20, 30, 280, brand.ORANGE)], "Scheduled maintenance", "Maintenance notice illustration.",
    badge=(brand.BLUE, "Notice"))
add("states", "verification-pending", "mail", "center", "blob", brand.ORANGE,
    [("ring", 340, 130, 22, brand.BLUE_PALE, 5)], "Verifying your email", "Pending verification illustration.",
    badge=(brand.BLUE, "Pending"))
add("states", "conflict-detected", "lightning", "center", "dots", brand.ORANGE,
    [("triangle", 130, 250, 10, brand.BLUE, 20)], "Edit conflict", "Conflict resolution illustration.",
    badge=(brand.ORANGE, "Conflict"))
add("states", "data-restored", "cloud", "center", "arcs", brand.BLUE,
    [("sparkle", 340, 250, 12)], "Backup restored", "Recovered state illustration.",
    badge=(brand.BLUE_DEEP, "Restored"))

# --- ai assistant (12) ---
add("ai-assistant", "assistant-chat", "chat", "center", "panel", brand.BLUE,
    [("sparkle", 340, 120, 14)], "Ask anything", "AI assistant conversation illustration.")
add("ai-assistant", "assistant-generating", "orb", "center", "blob", brand.ORANGE,
    [("ring", 130, 250, 24, brand.BLUE_MIST, 6)], "Generating", "AI generation in progress illustration.")
add("ai-assistant", "assistant-explaining", "bulb", "center", "dots", brand.ORANGE,
    [("dot", 340, 130, 5)], "Here is the idea", "AI explanation illustration.")
add("ai-assistant", "assistant-hint", "bulb", "center", "wave", brand.BLUE,
    [("sparkle", 130, 250, 12)], "Need a hint?", "AI hint prompt illustration.")
add("ai-assistant", "assistant-summarise", "book", "center", "card", brand.ORANGE,
    [("dashes", 300, 130, 70, brand.LINE)], "Summarise this", "AI summarisation illustration.")
add("ai-assistant", "assistant-quiz-me", "target", "center", "panel", brand.BLUE,
    [("dot", 340, 250, 5)], "Quiz me on this", "AI practice question illustration.")
add("ai-assistant", "assistant-code-review", "code", "center", "rings", brand.ORANGE,
    [("bracket", 130, 130, 7)], "Review my code", "AI code review illustration.")
add("ai-assistant", "assistant-translate", "globe", "center", "arcs", brand.BLUE,
    [("dot", 340, 130, 5, brand.ORANGE)], "Translate this", "AI translation illustration.")
add("ai-assistant", "assistant-step-by-step", "puzzle", "center", "dots", brand.ORANGE,
    [("triangle", 130, 250, 10, brand.BLUE, 35)], "Walk me through it", "AI step-by-step illustration.")
add("ai-assistant", "assistant-equation", "calculator", "center", "panel", brand.BLUE,
    [("sparkle", 340, 250, 12)], "Solve this equation", "AI equation solving illustration.")
add("ai-assistant", "assistant-voice", "chat", "center", "wave", brand.ORANGE,
    [("wave", 130, 250, 80, 5, brand.BLUE_PALE)], "Talk to Nerdlyy", "Voice assistant illustration.")
add("ai-assistant", "assistant-suggestion", "sparkles", "center", "blob", brand.BLUE,
    [("dot", 340, 130, 5)], "Suggested next step", "AI suggestion card illustration.")

# --- concepts (12) ---
add("concepts", "concept-parts-whole", "molecule", "center", "panel", brand.BLUE,
    [("dot", 130, 250, 5, brand.ORANGE)], "Parts and wholes", "Parts-whole relationship concept illustration.")
add("concepts", "concept-hierarchy", "layers", "center", "card", brand.ORANGE,
    [("triangle", 340, 130, 9, brand.BLUE, 30)], "Hierarchy", "Hierarchical organisation concept illustration.")
add("concepts", "concept-cycle", "orb", "center", "rings", brand.BLUE,
    [("arc", 340, 250, 20, 40, 300, brand.ORANGE)], "Continuous cycle", "Cyclical process concept illustration.")
add("concepts", "concept-balance", "ruler", "center", "dots", brand.ORANGE,
    [("dot", 130, 130, 5)], "Balance and scale", "Equilibrium concept illustration.")
add("concepts", "concept-growth", "chart", "center", "blob", brand.BLUE,
    [("sparkle", 340, 120, 13)], "Growth over time", "Growth concept illustration.")
add("concepts", "concept-pattern", "matrix", "center", "panel", brand.ORANGE,
    [("dot", 340, 250, 5)], "Spot the pattern", "Pattern recognition concept illustration.")
add("concepts", "concept-comparison", "target", "center", "arcs", brand.BLUE,
    [("triangle", 130, 250, 10, brand.ORANGE, 45)], "Compare and contrast", "Comparison concept illustration.")
add("concepts", "concept-causation", "lightning", "center", "card", brand.ORANGE,
    [("dot", 340, 130, 5)], "Cause and effect", "Causality concept illustration.")
add("concepts", "concept-energy-flow", "wave", "center", "wave", brand.BLUE,
    [("dot", 340, 250, 5, brand.ORANGE)], "Energy transfer", "Energy flow concept illustration.")
add("concepts", "concept-network", "globe", "center", "dots", brand.ORANGE,
    [("ring", 340, 250, 24, brand.BLUE_PALE, 5)], "Connected systems", "Network concept illustration.")
add("concepts", "concept-collaboration", "matrix", "center", "blob", brand.BLUE,
    [("sparkle", 130, 120, 12)], "Working together", "Collaboration concept illustration.")
add("concepts", "concept-innovation", "rocket", "center", "arcs", brand.ORANGE,
    [("sparkle", 340, 120, 15)], "Innovation", "Innovation concept illustration.")

# --- landing (16) ---
add("landing", "hero-main", "orb", "center", "blob", brand.ORANGE,
    [("sparkle", 350, 110, 18), ("dot", 120, 250, 5)], "Learn with curiosity",
    "Landing page hero illustration.")
add("landing", "hero-secondary", "book", "center", "panel", brand.BLUE,
    [("dot", 340, 250, 5, brand.ORANGE)], "Every subject, one place",
    "Secondary landing hero illustration.")
add("landing", "feature-assistant", "orb", "center", "arcs", brand.ORANGE,
    [("ring", 130, 250, 24, brand.BLUE_MIST, 6)], "AI that explains", "Landing feature block illustration.")
add("landing", "feature-live-class", "chat", "center", "dots", brand.BLUE,
    [("dot", 340, 130, 5, brand.ORANGE)], "Live classrooms", "Landing feature block illustration.")
add("landing", "feature-lab", "flask", "center", "card", brand.ORANGE,
    [("dot", 130, 250, 5)], "Virtual labs", "Landing feature block illustration.")
add("landing", "feature-analytics", "chart", "center", "rings", brand.BLUE,
    [("dot", 340, 250, 5)], "Progress insights", "Landing feature block illustration.")
add("landing", "feature-collaboration", "matrix", "center", "panel", brand.ORANGE,
    [("triangle", 340, 130, 10, brand.BLUE, 20)], "Study together", "Landing feature block illustration.")
add("landing", "feature-3d", "layers", "center", "blob", brand.BLUE,
    [("sparkle", 130, 120, 13)], "Interactive models", "Landing feature block illustration.")
add("landing", "feature-assessments", "target", "center", "wave", brand.ORANGE,
    [("dot", 340, 250, 5)], "Smart assessments", "Landing feature block illustration.")
add("landing", "feature-accessibility", "shield", "center", "arcs", brand.BLUE,
    [("dot", 340, 130, 5)], "Built for everyone", "Landing accessibility feature illustration.")
add("landing", "cta-signup", "rocket", "center", "panel", brand.ORANGE,
    [("sparkle", 350, 120, 15)], "Start free today", "Landing call-to-action illustration.")
add("landing", "cta-teacher", "puzzle", "center", "dots", brand.BLUE,
    [("dot", 130, 250, 5, brand.ORANGE)], "Teach with Nerdlyy", "Teacher call-to-action illustration.")
add("landing", "cta-enterprise", "gear", "center", "card", brand.ORANGE,
    [("bracket", 340, 130, 7)], "For schools", "Enterprise call-to-action illustration.")
add("landing", "footer-illustration", "map", "center", "wave", brand.BLUE,
    [("dot", 340, 250, 5)], "Explore Nerdlyy", "Footer navigation illustration.")
add("landing", "pricing-hero", "trophy", "center", "blob", brand.ORANGE,
    [("sparkle", 130, 120, 14)], "Choose your plan", "Pricing section illustration.")
add("landing", "blog-hero", "book", "center", "panel", brand.BLUE,
    [("dashes", 300, 130, 70, brand.LINE)], "From the blog", "Blog section illustration.")


def main() -> int:
    assert len(S) == 100, f"expected 100 illustrations, got {len(S)}"
    seen = set()
    records = []
    for spec in S:
        slug = spec["slug"]
        assert slug not in seen, f"duplicate slug {slug}"
        seen.add(slug)
        doc = build(spec)
        folder = os.path.join(OUT, spec["family"])
        path = os.path.join(folder, f"nerdlyy-illustration-{slug}.svg")
        brand.write_asset(path, doc)
        records.append({
            "id": brand.asset_id("illustration", slug),
            "name": spec["title"],
            "category": "illustrations",
            "subcategory": spec["family"],
            "format": "svg",
            "path": os.path.relpath(path, brand.ASSETS_ROOT),
            "dimensions": f"{W}x{H}",
            "duration_ms": None,
            "description": spec["desc"],
            "tags": ["illustration", spec["family"], "nerdlyy-brand"],
            "license": "Nerdlyy Original Asset License (NOA-1.0)",
            "source": "Original - generated by assets/source/generators/gen_illustrations.py",
            "recommended_usage": f"Nerdlyy {spec['family'].replace('-', ' ')} surface.",
            "author": "Nerdlyy Creative Asset Team",
            "version": "1.0.0",
        })
    brand.write_meta("illustrations", records)
    print(f"illustrations written: {len(records)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
