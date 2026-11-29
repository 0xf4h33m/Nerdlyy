"""Nerdlyy room architecture pass: chamfered board portal, side fins and roof chevrons.
Adds a small, explicitly budgeted number of mesh details; strip lights are emissive
surfaces, not point/area lights. Run with Blender 5.2 in background or GUI.
"""
from pathlib import Path
import bpy, bmesh, json, shutil, math
from mathutils import Vector

ROOT = Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT = Path("/home/kali/Nerdlyy")
BACKUP = PROJECT / "backups/room/pre-shape-2026-11-29"
BACKUP.mkdir(parents=True, exist_ok=True)
for name in ("room.blend", "room.glb", "room-theme-material-overrides.json", "room-theme-performance-report.json"):
    source = ROOT / name
    target = BACKUP / name
    if source.exists() and not target.exists():
        shutil.copy2(source, target)

def material(name, base, rough=0.35, metal=0.2, emission=None, strength=0.0):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.diffuse_color = base
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if bsdf.inputs.get("Emission Color"):
        bsdf.inputs["Emission Color"].default_value = emission or (0,0,0,1)
    if bsdf.inputs.get("Emission Strength"):
        bsdf.inputs["Emission Strength"].default_value = strength
    return m

MAT_PORTAL = material("MAT_ROOM_PORTAL_NAVY", (0.008,0.025,0.085,1), 0.31, 0.64)
MAT_WING = material("MAT_ROOM_PANEL_BLUE", (0.055,0.22,0.56,1), 0.38, 0.28)
MAT_STRIP = material("MAT_ROOM_STRIP_ICE", (0.48,0.72,1.0,1), 0.28, 0.0, (0.38,0.66,1.0,1), 1.65)
MAT_ORANGE = bpy.data.materials.get("MAT_ORANGE_ACCENT") or material(
    "MAT_ORANGE_ACCENT", (1.0,0.144,0.08,1), 0.32, 0.0, (1.0,0.144,0.08,1), 0.48)

collection = bpy.data.collections.get("ROOM_FUTURE_DETAILS")
if collection is None:
    collection = bpy.data.collections.new("ROOM_FUTURE_DETAILS")
    bpy.context.scene.collection.children.link(collection)

def link_mesh(name, verts, faces, mat, bevel=0.0):
    mesh = bpy.data.meshes.new(name + "_MESH")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new("Soft machined edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(20)
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj

def octagon_xz(width, zmin, zmax, cut):
    x = width / 2
    return [(-x+cut,zmin),(x-cut,zmin),(x,zmin+cut),(x,zmax-cut),
            (x-cut,zmax),(-x+cut,zmax),(-x,zmax-cut),(-x,zmin+cut)]

def make_xz_ring(name, outer, inner, yfront, depth, mat, bevel):
    n = len(outer)
    verts = []
    for loop, y in ((outer,yfront),(inner,yfront),(outer,yfront+depth),(inner,yfront+depth)):
        verts.extend((x,y,z) for x,z in loop)
    faces = []
    for i in range(n):
        j = (i+1) % n
        # front, back, outer wall, inner wall
        faces.append((i,j,n+j,n+i))
        faces.append((2*n+j,2*n+i,3*n+i,3*n+j))
        faces.append((2*n+i,2*n+j,j,i))
        faces.append((n+i,n+j,3*n+j,3*n+i))
    return link_mesh(name,verts,faces,mat,bevel)

def make_panel_xz(name, points, yfront, depth, mat, bevel=0.025):
    n=len(points)
    verts=[(x,yfront,z) for x,z in points]+[(x,yfront+depth,z) for x,z in points]
    faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,n+j,n+i))
    return link_mesh(name,verts,faces,mat,bevel)

def beam_vertices_xy(a, b, width, z0, z1):
    ax,ay=a; bx,by=b
    dx,dy=bx-ax,by-ay
    length=math.hypot(dx,dy)
    px,py=-dy/length*width/2,dx/length*width/2
    corners=[(ax+px,ay+py),(bx+px,by+py),(bx-px,by-py),(ax-px,ay-py)]
    verts=[(x,y,z0) for x,y in corners]+[(x,y,z1) for x,y in corners]
    faces=[(0,1,2,3),(7,6,5,4)]
    for i in range(4):
        j=(i+1)%4
        faces.append((i,j,j+4,i+4))
    return verts,faces

