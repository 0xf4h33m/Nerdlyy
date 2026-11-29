"""Production refinement: warm editorial classroom, simple board, restrained ceiling,
monochrome logo, and subtle static fake lighting. Run in Blender 5.2."""
from pathlib import Path
import bpy, json, shutil, struct, math
from mathutils import Vector

ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT=Path("/home/kali/Nerdlyy")
BACKUP=PROJECT/"backups/room/pre-production-refine-2026-11-29"
BACKUP.mkdir(parents=True,exist_ok=True)
for src,dst in [
    (ROOT/"room.blend",BACKUP/"room-overloaded.blend"),
    (ROOT/"room.glb",BACKUP/"room-overloaded.glb"),
]:
    if src.exists() and not dst.exists(): shutil.copy2(src,dst)

def set_material(name,base,roughness=.45,metallic=0.0,emission=None,strength=0.0):
    mat=bpy.data.materials.get(name)
    if mat is None: mat=bpy.data.materials.new(name)
    mat.diffuse_color=base
    if mat.use_nodes:
        shader=mat.node_tree.nodes.get("Principled BSDF")
        if shader:
            shader.inputs["Base Color"].default_value=base
            shader.inputs["Roughness"].default_value=roughness
            shader.inputs["Metallic"].default_value=metallic
            if shader.inputs.get("Emission Color"):
                shader.inputs["Emission Color"].default_value=emission or (0,0,0,1)
            if shader.inputs.get("Emission Strength"):
                shader.inputs["Emission Strength"].default_value=strength
    return mat

# 70% warm ivory / soft neutrals, 20% navy/blue structure, small coral-orange cues.
set_material("MAT_WALL_WHITE",(0.88,0.855,0.80,1),.58,0.0)
set_material("MAT_WALL_WARM",(0.82,0.77,0.68,1),.60,0.0)
set_material("MAT_WALL_SOFTGREY",(0.70,0.74,0.78,1),.52,0.04)
set_material("MAT_CEILING",(0.91,0.885,0.83,1),.64,0.0,(0.91,0.88,0.82,1),.08)
set_material("MAT_FLOOR_PORCELAIN",(0.78,0.75,0.68,1),.32,0.0)
set_material("MAT_FLOOR_STAGE",(0.66,0.68,0.68,1),.34,0.08)
set_material("MAT_ALU_BRUSHED",(0.72,0.72,0.68,1),.30,.62)
set_material("MAT_PEARL",(0.90,0.875,0.81,1),.28,.12)
set_material("MAT_GRAPHITE",(0.025,0.045,0.075,1),.48,.18)
set_material("MAT_NAVY",(0.012,0.028,0.060,1),.38,.36)
set_material("MAT_ALU_DARK",(0.035,0.052,0.075,1),.36,.50)
set_material("MAT_BLACK_TRIM",(0.018,0.026,0.035,1),.46,.18)
set_material("MAT_BLUE_LED",(0.58,0.72,0.91,1),.28,0.0,(0.54,0.72,1.0,1),1.15)
set_material("MAT_BOARD_HALO",(0.30,0.46,0.65,1),.42,0.0,(0.30,0.48,0.72,1),.12)
set_material("MAT_TEAL_LED",(0.58,0.72,0.91,1),.28,0.0,(0.54,0.72,1.0,1),.72)
set_material("MAT_ORANGE_ACCENT",(1.0,.144,.080,1),.36,0.0,(1.0,.144,.080,1),.28)
set_material("MAT_ORANGE",(1.0,.144,.080,1),.36,.12)
set_material("MAT_TABLE_RING_BLUE",(0.035,.075,.13,1),.34,.34,(.16,.32,.55,1),.22)
set_material("MAT_TABLE_RING_ORANGE",(.16,.045,.025,1),.36,.28,(1.0,.20,.12,1),.28)

