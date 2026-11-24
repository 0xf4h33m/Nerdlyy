# @nerdlyy/room-controller

Versioned room preferences and runtime controls for the existing Teaching Room. The core package is renderer-agnostic; the optional `./three` adapter targets the loaded GLB by its real node/material names and can delegate quality changes and board presentation to the host.

The current room GLB contains `BOARD_SCREEN_SURFACE`, `BOARD_HALO_GLOW`, six `HOLO_TABLE_*` parts, and emissive ceiling/wall LED meshes, but exports zero punctual lights. The Three adapter reports that accurately, controls emissive fixtures, and accepts host-provided lights. It never creates or replaces room geometry, room lighting, board lesson content, or the hologram demonstration.

The host owns loading/cloning the room, quality persistence, and actual Board/Renderer mounting. Apply settings through `TeachingRoomController`; capability reports identify which runtime hooks are available.
