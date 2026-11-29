"""Open the redesigned room in a clean, camera-framed Blender viewport."""
import bpy
scene=bpy.context.scene
camera=bpy.data.objects.get("CAM_HERO")
if camera is None: raise RuntimeError("CAM_HERO camera missing")
scene.camera=camera
# Show actual material colours in a low-cost solid viewport rather than path tracing.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            space=area.spaces.active
            space.region_3d.view_perspective="CAMERA"
            space.shading.type="SOLID"
            space.shading.light="STUDIO"
            space.shading.color_type="MATERIAL"
            space.overlay.show_floor=False
            space.overlay.show_axis_x=False
            space.overlay.show_axis_y=False
            space.overlay.show_relationship_lines=False
            space.overlay.show_extras=False
# Leave the new architectural collection easy to inspect in the Outliner.
bpy.ops.object.select_all(action="DESELECT")
portal=bpy.data.objects.get("ROOM_BOARD_PORTAL_FRAME")
if portal:
    portal.select_set(True)
    bpy.context.view_layer.objects.active=portal
print("[Nerdlyy] Redesigned teaching room ready in camera view. Architecture collection: ROOM_FUTURE_DETAILS")
