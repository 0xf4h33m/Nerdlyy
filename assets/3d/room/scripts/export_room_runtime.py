"""Export the current Blender room to GLB, preserving the pre-shape runtime mesh set."""
from pathlib import Path
import bpy, json, struct
ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
BACKUP=Path("/home/kali/Nerdlyy/backups/room/pre-shape-2026-11-29")
baseline=(BACKUP/"room.glb").read_bytes()
baseline_len=struct.unpack_from("<I",baseline,12)[0]
baseline_gltf=json.loads(baseline[20:20+baseline_len])
baseline_names=[node["name"] for node in baseline_gltf.get("nodes",[]) if "mesh" in node]
collection=bpy.data.collections.get("ROOM_FUTURE_DETAILS")
if collection is None: raise RuntimeError("ROOM_FUTURE_DETAILS collection missing")
new_meshes=[obj for obj in collection.objects if obj.type=="MESH"]
bpy.ops.object.select_all(action="DESELECT")
selected=[]
for name in baseline_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH": raise RuntimeError("Missing original mesh "+name)
    obj.select_set(True); selected.append(obj)
for obj in new_meshes:
    obj.select_set(True); selected.append(obj)
portal=bpy.data.objects.get("ROOM_BOARD_PORTAL_FRAME")
if portal is None: raise RuntimeError("Board portal is missing")
bpy.context.view_layer.objects.active=portal
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out.read_bytes(); json_len=struct.unpack_from("<I",blob,12)[0]
g=json.loads(blob[20:20+json_len])
triangles=0
for mesh in g.get("meshes",[]):
    for prim in mesh.get("primitives",[]):
        acc=prim.get("indices",prim.get("attributes",{}).get("POSITION"))
        if acc is not None: triangles+=g["accessors"][acc]["count"]//3
report={
 "visualRevision":"Nerdlyy classroom architectural shape redesign",
 "originalMeshObjectsPreserved":len(baseline_names),"newArchitecturalMeshes":len(new_meshes),
 "meshObjectsExported":len(selected),"realTimeLightObjects":sum(1 for obj in bpy.context.scene.objects if obj.type=="LIGHT"),
 "glbBytes":len(blob),"glbMeshes":len(g.get("meshes",[])),"glbNodes":len(g.get("nodes",[])),
 "glbPrimitives":sum(len(m.get("primitives",[])) for m in g.get("meshes",[])),
 "glbTriangles":triangles,"glbMaterials":len(g.get("materials",[])),
 "glbTextures":len(g.get("textures",[])),"glbImages":len(g.get("images",[])),
 "stripLightsUseEmissiveMeshes":True,"meshSimplificationApplied":False
}
(ROOT/"room-shape-performance-report.json").write_text(json.dumps(report,indent=2))
print("[ROOM_EXPORT]",json.dumps(report,indent=2))
