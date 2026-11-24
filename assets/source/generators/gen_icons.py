"""Build the Nerdlyy UI icon library (SVG) from the icon geometry parts.

Each icon is a 24 x 24 stroke glyph drawn with a shared 1.7px round stroke so
the set keeps one optical weight. Brand orange is used sparingly as an accent
fill on state-bearing glyphs.
"""

from __future__ import annotations

import glob
import importlib
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import brand  # noqa: E402

OUT_DIR = os.path.join(brand.ASSETS_ROOT, "icons", "ui")

SUBCATEGORIES = {
    "home": "navigation",
    "menu": "navigation",
    "table-view": "navigation",
    "arrow-up-right": "navigation",
    "dashboard": "navigation",
    "app-grid": "navigation",
    "list-view": "navigation",
    "sidebar-left": "navigation",
    "sidebar-right": "navigation",
    "breadcrumb": "navigation",
    "compass": "navigation",
    "map": "navigation",
    "map-pin": "navigation",
    "navigation-arrow": "navigation",
    "route": "navigation",
    "layers": "navigation",
    "panel-collapse": "navigation",
    "panel-expand": "navigation",
    "arrow-left": "navigation",
    "arrow-right": "navigation",
    "arrow-up": "navigation",
    "arrow-down": "navigation",
    "chevron-up": "navigation",
    "chevron-down": "navigation",
    "external-link": "navigation",
    "refresh": "navigation",
    "more-horizontal": "navigation",
    "user": "accounts",
    "user-plus": "accounts",
    "user-check": "accounts",
    "user-edit": "accounts",
    "user-group": "accounts",
    "profile-card": "accounts",
    "badge-id": "accounts",
    "avatar-placeholder": "accounts",
    "login": "accounts",
    "logout": "accounts",
    "key": "accounts",
    "lock": "accounts",
    "unlock": "accounts",
    "shield-account": "accounts",
    "fingerprint": "accounts",
    "face-id": "accounts",
    "signature": "accounts",
    "person-settings": "accounts",
    "guest-user": "accounts",
    "mentor-star": "accounts",
    "student-cap": "accounts",
    "teacher-board": "accounts",
    "parent-child": "accounts",
    "contact-card": "accounts",
    "privacy-eye": "accounts",
    "book": "learning",
    "book-open": "learning",
    "notebook": "learning",
    "pencil-edit": "learning",
    "highlighter": "learning",
    "calculator": "learning",
    "formula": "learning",
    "counting-numbers": "learning",
    "quiz-checklist": "learning",
    "certificate": "learning",
    "graduation-cap": "learning",
    "library-shelf": "learning",
    "lesson-plan": "learning",
    "flashcard": "learning",
    "mind-map": "learning",
    "glossary": "learning",
    "reading-progress": "learning",
    "assignment-clipboard": "learning",
    "grade-chart": "learning",
    "target-goal": "learning",
    "medal": "learning",
    "trophy": "learning",
    "star-favorite": "learning",
    "bookmark": "learning",
    "sparkles": "ai",
    "sparkle-single": "ai",
    "ai-chat": "ai",
    "chat-bubble": "ai",
    "chat-multiple": "ai",
    "robot": "ai",
    "neural-nodes": "ai",
    "magic-wand": "ai",
    "lightbulb-idea": "ai",
    "suggest-lightbulb": "ai",
    "auto-generate": "ai",
    "prompt": "ai",
    "context-window": "ai",
    "token-counter": "ai",
    "guardrail-warning": "ai",
    "model-layers": "ai",
    "embedding-grid": "ai",
    "vector-store": "ai",
    "inference-gauge": "ai",
    "fine-tune-sliders": "ai",
    "temperature": "ai",
    "agent-workflow": "ai",
    "function-call": "ai",
    "code-review-bot": "ai",
    "ai-image": "ai",
    "volume-high": "audio",
    "volume-medium": "audio",
    "volume-low": "audio",
    "volume-mute": "audio",
    "microphone": "audio",
    "microphone-off": "audio",
    "microphone-clip": "audio",
    "voice-wave": "audio",
    "speaker": "audio",
    "headphones": "audio",
    "headset-mic": "audio",
    "ear-listen": "audio",
    "audio-waveform": "audio",
    "equalizer": "audio",
    "music-note": "audio",
    "music-notes": "audio",
    "record": "audio",
    "record-stop": "audio",
    "pause": "audio",
    "play": "audio",
    "fast-forward": "audio",
    "rewind": "audio",
    "replay": "audio",
    "shuffle": "audio",
    "repeat": "audio",
    "play-circle": "media",
    "pause-circle": "media",
    "stop-circle": "media",
    "skip-next": "media",
    "skip-previous": "media",
    "playlist": "media",
    "playlist-add": "media",
    "queue": "media",
    "fullscreen": "media",
    "fullscreen-exit": "media",
    "picture-in-picture": "media",
    "subtitles": "media",
    "video": "media",
    "video-off": "media",
    "camera": "media",
    "camera-off": "media",
    "image": "media",
    "images-gallery": "media",
    "film-strip": "media",
    "crop": "media",
    "rotate-image": "media",
    "zoom-in": "media",
    "zoom-out": "media",
    "grid-preview": "media",
    "live-badge": "media",
    "sigma": "science",
    "pi": "science",
    "function-fx": "science",
    "integral": "science",
    "derivative": "science",
    "limit": "science",
    "infinity": "science",
    "equals": "science",
    "plus-minus": "science",
    "percentage": "science",
    "triangle-shape": "science",
    "circle-shape": "science",
    "square-shape": "science",
    "hexagon-shape": "science",
    "angle": "science",
    "measure-ruler": "science",
    "draft-compass": "science",
    "protractor": "science",
    "scales": "science",
    "flask": "science",
    "test-tube": "science",
    "microscope": "science",
    "telescope": "science",
    "atom": "science",
    "dna": "science",
    "code-brackets": "code",
    "terminal": "code",
    "bug": "code",
    "git-branch": "code",
    "git-commit": "code",
    "git-merge": "code",
    "git-pull-request": "code",
    "database": "code",
    "server": "code",
    "cpu-chip": "code",
    "memory-stick": "code",
    "monitor": "code",
    "laptop": "code",
    "smartphone": "code",
    "tablet": "code",
    "router": "code",
    "cloud": "code",
    "cloud-upload": "code",
    "container": "code",
    "api-plug": "code",
    "package-box": "code",
    "api-key": "code",
    "webhook": "code",
    "software-stack": "code",
    "bell": "status",
    "bell-off": "status",
    "bell-ring": "status",
    "status-badge": "status",
    "check": "status",
    "check-circle": "status",
    "check-double": "status",
    "close": "status",
    "close-circle": "status",
    "alert-octagon": "status",
    "alert-triangle": "status",
    "info-circle": "status",
    "help-circle": "status",
    "alert-circle": "status",
    "spinner": "status",
    "status-dot": "status",
    "wifi": "status",
    "wifi-off": "status",
    "sync": "status",
    "battery": "status",
    "battery-low": "status",
    "signal-bars": "status",
    "clock": "status",
    "calendar": "status",
    "hourglass": "status",
    "settings-gear": "settings",
    "sliders-horizontal": "settings",
    "sliders-vertical": "settings",
    "toggle-on": "settings",
    "toggle-off": "settings",
    "eye": "settings",
    "eye-off": "settings",
    "contrast": "settings",
    "text-size": "settings",
    "palette": "settings",
    "theme-dark": "settings",
    "theme-light": "settings",
    "globe": "settings",
    "translate": "settings",
    "accessibility-person": "settings",
    "universal-access": "settings",
    "keyboard": "settings",
    "mouse-pointer": "settings",
    "gesture-touch": "settings",
    "pinch-zoom": "settings",
    "zoom-tool": "settings",
    "hand-grab": "settings",
    "focus-outline": "settings",
    "text-to-speech": "settings",
    "hand-tap": "settings",
}

