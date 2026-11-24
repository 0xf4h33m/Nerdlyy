"""Nerdlyy UI icon geometry - part 1 of 5.

Navigation & dashboards (25) + User accounts & profiles (25).
Every glyph is drawn on a 24 x 24 grid with a 1.7px round stroke so the whole
set shares one optical weight.

Placeholders resolved by gen_icons.py:
    {n} = deep navy stroke   {o} = brand orange   {b} = light blue   {m} = muted slate
"""

ICONS = {
    # ---------------- Navigation & dashboards ----------------
    "home": '<path d="M3.5 10.6 12 3.6l8.5 7v9a1.4 1.4 0 0 1-1.4 1.4h-4.2v-5.6H9.1V21H4.9a1.4 1.4 0 0 1-1.4-1.4z"/>',
    "dashboard": '<rect x="3.2" y="3.2" width="7.4" height="7.4" rx="1.8"/><rect x="13.4" y="3.2" width="7.4" height="4.6" rx="1.8"/><rect x="13.4" y="10.4" width="7.4" height="10.4" rx="1.8"/><rect x="3.2" y="13.4" width="7.4" height="7.4" rx="1.8"/>',
    "menu": '<path d="M4 7h16M4 12h16M4 17h11"/>',
    "app-grid": '<rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="3.4" y="13.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="13.4" width="7.2" height="7.2" rx="2"/>',
    "list-view": '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h8"/><circle cx="4.4" cy="6.5" r="1.3" fill="{n}" stroke="none"/><circle cx="4.4" cy="12" r="1.3" fill="{n}" stroke="none"/><circle cx="4.4" cy="17.5" r="1.3" fill="{n}" stroke="none"/>',
    "sidebar-left": '<rect x="3.2" y="4.2" width="17.6" height="15.6" rx="2.4"/><path d="M9.2 4.2v15.6"/>',
    "sidebar-right": '<rect x="3.2" y="4.2" width="17.6" height="15.6" rx="2.4"/><path d="M14.8 4.2v15.6"/>',
    "breadcrumb": '<path d="M9.2 5.5 4.8 10l4.4 4.5M14.8 5.5l4.4 4.5-4.4 4.5M11.6 4v16"/>',
    "compass": '<circle cx="12" cy="12" r="8.6"/><path d="M15.4 8.6 13.7 13.7 8.6 15.4l1.7-5.1z"/>',
    "map": '<path d="M3.4 6.2 9 3.6v14.2l-5.6 2.6zM9 3.6l6 2.6v14.2L9 17.8M15 6.2l5.6-2.6v14.2L15 20.4"/>',
    "map-pin": '<path d="M12 21.2c4.2-4.3 6.3-7.4 6.3-9.8a6.3 6.3 0 1 0-12.6 0c0 2.4 2.1 5.5 6.3 9.8z"/><circle cx="12" cy="11.2" r="2.5"/>',
    "navigation-arrow": '<path d="M20.4 3.6 3.6 10.2l7.1 2.8 2.8 7.1z"/>',
    "route": '<circle cx="5.4" cy="6.2" r="2.4"/><circle cx="18.6" cy="17.8" r="2.4"/><path d="M7.8 6.2h4.4a3 3 0 0 1 0 6h-2.6a3 3 0 0 0 0 6h4.4"/>',
    "layers": '<path d="M12 3.4 3.6 7.6 12 11.8l8.4-4.2z"/><path d="M3.6 12.2 12 16.4l8.4-4.2M3.6 16.4 12 20.6l8.4-4.2"/>',
    "panel-collapse": '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.4"/><path d="M9.6 4.4v15.2M13.6 9.6 11 12l2.6 2.4"/>',
    "panel-expand": '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.4"/><path d="M9.6 4.4v15.2M13.4 9.4 16 12l-2.6 2.6"/>',
    "arrow-left": '<path d="M19 12H5M10.6 6.4 4.8 12l5.8 5.6"/>',
    "arrow-right": '<path d="M5 12h14M13.4 6.4 19.2 12l-5.8 5.6"/>',
    "arrow-up": '<path d="M12 19V5M6.4 10.6 12 5l5.6 5.6"/>',
    "arrow-down": '<path d="M12 5v14M6.4 13.4 12 19l5.6-5.6"/>',
    "chevron-up": '<path d="M5.8 15 12 8.8 18.2 15"/>',
    "chevron-down": '<path d="M5.8 9 12 15.2 18.2 9"/>',
    "external-link": '<path d="M13.4 4.6H19.4V10.6M19 5 11.2 12.8"/><path d="M18 14.4v3.8a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.8"/>',
    "refresh": '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.4 4.2v4.4H16"/>',
    "more-horizontal": '<circle cx="5.4" cy="12" r="1.6" fill="{n}" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="{n}" stroke="none"/><circle cx="18.6" cy="12" r="1.6" fill="{n}" stroke="none"/>',
    "table-view": '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.2"/><path d="M3.4 9.4h17.2M9.4 9.4v10.2M15 9.4v10.2"/>',
    "arrow-up-right": '<path d="M7 17 17 7M8.6 7H17v8.4"/>',

    # ---------------- User accounts & profiles ----------------
    "user": '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.4a7.6 7.6 0 0 1 14.8 0"/>',
    "user-plus": '<path d="M15.6 20.4a6.8 6.8 0 0 0-3.6-6.1M8.8 5.6a3.9 3.9 0 0 1 0 7.6"/><path d="M17.6 3.4v5.2M20.2 6h-5.2"/>',
    "user-check": '<circle cx="9.4" cy="8" r="3.8"/><path d="M3.8 20a5.6 5.6 0 0 1 9.6-3.4"/><path d="M14.6 14.4l2.2 2.2 4.6-4.6"/>',
    "user-edit": '<circle cx="9.4" cy="8" r="3.8"/><path d="M3.8 20a5.6 5.6 0 0 1 7.8-5.1"/><path d="M13.6 16.4 18.2 11.8a1.9 1.9 0 0 1 2.7 2.7l-4.6 4.6-3.1.6z"/>',
    "user-group": '<circle cx="9.4" cy="8.4" r="3.4"/><path d="M3.4 19.6a6.2 6.2 0 0 1 12 0"/><path d="M16.2 5.6a3.4 3.4 0 0 1 0 6.5M17.4 14.4a5.4 5.4 0 0 1 3.2 5.2"/>',
    "profile-card": '<rect x="2.8" y="4.6" width="18.4" height="14.8" rx="2.4"/><circle cx="8.4" cy="11" r="2.4"/><path d="M5 16.6a3.7 3.7 0 0 1 6.8 0M14 9.6h5.2M14 13h3.4"/>',
    "badge-id": '<rect x="2.8" y="5" width="18.4" height="14" rx="2.4"/><circle cx="8.2" cy="10.4" r="2.2"/><path d="M5.2 15.6a3.4 3.4 0 0 1 6 0M13.4 9.6h5.4M13.4 12.8h5.4M13.4 16h3.4"/>',
    "avatar-placeholder": '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="10" r="2.8"/><path d="M6.9 17.6a5.6 5.6 0 0 1 10.2 0"/>',
    "login": '<path d="M10.6 4.6H6a2 2 0 0 0-2 2v10.8a2 2 0 0 0 2 2h4.6"/><path d="M14.8 8.4 18.4 12l-3.6 3.6M18.4 12H9.4"/>',
    "logout": '<path d="M13.4 4.6H18a2 2 0 0 1 2 2v10.8a2 2 0 0 1-2 2h-4.6"/><path d="M9.2 8.4 5.6 12l3.6 3.6M5.6 12h9"/>',
    "key": '<circle cx="7.6" cy="16.4" r="3.6"/><path d="M10.2 13.8 19 5M16.4 7.6l2 2M14 10l2 2"/>',
    "lock": '<rect x="4.4" y="10.4" width="15.2" height="10" rx="2.4"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/><circle cx="12" cy="15.4" r="1.5" fill="{n}" stroke="none"/>',
    "unlock": '<rect x="4.4" y="10.4" width="15.2" height="10" rx="2.4"/><path d="M8 10.4V7.6a4 4 0 0 1 7.6-1.7"/><circle cx="12" cy="15.4" r="1.5" fill="{n}" stroke="none"/>',
    "shield-account": '<path d="M12 3 4.8 6v5.6c0 4.2 2.9 7.5 7.2 9.4 4.3-1.9 7.2-5.2 7.2-9.4V6z"/><circle cx="12" cy="10.4" r="2"/><path d="M8.8 16a3.6 3.6 0 0 1 6.4 0"/>',
    "fingerprint": '<path d="M12 4.4a7.6 7.6 0 0 0-7.6 7.6v2M12 7.4a4.6 4.6 0 0 0-4.6 4.6v6.6M12 10.4a1.6 1.6 0 0 0-1.6 1.6v6.6M19.6 12A7.6 7.6 0 0 0 16 5M19.6 14v1.4M17.4 9.6a4.4 4.4 0 0 1 1.6 3.4v5M9.6 18.6v-1M16 17.4v2.2"/>',
    "face-id": '<path d="M4 8.4V6a2 2 0 0 1 2-2h2.4M15.6 4H18a2 2 0 0 1 2 2v2.4M20 15.6V18a2 2 0 0 1-2 2h-2.4M8.4 20H6a2 2 0 0 1-2-2v-2.4"/><circle cx="9.4" cy="10.4" r="1.1" fill="{n}" stroke="none"/><circle cx="14.6" cy="10.4" r="1.1" fill="{n}" stroke="none"/><path d="M9.6 14.4a3.6 3.6 0 0 0 4.8 0"/>',
    "signature": '<path d="M3.4 16.4c3.4 0 4-9.6 7-9.6 2.4 0 2 5.2.4 7.4-1.4 2-4.2 1.6-3.6-1 .6-2.6 4.2-3.4 6.6-2.6 2 1.6.4 5.8 2.4 5.8h4.4"/>',
    "person-settings": '<circle cx="9.6" cy="7.6" r="3.4"/><path d="M3.6 19.4a6.2 6.2 0 0 1 10-4.9"/><path d="M17.6 14.2v2.6M16.3 15.5h2.6"/><circle cx="17.6" cy="15.5" r="2.8" stroke-dasharray="2 2.4"/>',
    "guest-user": '<circle cx="9.4" cy="8.4" r="3.4"/><path d="M3.4 19.6a6.2 6.2 0 0 1 8.6-5.7"/><path d="M18.2 12.4a2.6 2.6 0 1 1 2.6 2.6M17.6 19.6a3 3 0 0 1 4.4 2.4"/>',
    "mentor-star": '<circle cx="8.4" cy="8.4" r="3.2"/><path d="M2.8 19.2a5.9 5.9 0 0 1 8.4-5.4"/><path d="M17.4 11.2l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/>',
    "student-cap": '<path d="M2.6 8.6 12 4.2l9.4 4.4L12 13z"/><path d="M6.4 10.6v4.8c0 1.9 2.5 3.2 5.6 3.2s5.6-1.3 5.6-3.2v-4.8M20.4 9.4v5"/>',
    "teacher-board": '<rect x="2.8" y="4" width="18.4" height="12.4" rx="2"/><path d="M12 16.4v3.2M8.6 20.4h6.8"/><path d="M6.4 8.4h6.4M6.4 11.6h9"/>',
    "parent-child": '<circle cx="7.6" cy="7.2" r="2.9"/><path d="M2.8 18.4a4.8 4.8 0 0 1 9.6 0"/><circle cx="17" cy="12.4" r="2.2"/><path d="M13 20.6a4 4 0 0 1 8 0"/>',
    "contact-card": '<rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.2"/><circle cx="7.6" cy="10.4" r="2"/><path d="M4.8 15.4a3.1 3.1 0 0 1 5.6 0M12 9.6h6M12 12.8h6M12 16h4"/>',
    "privacy-eye": '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4.4 19.6 19.6 4.4"/>',
}
