"""Make the room's existing Nerdlyy mark monochrome white and readable."""
from pathlib import Path
import bpy, shutil
ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
source=ROOT/"textures/nerdlyy-logo-monochrome-white.png"
if not source.exists(): raise RuntimeError("White monochrome logo texture is missing")
old=bpy.data.images.get("nerdlyy-logo-horizontal.png")
image=bpy.data.images.load(str(source),check_existing=True)
image.name="nerdlyy-logo-monochrome-white.png"
image.pack()
mat=bpy.data.materials.get("MAT_NERDLLY_LOGO")
if mat is None: raise RuntimeError("MAT_NERDLLY_LOGO not found")
mat.use_nodes=True
nodes=mat.node_tree.nodes
bsdf=nodes.get("Principled BSDF")
out=nodes.get("Material Output")
if bsdf is None or out is None: raise RuntimeError("Logo material graph incomplete")
for link in list(mat.node_tree.links): mat.node_tree.links.remove(link)
image_nodes=[n for n in nodes if n.type=="TEX_IMAGE"]
if image_nodes:
    tex=image_nodes[0]
    for extra in image_nodes[1:]: nodes.remove(extra)
else:
    tex=nodes.new("ShaderNodeTexImage")
tex.name="Nerdlyy Monochrome Logo"
tex.label="Nerdlyy — monochrome white"
tex.image=image
tex.interpolation="Linear"
tex.location=(-360,40)
bsdf.location=(0,40); out.location=(280,40)
mat.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
mat.node_tree.links.new(tex.outputs["Alpha"],bsdf.inputs["Alpha"])
# Keep the texture matte and white without a second emission sampler.
bsdf.inputs["Metallic"].default_value=0.0
bsdf.inputs["Roughness"].default_value=0.62
mat.diffuse_color=(0.96,0.98,1.0,1.0)
if hasattr(mat,"surface_render_method"): mat.surface_render_method="DITHERED"
logo=bpy.data.objects.get("NERDLLY_WALL_LOGO")
if logo is None: raise RuntimeError("NERDLLY_WALL_LOGO object not found")
if not logo.get("nerdlyy_logo_sized_for_portal_v1"):
    logo.scale=(logo.scale.x*1.22,logo.scale.y*1.22,logo.scale.z*1.22)
    logo["nerdlyy_logo_sized_for_portal_v1"]=True
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
scene=bpy.context.scene
old_camera=scene.camera
old=(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.filepath,scene.render.image_settings.file_format)
try:
    scene.camera=bpy.data.objects["CAM_HERO"]
    scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
    scene.render.filepath=str(ROOT/"renders_v2/qa_hero_monochrome_960.png")
    scene.render.image_settings.file_format="PNG"
    bpy.ops.render.render(write_still=True)
finally:
    scene.camera=old_camera
    scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=old[:3]
    scene.render.filepath=old[3]; scene.render.image_settings.file_format=old[4]
print("[ROOM_LOGO] Updated to high-contrast monochrome white, 1.22x original size; one image sampler.")