USAGE_HINTS = {
    "navigation": "Primary navigation and wayfinding chrome.",
    "accounts": "Identity, profiles, access and role management.",
    "learning": "Course content, study and progress surfaces.",
    "ai": "Assistant, generation and model-facing features.",
    "audio": "Voice, playback and sound controls.",
    "media": "Video, image and gallery controls.",
    "science": "Mathematics and science subject matter.",
    "code": "Programming environment and developer tooling.",
    "status": "Notifications, feedback and connection state.",
    "settings": "Preferences, accessibility and display controls.",
}


def load_icons():
    icons = {}
    for path in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons_data_*.py"))):
        mod_name = os.path.splitext(os.path.basename(path))[0]
        mod = importlib.import_module(mod_name)
        for name, body in mod.ICONS.items():
            if name in icons:
                raise SystemExit(f"duplicate icon name across parts: {name}")
            icons[name] = body
    return icons


def main() -> int:
    icons = load_icons()
    os.makedirs(OUT_DIR, exist_ok=True)
    records = []
    seen_bodies = {}

    for name in sorted(icons):
        body = icons[name]
        filled = body.format(n=brand.NAVY, o=brand.ORANGE, b=brand.BLUE, m=brand.NEUTRAL)
        doc = brand.icon_document(
            filled,
            title=f"{name.replace('-', ' ').title()} icon",
            desc=f"Nerdlyy UI icon - {name.replace('-', ' ')}",
        )
        # Authoring-level duplicate guard: identical markup = identical asset.
        # (Mirrored pairs such as chevron-up / chevron-down are legitimately
        # different glyphs and are caught later by the pixel-hash QA pass.)
        key = "".join(filled.split())
        if key in seen_bodies:
            raise SystemExit(f"duplicate artwork: {name} == {seen_bodies[key]}")
        seen_bodies[key] = name

        path = os.path.join(OUT_DIR, f"nerdlyy-icon-{name}.svg")
        brand.write_asset(path, doc)
        records.append({
            "id": brand.asset_id("icon", name),
            "name": f"{name.replace('-', ' ').title()} icon",
            "category": "icons",
            "subcategory": SUBCATEGORIES.get(name, "navigation"),
            "format": "svg",
            "path": os.path.relpath(path, brand.ASSETS_ROOT),
            "dimensions": "24x24",
            "duration_ms": None,
            "description": f"Nerdlyy UI icon showing a {name.replace('-', ' ')}.",
            "tags": ["icon", "ui", SUBCATEGORIES.get(name, "navigation")],
            "license": "Nerdlyy Original Asset License (NOA-1.0)",
            "source": "Original - generated by assets/source/generators/gen_icons.py",
            "recommended_usage": USAGE_HINTS.get(SUBCATEGORIES.get(name, "navigation"), "General UI."),
            "author": "Nerdlyy Creative Asset Team",
            "version": "1.0.0",
        })

    brand.write_meta("icons", records)
    print(f"icons written: {len(records)} -> {OUT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
