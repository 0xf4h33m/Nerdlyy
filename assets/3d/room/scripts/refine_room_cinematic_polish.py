"""Nerdlyy room cinematic polish pass.
One flowing wall LED, softer bevels, restrained blue/coral accents, softened baked
lighting, and a smaller logo isolated between the board and ceiling.
"""
from pathlib import Path
import bpy, json, struct, shutil, math
from mathutils import Vector, Matrix

ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT=Path("/home/kali/Nerdlyy")
BACKUP=PROJECT/"backups/room/pre-cinematic-polish-2026-11-29"
BACKUP.mkdir(parents=True,exist_ok=True)

# Preserve all previously generated versions before changing the source.
for src,dst in [
    (ROOT/"room.blend",BACKUP/"room-before-cinematic.blend"),
    (ROOT/"room.glb",BACKUP/"room-before-cinematic.glb"),
]:
    if src.exists() and not dst.exists(): shutil.copy2(src,dst)
for tier in ("beast","high","medium","low","cheap"):
    src=PROJECT/f"web/frontend/public/generated/room-{tier}.glb"
    dst=BACKUP/f"room-{tier}-before-cinematic.glb"
    if src.exists() and not dst.exists(): shutil.copy2(src,dst)

def material(name, base, rough=.45, metal=0.0, emission=None, strength=0.0):
    mat=bpy.data.materials.get(name)
    if mat is None: mat=bpy.data.materials.new(name)
    mat.diffuse_color=base
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value=base
        bsdf.inputs["Roughness"].default_value=rough
        bsdf.inputs["Metallic"].default_value=metal
        if bsdf.inputs.get("Emission Color"):
            bsdf.inputs["Emission Color"].default_value=emission or (0,0,0,1)
        if bsdf.inputs.get("Emission Strength"):
            bsdf.inputs["Emission Strength"].default_value=strength
    return mat

# A little more brand identity: warm ivory dominant, calm blue structure,
# and small coral/orange end accents. Avoid large saturated fields.
warm=material("MAT_WALL_WHITE",(0.91,.885,.83,1),.57)
warm_alt=material("MAT_WALL_WARM",(.82,.78,.70,1),.58)
muted_blue=material("MAT_ROOM_PANEL_BLUE",(.30,.45,.62,1),.48,.10)
blue_led=material("MAT_ROOM_RGB_STRIP",(.86,.91,1,1),.30,0,(.48,.68,1,1),1.65)
orange=material("MAT_ORANGE_ACCENT",(1,.19,.11,1),.36,0,(1,.16,.08,1),.22)
soft_metal=material("MAT_ALU_BRUSHED",(.70,.70,.66,1),.32,.48)
pearl=material("MAT_PEARL",(.91,.885,.82,1),.35,.08)

# Keep the board as a clean warm-white canvas; the dynamic JS canvas draws dark ink.
board_mat=bpy.data.materials["MAT_BOARD_SCREEN"]
board_mat.diffuse_color=(.96,.945,.90,1)
bsdf=board_mat.node_tree.nodes.get("Principled BSDF") if board_mat.use_nodes else None
if bsdf:
    bsdf.inputs["Base Color"].default_value=(.96,.945,.90,1)
    bsdf.inputs["Roughness"].default_value=.84
    bsdf.inputs["Metallic"].default_value=0.0
    if bsdf.inputs.get("Emission Color"): bsdf.inputs["Emission Color"].default_value=(.96,.945,.90,1)
    if bsdf.inputs.get("Emission Strength"): bsdf.inputs["Emission Strength"].default_value=.06