# Remove decorative board portal, nested LED, wings, markers and all overbuilt roof details.
collection=bpy.data.collections.get("ROOM_FUTURE_DETAILS")
if collection is None: raise RuntimeError("ROOM_FUTURE_DETAILS collection missing")
remove_names={
 "ROOM_BOARD_PORTAL_FRAME","ROOM_BOARD_PORTAL_LED","ROOM_BOARD_WING_LEFT",
 "ROOM_BOARD_WING_RIGHT","ROOM_BOARD_ORANGE_MARKER_L","ROOM_BOARD_ORANGE_MARKER_R",
 "ROOM_CEILING_CANOPY_BORDER","ROOM_CEILING_CANOPY_BRIDGES","ROOM_CEILING_CANOPY_LED",
 "ROOM_CEILING_CANOPY_ORANGE_TICK","ROOM_CEILING_CENTRAL_CANOPY_FRAME",
 "ROOM_CEILING_INNER_CHEVRON","ROOM_CEILING_INNER_LED","ROOM_CEILING_MICRO_SPINE",
 "ROOM_CEILING_OUTER_CHEVRON","ROOM_CEILING_OUTER_LED"
}
for obj in list(collection.objects):
    if obj.name in remove_names or obj.name.startswith("ROOM_CEILING_"):
        bpy.data.objects.remove(obj,do_unlink=True)

# The standard board's original bezel is the sole frame. Remove redundant black shadow + halo.
for name in ("BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW"):
    obj=bpy.data.objects.get(name)
    if obj: bpy.data.objects.remove(obj,do_unlink=True)
bezel=bpy.data.objects.get("BOARD_BEZEL")
if not bezel: raise RuntimeError("Original board bezel missing")
if bezel.material_slots: bezel.material_slots[0].material=bpy.data.materials["MAT_ALU_BRUSHED"]
inner=bpy.data.objects.get("BOARD_INNER_RECESS")
if inner and inner.material_slots: inner.material_slots[0].material=bpy.data.materials["MAT_PEARL"]
screen=bpy.data.objects.get("BOARD_SCREEN_SURFACE")
if not screen: raise RuntimeError("Dynamic board screen missing")
board_mat=bpy.data.materials.get("MAT_BOARD_SCREEN")
if not board_mat: raise RuntimeError("MAT_BOARD_SCREEN missing")
board_mat.diffuse_color=(0.94,0.92,0.87,1)
if board_mat.use_nodes:
    shader=board_mat.node_tree.nodes.get("Principled BSDF")
    if shader:
        shader.inputs["Base Color"].default_value=(0.94,0.92,0.87,1)
        shader.inputs["Roughness"].default_value=.82
        shader.inputs["Metallic"].default_value=0.0
        if shader.inputs.get("Emission Color"): shader.inputs["Emission Color"].default_value=(0.94,0.92,0.87,1)
        if shader.inputs.get("Emission Strength"): shader.inputs["Emission Strength"].default_value=.08
status=bpy.data.objects.get("BOARD_STATUS_LED")
if status and status.material_slots: status.material_slots[0].material=bpy.data.materials["MAT_ORANGE_ACCENT"]

# Small, quieter corner planters: same two-corner placement, no glow, softer sage foliage.
set_material("MAT_ROOM_PLANT_POT",(0.79,.75,.67,1),.34,.06)
set_material("MAT_ROOM_PLANT_AQUA",(.16,.27,.17,1),.58,0.0)
set_material("MAT_ROOM_PLANT_ICE",(.25,.38,.26,1),.52,0.0)
for side,label in ((-1,"LEFT"),(1,"RIGHT")):
    cx=side*5.95; cy=5.28
    for suffix in ("_POT","_ORANGE_COLLAR","_FOLIAGE"):
        obj=bpy.data.objects.get("ROOM_CORNER_PLANT_"+label+suffix)
        if not obj or obj.type!="MESH": continue
        if obj.get("nerdlyy_production_scale_v1"): continue
        for vertex in obj.data.vertices:
            world=obj.matrix_world @ vertex.co
            world.x=cx+(world.x-cx)*.86
            world.y=cy+(world.y-cy)*.86
            world.z=.035+(world.z-.035)*.86
            vertex.co=obj.matrix_world.inverted() @ world
        obj.data.update()
        obj["nerdlyy_production_scale_v1"]=True
    collar=bpy.data.objects.get("ROOM_CORNER_PLANT_"+label+"_ORANGE_COLLAR")
    if collar and collar.material_slots: collar.material_slots[0].material=bpy.data.materials["MAT_ORANGE_ACCENT"]