def make_beams(name, segments, width, z0, z1, mat, bevel=0.012):
    verts=[]; faces=[]
    for a,b in segments:
        v,f=beam_vertices_xy(a,b,width,z0,z1)
        offset=len(verts); verts.extend(v); faces.extend(tuple(i+offset for i in face) for face in f)
    return link_mesh(name,verts,faces,mat,bevel)

# Idempotency: remove only the generated detail collection's objects before rebuild.
for obj in list(collection.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

# An angular, chamfer-corner portal frames the existing board without covering
# its 8.0 x 4.6 metre bezel. The opening is deliberately larger than the board.
outer=octagon_xz(9.62,0.04,5.34,0.42)
inner=octagon_xz(8.30,0.205,5.01,0.22)
portal=make_xz_ring("ROOM_BOARD_PORTAL_FRAME",outer,inner,5.785,0.105,MAT_PORTAL,0.018)
portal["design"]="Chamfered 8-sided floating board surround"
# Fine blue light path follows the inner portal perimeter; emissive geometry only.
led_outer=octagon_xz(8.88,0.13,5.19,0.27)
led_inner=octagon_xz(8.80,0.17,5.15,0.25)
make_xz_ring("ROOM_BOARD_PORTAL_LED",led_outer,led_inner,5.755,0.025,MAT_STRIP,0.006)

# Sculptural side fins taper toward the board to break the flat rectangular wall.
left=[(-6.55,0.34),(-5.05,0.34),(-4.68,0.83),(-4.68,4.58),(-5.05,5.22),(-6.55,5.22)]
right=[(-x,z) for x,z in reversed(left)]
make_panel_xz("ROOM_BOARD_WING_LEFT",left,5.88,0.075,MAT_WING,0.035)
make_panel_xz("ROOM_BOARD_WING_RIGHT",right,5.88,0.075,MAT_WING,0.035)

# Two restrained coral indicators on the outside edges, not a full neon border.
marker_segments=[
    ((-5.55,1.05),(-5.55,2.20)),
    ((5.55,3.15),(5.55,4.30)),
]
make_beams("ROOM_BOARD_ORANGE_MARKERS",marker_segments,0.035,5.79,5.83,MAT_ORANGE,0.006) if False else None
# Vertical wall markers are thin extruded panels in XZ, using an existing orange material.
for label,x in (("L",-5.58),("R",5.58)):
    make_panel_xz("ROOM_BOARD_ORANGE_MARKER_"+label,
        [(x-0.018,1.05 if label=="L" else 3.15),(x+0.018,1.05 if label=="L" else 3.15),
         (x+0.018,2.20 if label=="L" else 4.30),(x-0.018,2.20 if label=="L" else 4.30)],
        5.82,0.018,MAT_ORANGE,0.004)

# Minimal ceiling feature: a deep-blue V-shaped floating rib with one cool LED
# inlay on each arm. These are mesh strips, not additional real-time light objects.
v_left=(-3.05,-1.75); v_tip=(0.0,0.95); v_right=(3.05,-1.75)
roof_segments=[(v_left,v_tip),(v_tip,v_right)]
make_beams("ROOM_CEILING_CHEVRON_RAILS",roof_segments,0.16,5.455,5.535,MAT_PORTAL,0.025)
# Offset each luminous line slightly toward the inside of the V.
def offset_segment(a,b,amount,side):
    dx=b[0]-a[0]; dy=b[1]-a[1]; length=math.hypot(dx,dy)
    nx=-dy/length*amount*side; ny=dx/length*amount*side
    return (a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny)
led_segments=[
    offset_segment(v_left,v_tip,0.055,1),
    offset_segment(v_tip,v_right,0.055,1),
]
make_beams("ROOM_CEILING_CHEVRON_LED",led_segments,0.025,5.445,5.475,MAT_STRIP,0.005)

# Count actual scene content and the generated detail budget.
new_meshes=[o for o in collection.objects if o.type=="MESH"]
new_triangles=sum(len(p.vertices)-2 for o in new_meshes for p in o.data.polygons)
print("[ROOM_SHAPE] Generated",len(new_meshes),"architectural meshes /",new_triangles,"base triangles before bevel.")
print("[ROOM_SHAPE] Existing real-time lights:",sum(1 for o in bpy.context.scene.objects if o.type=="LIGHT"))

# Save editable source before preview/export.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))

scene=bpy.context.scene
old=(scene.camera,(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage),
     scene.render.filepath,scene.render.image_settings.file_format)
try:
    scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    for cam_name,out_name in (("CAM_HERO","qa_hero_shape_960.png"),("CAM_WIDE","qa_wide_shape_960.png"),("CAM_CEILING","qa_ceiling_shape_960.png")):
        cam=bpy.data.objects.get(cam_name)
        if cam is None: raise RuntimeError("Missing review camera "+cam_name)
        scene.camera=cam
        scene.render.filepath=str(ROOT/"renders_v2"/out_name)
        bpy.ops.render.render(write_still=True)
        print("[ROOM_SHAPE] Rendered",out_name)
finally:
    scene.camera=old[0]
    scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=old[1]
    scene.render.filepath=old[2]; scene.render.image_settings.file_format=old[3]

# Preserve the original runtime mesh set exactly by taking its node names
# from the pre-shape GLB backup. This correctly includes the NOVA stage meshes
# while excluding the unrelated head mesh that lives in the editable .blend.
bpy.ops.object.select_all(action="DESELECT")
export_objects=[]
baseline_glb=(BACKUP/"room.glb").read_bytes()
import struct
baseline_json_len=struct.unpack_from("<I",baseline_glb,12)[0]
baseline_gltf=json.loads(baseline_glb[20:20+baseline_json_len])
baseline_names=[node["name"] for node in baseline_gltf.get("nodes",[]) if "mesh" in node]
for name in baseline_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        raise RuntimeError("Original room GLB mesh is missing from Blender source: "+name)
    obj.select_set(True)
    export_objects.append(obj)
for obj in new_meshes:
    obj.select_set(True)
    export_objects.append(obj)
if len(export_objects) != len(baseline_names)+len(new_meshes):
    raise RuntimeError("Room export selection count does not match baseline plus new geometry.")
bpy.context.view_layer.objects.active=portal
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
print("[ROOM_SHAPE] Exported",out,"with",len(export_objects),"mesh objects.")

# Write a compact reproducible report from the exported GLB.
data=out.read_bytes()
import struct
json_len=struct.unpack_from("<I",data,12)[0]
gltf=json.loads(data[20:20+json_len])
triangles=0
for mesh in gltf.get("meshes",[]):
    for prim in mesh.get("primitives",[]):
        accessor=prim.get("indices",prim.get("attributes",{}).get("POSITION"))
        if accessor is not None: triangles += gltf["accessors"][accessor]["count"]//3
report={
 "visualRevision":"Nerdlyy classroom shape redesign: chamfered board portal, tapered side fins, roof chevron and emissive strip inlays",
 "newArchitecturalMeshes":len(new_meshes),"newBaseTriangles":new_triangles,
 "realTimeLightObjects":sum(1 for o in bpy.context.scene.objects if o.type=="LIGHT"),
 "glbBytes":len(data),"glbMeshes":len(gltf.get("meshes",[])),
 "glbNodes":len(gltf.get("nodes",[])),"glbPrimitives":sum(len(m.get("primitives",[])) for m in gltf.get("meshes",[])),
 "glbTriangles":triangles,"glbMaterials":len(gltf.get("materials",[])),
 "glbTextures":len(gltf.get("textures",[])),"glbImages":len(gltf.get("images",[])),
 "stripLightsUseEmissiveMeshes":True,"meshSimplificationApplied":False
}
(ROOT/"room-shape-performance-report.json").write_text(json.dumps(report,indent=2))
print("[ROOM_SHAPE_REPORT]",json.dumps(report,indent=2))