# Small logo, centered in the actual wall gap between the frame and the ceiling.
logo=bpy.data.objects["NERDLLY_WALL_LOGO"]
logo_mat=bpy.data.materials["MAT_NERDLLY_LOGO"]
ink_image=ROOT/"textures/nerdlyy-logo-monochrome-ink.png"
image=bpy.data.images.load(str(ink_image),check_existing=True)
image.name="nerdlyy-logo-monochrome-ink.png"
image.pack()
logo_mat.use_nodes=True
logo_nodes=logo_mat.node_tree.nodes
logo_nodes.clear()
tex=logo_nodes.new("ShaderNodeTexImage")
tex.name="Nerdlyy Monochrome Ink"
tex.label="Nerdlyy — monochrome ink"
tex.image=image
tex.interpolation="Linear"
tex.location=(-360,40)
shader=logo_nodes.new("ShaderNodeBsdfPrincipled")
shader.location=(-40,40)
shader.inputs["Roughness"].default_value=.68
shader.inputs["Metallic"].default_value=0
output=logo_nodes.new("ShaderNodeOutputMaterial")
output.location=(260,40)
logo_mat.node_tree.links.new(tex.outputs["Color"],shader.inputs["Base Color"])
logo_mat.node_tree.links.new(tex.outputs["Alpha"],shader.inputs["Alpha"])
logo_mat.node_tree.links.new(shader.outputs["BSDF"],output.inputs["Surface"])
logo_mat.diffuse_color=(.035,.060,.095,1)
logo_mat.surface_render_method="DITHERED"
# Dimensions are assigned in world space to avoid accumulating scale changes.
logo.dimensions=(1.45,0.008,.39)
bpy.context.view_layer.update()
# The source mesh vertices are already offset in local space. Move by the
# measured world-space delta rather than writing an absolute object translation.
# Lower it by 75 mm and shrink the wordmark slightly to leave clear breathing
# space above the board and well below the ceiling.
pre_pts=[logo.matrix_world@Vector(v) for v in logo.bound_box]
pre_center_z=(min(v.z for v in pre_pts)+max(v.z for v in pre_pts))/2
mw=logo.matrix_world.copy()
mw.translation.z += (5.315-pre_center_z)
logo.matrix_world=mw
logo["nerdlyy_logo_clearance_v2"]=True
bpy.context.view_layer.update()
logo_pts=[logo.matrix_world@Vector(v) for v in logo.bound_box]
logo_z=(min(v.z for v in logo_pts),max(v.z for v in logo_pts))
if logo_z[0] < 5.08 or logo_z[1] > 5.70:
    raise RuntimeError("Logo does not fit between board and ceiling: "+str(logo_z))

# Slightly muted plant finish, preserving the two sculptural corner plants.
material("MAT_ROOM_PLANT_POT",(.78,.74,.66,1),.40,.04)
material("MAT_ROOM_PLANT_AQUA",(.18,.31,.20,1),.60)
material("MAT_ROOM_PLANT_ICE",(.27,.40,.27,1),.58)

# Recessed cool-blue accents on one architectural panel bank per side.
obj=bpy.data.objects.get("LEFT_WALL_PANEL_BANK_UPPER")
if obj and obj.type=="MESH":
    if obj.material_slots: obj.material_slots[0].material=muted_blue
    else: obj.data.materials.append(muted_blue)
right_panel=bpy.data.objects.get("RIGHT_WALL_PANEL_BANK_LOWER")
if right_panel and right_panel.type=="MESH" and right_panel.material_slots:
    right_panel.material_slots[0].material=warm

# Remove the old experimental roof spine so the original orderly ceiling strips
# remain the only ceiling light feature.
collection=bpy.data.collections.get("ROOM_FUTURE_DETAILS")
if collection is None: raise RuntimeError("ROOM_FUTURE_DETAILS collection missing")
for obj in list(collection.objects):
    if obj.name.startswith("ROOM_PRODUCTION_ROOF_") or obj.name.startswith("ROOM_WAVE_LED_"):
        bpy.data.objects.remove(obj,do_unlink=True)

# One graceful wave LED on the left inner wall, based on the uploaded reference.
# This is a thin emissive curve, not a row of point lights and not a border.
curve_data=bpy.data.curves.new("ROOM_WAVE_LED_CURVE_DATA","CURVE")
curve_data.dimensions="3D"
curve_data.resolution_u=24
curve_data.bevel_depth=.014
curve_data.bevel_resolution=3
curve_data.resolution_u=24
spline=curve_data.splines.new("BEZIER")
count=9
spline.bezier_points.add(count-1)
y0=-4.75
length=4.15
for i,point in enumerate(spline.bezier_points):
    t=i/(count-1)
    y=y0+length*t
    # One continuous, relaxed double wave inside a single wall bay.
    envelope=math.sin(math.pi*t)**.55
    z=2.82 + .40*envelope*math.sin(4.0*math.pi*t - math.pi/2)
    point.co=(-6.91,y,z)
    point.handle_left_type="AUTO"
    point.handle_right_type="AUTO"
