"""Place the monochrome Nerdlyy logo physically in front of the board and re-export."""
from pathlib import Path
import bpy, json, struct, shutil
from mathutils import Vector
ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT=Path("/home/kali/Nerdlyy")
logo=bpy.data.objects["NERDLLY_WALL_LOGO"]
if not logo.get("nerdlyy_logo_world_front_v1"):
    logo.matrix_world.translation.y -= .833
    logo.matrix_world.translation.z -= .651
    logo["nerdlyy_logo_world_front_v1"]=True
bpy.context.view_layer.update()
bounds=[logo.matrix_world@Vector(v) for v in logo.bound_box]
ys=[p.y for p in bounds]; zs=[p.z for p in bounds]
print("[LOGO_FRONT] world Y",round(min(ys),3),round(max(ys),3),"Z",round(min(zs),3),round(max(zs),3))
if max(ys)>=6.0: raise RuntimeError("Logo is still behind the board plane; expected Y < 6.0")
if min(zs)<5.1 or max(zs)>6.2: raise RuntimeError("Logo is not vertically aligned above the board")
# Export exact base mesh names, plus the compact production roof/plant meshes.
baseline=(PROJECT/"backups/room/pre-shape-2026-11-29/room.glb").read_bytes()
n=struct.unpack_from("<I",baseline,12)[0]
doc=json.loads(baseline[20:20+n])
names=[node["name"] for node in doc.get("nodes",[]) if "mesh" in node]
bpy.ops.object.select_all(action="DESELECT")
selected=[]
for name in names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        if name in {"BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW"}: continue
        raise RuntimeError("Missing original mesh "+name)
    obj.select_set(True); selected.append(obj)
collection=bpy.data.collections["ROOM_FUTURE_DETAILS"]
for obj in collection.objects:
    if obj.type=="MESH": obj.select_set(True); selected.append(obj)
bpy.context.view_layer.objects.active=logo
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out.read_bytes(); j=struct.unpack_from("<I",blob,12)[0]; gltf=json.loads(blob[20:20+j])
triangles=sum(gltf["accessors"][p.get("indices",p.get("attributes",{}).get("POSITION"))]["count"]//3
              for m in gltf.get("meshes",[]) for p in m.get("primitives",[])
              if p.get("indices") is not None or p.get("attributes",{}).get("POSITION") is not None)
report={"visualRevision":"Nerdlyy production room — clean frame, monochrome front logo, warm ivory palette",
 "logoWorldY":[round(min(ys),3),round(max(ys),3)],"logoWorldZ":[round(min(zs),3),round(max(zs),3)],
 "logoInFrontOfBoard":True,"glbBytes":len(blob),"meshCount":len(gltf.get("meshes",[])),
 "primitiveCount":sum(len(m.get("primitives",[])) for m in gltf.get("meshes",[])),
 "triangleCount":triangles,"imageCount":len(gltf.get("images",[]))}
(ROOT/"room-production-report.json").write_text(json.dumps(report,indent=2))
scene=bpy.context.scene; old_camera=scene.camera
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
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
print("[LOGO_FRONT_REPORT]",json.dumps(report,indent=2))
