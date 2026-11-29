"""Strong visual pass: brand-blue architecture, layered side panels, navy fluting, orange metal accents."""
from pathlib import Path
import bpy, json

ROOT = Path("/home/kali/Nerdlyy/assets/3d/room")
OVERRIDES = ROOT / "room-theme-material-overrides.json"
PREVIEW_HERO = ROOT / "renders_v2/qa_hero_theme_960.png"
PREVIEW_WIDE = ROOT / "renders_v2/qa_wide_theme_960.png"

# Deliberately high-contrast values. MAT_WALL_WARM covers the broad rear-wall
# feature surface; MAT_WALL_SOFTGREY becomes the secondary powder-blue panel.
PALETTE = {
 "MAT_WALL_WARM": {"base": (0.034,0.127,0.392,1), "rough":0.48, "metal":0.0},
 "MAT_WALL_SOFTGREY": {"base": (0.266,0.460,0.905,1), "rough":0.43, "metal":0.04},
 "MAT_NAVY": {"base": (0.004,0.012,0.044,1), "rough":0.34, "metal":0.58},
 "MAT_ORANGE": {"base": (1.0,0.144,0.080,1), "rough":0.32, "metal":0.14},
 "MAT_ORANGE_ACCENT": {"base": (1.0,0.144,0.080,1), "rough":0.32, "metal":0.0,
                       "emission":(1.0,0.144,0.080,1), "strength":0.48},
 "MAT_BLUE_LED": {"base": (0.266,0.460,0.905,1), "rough":0.25, "metal":0.0,
                  "emission":(0.266,0.460,0.905,1), "strength":1.8},
 "MAT_BOARD_HALO": {"base":(0.12,0.30,0.78,1), "rough":0.4, "metal":0.0,
                    "emission":(0.20,0.42,1,1), "strength":0.72},
 "MAT_TABLE_RING_BLUE": {"base":(0.018,0.055,0.15,1), "rough":0.28, "metal":0.42,
                         "emission":(0.20,0.46,1,1), "strength":0.42},
 "MAT_TABLE_RING_ORANGE": {"base":(0.13,0.038,0.015,1), "rough":0.30, "metal":0.34,
                           "emission":(1,0.20,0.10,1), "strength":0.38},
}
serialized = {}
for name, vals in PALETTE.items():
    mat = bpy.data.materials.get(name)
    if mat is None or not mat.use_nodes:
        raise RuntimeError("Missing material " + name)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    if shader is None: raise RuntimeError("Missing Principled BSDF in " + name)
    shader.inputs["Base Color"].default_value = vals["base"]
    shader.inputs["Roughness"].default_value = vals["rough"]
    shader.inputs["Metallic"].default_value = vals["metal"]
    emission = vals.get("emission",(0,0,0,1)); strength=vals.get("strength",0.0)
    if shader.inputs.get("Emission Color"): shader.inputs["Emission Color"].default_value=emission
    if shader.inputs.get("Emission Strength"): shader.inputs["Emission Strength"].default_value=strength
    mat.diffuse_color=vals["base"]
    serialized[name]={"baseColor":list(vals["base"]),"metallic":vals["metal"],
      "roughness":vals["rough"],"emissionColor":list(emission),"emissionStrength":strength}

# Reassign existing mesh material slots to create a distinctly layered architecture.
# No objects, mesh data, faces, modifiers, or lights are added.
assignments = {
 "LEFT_WALL_PANEL_BANK_LOWER": "MAT_WALL_SOFTGREY",
 "RIGHT_WALL_PANEL_BANK_LOWER": "MAT_WALL_SOFTGREY",
 "RIGHT_WALL_FLUTE_BANK": "MAT_NAVY",
}
for object_name, material_name in assignments.items():
    obj=bpy.data.objects.get(object_name); mat=bpy.data.materials.get(material_name)
    if obj is None or obj.type!="MESH" or len(obj.material_slots)!=1 or mat is None:
        raise RuntimeError("Unexpected mesh/material layout for "+object_name)
    obj.material_slots[0].material=mat

totem=bpy.data.objects.get("DECOR_TOTEM")
if totem is None or len(totem.material_slots)<3:
    raise RuntimeError("DECOR_TOTEM material structure changed")
totem.material_slots[2].material=bpy.data.materials["MAT_ORANGE"]

OVERRIDES.write_text(json.dumps(serialized,indent=2),encoding="utf-8")
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
print("[ROOM_IDENTITY_V2] Strong blue architecture + powder-blue secondary panels + navy fluting + orange metal totem.")
print("[ROOM_IDENTITY_V2] Reassigned existing mesh slots:",assignments,"DECOR_TOTEM slot 2 -> MAT_ORANGE")

scene=bpy.context.scene
old=(scene.camera,(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage),
     scene.render.filepath,scene.render.image_settings.file_format)
try:
    for name, path in (("CAM_HERO",PREVIEW_HERO),("CAM_WIDE",PREVIEW_WIDE)):
        cam=bpy.data.objects.get(name)
        if cam is None: raise RuntimeError("Missing camera "+name)
        scene.camera=cam
        scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
        scene.render.filepath=str(path); scene.render.image_settings.file_format="PNG"
        bpy.ops.render.render(write_still=True)
        print("[ROOM_IDENTITY_V2] Rendered",path)
finally:
    scene.camera=old[0]
    scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=old[1]
    scene.render.filepath=old[2]; scene.render.image_settings.file_format=old[3]