# One understated ceiling spine with two recessed emissive lines and one small coral marker.
MAT_SPINE=set_material("MAT_ROOM_CEILING_SPINE",(0.84,.82,.76,1),.48,.16)
MAT_STRIP=set_material("MAT_ROOM_STRIP_WARM",(0.92,.90,.84,1),.30,0.0,(1.0,.91,.78,1),1.15)
MAT_TICK=bpy.data.materials["MAT_ORANGE_ACCENT"]
for obj in list(collection.objects):
    if obj.name.startswith("ROOM_PRODUCTION_ROOF_"):
        bpy.data.objects.remove(obj,do_unlink=True)

def octagon_xy(width,depth,cx,cy,cut):
    x=width/2; y=depth/2
    return [(cx-x+cut,cy-y),(cx+x-cut,cy-y),(cx+x,cy-y+cut),(cx+x,cy+y-cut),
            (cx+x-cut,cy+y),(cx-x+cut,cy+y),(cx-x,cy+y-cut),(cx-x,cy-y+cut)]
def prism(name,points,z0,z1,mat):
    n=len(points)
    verts=[(x,y,z0) for x,y in points]+[(x,y,z1) for x,y in points]
    faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    for i in range(n):
        j=(i+1)%n; faces.append((i,j,n+j,n+i))
    mesh=bpy.data.meshes.new(name+"_MESH"); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh); collection.objects.link(obj); mesh.materials.append(mat)
    mod=obj.modifiers.new("Machined edge","BEVEL"); mod.width=.018; mod.segments=2
    obj.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return obj
def strip(name,x,y0,y1,z,width,mat):
    w=width/2
    points=[(x-w,y0),(x+w,y0),(x+w,y1),(x-w,y1)]
    prism(name,points,z,z+.012,mat)
prism("ROOM_PRODUCTION_ROOF_SPINE",octagon_xy(1.28,3.85,0,-.85,.22),5.365,5.405,MAT_SPINE)
strip("ROOM_PRODUCTION_ROOF_LIGHT_L",-0.43,-2.48,.78,5.407,.022,MAT_STRIP)
strip("ROOM_PRODUCTION_ROOF_LIGHT_R",0.43,-2.48,.78,5.407,.022,MAT_STRIP)
strip("ROOM_PRODUCTION_ROOF_ORANGE_TICK",0,1.06,1.27,5.408,.055,MAT_TICK)

# Bring the monochrome mark onto the FRONT of the board, centered above it.
logo=bpy.data.objects.get("NERDLLY_WALL_LOGO")
if not logo: raise RuntimeError("Nerdlyy logo object missing")
white_logo=ROOT/"textures/nerdlyy-logo-monochrome-white.png"
if not white_logo.exists(): raise RuntimeError("Monochrome white logo PNG missing")
image=bpy.data.images.load(str(white_logo),check_existing=True)
image.name="nerdlyy-logo-monochrome-white.png"
image.pack()
logo_mat=bpy.data.materials.get("MAT_NERDLLY_LOGO")
if not logo_mat: raise RuntimeError("Logo material missing")
logo_mat.use_nodes=True
nodes=logo_mat.node_tree.nodes; nodes.clear()
tex=nodes.new("ShaderNodeTexImage"); tex.name="Nerdlyy Monochrome Logo"; tex.label="Nerdlyy — monochrome white"
tex.image=image; tex.interpolation="Linear"; tex.location=(-360,40)
bsdf=nodes.new("ShaderNodeBsdfPrincipled"); bsdf.location=(-40,40)
bsdf.inputs["Roughness"].default_value=.62
bsdf.inputs["Metallic"].default_value=0
out=nodes.new("ShaderNodeOutputMaterial"); out.location=(260,40)
logo_mat.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
logo_mat.node_tree.links.new(tex.outputs["Alpha"],bsdf.inputs["Alpha"])
logo_mat.node_tree.links.new(bsdf.outputs["BSDF"],out.inputs["Surface"])
logo_mat.diffuse_color=(.96,.98,1,1)
logo_mat.surface_render_method="DITHERED"
if not logo.get("nerdlyy_production_front_placement_v1"):
    logo.location.y-=1.40
    logo.location.z-=1.05
    logo.scale=(logo.scale.x*1.12,logo.scale.y*1.12,logo.scale.z*1.12)
    logo["nerdlyy_production_front_placement_v1"]=True