spline.resolution_u=24
wave=bpy.data.objects.new("ROOM_WAVE_LED_WALL",curve_data)
collection.objects.link(wave)
curve_data.materials.append(blue_led)
wave["design"]="Single soft flowing wall strip inspired by the supplied reference"
wave["runtimeLightsAdded"]=0
wave["rgbRuntimeMaterial"]="MAT_ROOM_RGB_STRIP"
wave["rgbEffect"]="Slow blue-cyan-violet-coral cycle; one material only; no runtime lights"
# Convert the Bezier tube to a normal mesh once. This keeps the GLB and the
# editable .blend on identical node names and avoids curve conversion at runtime.
bpy.ops.object.select_all(action="DESELECT")
wave.select_set(True)
bpy.context.view_layer.objects.active=wave
bpy.ops.object.convert(target="MESH")
wave=bpy.context.object
wave.name="ROOM_WAVE_LED_WALL"

# Add small softened machined edges to only the objects that users see up close.
# Modifiers are non-destructive in the .blend and applied only on export copies.
bevel_targets={
 "BOARD_BEZEL":.024,
 "BOARD_INNER_RECESS":.012,
 "CEILING_COFFER_RIBS":.018,
 "CEILING_LIGHT_HOUSING":.020,
 "CEILING_ENTRY_FASCIA":.016,
 "CEILING_PERIMETER_TRIM":.012,
 "HOLO_TABLE_BASE":.032,
 "HOLO_TABLE_BEZEL":.018,
 "HOLO_TABLE_OUTER_RING":.015,
 "HOLO_TABLE_INNER_RING":.012,
 "NOVA_STAGE_SURFACE":.018,
 "LEFT_WALL_PANEL_BANK_LOWER":.014,
 "LEFT_WALL_PANEL_BANK_UPPER":.014,
 "RIGHT_WALL_PANEL_BANK_LOWER":.014,
 "RIGHT_WALL_PANEL_BANK_UPPER":.014,
 "REAR_WALL_BAY_TRIM":.012,
 "REAR_WALL_BASEBOARD":.010,
 "FLOOR_ENTRY_NOSING":.010,
}
for name,width in bevel_targets.items():
    obj=bpy.data.objects.get(name)
    if not obj or obj.type!="MESH": continue
    bevel=next((m for m in obj.modifiers if m.type=="BEVEL" and m.name=="Soft production radius"),None)
    if bevel is None: bevel=obj.modifiers.new("Soft production radius","BEVEL")
    bevel.width=width
    bevel.segments=2
    bevel.limit_method="ANGLE"
    bevel.angle_limit=math.radians(25)
    bevel.harden_normals=True
    if not any(m.type=="WEIGHTED_NORMAL" for m in obj.modifiers):
        obj.modifiers.new("Weighted surface normals","WEIGHTED_NORMAL")
    obj["nerdlyy_soft_edge_v1"]=True

# One subtle wall-wash area source behind the LED. It exists only in Blender and
# contributes to the baked atlas; no dynamic light or per-frame shader is shipped.
old_wallwash=bpy.data.objects.get("LIGHT_WAVE_WALL_WASH")
if old_wallwash: bpy.data.objects.remove(old_wallwash,do_unlink=True)
wallwash_data=bpy.data.lights.new("LIGHT_WAVE_WALL_WASH_DATA","AREA")
wallwash_data.energy=62
wallwash_data.color=(.58,.72,1.0)
wallwash_data.shape="RECTANGLE"
wallwash_data.size=3.5
wallwash_data.size_y=1.6
wallwash_data.use_shadow=True
wallwash=bpy.data.objects.new("LIGHT_WAVE_WALL_WASH",wallwash_data)
bpy.context.scene.collection.objects.link(wallwash)
wallwash.location=(-6.15,-2.7,2.8)
wallwash.rotation_euler=(0,math.pi/2,0)
wallwash["bakeOnly"]=True

# Cinema by baking, not live rendering: broad sources, soft shadows, warm/cool separation.
# All these lights stay inside the .blend only. The GLB exporter excludes lights.
light_settings={
 "LIGHT_BOARD_WASH":(185,(.88,.93,1.0),3.6),
 "LIGHT_CEILING_BOUNCE":(245,(1.0,.94,.84),5.5),
 "LIGHT_ENTRY_FILL":(165,(1.0,.96,.90),4.8),
 "LIGHT_NOVA_FILL":(135,(.72,.84,1.0),4.0),
 "LIGHT_NOVA_KEY":(390,(1.0,.91,.80),3.2),
 "LIGHT_NOVA_RIM":(190,(.70,.82,1.0),2.8),
 "LIGHT_ROOM_CEILING_A":(720,(1.0,.95,.87),6.0),
 "LIGHT_ROOM_CEILING_B":(430,(1.0,.96,.91),5.5),
 "LIGHT_TABLE_DOWN":(155,(1.0,.93,.83),3.0),
}
for name,(energy,color,size) in light_settings.items():
    obj=bpy.data.objects.get(name)
    if not obj or obj.type!="LIGHT": continue
    obj.data.energy=energy
    obj.data.color=color
    if obj.data.type=="AREA":
        obj.data.shape="DISK"
        obj.data.size=size
        obj.data.use_shadow=True
        if hasattr(obj.data,"use_custom_distance"): obj.data.use_custom_distance=False

