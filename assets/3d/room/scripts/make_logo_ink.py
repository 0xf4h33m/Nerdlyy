"""Apply dark-ink monochrome Nerdlyy logo to the front-mounted wall logo."""
from pathlib import Path
import bpy,json,struct
from mathutils import Vector
ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT=Path("/home/kali/Nerdlyy")
logo=bpy.data.objects["NERDLLY_WALL_LOGO"]
img_path=ROOT/"textures/nerdlyy-logo-monochrome-ink.png"
image=bpy.data.images.load(str(img_path),check_existing=True)
image.name="nerdlyy-logo-monochrome-ink.png"
image.pack()
mat=bpy.data.materials["MAT_NERDLLY_LOGO"]
mat.use_nodes=True
nodes=mat.node_tree.nodes; nodes.clear()
tex=nodes.new("ShaderNodeTexImage"); tex.name="Nerdlyy Monochrome Ink"; tex.label="Nerdlyy — monochrome ink"
tex.image=image; tex.interpolation="Linear"; tex.location=(-360,40)
bsdf=nodes.new("ShaderNodeBsdfPrincipled"); bsdf.location=(-40,40)
bsdf.inputs["Roughness"].default_value=.68; bsdf.inputs["Metallic"].default_value=0
out=nodes.new("ShaderNodeOutputMaterial"); out.location=(260,40)
mat.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
mat.node_tree.links.new(tex.outputs["Alpha"],bsdf.inputs["Alpha"])
mat.node_tree.links.new(bsdf.outputs["BSDF"],out.inputs["Surface"])
mat.diffuse_color=(.035,.060,.095,1)
# Save the exact editable source and re-export the room runtime.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
baseline=(PROJECT/"backups/room/pre-shape-2026-11-29/room.glb").read_bytes()
n=struct.unpack_from("<I",baseline,12)[0]; old=json.loads(baseline[20:20+n])
names=[x["name"] for x in old.get("nodes",[]) if "mesh" in x]
bpy.ops.object.select_all(action="DESELECT")
for name in names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        if name in {"BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW"}: continue
        raise RuntimeError("Missing base mesh "+name)
    obj.select_set(True)
for obj in bpy.data.collections["ROOM_FUTURE_DETAILS"].objects:
    if obj.type=="MESH": obj.select_set(True)
bpy.context.view_layer.objects.active=logo
out_glb=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out_glb),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out_glb.read_bytes(); j=struct.unpack_from("<I",blob,12)[0]; gltf=json.loads(blob[20:20+j])
report={"visualRevision":"production warm ivory room with dark monochrome Nerdlyy logo",
 "logoImage":"nerdlyy-logo-monochrome-ink.png","logoWorldY":round(logo.matrix_world.translation.y,3),
 "glbBytes":len(blob),"meshCount":len(gltf.get("meshes",[])),
 "primitiveCount":sum(len(m.get("primitives",[])) for m in gltf.get("meshes",[])),
 "logoPreserved":any(x.get("name")=="NERDLLY_WALL_LOGO" for x in gltf.get("nodes",[]))}
(ROOT/"room-production-report.json").write_text(json.dumps(report,indent=2))
scene=bpy.context.scene; prev=scene.camera
oldset=(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,
 scene.render.filepath,scene.render.image_settings.file_format)
try:
 scene.camera=bpy.data.objects["CAM_HERO"]
 scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
 scene.render.filepath=str(ROOT/"renders_v2/qa_hero_production_960.png")
 scene.render.image_settings.file_format="PNG"
 bpy.ops.render.render(write_still=True)
finally:
 scene.camera=prev
 scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=oldset[:3]
 scene.render.filepath=oldset[3]; scene.render.image_settings.file_format=oldset[4]
print("[ROOM_LOGO_INK]",json.dumps(report))