# Keep real-time lights fixed; only emissive strips contribute a static visual glow.
# The existing 9 Blender light objects are retained for authoring but not exported to GLB.
scene=bpy.context.scene
print("[PRODUCTION_ROOM] Lights",sum(1 for obj in scene.objects if obj.type=="LIGHT"))
print("[PRODUCTION_ROOM] Generated detail meshes",len([o for o in collection.objects if o.type=="MESH"]))
print("[PRODUCTION_ROOM] Logo bounds",[tuple(round((logo.matrix_world@Vector(v))[i],3) for i in range(3)) for v in logo.bound_box])

# Save source and export the exact original runtime nodes plus the few remaining detail meshes.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
baseline=(PROJECT/"backups/room/pre-shape-2026-11-29/room.glb").read_bytes()
base_len=struct.unpack_from("<I",baseline,12)[0]
base_doc=json.loads(baseline[20:20+base_len])
baseline_names=[n["name"] for n in base_doc.get("nodes",[]) if "mesh" in n]
bpy.ops.object.select_all(action="DESELECT")
selected=[]
for name in baseline_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        if name in {"BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW"}: continue
        raise RuntimeError("Missing original runtime mesh "+name)
    obj.select_set(True); selected.append(obj)
for obj in list(collection.objects):
    if obj.type=="MESH":
        obj.select_set(True); selected.append(obj)
bpy.context.view_layer.objects.active=screen
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out.read_bytes(); jlen=struct.unpack_from("<I",blob,12)[0]
doc=json.loads(blob[20:20+jlen])
tris=sum(doc["accessors"][p.get("indices",p.get("attributes",{}).get("POSITION"))]["count"]//3
         for m in doc.get("meshes",[]) for p in m.get("primitives",[])
         if p.get("indices") is not None or p.get("attributes",{}).get("POSITION") is not None)
report={"visualRevision":"Production refinement: warm ivory, clean board, visible monochrome logo, minimal roof spine",
        "glbBytes":len(blob),"meshCount":len(doc.get("meshes",[])),
        "primitiveCount":sum(len(m.get("primitives",[])) for m in doc.get("meshes",[])),
        "triangleCount":tris,"materialCount":len(doc.get("materials",[])),
        "textureCount":len(doc.get("textures",[])),"imageCount":len(doc.get("images",[])),
        "retainedDynamicBoard":True,"retainedMonochromeLogo":True,
        "newRoofMeshes":4,"newDynamicLightObjects":0}
(ROOT/"room-production-report.json").write_text(json.dumps(report,indent=2))
print("[PRODUCTION_ROOM_REPORT]",json.dumps(report,indent=2))

# Produce a final poster render with material colors for the website loader.
old_camera=scene.camera
old=(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,
     scene.render.filepath,scene.render.image_settings.file_format)
try:
    scene.camera=bpy.data.objects["CAM_HERO"]
    scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
    scene.render.filepath=str(ROOT/"renders_v2/qa_hero_production_960.png")
    scene.render.image_settings.file_format="PNG"
    bpy.ops.render.render(write_still=True)
finally:
    scene.camera=old_camera
    scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=old[:3]
    scene.render.filepath=old[3]; scene.render.image_settings.file_format=old[4]
print("[PRODUCTION_ROOM] Final poster saved.")