# Subtle ambient contrast; no fog or live bloom pass.
scene=bpy.context.scene
scene.render.engine="BLENDER_EEVEE"
scene.render.resolution_percentage=100
scene.view_settings.view_transform="AgX"
scene.view_settings.look="AgX - Medium High Contrast"
scene.view_settings.exposure=0.0
scene.view_settings.gamma=1.0
if scene.world and scene.world.use_nodes:
    bg=scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value=(.78,.82,.90,1)
        bg.inputs["Strength"].default_value=.24

# Save the editable source with its soft modifiers, light rig, curve and textures.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))

# Export the exact existing runtime mesh set plus the single wave curve.
baseline=BACKUP/"room-before-cinematic.glb"
if not baseline.exists(): raise RuntimeError("Current pre-polish room GLB backup is missing")
base=baseline.read_bytes()
n=struct.unpack_from("<I",base,12)[0]
doc=json.loads(base[20:20+n])
base_names=[x["name"] for x in doc.get("nodes",[]) if "mesh" in x]
bpy.ops.object.select_all(action="DESELECT")
selected=[]
for name in base_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        if name in {"BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW"} or name.startswith("ROOM_PRODUCTION_ROOF_"):
            continue
        raise RuntimeError("Missing original runtime mesh "+name)
    obj.select_set(True)
    selected.append(obj)
# The wall strip is already a beveled mesh, so it adds no runtime curve support.
wave.select_set(True)
selected.append(wave)
bpy.context.view_layer.objects.active=wave
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out.read_bytes()
jlen=struct.unpack_from("<I",blob,12)[0]
gltf=json.loads(blob[20:20+jlen])
triangles=sum(gltf["accessors"][p.get("indices",p.get("attributes",{}).get("POSITION"))]["count"]//3
    for m in gltf.get("meshes",[]) for p in m.get("primitives",[])
    if p.get("indices") is not None or p.get("attributes",{}).get("POSITION") is not None)
report={
 "visualRevision":"Nerdlyy soft cinematic polish: fitted logo, single wavy wall LED, softened geometry",
 "logoWorldBoundsZ":[round(logo_z[0],3),round(logo_z[1],3)],
 "logoWorldYBounds":[round(min(v.y for v in logo_pts),3),round(max(v.y for v in logo_pts),3)],
 "logoFitsBetweenBoardAndRoof":True,
 "waveWallLED":True,
 "waveCurveControlPoints":count,
 "newRuntimeLightObjects":0,
 "bakeOnlyAdditionalLights":1,
 "bakedLightingPlan":{"warmKey":True,"coolFill":True,"softRim":True,"wallWash":True,"runtimeLightsExported":False},
 "softenedObjects":len(bevel_targets),
 "glbBytes":len(blob),"meshCount":len(gltf.get("meshes",[])),
 "primitiveCount":sum(len(m.get("primitives",[])) for m in gltf.get("meshes",[])),
 "triangleCount":triangles,"imageCount":len(gltf.get("images",[])),
 "extensionsUsed":gltf.get("extensionsUsed",[])
}
(ROOT/"room-cinematic-polish-report.json").write_text(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))

# Hero and detail preview renders using the same inexpensive EEVEE viewport path.
old=(scene.camera,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.filepath)
try:
    scene.camera=bpy.data.objects["CAM_HERO"]
    scene.render.resolution_x=1200; scene.render.resolution_y=675; scene.render.resolution_percentage=100
    scene.render.filepath=str(ROOT/"renders_v2/qa_hero_cinematic_1200.png")
    bpy.ops.render.render(write_still=True)
    scene.camera=bpy.data.objects["CAM_SIDEWALL"]
    scene.render.filepath=str(ROOT/"renders_v2/qa_wave_light_1200.png")
    bpy.ops.render.render(write_still=True)
finally:
    scene.camera=old[0]
    scene.render.resolution_x=old[1]; scene.render.resolution_y=old[2]
    scene.render.resolution_percentage=old[3]; scene.render.filepath=old[4]
print("[ROOM_CINEMATIC_REPORT]",json.dumps(report,indent=2))
