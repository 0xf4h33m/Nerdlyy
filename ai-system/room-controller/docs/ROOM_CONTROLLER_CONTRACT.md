# Teaching Room Controller v1

The controller accepts a complete validated `RoomPreferences` value and applies it through one synchronous runtime adapter. A failed update is rolled back to the previous preferences; rollback failure is reported explicitly. Adapters report discovered room nodes, meshes, punctual lights, emissive materials, board anchors, hologram parts, and host quality hooks.

The optional Three adapter targets the existing GLB names (`BOARD_SCREEN_SURFACE`, `BOARD_HALO_GLOW`, six `HOLO_TABLE_*` parts, and named LED meshes). It clones materials to avoid changing the source GLTF asset, restores them and external lights on disposal, and does not create room geometry. The checked GLB has no `KHR_lights_punctual` export; the host may supply a light rig, otherwise only emissive room fixtures are controlled.

Board content and demonstrations remain owned by Board and Renderer. The room controller changes presentation state and delegates board visibility/quality to host callbacks; it does not duplicate lesson or visual rendering behavior.
